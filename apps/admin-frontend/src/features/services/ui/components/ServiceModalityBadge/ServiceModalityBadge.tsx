import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { serviceModalityKind, type ServiceModalityKind } from '../../../model/serviceModality';
import type { ServiceModalityBadgeProps } from './ServiceModalityBadge.types';

const LABELS: Record<ServiceModalityKind, string> = {
  inPerson: 'Presencial',
  online: 'Online',
  both: 'Ambos',
};

const COLORS: Record<ServiceModalityKind, string> = {
  inPerson:
    'border-chart-3/30 bg-chart-3/15 text-[color-mix(in_oklab,var(--chart-3)_50%,var(--foreground))] dark:border-transparent dark:bg-chart-3/15 dark:text-[color-mix(in_oklab,var(--chart-3)_75%,var(--foreground))]',
  online:
    'border-chart-2/30 bg-chart-2/15 text-[color-mix(in_oklab,var(--chart-2)_50%,var(--foreground))] dark:border-transparent dark:bg-chart-2/15 dark:text-[color-mix(in_oklab,var(--chart-2)_75%,var(--foreground))]',
  both: 'border-primary/30 bg-primary/15 text-[color-mix(in_oklab,var(--primary)_70%,var(--foreground))] dark:border-transparent dark:bg-primary/20 dark:text-[color-mix(in_oklab,var(--primary)_80%,var(--foreground))]',
};

function ServiceModalityBadge({ modality }: ServiceModalityBadgeProps) {
  const kind = serviceModalityKind(modality);

  return (
    <Badge variant="outline" className={cn(COLORS[kind])}>
      {LABELS[kind]}
      {kind === 'both' && <span className="sr-only"> (presencial e online)</span>}
    </Badge>
  );
}

export { ServiceModalityBadge };
