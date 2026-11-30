import type { ServiceModality } from './service';

export const SERVICE_MODALITIES = ['inPerson', 'online'] as const;

export type ServiceModalityKey = (typeof SERVICE_MODALITIES)[number];

export const SERVICE_MODALITY_OPTIONS: readonly { value: ServiceModalityKey; label: string }[] = [
  { value: 'inPerson', label: 'Presencial' },
  { value: 'online', label: 'Online' },
];

export type ServiceModalityKind = ServiceModalityKey | 'both';

export function serviceModalityKind(modality: ServiceModality): ServiceModalityKind {
  const { attendsInPerson, attendsOnline } = modality;
  if (attendsInPerson && attendsOnline) return 'both';
  return attendsOnline ? 'online' : 'inPerson';
}
