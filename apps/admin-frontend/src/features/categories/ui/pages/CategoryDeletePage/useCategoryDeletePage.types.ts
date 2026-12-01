import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Category } from '../../../model/category';

export interface UseCategoryDeletePageResult {
  category: Category | undefined;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<ApiResult<void>>;
}
