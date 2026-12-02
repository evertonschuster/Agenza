import { Badge } from '@/shared/ui/badge';
import type { Status } from '@/shared/values/status';
import type { ActiveStatusBadgeProps } from './active-status-badge.types';

const STATUS_BADGE: Record<Status, { variant: 'success' | 'muted'; label: string }> = {
  active: { variant: 'success', label: 'Ativo(a)' },
  inactive: { variant: 'muted', label: 'Inativo(a)' },
};

function ActiveStatusBadge({ status, className }: Readonly<ActiveStatusBadgeProps>) {
  const { variant, label } = STATUS_BADGE[status];

  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}

export { ActiveStatusBadge };
export type { ActiveStatusBadgeProps };
