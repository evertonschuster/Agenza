import { UserCheckIcon, UserXIcon } from 'lucide-react';
import { ActiveStatusBadge } from '@/shared/ui/active-status-badge';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/widgets/page-header';
import { CLIENT_STATUS_LABELS } from '../../../../model/clientStatus';
import type { ClientFormHeaderProps } from './ClientFormHeader.types';

function ClientFormHeader({ isSaving, statusChange }: ClientFormHeaderProps) {
  if (!statusChange) return <PageHeader />;

  return (
    <PageHeader
      titleAddon={<ActiveStatusBadge status={statusChange.status} labels={CLIENT_STATUS_LABELS} />}
      actions={
        <Button type="button" variant="outline" disabled={isSaving} onClick={statusChange.onOpen}>
          {statusChange.status === 'active' ? (
            <>
              <UserXIcon aria-hidden="true" />
              Desativar pessoa
            </>
          ) : (
            <>
              <UserCheckIcon aria-hidden="true" />
              Reativar pessoa
            </>
          )}
        </Button>
      }
    />
  );
}

export { ClientFormHeader };
