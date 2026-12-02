import type { LucideIcon } from 'lucide-react';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Status } from '@/shared/values/status';

interface ActiveStatusSubject {
  noun: string;
  nounPlural: string;
  gender: 'masculine' | 'feminine';
}

interface ActiveStatusChange<T> {
  name: string;
  subject: ActiveStatusSubject;
  status: Status;
  isConfirming: boolean;
  onOpen: () => void;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<ApiResult<T>>;
  onChanged: (changed: T) => void;
}

interface UseActiveStatusChangeOptions<T> {
  id: string | undefined;
  name: string;
  subject: ActiveStatusSubject;
  status: Status | undefined;
  deactivate: (id: string) => Promise<ApiResult<T>>;
  reactivate: (id: string) => Promise<ApiResult<T>>;
  onChanged: (changed: T) => void;
}

interface ActiveStatusAction {
  label: string;
  icon: LucideIcon;
}

type ActiveStatusActions = Partial<Record<Status, Partial<ActiveStatusAction>>>;

interface ActiveStatusDialogCopy {
  title: string;
  description: string;
  icon: LucideIcon;
  confirmLabel: string;
  blockedTitle: string;
  successTitle: string;
  successDescription: string;
}

type ActiveStatusDialogOverrides = Partial<
  Record<Status, (name: string) => Partial<ActiveStatusDialogCopy>>
>;

interface ActiveStatusChangeButtonProps {
  change: Pick<ActiveStatusChange<unknown>, 'status' | 'subject' | 'onOpen'>;
  actions?: ActiveStatusActions;
  disabled?: boolean;
}

interface ActiveStatusChangeDialogProps<T> {
  change: ActiveStatusChange<T> | undefined;
  overrides?: ActiveStatusDialogOverrides;
}

export type {
  ActiveStatusAction,
  ActiveStatusActions,
  ActiveStatusChange,
  ActiveStatusChangeButtonProps,
  ActiveStatusChangeDialogProps,
  ActiveStatusDialogCopy,
  ActiveStatusDialogOverrides,
  ActiveStatusSubject,
  UseActiveStatusChangeOptions,
};
