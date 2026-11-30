import { parseDecimal } from './decimal';

export const MONEY_MAX_AMOUNT = 99_999_999.99;

const GROUPED_THOUSANDS = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/;

export function parseMoney(raw: string): number | null {
  const text = raw.trim();
  return parseDecimal(
    GROUPED_THOUSANDS.test(text) ? text.replaceAll('.', '') : text,
    MONEY_MAX_AMOUNT,
  );
}
