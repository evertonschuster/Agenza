import { PencilIcon, Trash2Icon } from 'lucide-react';
import { Link } from 'react-router';
import { TagBadge } from '@/features/tags';
import { formatCurrency } from '@/shared/format/currency';
import { deleteServicePath, editServicePath } from '@/shared/routes/servicePaths';
import { ActionLink } from '@/shared/ui/action-link';
import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { OptionalText } from '@/shared/ui/optional-text';
import { Skeleton } from '@/shared/ui/skeleton';
import type { ListSectionColumn } from '@/widgets/list-section';
import type { Service } from '../../../../model/service';
import { ServiceModalityBadge } from '../../../components/ServiceModalityBadge/ServiceModalityBadge';
import { SERVICE_STATUS_LABELS } from '../../../../model/serviceStatus';
import { ServiceDurationText } from './ServiceDurationText';

export function serviceColumns(): ListSectionColumn<Service>[] {
  return [
    {
      key: 'name',
      header: 'Nome',
      skeleton: <Skeleton className="h-5 w-48" />,
      cell: (service) => (
        <div className="space-y-0.5">
          <Link
            to={editServicePath(service.id)}
            className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {service.name}
          </Link>
          <span className="block text-xs text-muted-foreground">#{service.code}</span>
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
      key: 'modality',
      header: 'Modalidade',
      skeleton: <Skeleton className="h-5 w-20 rounded-full" />,
      cell: (service) => <ServiceModalityBadge modality={service.modality} />,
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
      cell: (service) => (
        <ActiveStatusBadge
          status={service.status}
          labels={SERVICE_STATUS_LABELS}
          className="align-top"
        />
      ),
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'end',
      skeleton: (
        <div className="flex items-center gap-1">
          <Skeleton className="size-7" />
          <Skeleton className="size-7" />
        </div>
      ),
      cell: (service) => (
        <div className="flex items-center gap-1">
          <ActionLink
            to={editServicePath(service.id)}
            icon={PencilIcon}
            variant="ghost"
            size="icon-sm"
            aria-label={`Editar ${service.name}`}
          />
          <ActionLink
            to={deleteServicePath(service.id)}
            icon={Trash2Icon}
            variant="ghost"
            size="icon-sm"
            aria-label={`Excluir ${service.name}`}
          />
        </div>
      ),
    },
  ];
}
