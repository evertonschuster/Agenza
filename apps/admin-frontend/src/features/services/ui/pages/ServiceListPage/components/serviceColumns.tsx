import { TagBadge } from '@/features/tags';
import { formatCurrency } from '@/shared/format/currency';
import { OptionalText } from '@/shared/ui/optional-text';
import { Skeleton } from '@/shared/ui/skeleton';
import type { ListSectionColumn } from '@/widgets/list-section';
import type { Service } from '../../../../model/service';
import { serviceModalityLabel } from '../../../../model/serviceModality';
import { ServiceStatusBadge } from '../../../components/ServiceStatusBadge/ServiceStatusBadge';
import { ServiceDurationText } from './ServiceDurationText';

export function serviceColumns(): ListSectionColumn<Service>[] {
  return [
    {
      key: 'name',
      header: 'Nome',
      skeleton: <Skeleton className="h-5 w-48" />,
      cell: (service) => (
        <div className="space-y-0.5">
          <span className="font-medium">{service.name}</span>
          <span className="block text-xs text-muted-foreground">
            #{service.code} · {serviceModalityLabel(service.modality)}
          </span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Categoria',
      skeleton: <Skeleton className="h-5 w-28" />,
      cell: (service) => (
        <OptionalText value={service.categoryName} className="whitespace-nowrap" />
      ),
    },
    {
      key: 'tags',
      header: 'Etiquetas',
      skeleton: <Skeleton className="h-5 w-32" />,
      cell: (service) =>
        service.tags.length === 0 ? (
          <OptionalText value={null} />
        ) : (
          <div className="flex flex-wrap gap-1">
            {service.tags.map((tag) => (
              <TagBadge key={tag.id} tag={tag} />
            ))}
          </div>
        ),
    },
    {
      key: 'duration',
      header: 'Duração',
      skeleton: <Skeleton className="h-5 w-24" />,
      cell: (service) => <ServiceDurationText duration={service.duration} />,
    },
    {
      key: 'price',
      header: 'Preço',
      align: 'end',
      skeleton: <Skeleton className="h-5 w-20" />,
      cell: (service) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatCurrency(service.pricing.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Situação',
      skeleton: <Skeleton className="h-5 w-14 rounded-full" />,
      cell: (service) => <ServiceStatusBadge status={service.status} className="align-top" />,
    },
  ];
}
