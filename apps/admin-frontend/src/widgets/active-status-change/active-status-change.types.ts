import type { LucideIcon } from 'lucide-react';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';
import type { ConfirmDialogProps } from '@/widgets/confirm-dialog';

interface ConfirmDialogCopy {
  confirmation: ConfirmDialogProps<unknown>['confirmation'];
  success: NonNullable<ConfirmDialogProps<unknown>['success']>;
}

interface ActiveStatusChange<T> {
  name: string;
  status: ActiveStatus;
  isConfirming: boolean;
  onOpen: () => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<ApiResult<T>>;
  onChanged: (changed: T) => void;
}

interface UseActiveStatusChangeOptions<T> {
  id: string | undefined;
  name: string;
  status: ActiveStatus | undefined;
  deactivate: (id: string) => Promise<ApiResult<T>>;
  reactivate: (id: string) => Promise<ApiResult<T>>;
  onChanged: (changed: T) => void;
}

interface ActiveStatusAction {
  label: string;
  icon: LucideIcon;
}

type ActiveStatusActions = Readonly<Record<ActiveStatus, ActiveStatusAction>>;

interface ActiveStatusDialogCopy extends ConfirmDialogCopy {
  blockedTitle: string;
}

type ActiveStatusDialogCopyByStatus = Readonly<
  Record<ActiveStatus, (name: string) => ActiveStatusDialogCopy>
>;

interface ActiveStatusChangeButtonProps {
  change: Pick<ActiveStatusChange<unknown>, 'status' | 'onOpen'>;
  actions: ActiveStatusActions;
  disabled?: boolean;
}

interface ActiveStatusChangeDialogProps<T> {
  change: ActiveStatusChange<T> | undefined;
  copy: ActiveStatusDialogCopyByStatus;
}

export type {
  ActiveStatusAction,
  ActiveStatusActions,
  ActiveStatusChange,
  ActiveStatusChangeButtonProps,
  ActiveStatusChangeDialogProps,
  ActiveStatusDialogCopy,
  ActiveStatusDialogCopyByStatus,
  UseActiveStatusChangeOptions,
};
