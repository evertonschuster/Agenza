import { z } from 'zod';

type WhenEmpty = { required: string } | { defaultValue: number };

type NumberValueRules = WhenEmpty & {
  parse: (raw: string) => number | null;
  invalid: string;
};

export function numberValue({ parse, invalid, ...whenEmpty }: NumberValueRules) {
  return z
    .string()
    .trim()
    .transform((raw, ctx): number => {
      if (raw === '') {
        if ('defaultValue' in whenEmpty) return whenEmpty.defaultValue;
        ctx.addIssue({ code: 'custom', message: whenEmpty.required });
        return z.NEVER;
      }

      const value = parse(raw);
      if (value !== null) return value;

      ctx.addIssue({ code: 'custom', message: invalid });
      return z.NEVER;
    });
}

export function numberOrNullValue(parse: (raw: string) => number | null) {
  return z
    .string()
    .trim()
    .transform((raw) => (raw === '' ? null : parse(raw)));
}
