import { describe, expect, it } from 'vitest';
import { parseInteger } from './integer';

describe('parseInteger', () => {
  it('aceita números inteiros dentro da faixa, com os limites incluídos', () => {
    expect(parseInteger('1', 1, 730)).toBe(1);
    expect(parseInteger(' 730 ', 1, 730)).toBe(730);
    expect(parseInteger('0', 0, 120)).toBe(0);
  });

  it('recusa fora da faixa, com decimais, sinal ou texto', () => {
    expect(parseInteger('0', 1, 730)).toBeNull();
    expect(parseInteger('731', 1, 730)).toBeNull();
    expect(parseInteger('1,5', 1, 730)).toBeNull();
    expect(parseInteger('-3', 0, 120)).toBeNull();
    expect(parseInteger('', 0, 120)).toBeNull();
    expect(parseInteger('dez', 0, 120)).toBeNull();
  });
});
