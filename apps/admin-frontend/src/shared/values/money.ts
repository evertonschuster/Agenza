import { parseDecimal } from './decimal';

export const MONEY_MAX_AMOUNT = 99_999_999.99;

export function parseMoney(raw: string): number | null {
  return parseDecimal(raw, MONEY_MAX_AMOUNT);
}
