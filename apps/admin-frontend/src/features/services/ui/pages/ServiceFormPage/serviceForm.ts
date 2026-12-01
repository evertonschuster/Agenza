import { z } from 'zod';
import type { TagSummary } from '@/features/tags';
import type { FieldAliases } from '@/shared/form/applyApiProblem';
import { parseDecimal } from '@/shared/values/decimal';
import { parseInteger } from '@/shared/values/integer';
import { parseMoney } from '@/shared/values/money';
import { numberOrNullValue, numberValue } from '@/shared/values/numberValue';
import { optionalText, requiredText } from '@/shared/values/text';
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
  fitsInOneDay,
  isDefaultAtLeastMin,
  isMaxAtLeastDefault,
  type Service,
  type ServiceInput,
} from '../../../model/service';
import { SERVICE_MODALITIES } from '../../../model/serviceModality';
import type { ServiceStatus } from '../../../model/serviceStatus';

const DURATION_RANGE = `de ${SERVICE_DURATION_MIN_MINUTES} a ${SERVICE_DURATION_MAX_MINUTES} minutos`;

const durationField = (subject: string) =>
  numberValue({
    required: `Informe a duração ${subject}.`,
    invalid: `A duração ${subject} deve ser um número inteiro ${DURATION_RANGE}.`,
    parse: (raw) => parseInteger(raw, SERVICE_DURATION_MIN_MINUTES, SERVICE_DURATION_MAX_MINUTES),
  });

const bufferField = (subject: string) =>
  numberValue({
    defaultValue: 0,
    invalid: `${subject} deve ser um número inteiro de 0 a ${SERVICE_BUFFER_MAX_MINUTES} minutos.`,
    parse: (raw) => parseInteger(raw, 0, SERVICE_BUFFER_MAX_MINUTES),
  });

const GUIDANCE_RULES = {
  maxLength: SERVICE_GUIDANCE_MAX_LENGTH,
  tooLong: `As orientações devem ter no máximo ${SERVICE_GUIDANCE_MAX_LENGTH} caracteres.`,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const serviceFormObject = z.object({
  name: requiredText({
    maxLength: SERVICE_NAME_MAX_LENGTH,
    required: 'O nome do serviço é obrigatório.',
    tooLong: `O nome do serviço deve ter no máximo ${SERVICE_NAME_MAX_LENGTH} caracteres.`,
  }),
  description: optionalText({
    maxLength: SERVICE_DESCRIPTION_MAX_LENGTH,
    tooLong: `A descrição deve ter no máximo ${SERVICE_DESCRIPTION_MAX_LENGTH} caracteres.`,
  }),
  categoryId: z
    .string()
    .trim()
    .refine((value) => value === '' || UUID.test(value), 'Informe um ID de categoria válido.')
    .transform((value) => value || null),
  tags: z.array(z.custom<TagSummary>()),
  modality: z
    .array(z.enum(SERVICE_MODALITIES))
    .min(1, 'Escolha se o serviço é presencial, online ou os dois.'),
  minMinutes: durationField('mínima'),
  defaultMinutes: durationField('padrão'),
  maxMinutes: durationField('máxima'),
  bufferBeforeMinutes: bufferField('O preparo'),
  bufferAfterMinutes: bufferField('O intervalo'),
  price: numberValue({
    required: 'Informe o preço do serviço.',
    invalid: 'Informe um preço válido, em reais, com até 2 casas decimais.',
    parse: parseMoney,
  }),
  maxDiscountPercentage: numberValue({
    defaultValue: 0,
    invalid: `O desconto máximo deve ficar entre 0 e ${SERVICE_MAX_DISCOUNT_PERCENTAGE}%, com até 2 casas decimais.`,
    parse: (raw) => parseDecimal(raw, SERVICE_MAX_DISCOUNT_PERCENTAGE),
  }),
  guidanceBefore: optionalText(GUIDANCE_RULES),
  guidanceAfter: optionalText(GUIDANCE_RULES),
  hasReturn: z.boolean(),
  returnSuggestionDays: numberOrNullValue((raw) =>
    parseInteger(raw, SERVICE_RETURN_MIN_DAYS, SERVICE_RETURN_MAX_DAYS),
  ),
});

export const serviceFormSchema = serviceFormObject
  .superRefine((value, ctx) => {
    if (!isDefaultAtLeastMin(value)) {
      ctx.addIssue({
        code: 'custom',
        path: ['defaultMinutes'],
        message: 'A duração padrão não pode ser menor que a mínima.',
      });
    }
    if (!isMaxAtLeastDefault(value)) {
      ctx.addIssue({
        code: 'custom',
        path: ['maxMinutes'],
        message: 'A duração máxima não pode ser menor que a padrão.',
      });
    }
    const buffer = {
      durationMinutes: value.maxMinutes,
      beforeMinutes: value.bufferBeforeMinutes,
      afterMinutes: value.bufferAfterMinutes,
    };
    if (!fitsInOneDay(buffer)) {
      ctx.addIssue({
        code: 'custom',
        path: ['bufferBeforeMinutes'],
        message: `A duração máxima somada ao preparo e ao intervalo não pode passar de ${SERVICE_DURATION_MAX_MINUTES} minutos.`,
      });
    }
  })
  .refine((value) => !value.hasReturn || value.returnSuggestionDays !== null, {
    path: ['returnSuggestionDays'],
    message: `Informe de ${SERVICE_RETURN_MIN_DAYS} a ${SERVICE_RETURN_MAX_DAYS} dias para o retorno.`,
  })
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
    returnSuggestionDays: value.hasReturn ? value.returnSuggestionDays : null,
  }));

export type ServiceFormFieldValues = z.input<typeof serviceFormSchema> & {
  code?: number;
  status?: ServiceStatus;
};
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
    modality: [],
    minMinutes: '',
    defaultMinutes: '',
    maxMinutes: '',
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

const toDecimalText = (value: number) => String(value).replace('.', ',');

export function toServiceFormFieldValues(service: Service): ServiceFormFieldValues {
  const { duration, scheduleBuffer, pricing, modality, patientGuidance } = service;
  const maxDiscount = pricing.maxDiscountPercentage ?? 0;

  return {
    name: service.name,
    description: service.description ?? '',
    categoryId: service.categoryId ?? '',
    tags: service.tags,
    modality: SERVICE_MODALITIES.filter((kind) =>
      kind === 'inPerson' ? modality.attendsInPerson : modality.attendsOnline,
    ),
    minMinutes: String(duration.minMinutes),
    defaultMinutes: String(duration.defaultMinutes),
    maxMinutes: String(duration.maxMinutes),
    bufferBeforeMinutes: String(scheduleBuffer.beforeMinutes ?? 0),
    bufferAfterMinutes: String(scheduleBuffer.afterMinutes ?? 0),
    price: pricing.price.toFixed(2).replace('.', ','),
    maxDiscountPercentage: maxDiscount === 0 ? '' : toDecimalText(maxDiscount),
    guidanceBefore: patientGuidance.before ?? '',
    guidanceAfter: patientGuidance.after ?? '',
    hasReturn: service.returnSuggestionDays !== null,
    returnSuggestionDays:
      service.returnSuggestionDays === null ? '' : String(service.returnSuggestionDays),
    code: service.code,
    status: service.status,
  };
}
