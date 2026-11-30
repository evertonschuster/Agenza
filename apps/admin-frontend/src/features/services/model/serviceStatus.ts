export type ServiceStatus = 'active' | 'inactive';

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  active: 'Ativo',
  inactive: 'Inativo',
};
