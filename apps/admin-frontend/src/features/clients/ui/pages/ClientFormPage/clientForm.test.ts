import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { utcDate } from '@/shared/format/date';
import {
  clientFormSchema,
  emptyGuardian,
  emptyReferenceContact,
  emptyClientFormFieldValues,
  toClientFormFieldValues,
  type ClientFormFieldValues,
} from './clientForm';

const NOON_UTC = new Date('2026-10-02T12:00:00Z');

function values(overrides: Partial<ClientFormFieldValues> = {}): ClientFormFieldValues {
  return { ...emptyClientFormFieldValues(), fullName: 'Maria Souza', ...overrides };
}

function guardian(overrides: Partial<ReturnType<typeof emptyGuardian>> = {}) {
  return { ...emptyGuardian(), name: 'Ana Souza', relationship: 'Mãe', ...overrides };
}

function reference(
  overrides: Partial<ReturnType<typeof emptyReferenceContact>> = {},
): ReturnType<typeof emptyReferenceContact> {
  return {
    ...emptyReferenceContact(),
    name: 'Carlos Lima',
    relationship: 'Tio',
    purposes: ['emergency'],
    ...overrides,
  };
}

function issuesOf(input: ClientFormFieldValues): Record<string, string> {
  const result = clientFormSchema.safeParse(input);
  const firstMessageByPath: Record<string, string> = {};
  if (result.success) return firstMessageByPath;

  for (const issue of result.error.issues) {
    firstMessageByPath[issue.path.join('.')] ??= issue.message;
  }
  return firstMessageByPath;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOON_UTC, toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('clientFormSchema', () => {
  it('accepts a person described only by the full name', () => {
    const result = clientFormSchema.safeParse(values());

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      fullName: 'Maria Souza',
      birthDate: null,
      phone: null,
      email: null,
      cpf: null,
      administrativeNotes: null,
      guardians: [],
      referenceContacts: [],
      tagIds: [],
    });
  });

  it('trims and normalizes every field to the shape the backend takes', () => {
    const result = clientFormSchema.safeParse(
      values({
        fullName: '  Maria Souza  ',
        birthDate: utcDate(1990, 5, 20),
        phone: '  (11) 99999-0000 ',
        email: '  Maria.Souza@Example.COM ',
        cpf: '52998224725',
        administrativeNotes: '  Prefere contato pela manhã.  ',
        guardians: [guardian({ name: ' Ana Souza ', phone: ' 11 98888-0000', cpf: '12345678909' })],
        referenceContacts: [reference({ purposes: ['emergency', 'dailyCommunication'] })],
        tags: [{ id: 't1', name: 'VIP', color: '#8b5cf6' }],
      }),
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      fullName: 'Maria Souza',
      birthDate: utcDate(1990, 5, 20),
      phone: '(11) 99999-0000',
      email: 'maria.souza@example.com',
      cpf: '52998224725',
      administrativeNotes: 'Prefere contato pela manhã.',
      guardians: [
        { name: 'Ana Souza', relationship: 'Mãe', phone: '11 98888-0000', cpf: '12345678909' },
      ],
      referenceContacts: [
        {
          name: 'Carlos Lima',
          relationship: 'Tio',
          phone: null,
          purposes: ['emergency', 'dailyCommunication'],
        },
      ],
      tagIds: ['t1'],
    });
  });

  it('turns blank optional fields into null', () => {
    const result = clientFormSchema.safeParse(
      values({ phone: '   ', email: '  ', cpf: ' ', administrativeNotes: '   ' }),
    );

    expect(result.data).toMatchObject({
      birthDate: null,
      phone: null,
      email: null,
      cpf: null,
      administrativeNotes: null,
    });
  });

  describe('full name', () => {
    it('is required', () => {
      expect(issuesOf(values({ fullName: '   ' }))['fullName']).toBe(
        'O nome completo é obrigatório.',
      );
    });

    it('needs at least two characters after trimming', () => {
      expect(issuesOf(values({ fullName: ' A ' }))['fullName']).toBe(
        'O nome completo deve ter pelo menos 2 caracteres.',
      );
    });

    it('allows up to 150 characters after trimming', () => {
      expect(issuesOf(values({ fullName: ` ${'a'.repeat(150)} ` }))).toEqual({});
      expect(issuesOf(values({ fullName: 'a'.repeat(151) }))['fullName']).toBe(
        'O nome completo deve ter no máximo 150 caracteres.',
      );
    });
  });

  describe('birth date', () => {
    it.each([
      [utcDate(2026, 10, 2), 'A data de nascimento deve estar no passado.'],
      [utcDate(2026, 10, 3), 'A data de nascimento deve estar no passado.'],
      [utcDate(2030, 1, 1), 'A data de nascimento deve estar no passado.'],
      [utcDate(1905, 10, 2), 'A data de nascimento não pode indicar idade superior a 120 anos.'],
    ] as const)('rejects %s', (birthDate, message) => {
      expect(issuesOf(values({ birthDate, guardians: [guardian()] }))['birthDate']).toBe(message);
    });

    it('accepts a date in the past within 120 years', () => {
      expect(
        issuesOf(values({ birthDate: utcDate(2026, 10, 1), guardians: [guardian()] })),
      ).toEqual({});
      expect(issuesOf(values({ birthDate: utcDate(1906, 10, 2) }))).toEqual({});
    });
  });

  describe('guardian required for minors', () => {
    it('does not ask anything when there is no birth date', () => {
      expect(issuesOf(values({ birthDate: null, guardians: [] }))).toEqual({});
    });

    it('requires a guardian when the birth date indicates a minor', () => {
      expect(
        issuesOf(values({ birthDate: utcDate(2015, 3, 10), guardians: [] }))['guardians'],
      ).toBe('Informe ao menos um responsável para pessoas menores de 18 anos.');
    });

    it('is satisfied by a guardian', () => {
      expect(
        issuesOf(values({ birthDate: utcDate(2015, 3, 10), guardians: [guardian()] })),
      ).toEqual({});
    });

    it('is not required for adults, including on the eighteenth birthday', () => {
      expect(issuesOf(values({ birthDate: utcDate(1990, 5, 20), guardians: [] }))).toEqual({});
      expect(issuesOf(values({ birthDate: utcDate(2008, 10, 2), guardians: [] }))).toEqual({});
    });

    it('still requires one the day before the eighteenth birthday', () => {
      expect(
        issuesOf(values({ birthDate: utcDate(2008, 10, 3), guardians: [] }))['guardians'],
      ).toBeDefined();
    });

    it('does not require one when the birth date itself is invalid', () => {
      expect(
        issuesOf(values({ birthDate: utcDate(2030, 1, 1), guardians: [] }))['guardians'],
      ).toBeUndefined();
    });

    it('reports the missing guardian together with errors on other fields', () => {
      const issues = issuesOf(
        values({
          fullName: '',
          email: 'invalido',
          birthDate: utcDate(2015, 3, 10),
          guardians: [],
          referenceContacts: [reference({ purposes: [] })],
        }),
      );

      expect(issues['fullName']).toBe('O nome completo é obrigatório.');
      expect(issues['email']).toBe('Informe um e-mail válido.');
      expect(issues['referenceContacts.0.purposes']).toBeDefined();
      expect(issues['guardians']).toBe(
        'Informe ao menos um responsável para pessoas menores de 18 anos.',
      );
    });

    it('still counts a guardian whose own fields are invalid', () => {
      const issues = issuesOf(
        values({ birthDate: utcDate(2015, 3, 10), guardians: [guardian({ name: '' })] }),
      );

      expect(issues['guardians.0.name']).toBe('O nome do responsável é obrigatório.');
      expect(issues['guardians']).toBeUndefined();
    });

    it('counts the UTC day until the last minute, before the next day starts', () => {
      vi.setSystemTime(new Date('2026-10-02T23:59:00Z'));

      expect(
        issuesOf(values({ birthDate: utcDate(2008, 10, 3), guardians: [] }))['guardians'],
      ).toBeDefined();
    });
  });

  describe('contact details', () => {
    it('aceita telefone local ou internacional nos três campos de contato', () => {
      const result = clientFormSchema.safeParse(
        values({
          phone: '3333-4444',
          guardians: [guardian({ phone: '+1 212 555-1234' })],
          referenceContacts: [reference({ phone: '912345678' })],
        }),
      );

      expect(result.success).toBe(true);
      expect(result.data).toMatchObject({
        phone: '3333-4444',
        guardians: [{ phone: '+1 212 555-1234' }],
        referenceContacts: [{ phone: '912345678' }],
      });
    });

    it('recusa telefone incompleto nos campos da pessoa e dos contatos vinculados', () => {
      const issues = issuesOf(
        values({
          phone: '123',
          guardians: [guardian({ phone: '123' })],
          referenceContacts: [reference({ phone: '123' })],
        }),
      );

      for (const path of ['phone', 'guardians.0.phone', 'referenceContacts.0.phone']) {
        expect(issues[path]).toBe(
          'Informe um telefone com 8 a 15 dígitos, usando apenas espaços, +, parênteses e hífen na formatação.',
        );
      }
    });

    it('rejects an invalid phone', () => {
      expect(issuesOf(values({ phone: 'telefone' }))['phone']).toContain(
        'Informe um telefone com 8 a 15 dígitos',
      );
      expect(issuesOf(values({ phone: '1'.repeat(21) }))['phone']).toContain(
        'Informe um telefone com 8 a 15 dígitos',
      );
    });

    it('rejects an invalid e-mail', () => {
      expect(issuesOf(values({ email: 'maria@example' }))['email']).toBe(
        'Informe um e-mail válido.',
      );
    });

    it('rejects an e-mail longer than 254 characters', () => {
      expect(issuesOf(values({ email: `${'a'.repeat(250)}@example.com` }))['email']).toBe(
        'O e-mail deve ter no máximo 254 caracteres.',
      );
    });

    it('rejects an invalid CPF', () => {
      expect(issuesOf(values({ cpf: '52998224724' }))['cpf']).toBe('Informe um CPF válido.');
    });

    it('limits the administrative notes to 500 characters', () => {
      expect(issuesOf(values({ administrativeNotes: 'n'.repeat(500) }))).toEqual({});
      expect(
        issuesOf(values({ administrativeNotes: 'n'.repeat(501) }))['administrativeNotes'],
      ).toBe('As observações administrativas devem ter no máximo 500 caracteres.');
    });
  });

  describe('linked contacts', () => {
    it('reports guardian problems on the guardian field', () => {
      const issues = issuesOf(
        values({
          guardians: [
            guardian(),
            guardian({ name: '', relationship: '', phone: 'tel', cpf: '123' }),
          ],
        }),
      );

      expect(issues['guardians.1.name']).toBe('O nome do responsável é obrigatório.');
      expect(issues['guardians.1.relationship']).toBe('O vínculo do responsável é obrigatório.');
      expect(issues['guardians.1.phone']).toContain('Informe um telefone com 8 a 15 dígitos');
      expect(issues['guardians.1.cpf']).toBe('Informe um CPF válido.');
      expect(Object.keys(issues).some((path) => path.startsWith('guardians.0'))).toBe(false);
    });

    it('requires at least one purpose on a reference contact', () => {
      const issues = issuesOf(values({ referenceContacts: [reference({ purposes: [] })] }));

      expect(issues['referenceContacts.0.purposes']).toBe(
        'Informe ao menos uma finalidade para a pessoa de referência.',
      );
    });

    it('reports reference contact problems on the contact field', () => {
      const issues = issuesOf(
        values({ referenceContacts: [reference({ name: ' ', relationship: ' ', phone: 'tel' })] }),
      );

      expect(issues['referenceContacts.0.name']).toBe(
        'O nome da pessoa de referência é obrigatório.',
      );
      expect(issues['referenceContacts.0.relationship']).toBe(
        'O vínculo da pessoa de referência é obrigatório.',
      );
      expect(issues['referenceContacts.0.phone']).toContain(
        'Informe um telefone com 8 a 15 dígitos',
      );
    });

    it('limits how many contacts can be added', () => {
      const issues = issuesOf(
        values({
          guardians: Array.from({ length: 11 }, () => guardian()),
          referenceContacts: Array.from({ length: 11 }, () => reference()),
        }),
      );

      expect(issues['guardians']).toBe('Informe no máximo 10 responsáveis.');
      expect(issues['referenceContacts']).toBe('Informe no máximo 10 pessoas de referência.');
    });
  });

  describe('tags', () => {
    const tag = (index: number) => ({
      id: `t${index}`,
      name: `Etiqueta ${index}`,
      color: '#0d9488',
    });

    it('sends the ids of the chosen tags, in the order they were chosen', () => {
      const parsed = clientFormSchema.parse(values({ tags: [tag(2), tag(1)] }));

      expect(parsed.tagIds).toEqual(['t2', 't1']);
      expect(parsed).not.toHaveProperty('tags');
    });

    it('accepts up to 20 tags and refuses the 21st', () => {
      expect(issuesOf(values({ tags: Array.from({ length: 20 }, (_, i) => tag(i)) }))).toEqual({});
      expect(issuesOf(values({ tags: Array.from({ length: 21 }, (_, i) => tag(i)) }))).toEqual({
        tags: 'Escolha no máximo 20 etiquetas.',
      });
    });
  });
});

describe('emptyClientFormFieldValues', () => {
  it('holds every field, empty, so nothing is asked up front and a backend error on any of them finds its input', () => {
    expect(emptyClientFormFieldValues()).toEqual({
      fullName: '',
      birthDate: null,
      phone: '',
      email: '',
      cpf: '',
      administrativeNotes: '',
      guardians: [],
      referenceContacts: [],
      tags: [],
    });
  });
});

describe('toClientFormFieldValues', () => {
  it('fills the form with the person as loaded: birth date and CPFs as is, missing values empty', () => {
    expect(
      toClientFormFieldValues({
        id: 'c1',
        fullName: 'Maria Souza',
        birthDate: utcDate(2015, 3, 10),
        phone: '(11) 91234-5678',
        email: null,
        cpf: '52998224725',
        administrativeNotes: null,
        status: 'active',
        guardians: [
          { id: 'g1', name: 'Ana Souza', relationship: 'Mãe', phone: null, cpf: '11144477735' },
        ],
        referenceContacts: [
          {
            id: 'r1',
            name: 'Carlos Lima',
            relationship: 'Tio',
            phone: '11 3333-4444',
            purposes: ['emergency', 'dailyCommunication'],
          },
        ],
        tags: [{ id: 't1', name: 'VIP', color: '#8b5cf6' }],
      }),
    ).toEqual({
      fullName: 'Maria Souza',
      birthDate: utcDate(2015, 3, 10),
      phone: '(11) 91234-5678',
      email: '',
      cpf: '52998224725',
      administrativeNotes: '',
      status: 'active',
      guardians: [{ name: 'Ana Souza', relationship: 'Mãe', phone: '', cpf: '11144477735' }],
      referenceContacts: [
        {
          name: 'Carlos Lima',
          relationship: 'Tio',
          phone: '11 3333-4444',
          purposes: ['emergency', 'dailyCommunication'],
        },
      ],
      tags: [{ id: 't1', name: 'VIP', color: '#8b5cf6' }],
    });
  });

  it('leaves the birth date and the CPFs empty when the person has none', () => {
    const values = toClientFormFieldValues({
      id: 'c1',
      fullName: 'Maria Souza',
      birthDate: null,
      phone: null,
      email: 'maria@example.com',
      cpf: null,
      administrativeNotes: 'Prefere WhatsApp.',
      status: 'inactive',
      guardians: [{ id: 'g1', name: 'Ana Souza', relationship: 'Mãe', phone: null, cpf: null }],
      referenceContacts: [],
      tags: [],
    });

    expect(values).toMatchObject({
      birthDate: null,
      cpf: '',
      email: 'maria@example.com',
      administrativeNotes: 'Prefere WhatsApp.',
    });
    expect(values.guardians[0]?.cpf).toBe('');
  });

  it('round-trips through the schema to the same person, so saving unchanged sends what was loaded', () => {
    vi.useFakeTimers({ now: NOON_UTC, toFake: ['Date'] });
    const parsed = clientFormSchema.parse(
      toClientFormFieldValues({
        id: 'c1',
        fullName: 'Maria Souza',
        birthDate: utcDate(1990, 12, 31),
        phone: null,
        email: null,
        cpf: '52998224725',
        administrativeNotes: null,
        status: 'active',
        guardians: [],
        referenceContacts: [],
        tags: [{ id: 't1', name: 'VIP', color: '#8b5cf6' }],
      }),
    );
    vi.useRealTimers();

    expect(parsed.birthDate).toEqual(utcDate(1990, 12, 31));
    expect(parsed.cpf).toBe('52998224725');
    expect(parsed.tagIds).toEqual(['t1']);
  });
});
