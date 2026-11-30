import { describe, expect, it, vi } from 'vitest';
import type { ServiceInput } from '../model/service';
import { servicesRepository } from './servicesRepository';

const { mockPost } = vi.hoisted(() => ({ mockPost: vi.fn() }));

vi.mock('@/shared/api/servicesApi', () => ({ servicesApi: { post: mockPost } }));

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
