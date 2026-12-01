import type { LucideIcon } from 'lucide-react';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';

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

type ActiveStatusActions = Partial<Record<ActiveStatus, Partial<ActiveStatusAction>>>;

interface ActiveStatusDialogCopy {
  title: string;
  description: string;
  success: { title: string; description: string };
  icon?: LucideIcon;
  confirmLabel?: string;
  blockedTitle?: string;
}

type ActiveStatusDialogCopyByStatus = Readonly<
  Record<ActiveStatus, (name: string) => ActiveStatusDialogCopy>
>;

interface ActiveStatusChangeButtonProps {
  change: Pick<ActiveStatusChange<unknown>, 'status' | 'onOpen'>;
  actions?: ActiveStatusActions;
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
