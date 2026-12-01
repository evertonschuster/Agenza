import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { categoryDeleted, categorySaved } from '../model/categoryEvents';
import { createCategory, deleteCategory, updateCategory } from './categoryUseCases';

const { mockCreate, mockUpdate, mockDelete } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockUpdate: vi.fn(),
  mockDelete: vi.fn(),
}));

vi.mock('../api/categoriesRepository', () => ({
  categoriesRepository: { create: mockCreate, update: mockUpdate, delete: mockDelete },
}));

const INPUT = { name: 'Fisioterapia' };
const CATEGORY = { id: 'c1', ...INPUT };
const unsubscribers: (() => void)[] = [];

describe('operações de categorias', () => {
  beforeEach(() => vi.resetAllMocks());
  afterEach(() => unsubscribers.splice(0).forEach((unsubscribe) => unsubscribe()));

  it('publica a exclusão somente após a API confirmar o sucesso', async () => {
    const deleted = vi.fn();
    unsubscribers.push(categoryDeleted.subscribe(deleted));
    const result = { ok: true, data: undefined };
    mockDelete.mockResolvedValue(result);

    expect(await deleteCategory('c1')).toBe(result);
    expect(mockDelete).toHaveBeenCalledExactlyOnceWith('c1');
    expect(deleted).toHaveBeenCalledExactlyOnceWith({ id: 'c1' });
  });

  it('preserva o impedimento de exclusão sem publicar atualização', async () => {
    const deleted = vi.fn();
    unsubscribers.push(categoryDeleted.subscribe(deleted));
    const result = {
      ok: false,
      error: { status: 409, code: 'Category.InUse', title: 'Categoria em uso.' },
    };
    mockDelete.mockResolvedValue(result);

    expect(await deleteCategory('c1')).toBe(result);
    expect(deleted).not.toHaveBeenCalled();
  });

  it.each([
    ['cadastro', mockCreate, () => createCategory(INPUT), [INPUT]],
    ['edição', mockUpdate, () => updateCategory('c1', INPUT), ['c1', INPUT]],
  ] as const)('publica a categoria salva após o sucesso no %s', async (_name, mock, run, args) => {
    const saved = vi.fn();
    unsubscribers.push(categorySaved.subscribe(saved));
    const result = { ok: true, data: CATEGORY };
    mock.mockResolvedValue(result);

    expect(await run()).toBe(result);
    expect(mock).toHaveBeenCalledExactlyOnceWith(...args);
    expect(saved).toHaveBeenCalledExactlyOnceWith({ id: 'c1' });
  });

  it.each([
    ['cadastro', mockCreate, () => createCategory(INPUT)],
    ['edição', mockUpdate, () => updateCategory('c1', INPUT)],
  ] as const)('preserva a falha e não publica evento no %s', async (_name, mock, run) => {
    const saved = vi.fn();
    unsubscribers.push(categorySaved.subscribe(saved));
    const result = {
      ok: false,
      error: { code: 'Category.DuplicateName', title: 'Nome já utilizado.' },
    };
    mock.mockResolvedValue(result);

    expect(await run()).toBe(result);
    expect(saved).not.toHaveBeenCalled();
  });
});
