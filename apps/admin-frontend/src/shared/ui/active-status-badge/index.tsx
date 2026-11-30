import { Badge } from '@/shared/ui/badge';
import type { ActiveStatus, ActiveStatusBadgeProps } from './active-status-badge.types';

const STATUS_BADGE_VARIANT: Record<ActiveStatus, 'success' | 'muted'> = {
  active: 'success',
  inactive: 'muted',
};

function ActiveStatusBadge({ status, labels, className }: Readonly<ActiveStatusBadgeProps>) {
  return (
    <Badge variant={STATUS_BADGE_VARIANT[status]} className={className}>
      {labels[status]}
    </Badge>
  );
}

export { ActiveStatusBadge };
export type { ActiveStatus, ActiveStatusBadgeProps };
