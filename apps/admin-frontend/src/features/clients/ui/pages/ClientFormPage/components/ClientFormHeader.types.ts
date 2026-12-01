import type { ActiveStatusChange } from '@/widgets/active-status-change';
import type { Client } from '../../../../model/client';

export interface ClientFormHeaderProps {
  isSaving: boolean;
  statusChange: ActiveStatusChange<Client> | undefined;
}
