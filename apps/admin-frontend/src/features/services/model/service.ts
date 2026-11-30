import type { ServiceStatus } from './serviceStatus';
import type { Tag } from '@/features/tags';

export const SERVICE_NAME_MAX_LENGTH = 80;
export const SERVICE_DESCRIPTION_MAX_LENGTH = 500;
export const SERVICE_GUIDANCE_MAX_LENGTH = 1000;
export const SERVICE_DURATION_MIN_MINUTES = 1;
export const SERVICE_DURATION_MAX_MINUTES = 24 * 60;
export const SERVICE_BUFFER_MAX_MINUTES = 120;
export const SERVICE_MAX_DISCOUNT_PERCENTAGE = 100;
export const SERVICE_RETURN_MIN_DAYS = 1;
export const SERVICE_RETURN_MAX_DAYS = 730;

export interface ServiceDuration {
  minMinutes: number;
  defaultMinutes: number;
  maxMinutes: number;
}

export interface ServiceScheduleBuffer {
  beforeMinutes?: number;
  afterMinutes?: number;
}

export interface ServicePricing {
  price: number;
  maxDiscountPercentage?: number;
}

export interface ServiceModality {
  attendsInPerson: boolean;
  attendsOnline: boolean;
}

export interface ServicePatientGuidance {
  before?: string | null;
  after?: string | null;
}

export interface Service {
  id: string;
  code: number;
  name: string;
  description: string | null;
  duration: ServiceDuration;
  scheduleBuffer: ServiceScheduleBuffer;
  pricing: ServicePricing;
  categoryId: string | null;
  categoryName: string | null;
  tags: Pick<Tag, 'id' | 'name' | 'color'>[];
  status: ServiceStatus;
  modality: ServiceModality;
  patientGuidance: ServicePatientGuidance;
  returnSuggestionDays: number | null;
}

export interface ServiceInput {
  name: string;
  description: string | null;
  duration: ServiceDuration;
  pricing: ServicePricing;
  categoryId: string | null;
  tagIds: string[];
  modality: ServiceModality;
  scheduleBuffer: ServiceScheduleBuffer;
  patientGuidance: ServicePatientGuidance;
  returnSuggestionDays: number | null;
}

interface BlockedMinutesInput {
  durationMinutes: number;
  beforeMinutes: number;
  afterMinutes: number;
}

export function blockedMinutes({
  durationMinutes,
  beforeMinutes,
  afterMinutes,
}: BlockedMinutesInput) {
  return beforeMinutes + durationMinutes + afterMinutes;
}

export function fitsInOneDay(input: BlockedMinutesInput) {
  return blockedMinutes(input) <= SERVICE_DURATION_MAX_MINUTES;
}

type DurationBounds = Pick<ServiceDuration, 'minMinutes' | 'defaultMinutes' | 'maxMinutes'>;

export function isDefaultAtLeastMin({ minMinutes, defaultMinutes }: DurationBounds) {
  return minMinutes <= defaultMinutes;
}

export function isMaxAtLeastDefault({ defaultMinutes, maxMinutes }: DurationBounds) {
  return defaultMinutes <= maxMinutes;
}

export function lowestPrice(price: number, maxDiscountPercentage: number): number {
  const cents = Math.round(price * 100);
  const keptHundredthsOfPercent = 10_000 - Math.round(maxDiscountPercentage * 100);
  return Math.round((cents * keptHundredthsOfPercent) / 10_000) / 100;
}
