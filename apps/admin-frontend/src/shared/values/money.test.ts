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
    ['1.500,00', 1500],
    ['1.500', 1500],
    ['12.345,6', 12345.6],
    ['1.234.567,89', 1234567.89],
  ])('aceita %j como %d', (raw, expected) => {
    expect(parseMoney(raw)).toBe(expected);
  });

  it.each([
    '',
    'abc',
    '10,005',
    '-5',
    'R$ 10',
    '10,',
    '1.50.0',
    '1.5000',
    '1500.000,00',
    '.500',
    '1.500,',
    '1,500.00',
  ])('recusa %j', (raw) => {
    expect(parseMoney(raw)).toBeNull();
  });

  it('aceita o teto e recusa o que passa dele', () => {
    expect(parseMoney(String(MONEY_MAX_AMOUNT))).toBe(MONEY_MAX_AMOUNT);
    expect(parseMoney('100000000')).toBeNull();
  });
});
