import { optionalValue } from './optionalValue';

export const PHONE_MAX_LENGTH = 20;

export function parsePhone(raw: string): string | null {
  const phone = raw.trim();
  if (phone.length > PHONE_MAX_LENGTH || !/^\+?[\d ()-]+$/.test(phone)) return null;

  const digitCount = phone.replace(/\D/g, '').length;
  return digitCount >= 8 && digitCount <= 15 ? phone : null;
}

export const phoneSchema = optionalValue(
  (raw, fail) =>
    parsePhone(raw) ??
    fail(
      'Informe um telefone com 8 a 15 dígitos, usando apenas espaços, +, parênteses e hífen na formatação.',
    ),
);
