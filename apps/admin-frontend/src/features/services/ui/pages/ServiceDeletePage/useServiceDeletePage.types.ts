import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Service } from '../../../model/service';

export interface UseServiceDeletePageResult {
  service: Service | undefined;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<ApiResult<void>>;
}
