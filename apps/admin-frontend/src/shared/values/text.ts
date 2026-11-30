import { z } from 'zod';

interface TextRules {
  maxLength: number;
  tooLong: string;
}

export function requiredText({ maxLength, tooLong, required }: TextRules & { required: string }) {
  return z.string().trim().min(1, required).max(maxLength, tooLong);
}

export function optionalText({ maxLength, tooLong }: TextRules) {
  return z
    .string()
    .trim()
    .max(maxLength, tooLong)
    .transform((value) => value || null);
}
