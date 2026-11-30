import { describe, expect, it } from 'vitest';
import { parseDecimal } from './decimal';
import { parseInteger } from './integer';
import { numberOrNullValue, numberValue } from './numberValue';

const required = numberValue({
  required: 'Informe a quantidade.',
  invalid: 'A quantidade deve ser um inteiro de 1 a 10.',
  parse: (raw) => parseInteger(raw, 1, 10),
});

const withDefault = numberValue({
  defaultValue: 0,
  invalid: 'O desconto deve ficar entre 0 e 100.',
  parse: (raw) => parseDecimal(raw, 100),
});

function messageOf(schema: typeof required, input: string) {
  return schema.safeParse(input).error?.issues[0]?.message;
}

describe('numberValue', () => {
  it('devolve o número quando o texto é válido, mesmo com espaços nas pontas', () => {
    expect(required.parse(' 7 ')).toBe(7);
  });

  it('pede o valor quando o campo está vazio e é obrigatório', () => {
    expect(messageOf(required, '')).toBe('Informe a quantidade.');
    expect(messageOf(required, '   ')).toBe('Informe a quantidade.');
  });

  it('usa o valor padrão, sem erro, quando o campo está vazio e há padrão', () => {
    expect(withDefault.parse('')).toBe(0);
    expect(withDefault.parse('  ')).toBe(0);
  });

  it('recusa o texto que o parser não aceita, com a mensagem de inválido', () => {
    expect(messageOf(required, 'abc')).toBe('A quantidade deve ser um inteiro de 1 a 10.');
    expect(messageOf(required, '11')).toBe('A quantidade deve ser um inteiro de 1 a 10.');
    expect(messageOf(required, '1,5')).toBe('A quantidade deve ser um inteiro de 1 a 10.');
  });

  it('mantém a mensagem de inválido mesmo quando há valor padrão', () => {
    expect(messageOf(withDefault, '101')).toBe('O desconto deve ficar entre 0 e 100.');
  });

  it('aceita vírgula e ponto quando o parser aceita', () => {
    expect(withDefault.parse('12,5')).toBe(12.5);
    expect(withDefault.parse('12.5')).toBe(12.5);
  });

  it('recusa três casas decimais', () => {
    expect(messageOf(withDefault, '1,555')).toBe('O desconto deve ficar entre 0 e 100.');
  });
});

describe('numberOrNullValue', () => {
  const days = numberOrNullValue((raw) => parseInteger(raw, 1, 730));

  it('devolve o número quando o texto é válido, mesmo com espaços nas pontas', () => {
    expect(days.parse(' 30 ')).toBe(30);
  });

  it('devolve null quando o campo está vazio', () => {
    expect(days.parse('')).toBeNull();
    expect(days.parse('   ')).toBeNull();
  });

  it('devolve null, sem erro, quando o texto não é aceito pelo parser', () => {
    expect(days.safeParse('abc')).toMatchObject({ success: true, data: null });
    expect(days.safeParse('731')).toMatchObject({ success: true, data: null });
  });
});
