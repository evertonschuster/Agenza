import { describe, expect, it } from 'vitest';
import { PHONE_MAX_LENGTH, parsePhone, phoneSchema } from './phone';

describe('parsePhone', () => {
  it.each([
    ['11999990000', '11999990000'],
    ['(11) 99999-0000', '(11) 99999-0000'],
    ['+55 (11) 99999-0000', '+55 (11) 99999-0000'],
    ['11 9999-0000', '11 9999-0000'],
    ['+55 11 99999 0000', '+55 11 99999 0000'],
    ['5511999990000', '5511999990000'],
    ['5533334444', '5533334444'],
    ['555533334444', '555533334444'],
    ['+55 (11) 9 1234-5678', '+55 (11) 9 1234-5678'],
  ] as const)('aceita %j e preserva a formatação', (phone, expected) => {
    expect(parsePhone(phone)).toBe(expected);
  });

  it('remove espaços externos antes de aplicar o limite de caracteres', () => {
    const phone = '+55 (11) 9 1234-5678';
    expect(phone).toHaveLength(PHONE_MAX_LENGTH);

    expect(parsePhone(`  ${phone}  `)).toBe(phone);
    expect(parsePhone('  (11) 99999-0000  ')).toBe('(11) 99999-0000');
  });

  it.each([
    '',
    '   ',
    '123',
    '912345678',
    '33334444',
    '1'.repeat(PHONE_MAX_LENGTH),
    '1'.repeat(PHONE_MAX_LENGTH + 1),
    '+55  (11) 9 1234-5678',
    '+1 212 555-1234',
    '+11 99999-0000',
    '11+999990000',
    '++55 11999990000',
    '(11) 99999-0000 ramal 12',
    '11.99999.0000',
    '11/99999',
    'telefone',
    '+-() ',
    '---',
  ])('recusa telefone incompleto, estrangeiro ou malformado: %j', (phone) => {
    expect(parsePhone(phone)).toBeNull();
  });

  it.each(['21', '24', '28', '38', '49', '53', '69', '79', '89', '99'])(
    'aceita o DDD %s',
    (areaCode) => {
      expect(parsePhone(`${areaCode}912345678`)).toBe(`${areaCode}912345678`);
    },
  );

  it.each([
    '00',
    '10',
    '20',
    '23',
    '25',
    '26',
    '29',
    '30',
    '36',
    '39',
    '40',
    '50',
    '52',
    '56',
    '60',
    '70',
    '72',
    '76',
    '78',
    '80',
    '90',
  ])('recusa o DDD inexistente %s', (areaCode) => {
    expect(parsePhone(`${areaCode}912345678`)).toBeNull();
  });
});

describe('phoneSchema', () => {
  it('keeps the phone as typed, without the surrounding spaces', () => {
    expect(phoneSchema.parse('  (11) 99999-0000 ')).toBe('(11) 99999-0000');
  });

  it('treats an empty field as no phone', () => {
    expect(phoneSchema.parse('')).toBeNull();
  });

  it('explains the accepted shape in pt-BR', () => {
    const result = phoneSchema.safeParse('telefone');

    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Informe um telefone brasileiro com DDD, como (11) 91234-5678 ou +55 (11) 91234-5678.',
    ]);
  });
});
