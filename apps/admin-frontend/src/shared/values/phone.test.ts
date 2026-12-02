import { describe, expect, it } from 'vitest';
import { PHONE_MAX_LENGTH, parsePhone, phoneSchema } from './phone';

const INVALID_MESSAGE =
  'Informe um telefone com 8 a 15 dígitos, usando apenas espaços, +, parênteses e hífen na formatação.';

describe('parsePhone', () => {
  it.each([
    '33334444',
    '912345678',
    '11999990000',
    '(11) 99999-0000',
    '+55 (11) 99999-0000',
    '+1 212 555-1234',
    '+44 20 7946 0958',
    '+351 912 345 678',
    '00912345678',
    '23912345678',
    '123456789012345',
    '+12 (345) 6789012345',
  ])('aceita %j sem exigir DDD ou país e preserva a formatação', (phone) => {
    expect(parsePhone(phone)).toBe(phone);
  });

  it('remove espaços externos antes de aplicar o limite de caracteres', () => {
    const phone = '+12 (345) 6789012345';
    expect(phone).toHaveLength(PHONE_MAX_LENGTH);
    expect(parsePhone(`  ${phone}  `)).toBe(phone);
  });

  it.each([
    '',
    '   ',
    '123',
    '1234567',
    '1234567890123456',
    '+12  (345) 6789012345',
    '11+999990000',
    '++55 11999990000',
    '(11) 99999-0000 ramal 12',
    '11.99999.0000',
    '11/99999',
    'telefone',
    '+-() ',
    '---',
  ])('recusa telefone fora dos limites ou com caracteres inválidos: %j', (phone) => {
    expect(parsePhone(phone)).toBeNull();
  });
});

describe('phoneSchema', () => {
  it('preserva o telefone digitado e remove espaços externos', () => {
    expect(phoneSchema.parse('  (11) 99999-0000 ')).toBe('(11) 99999-0000');
  });

  it('aceita campo vazio como ausência de telefone', () => {
    expect(phoneSchema.parse('')).toBeNull();
  });

  it('explica o formato aceito em pt-BR', () => {
    const result = phoneSchema.safeParse('telefone');
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([INVALID_MESSAGE]);
  });
});
