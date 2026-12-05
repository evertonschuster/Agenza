import { describe, expect, it, vi } from 'vitest';
import type { ServiceInput } from '../model/service';
import { INITIAL_SERVICE_LIST_FILTERS } from '../model/serviceListFilters';
import { servicesRepository } from './servicesRepository';

const { mockGet, mockPost, mockPut, mockDel } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
  mockPut: vi.fn(),
  mockDel: vi.fn(),
}));

vi.mock('@/shared/api/servicesApi', () => ({
  servicesApi: { get: mockGet, post: mockPost, put: mockPut, del: mockDel },
}));

const INPUT: ServiceInput = {
  name: 'Sessão de fisioterapia',
  description: null,
  duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
  pricing: { price: 120, maxDiscountPercentage: 15 },
  categoryId: null,
  tagIds: ['t1'],
  modality: { attendsInPerson: true, attendsOnline: false },
  scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
  patientGuidance: { before: null, after: 'Aplique gelo.' },
  returnSuggestionDays: 7,
};

describe('servicesRepository.list', () => {
  it.each([
    ['active', 'Active'],
    ['inactive', 'Inactive'],
    ['all', 'All'],
  ] as const)('traduz a situação %s para o contrato %s', async (status, wireStatus) => {
    mockGet.mockResolvedValue({ ok: true, data: { items: [], totalCount: 0 } });

    await servicesRepository.list({
      ...INITIAL_SERVICE_LIST_FILTERS,
      status,
      page: 1,
      pageSize: 20,
    });

    expect(mockGet).toHaveBeenLastCalledWith('/api/v{version}/services', {
      query: { Page: 1, PageSize: 20, Status: wireStatus },
      signal: undefined,
    });
  });

  it('envia categoria e etiqueta junto da busca numérica sem criar um parâmetro Code', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { items: [], totalCount: 0 } });

    await servicesRepository.list({
      ...INITIAL_SERVICE_LIST_FILTERS,
      search: '00123',
      categoryId: 'c1',
      tagId: 't1',
      page: 2,
      pageSize: 50,
    });

    expect(mockGet).toHaveBeenLastCalledWith('/api/v{version}/services', {
      query: {
        Page: 2,
        PageSize: 50,
        Status: 'Active',
        Search: '00123',
        CategoryId: 'c1',
        TagId: 't1',
      },
      signal: undefined,
    });
  });

  it('pede sempre a página e o tamanho, para a tela nunca depender dos padrões do backend', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { items: [], totalCount: 0 } });

    await servicesRepository.list({ ...INITIAL_SERVICE_LIST_FILTERS, page: 1, pageSize: 20 });

    expect(mockGet).toHaveBeenCalledWith('/api/v{version}/services', {
      query: { Page: 1, PageSize: 20, Status: 'Active' },
      signal: undefined,
    });
  });

  it('envia a página, o tamanho e o termo de busca com os nomes que a API lê', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { items: [], totalCount: 0 } });

    await servicesRepository.list({
      ...INITIAL_SERVICE_LIST_FILTERS,
      search: 'massagem',
      page: 3,
      pageSize: 50,
    });

    expect(mockGet).toHaveBeenCalledWith('/api/v{version}/services', {
      query: { Page: 3, PageSize: 50, Status: 'Active', Search: 'massagem' },
      signal: undefined,
    });
  });

  it('repassa o sinal de cancelamento à chamada', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { items: [], totalCount: 0 } });
    const { signal } = new AbortController();

    await servicesRepository.list(
      { ...INITIAL_SERVICE_LIST_FILTERS, page: 1, pageSize: 20 },
      signal,
    );

    expect(mockGet).toHaveBeenLastCalledWith('/api/v{version}/services', {
      query: { Page: 1, PageSize: 20, Status: 'Active' },
      signal,
    });
  });

  it('devolve a resposta da API sem reescrevê-la', async () => {
    const answer = { ok: true, data: { items: [{ id: 's1' }], totalCount: 1 } };
    mockGet.mockResolvedValue(answer);

    await expect(
      servicesRepository.list({ ...INITIAL_SERVICE_LIST_FILTERS, page: 1, pageSize: 20 }),
    ).resolves.toBe(answer);
  });

  it('devolve a falha da API como valor, sem lançar', async () => {
    const error = { status: 0, code: 'Server.Unavailable', title: 'Instável.' };
    mockGet.mockResolvedValue({ ok: false, error });

    await expect(
      servicesRepository.list({ ...INITIAL_SERVICE_LIST_FILTERS, page: 1, pageSize: 20 }),
    ).resolves.toEqual({
      ok: false,
      error,
    });
  });
});

describe('servicesRepository.create', () => {
  it('envia o serviço inteiro para o endpoint de serviços, sem reescrever o corpo', async () => {
    mockPost.mockResolvedValue({ ok: true, data: { id: 's1' } });

    const result = await servicesRepository.create(INPUT);

    expect(mockPost).toHaveBeenCalledWith('/api/v{version}/services', { body: INPUT });
    expect(result).toEqual({ ok: true, data: { id: 's1' } });
  });

  it('devolve a falha da API como valor, sem lançar', async () => {
    const error = { status: 409, code: 'Service.DuplicateName', title: 'Nome em uso.' };
    mockPost.mockResolvedValue({ ok: false, error });

    await expect(servicesRepository.create(INPUT)).resolves.toEqual({ ok: false, error });
  });
});

describe('servicesRepository.get', () => {
  it('busca o serviço pelo id, no endpoint do serviço', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { id: 's1' } });
    const { signal } = new AbortController();

    const result = await servicesRepository.get('s1', signal);

    expect(mockGet).toHaveBeenCalledWith('/api/v{version}/services/{id}', {
      path: { id: 's1' },
      signal,
    });
    expect(result).toEqual({ ok: true, data: { id: 's1' } });
  });

  it('devolve a falha da API como valor, sem lançar', async () => {
    const error = { status: 404, code: 'Service.NotFound', title: 'Não encontrado.' };
    mockGet.mockResolvedValue({ ok: false, error });

    await expect(servicesRepository.get('s1')).resolves.toEqual({ ok: false, error });
  });
});

describe('servicesRepository.update', () => {
  it('envia o serviço inteiro pelo PUT, com o id na rota e no corpo', async () => {
    mockPut.mockResolvedValue({ ok: true, data: { id: 's1' } });

    const result = await servicesRepository.update('s1', INPUT);

    expect(mockPut).toHaveBeenCalledWith('/api/v{version}/services/{id}', {
      path: { id: 's1' },
      body: { serviceId: 's1', ...INPUT },
    });
    expect(result).toEqual({ ok: true, data: { id: 's1' } });
  });

  it('devolve a falha da API como valor, sem lançar', async () => {
    const error = { status: 409, code: 'Service.DuplicateName', title: 'Nome em uso.' };
    mockPut.mockResolvedValue({ ok: false, error });

    await expect(servicesRepository.update('s1', INPUT)).resolves.toEqual({ ok: false, error });
  });
});

describe('servicesRepository.deactivate e reactivate', () => {
  it('faz POST nas rotas de desativar e reativar daquele serviço, sem corpo, e devolve o serviço', async () => {
    mockPost.mockResolvedValue({ ok: true, data: { id: 's1' } });

    await expect(servicesRepository.deactivate('s1')).resolves.toEqual({
      ok: true,
      data: { id: 's1' },
    });
    await expect(servicesRepository.reactivate('s1')).resolves.toEqual({
      ok: true,
      data: { id: 's1' },
    });

    expect(mockPost).toHaveBeenNthCalledWith(1, '/api/v{version}/services/{id}/deactivate', {
      path: { id: 's1' },
    });
    expect(mockPost).toHaveBeenNthCalledWith(2, '/api/v{version}/services/{id}/reactivate', {
      path: { id: 's1' },
    });
  });

  it('devolve a recusa da API como valor, sem lançar', async () => {
    const error = {
      status: 409,
      code: 'Service.HasUpcomingAppointments',
      title: 'Tem agendamentos.',
    };
    mockPost.mockResolvedValue({ ok: false, error });

    await expect(servicesRepository.deactivate('s1')).resolves.toEqual({ ok: false, error });
  });
});

describe('servicesRepository.delete', () => {
  it('exclui o serviço pelo DELETE /services/{id}, sem corpo', async () => {
    mockDel.mockResolvedValue({ ok: true, data: undefined });

    await expect(servicesRepository.delete('s1')).resolves.toEqual({ ok: true, data: undefined });

    expect(mockDel).toHaveBeenCalledWith('/api/v{version}/services/{id}', { path: { id: 's1' } });
  });

  it('devolve a recusa da exclusão ao pé da letra, sem lançar', async () => {
    const error = { status: 409, code: 'Service.HasAppointments', title: 'Tem agendamentos.' };
    mockDel.mockResolvedValue({ ok: false, error });

    await expect(servicesRepository.delete('s1')).resolves.toEqual({ ok: false, error });
  });
});
