import { describe, expect, it } from 'vitest';
import type { Service } from '../../../model/service';
import {
  emptyServiceFormFieldValues,
  serviceFormSchema,
  toServiceFormFieldValues,
  type ServiceFormFieldValues,
} from './serviceForm';

function values(overrides: Partial<ServiceFormFieldValues> = {}): ServiceFormFieldValues {
  return {
    ...emptyServiceFormFieldValues(),
    name: 'Sessão de fisioterapia',
    price: '120',
    modality: ['inPerson'],
    minMinutes: '30',
    defaultMinutes: '45',
    maxMinutes: '60',
    ...overrides,
  };
}

function messageOf(overrides: Partial<ServiceFormFieldValues>, field: string) {
  const result = serviceFormSchema.safeParse(values(overrides));
  if (result.success) return undefined;
  return result.error.issues.find((issue) => issue.path[0] === field)?.message;
}

describe('serviceFormSchema', () => {
  it('converte o formulário preenchido na entrada que a API espera', () => {
    const result = serviceFormSchema.safeParse(
      values({
        description: '  Atendimento individual.  ',
        categoryId: '0197f2a0-0000-7000-8000-0000000000c1',
        tags: [
          { id: 't1', name: 'Popular', color: '#7c5cbf' },
          { id: 't2', name: 'Pacote', color: '#d98a1a' },
        ],
        modality: ['inPerson', 'online'],
        minMinutes: '40',
        defaultMinutes: '50',
        maxMinutes: '60',
        bufferBeforeMinutes: '5',
        bufferAfterMinutes: '10',
        price: '120,50',
        maxDiscountPercentage: '15',
        guidanceBefore: 'Use roupa confortável.',
        guidanceAfter: '  ',
        hasReturn: true,
        returnSuggestionDays: '7',
      }),
    );

    expect(result.data).toEqual({
      name: 'Sessão de fisioterapia',
      description: 'Atendimento individual.',
      duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
      pricing: { price: 120.5, maxDiscountPercentage: 15 },
      categoryId: '0197f2a0-0000-7000-8000-0000000000c1',
      tagIds: ['t1', 't2'],
      modality: { attendsInPerson: true, attendsOnline: true },
      scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
      patientGuidance: { before: 'Use roupa confortável.', after: null },
      returnSuggestionDays: 7,
    });
  });

  it('deixa sem categoria, sem desconto, sem preparo e sem retorno quando nada é informado', () => {
    const result = serviceFormSchema.safeParse(
      values({ bufferBeforeMinutes: '', bufferAfterMinutes: '', maxDiscountPercentage: '' }),
    );

    expect(result.data).toMatchObject({
      description: null,
      categoryId: null,
      tagIds: [],
      pricing: { price: 120, maxDiscountPercentage: 0 },
      scheduleBuffer: { beforeMinutes: 0, afterMinutes: 0 },
      patientGuidance: { before: null, after: null },
      returnSuggestionDays: null,
    });
  });

  it('exige o nome e recusa nome acima de 80 caracteres', () => {
    expect(messageOf({ name: '   ' }, 'name')).toBe('O nome do serviço é obrigatório.');
    expect(messageOf({ name: 'a'.repeat(81) }, 'name')).toBe(
      'O nome do serviço deve ter no máximo 80 caracteres.',
    );
  });

  it('exige o preço e recusa preço com mais de duas casas', () => {
    expect(messageOf({ price: '' }, 'price')).toBe('Informe o preço do serviço.');
    expect(messageOf({ price: '10,005' }, 'price')).toBe(
      'Informe um preço válido, em reais, com até 2 casas decimais.',
    );
  });

  it('aceita o preço com ponto de milhar no padrão brasileiro', () => {
    const result = serviceFormSchema.safeParse(values({ price: '1.500,00' }));

    expect(result.data?.pricing.price).toBe(1500);
  });

  it('recusa desconto máximo acima de 100%', () => {
    expect(messageOf({ maxDiscountPercentage: '100,5' }, 'maxDiscountPercentage')).toBe(
      'O desconto máximo deve ficar entre 0 e 100%, com até 2 casas decimais.',
    );
  });

  it('exige ao menos uma modalidade', () => {
    expect(messageOf({ modality: [] }, 'modality')).toBe(
      'Escolha se o serviço é presencial, online ou os dois.',
    );
  });

  it('aceita a categoria vazia e recusa um ID que não seja UUID', () => {
    expect(messageOf({ categoryId: '' }, 'categoryId')).toBeUndefined();
    expect(messageOf({ categoryId: 'abc' }, 'categoryId')).toBe(
      'Informe um ID de categoria válido.',
    );
  });

  it('pede cada duração e recusa o que não é minuto inteiro entre 1 e 1440', () => {
    expect(messageOf({ minMinutes: '' }, 'minMinutes')).toBe('Informe a duração mínima.');
    expect(messageOf({ defaultMinutes: '0' }, 'defaultMinutes')).toBe(
      'A duração padrão deve ser um número inteiro de 1 a 1440 minutos.',
    );
    expect(messageOf({ maxMinutes: '1441' }, 'maxMinutes')).toBe(
      'A duração máxima deve ser um número inteiro de 1 a 1440 minutos.',
    );
  });

  it('recusa duração padrão fora do intervalo entre a mínima e a máxima', () => {
    expect(
      messageOf({ minMinutes: '50', defaultMinutes: '40', maxMinutes: '60' }, 'defaultMinutes'),
    ).toBe('A duração padrão não pode ser menor que a mínima.');
    expect(
      messageOf({ minMinutes: '30', defaultMinutes: '70', maxMinutes: '60' }, 'maxMinutes'),
    ).toBe('A duração máxima não pode ser menor que a padrão.');
  });

  it('mostra juntos todos os erros entre campos, sem esperar corrigir um por vez', () => {
    const result = serviceFormSchema.safeParse(
      values({
        minMinutes: '50',
        defaultMinutes: '40',
        maxMinutes: '30',
        bufferBeforeMinutes: '120',
        bufferAfterMinutes: '120',
      }),
    );

    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([
      'defaultMinutes',
      'maxMinutes',
    ]);
  });

  it('recusa preparo e intervalo acima de 120 minutos', () => {
    expect(messageOf({ bufferBeforeMinutes: '121' }, 'bufferBeforeMinutes')).toBe(
      'O preparo deve ser um número inteiro de 0 a 120 minutos.',
    );
    expect(messageOf({ bufferAfterMinutes: '121' }, 'bufferAfterMinutes')).toBe(
      'O intervalo deve ser um número inteiro de 0 a 120 minutos.',
    );
  });

  it('recusa quando a duração máxima mais o preparo e o intervalo passam de um dia', () => {
    expect(
      messageOf(
        {
          minMinutes: '1400',
          defaultMinutes: '1400',
          maxMinutes: '1400',
          bufferBeforeMinutes: '30',
          bufferAfterMinutes: '30',
        },
        'bufferBeforeMinutes',
      ),
    ).toBe('A duração máxima somada ao preparo e ao intervalo não pode passar de 1440 minutos.');
  });

  it('exige de 1 a 730 dias quando o retorno está marcado', () => {
    const message = 'Informe de 1 a 730 dias para o retorno.';

    expect(messageOf({ hasReturn: true, returnSuggestionDays: '' }, 'returnSuggestionDays')).toBe(
      message,
    );
    expect(
      messageOf({ hasReturn: true, returnSuggestionDays: '731' }, 'returnSuggestionDays'),
    ).toBe(message);
    expect(messageOf({ hasReturn: true, returnSuggestionDays: '0' }, 'returnSuggestionDays')).toBe(
      message,
    );
  });

  it('ignora os dias digitados quando o retorno está desmarcado', () => {
    const result = serviceFormSchema.safeParse(
      values({ hasReturn: false, returnSuggestionDays: '999' }),
    );

    expect(result.data?.returnSuggestionDays).toBeNull();
  });

  it('recusa orientações acima de 1000 caracteres', () => {
    expect(messageOf({ guidanceBefore: 'a'.repeat(1001) }, 'guidanceBefore')).toBe(
      'As orientações devem ter no máximo 1000 caracteres.',
    );
  });
});

function existing(overrides: Partial<Service> = {}): Service {
  return {
    id: 's1',
    code: 7,
    name: 'Sessão de fisioterapia',
    description: 'Atendimento individual.',
    duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
    scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
    pricing: { price: 120.5, maxDiscountPercentage: 12.5 },
    categoryId: '0197f2a0-0000-7000-8000-0000000000c1',
    categoryName: 'Fisioterapia',
    tags: [{ id: 't1', name: 'Popular', color: '#7c5cbf' }],
    status: 'active',
    modality: { attendsInPerson: true, attendsOnline: true },
    patientGuidance: { before: 'Use roupa confortável.', after: 'Aplique gelo.' },
    returnSuggestionDays: 7,
    ...overrides,
  };
}

describe('toServiceFormFieldValues', () => {
  it('converte o serviço em texto de formulário, com vírgula decimal e duas casas no preço', () => {
    expect(toServiceFormFieldValues(existing())).toEqual({
      name: 'Sessão de fisioterapia',
      description: 'Atendimento individual.',
      categoryId: '0197f2a0-0000-7000-8000-0000000000c1',
      tags: [{ id: 't1', name: 'Popular', color: '#7c5cbf' }],
      modality: ['inPerson', 'online'],
      minMinutes: '40',
      defaultMinutes: '50',
      maxMinutes: '60',
      bufferBeforeMinutes: '5',
      bufferAfterMinutes: '10',
      price: '120,50',
      maxDiscountPercentage: '12,5',
      guidanceBefore: 'Use roupa confortável.',
      guidanceAfter: 'Aplique gelo.',
      hasReturn: true,
      returnSuggestionDays: '7',
      code: 7,
      status: 'active',
    });
  });

  it('deixa vazio o que o serviço não tem: descrição, categoria, desconto, orientações e retorno', () => {
    const values = toServiceFormFieldValues(
      existing({
        description: null,
        categoryId: null,
        categoryName: null,
        pricing: { price: 80 },
        patientGuidance: {},
        returnSuggestionDays: null,
        tags: [],
      }),
    );

    expect(values).toMatchObject({
      description: '',
      categoryId: '',
      price: '80,00',
      maxDiscountPercentage: '',
      guidanceBefore: '',
      guidanceAfter: '',
      hasReturn: false,
      returnSuggestionDays: '',
      tags: [],
    });
  });

  it('trata preparo e intervalo ausentes como zero', () => {
    const values = toServiceFormFieldValues(existing({ scheduleBuffer: {} }));

    expect(values.bufferBeforeMinutes).toBe('0');
    expect(values.bufferAfterMinutes).toBe('0');
  });

  it('marca só a modalidade que o serviço atende', () => {
    const online = existing({ modality: { attendsInPerson: false, attendsOnline: true } });
    const inPerson = existing({ modality: { attendsInPerson: true, attendsOnline: false } });

    expect(toServiceFormFieldValues(online).modality).toEqual(['online']);
    expect(toServiceFormFieldValues(inPerson).modality).toEqual(['inPerson']);
  });

  it('guarda o código do serviço, que o cabeçalho mostra e a pessoa não edita', () => {
    expect(toServiceFormFieldValues(existing({ code: 42 })).code).toBe(42);
  });

  it('guarda a situação do serviço, que o cabeçalho usa para mostrar o selo', () => {
    expect(toServiceFormFieldValues(existing({ status: 'inactive' })).status).toBe('inactive');
  });

  it('volta ao mesmo serviço depois de passar pelo esquema, sem perder nada ao salvar', () => {
    const result = serviceFormSchema.safeParse(toServiceFormFieldValues(existing()));

    expect(result.data).toEqual({
      name: 'Sessão de fisioterapia',
      description: 'Atendimento individual.',
      duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
      pricing: { price: 120.5, maxDiscountPercentage: 12.5 },
      categoryId: '0197f2a0-0000-7000-8000-0000000000c1',
      tagIds: ['t1'],
      modality: { attendsInPerson: true, attendsOnline: true },
      scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
      patientGuidance: { before: 'Use roupa confortável.', after: 'Aplique gelo.' },
      returnSuggestionDays: 7,
    });
  });

  it('volta ao mesmo serviço mesmo sem desconto, sem orientações e sem retorno', () => {
    const result = serviceFormSchema.safeParse(
      toServiceFormFieldValues(
        existing({
          description: null,
          categoryId: null,
          pricing: { price: 1234.5 },
          patientGuidance: {},
          returnSuggestionDays: null,
          tags: [],
        }),
      ),
    );

    expect(result.data).toMatchObject({
      description: null,
      categoryId: null,
      pricing: { price: 1234.5, maxDiscountPercentage: 0 },
      patientGuidance: { before: null, after: null },
      returnSuggestionDays: null,
      tagIds: [],
    });
  });
});
