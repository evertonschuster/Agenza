import { describe, expect, it } from 'vitest';
import { parseDecimal } from './decimal';

describe('parseDecimal', () => {
  it('aceita vírgula ou ponto como separador, com até duas casas', () => {
    expect(parseDecimal('12,5', 100)).toBe(12.5);
    expect(parseDecimal('12.25', 100)).toBe(12.25);
    expect(parseDecimal('7', 100)).toBe(7);
  });

  it('recusa o que passa do teto, tem três casas ou não é número', () => {
    expect(parseDecimal('100,01', 100)).toBeNull();
    expect(parseDecimal('1,005', 100)).toBeNull();
    expect(parseDecimal('dez', 100)).toBeNull();
    expect(parseDecimal('', 100)).toBeNull();
  });

  it('aceita exatamente o teto', () => {
    expect(parseDecimal('100', 100)).toBe(100);
  });
});
