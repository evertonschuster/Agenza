import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServiceInput } from '../model/service';
import { serviceCreated } from '../model/serviceEvents';
import { createService } from './serviceUseCases';

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock('../api/servicesRepository', () => ({ servicesRepository: { create: mockCreate } }));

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
