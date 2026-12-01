import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServiceInput } from '../model/service';
import { serviceCreated, serviceDeleted, serviceUpdated } from '../model/serviceEvents';
import { createService, deleteService, updateService } from './serviceUseCases';

const { mockCreate, mockUpdate, mockDelete } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockUpdate: vi.fn(),
  mockDelete: vi.fn(),
}));

vi.mock('../api/servicesRepository', () => ({
  servicesRepository: { create: mockCreate, update: mockUpdate, delete: mockDelete },
}));

const INPUT: ServiceInput = {
  name: 'Massagem relaxante',
  description: null,
  duration: { minMinutes: 50, defaultMinutes: 60, maxMinutes: 90 },
  pricing: { price: 180, maxDiscountPercentage: 0 },
  categoryId: null,
  tagIds: [],
  modality: { attendsInPerson: true, attendsOnline: false },
  scheduleBuffer: { beforeMinutes: 0, afterMinutes: 0 },
  patientGuidance: { before: null, after: null },
  returnSuggestionDays: null,
};

const unsubscribers: (() => void)[] = [];

describe('createService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    unsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
  });

  it('cria pelo repositório e anuncia o serviço criado', async () => {
    mockCreate.mockResolvedValue({ ok: true, data: { id: 's1', ...INPUT } });
    const created = vi.fn();
    unsubscribers.push(serviceCreated.subscribe(created));

    const result = await createService(INPUT);

    expect(mockCreate).toHaveBeenCalledWith(INPUT);
    expect(result.ok).toBe(true);
    expect(created).toHaveBeenCalledWith({ id: 's1' });
  });

  it('devolve a falha como valor e não anuncia nada', async () => {
    const failure = {
      ok: false,
      error: { status: 409, code: 'Service.DuplicateName', title: 'Nome em uso.' },
    };
    mockCreate.mockResolvedValue(failure);
    const created = vi.fn();
    unsubscribers.push(serviceCreated.subscribe(created));

    const result = await createService(INPUT);

    expect(result).toEqual(failure);
    expect(created).not.toHaveBeenCalled();
  });
});

describe('updateService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    unsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
  });

  it('atualiza pelo repositório com o id e anuncia a atualização, não uma criação', async () => {
    mockUpdate.mockResolvedValue({ ok: true, data: { id: 's1', ...INPUT } });
    const updated = vi.fn();
    const created = vi.fn();
    unsubscribers.push(serviceUpdated.subscribe(updated), serviceCreated.subscribe(created));

    const result = await updateService('s1', INPUT);

    expect(mockUpdate).toHaveBeenCalledWith('s1', INPUT);
    expect(result.ok).toBe(true);
    expect(updated).toHaveBeenCalledWith({ id: 's1' });
    expect(created).not.toHaveBeenCalled();
  });

  it('devolve a falha como valor e não anuncia nada', async () => {
    const failure = {
      ok: false,
      error: { status: 409, code: 'Service.DuplicateName', title: 'Nome em uso.' },
    };
    mockUpdate.mockResolvedValue(failure);
    const updated = vi.fn();
    unsubscribers.push(serviceUpdated.subscribe(updated));

    const result = await updateService('s1', INPUT);

    expect(result).toEqual(failure);
    expect(updated).not.toHaveBeenCalled();
  });
});

describe('deleteService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    unsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
  });

  it('exclui o id pelo repositório e anuncia a exclusão', async () => {
    mockDelete.mockResolvedValue({ ok: true, data: undefined });
    const deleted = vi.fn();
    unsubscribers.push(serviceDeleted.subscribe(deleted));

    const result = await deleteService('s1');

    expect(mockDelete).toHaveBeenCalledWith('s1');
    expect(result).toEqual({ ok: true, data: undefined });
    expect(deleted).toHaveBeenCalledWith({ id: 's1' });
  });

  it('devolve a falha como valor e não anuncia nada', async () => {
    const blocked = {
      ok: false,
      error: { status: 409, code: 'Service.HasAppointments', title: 'Tem agendamentos.' },
    };
    mockDelete.mockResolvedValue(blocked);
    const deleted = vi.fn();
    unsubscribers.push(serviceDeleted.subscribe(deleted));

    const result = await deleteService('s1');

    expect(result).toEqual(blocked);
    expect(deleted).not.toHaveBeenCalled();
  });
});
