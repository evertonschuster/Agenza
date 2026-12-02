import { optionalValue } from './optionalValue';

export const PHONE_MAX_LENGTH = 20;

export function parsePhone(raw: string): string | null {
  const phone = raw.trim();
  if (phone.length > PHONE_MAX_LENGTH || !/^\+?[\d ()-]+$/.test(phone)) return null;

  const digits = phone.replace(/\D/g, '');
  const hasCountryCode = (digits.length === 12 || digits.length === 13) && digits.startsWith('55');
  if (phone.startsWith('+') && !hasCountryCode) return null;

  const nationalNumber = hasCountryCode ? digits.slice(2) : digits;
  if (nationalNumber.length !== 10 && nationalNumber.length !== 11) return null;

  const validAreaCode =
    /^(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])$/;
  return validAreaCode.test(nationalNumber.slice(0, 2)) ? phone : null;
}

export const phoneSchema = optionalValue(
  (raw, fail) =>
    parsePhone(raw) ??
    fail('Informe um telefone brasileiro com DDD, como (11) 91234-5678 ou +55 (11) 91234-5678.'),
);
