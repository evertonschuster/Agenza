import type { ServiceModality } from './service';

export const SERVICE_MODALITIES = ['inPerson', 'online'] as const;

export type ServiceModalityKey = (typeof SERVICE_MODALITIES)[number];

export const SERVICE_MODALITY_OPTIONS: readonly { value: ServiceModalityKey; label: string }[] = [
  { value: 'inPerson', label: 'Presencial' },
  { value: 'online', label: 'Online' },
];

export function serviceModalityLabel({ attendsInPerson, attendsOnline }: ServiceModality): string {
  if (attendsInPerson && attendsOnline) return 'Presencial e online';
  return attendsOnline ? 'Online' : 'Presencial';
}
