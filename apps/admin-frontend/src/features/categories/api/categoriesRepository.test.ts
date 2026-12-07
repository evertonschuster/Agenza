import { beforeEach, describe, expect, it, vi } from 'vitest';
import { categoriesRepository } from './categoriesRepository';

const { mockGet, mockPost, mockPut, mockDel } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
  mockDel: vi.fn(),
}));

vi.mock('@/shared/api/servicesApi', () => ({
  servicesApi: { get: mockGet, post: mockPost, put: mockPut, del: mockDel },
}));

const CATEGORY = { id: 'c1', name: 'Fisioterapia' };

describe('categoriesRepository', () => {
  beforeEach(() => vi.resetAllMocks());

  it('lista as categorias repassando a consulta como chegou', async () => {
    const answer = { ok: true, data: { items: [CATEGORY], totalCount: 1, page: 1, pageSize: 20 } };
    mockGet.mockResolvedValue(answer);

    expect(await categoriesRepository.list({ search: '', page: 1, pageSize: 20 })).toBe(answer);
    expect(mockGet).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories', {
      query: { search: '', page: 1, pageSize: 20 },
      signal: undefined,
    });
  });

  it('envia a busca com o nome do parâmetro da API e encaminha o cancelamento', async () => {
    const controller = new AbortController();
    mockGet.mockResolvedValue({ ok: true, data: [CATEGORY] });

    await categoriesRepository.list({ search: 'fisio', page: 2, pageSize: 20 }, controller.signal);

    expect(mockGet).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories', {
      query: { search: 'fisio', page: 2, pageSize: 20 },
      signal: controller.signal,
    });
  });

  it('repassa os IDs a carregar junto com o resto da consulta', async () => {
    mockGet.mockResolvedValue({
      ok: true,
      data: { items: [], totalCount: 0, page: 1, pageSize: 2 },
    });
    const query = { search: '', page: 1, pageSize: 2, ids: ['a', 'b'] };

    await categoriesRepository.list(query);

    expect(mockGet).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories', {
      query,
      signal: undefined,
    });
  });

  it('consulta uma categoria pelo ID e encaminha o cancelamento', async () => {
    const answer = { ok: true, data: CATEGORY };
    const controller = new AbortController();
    mockGet.mockResolvedValue(answer);

    expect(await categoriesRepository.get('c1', controller.signal)).toBe(answer);
    expect(mockGet).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories/{id}', {
      path: { id: 'c1' },
      signal: controller.signal,
    });
  });

  it('cadastra uma categoria enviando somente o nome', async () => {
    const answer = { ok: true, data: CATEGORY };
    mockPost.mockResolvedValue(answer);

    expect(await categoriesRepository.create({ name: CATEGORY.name })).toBe(answer);
    expect(mockPost).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories', {
      body: { name: CATEGORY.name },
    });
  });

  it('atualiza o nome com o ID no caminho e no comando', async () => {
    const answer = { ok: true, data: CATEGORY };
    mockPut.mockResolvedValue(answer);

    expect(await categoriesRepository.update('c1', { name: CATEGORY.name })).toBe(answer);
    expect(mockPut).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories/{id}', {
      path: { id: 'c1' },
      body: { categoryId: 'c1', name: CATEGORY.name },
    });
  });

  it('exclui pelo ID e preserva o resultado sem conteúdo', async () => {
    const answer = { ok: true, data: undefined };
    mockDel.mockResolvedValue(answer);

    expect(await categoriesRepository.delete('c1')).toBe(answer);
    expect(mockDel).toHaveBeenCalledExactlyOnceWith('/api/v{version}/categories/{id}', {
      path: { id: 'c1' },
    });
  });

  it.each([
    [
      'listagem',
      mockGet,
      () => categoriesRepository.list({ search: 'fisio', page: 1, pageSize: 20 }),
    ],
    ['consulta por ID', mockGet, () => categoriesRepository.get('c1')],
    ['cadastro', mockPost, () => categoriesRepository.create({ name: CATEGORY.name })],
    ['edição', mockPut, () => categoriesRepository.update('c1', { name: CATEGORY.name })],
    ['exclusão', mockDel, () => categoriesRepository.delete('c1')],
  ] as const)('preserva uma falha da API como valor na %s', async (_name, mock, run) => {
    const answer = {
      ok: false,
      error: { status: 409, code: 'Category.InUse', title: 'Categoria em uso.' },
    };
    mock.mockResolvedValue(answer);

    expect(await run()).toBe(answer);
  });
});
