import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Status } from '@/shared/values/status';

interface ActiveStatusChange<T> {
  name: string;
  noun: string;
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
  noun: string;
  status: Status | undefined;
  deactivate: (id: string) => Promise<ApiResult<T>>;
  reactivate: (id: string) => Promise<ApiResult<T>>;
  onChanged: (changed: T) => void;
}

interface ActiveStatusChangeButtonProps {
  change: Pick<ActiveStatusChange<unknown>, 'status' | 'noun' | 'onOpen'>;
  disabled?: boolean;
}

interface ActiveStatusChangeDialogProps<T> {
  change: ActiveStatusChange<T> | undefined;
}

export type {
  ActiveStatusChange,
  ActiveStatusChangeButtonProps,
  ActiveStatusChangeDialogProps,
  UseActiveStatusChangeOptions,
};
