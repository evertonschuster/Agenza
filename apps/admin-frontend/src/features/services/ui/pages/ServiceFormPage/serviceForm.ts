import { z } from 'zod';
import type { FieldAliases } from '@/shared/form/applyApiProblem';
import { parseDecimal } from '@/shared/values/decimal';
import { parseInteger } from '@/shared/values/integer';
import { parseMoney } from '@/shared/values/money';
import {
  SERVICE_BUFFER_MAX_MINUTES,
  SERVICE_DESCRIPTION_MAX_LENGTH,
  SERVICE_DURATION_MAX_MINUTES,
  SERVICE_DURATION_MIN_MINUTES,
  SERVICE_GUIDANCE_MAX_LENGTH,
  SERVICE_MAX_DISCOUNT_PERCENTAGE,
  SERVICE_NAME_MAX_LENGTH,
  SERVICE_RETURN_MAX_DAYS,
  SERVICE_RETURN_MIN_DAYS,
  blockedMinutes,
  type ServiceInput,
} from '../../../model/service';
import { SERVICE_MODALITIES } from '../../../model/serviceModality';
import type { ServiceTag } from '../../../model/serviceTag';

interface IntegerRules {
  empty: string | number;
  invalid: string;
  min: number;
  max: number;
}

function integerField({ empty, invalid, min, max }: IntegerRules) {
  return z
    .string()
    .trim()
    .transform((raw, ctx): number => {
      if (raw === '' && typeof empty === 'number') return empty;
      const value = raw === '' ? null : parseInteger(raw, min, max);
      if (value !== null) return value;

      ctx.addIssue({ code: 'custom', message: raw === '' ? String(empty) : invalid });
      return z.NEVER;
    });
}

interface DecimalRules {
  empty: string | number;
  invalid: string;
  parse: (raw: string) => number | null;
}

function decimalField({ empty, invalid, parse }: DecimalRules) {
  return z
    .string()
    .trim()
    .transform((raw, ctx): number => {
      if (raw === '' && typeof empty === 'number') return empty;
      const value = raw === '' ? null : parse(raw);
      if (value !== null) return value;

      ctx.addIssue({ code: 'custom', message: raw === '' ? String(empty) : invalid });
      return z.NEVER;
    });
}

const optionalText = (maxLength: number, message: string) =>
  z
    .string()
    .trim()
    .max(maxLength, message)
    .transform((value) => value || null);

const DURATION_RANGE = `de ${SERVICE_DURATION_MIN_MINUTES} a ${SERVICE_DURATION_MAX_MINUTES} minutos`;

const durationField = (subject: string) =>
  integerField({
    empty: `Informe a duração ${subject}.`,
    invalid: `A duração ${subject} deve ser um número inteiro ${DURATION_RANGE}.`,
    min: SERVICE_DURATION_MIN_MINUTES,
    max: SERVICE_DURATION_MAX_MINUTES,
  });

const bufferField = (subject: string) =>
  integerField({
    empty: 0,
    invalid: `${subject} deve ser um número inteiro de 0 a ${SERVICE_BUFFER_MAX_MINUTES} minutos.`,
    min: 0,
    max: SERVICE_BUFFER_MAX_MINUTES,
  });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DURATION_FIELDS = ['minMinutes', 'defaultMinutes', 'maxMinutes'];
const BUFFER_FIELDS = ['bufferBeforeMinutes', 'bufferAfterMinutes'];

interface IssuesPayload {
  issues: readonly { path?: readonly PropertyKey[] | undefined }[];
}

const noIssueOn = (fields: readonly string[]) => (payload: IssuesPayload) =>
  payload.issues.every((issue) => !fields.includes(String(issue.path?.[0])));

const serviceFormObject = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'O nome do serviço é obrigatório.')
    .max(
      SERVICE_NAME_MAX_LENGTH,
      `O nome do serviço deve ter no máximo ${SERVICE_NAME_MAX_LENGTH} caracteres.`,
    ),
  description: optionalText(
    SERVICE_DESCRIPTION_MAX_LENGTH,
    `A descrição deve ter no máximo ${SERVICE_DESCRIPTION_MAX_LENGTH} caracteres.`,
  ),
  categoryId: z
    .string()
    .trim()
    .refine((value) => value === '' || UUID.test(value), 'Informe um ID de categoria válido.')
    .transform((value) => value || null),
  tags: z.array(z.custom<ServiceTag>()),
  modality: z
    .array(z.enum(SERVICE_MODALITIES))
    .min(1, 'Escolha se o serviço é presencial, online ou os dois.'),
  minMinutes: durationField('mínima'),
  defaultMinutes: durationField('padrão'),
  maxMinutes: durationField('máxima'),
  bufferBeforeMinutes: bufferField('O preparo'),
  bufferAfterMinutes: bufferField('O intervalo'),
  price: decimalField({
    empty: 'Informe o preço do serviço.',
    invalid: 'Informe um preço válido, em reais, com até 2 casas decimais.',
    parse: parseMoney,
  }),
  maxDiscountPercentage: decimalField({
    empty: 0,
    invalid: `O desconto máximo deve ficar entre 0 e ${SERVICE_MAX_DISCOUNT_PERCENTAGE}%, com até 2 casas decimais.`,
    parse: (raw) => parseDecimal(raw, SERVICE_MAX_DISCOUNT_PERCENTAGE),
  }),
  guidanceBefore: optionalText(
    SERVICE_GUIDANCE_MAX_LENGTH,
    `As orientações devem ter no máximo ${SERVICE_GUIDANCE_MAX_LENGTH} caracteres.`,
  ),
  guidanceAfter: optionalText(
    SERVICE_GUIDANCE_MAX_LENGTH,
    `As orientações devem ter no máximo ${SERVICE_GUIDANCE_MAX_LENGTH} caracteres.`,
  ),
  hasReturn: z.boolean(),
  returnSuggestionDays: z.string().trim(),
});

export const serviceFormSchema = serviceFormObject
  .refine((value) => value.minMinutes <= value.defaultMinutes, {
    path: ['defaultMinutes'],
    message: 'A duração padrão não pode ser menor que a mínima.',
    when: noIssueOn(DURATION_FIELDS),
  })
  .refine((value) => value.defaultMinutes <= value.maxMinutes, {
    path: ['maxMinutes'],
    message: 'A duração máxima não pode ser menor que a padrão.',
    when: noIssueOn(DURATION_FIELDS),
  })
  .refine(
    (value) =>
      blockedMinutes(value.maxMinutes, value.bufferBeforeMinutes, value.bufferAfterMinutes) <=
      SERVICE_DURATION_MAX_MINUTES,
    {
      path: ['bufferBeforeMinutes'],
      message: `A duração máxima somada ao preparo e ao intervalo não pode passar de ${SERVICE_DURATION_MAX_MINUTES} minutos.`,
      when: noIssueOn([...DURATION_FIELDS, ...BUFFER_FIELDS]),
    },
  )
  .refine(
    (value) =>
      !value.hasReturn ||
      parseInteger(value.returnSuggestionDays, SERVICE_RETURN_MIN_DAYS, SERVICE_RETURN_MAX_DAYS) !==
        null,
    {
      path: ['returnSuggestionDays'],
      message: `Informe de ${SERVICE_RETURN_MIN_DAYS} a ${SERVICE_RETURN_MAX_DAYS} dias para o retorno.`,
    },
  )
  .transform((value): ServiceInput => ({
    name: value.name,
    description: value.description,
    duration: {
      minMinutes: value.minMinutes,
      defaultMinutes: value.defaultMinutes,
      maxMinutes: value.maxMinutes,
    },
    pricing: { price: value.price, maxDiscountPercentage: value.maxDiscountPercentage },
    categoryId: value.categoryId,
    tagIds: value.tags.map((tag) => tag.id),
    modality: {
      attendsInPerson: value.modality.includes('inPerson'),
      attendsOnline: value.modality.includes('online'),
    },
    scheduleBuffer: {
      beforeMinutes: value.bufferBeforeMinutes,
      afterMinutes: value.bufferAfterMinutes,
    },
    patientGuidance: { before: value.guidanceBefore, after: value.guidanceAfter },
    returnSuggestionDays: value.hasReturn
      ? parseInteger(value.returnSuggestionDays, SERVICE_RETURN_MIN_DAYS, SERVICE_RETURN_MAX_DAYS)
      : null,
  }));

export type ServiceFormFieldValues = z.input<typeof serviceFormSchema>;
export type ServiceFormValues = z.output<typeof serviceFormSchema>;

export const SERVICE_FORM_FIELD_ALIASES: FieldAliases<ServiceFormFieldValues> = {
  tagIds: 'tags',
  duration: 'defaultMinutes',
  scheduleBuffer: 'bufferBeforeMinutes',
  pricing: 'price',
  patientGuidance: 'guidanceBefore',
};

export function emptyServiceFormFieldValues(): ServiceFormFieldValues {
  return {
    name: '',
    description: '',
    categoryId: '',
    tags: [],
    modality: ['inPerson'],
    minMinutes: '30',
    defaultMinutes: '45',
    maxMinutes: '60',
    bufferBeforeMinutes: '0',
    bufferAfterMinutes: '0',
    price: '',
    maxDiscountPercentage: '',
    guidanceBefore: '',
    guidanceAfter: '',
    hasReturn: false,
    returnSuggestionDays: '',
  };
}
