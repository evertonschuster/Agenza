import { describe, expect, it } from 'vitest';
import { MONEY_MAX_AMOUNT, parseMoney } from './money';

describe('parseMoney', () => {
  it.each([
    ['150', 150],
    ['150,5', 150.5],
    ['150,50', 150.5],
    ['150.50', 150.5],
    ['0', 0],
    ['  80,00  ', 80],
  ])('aceita %j como %d', (raw, expected) => {
    expect(parseMoney(raw)).toBe(expected);
  });

  it.each(['', 'abc', '10,005', '-5', '1.500,00', 'R$ 10', '10,'])('recusa %j', (raw) => {
    expect(parseMoney(raw)).toBeNull();
  });

  it('aceita o teto e recusa o que passa dele', () => {
    expect(parseMoney(String(MONEY_MAX_AMOUNT))).toBe(MONEY_MAX_AMOUNT);
    expect(parseMoney('100000000')).toBeNull();
  });
});
