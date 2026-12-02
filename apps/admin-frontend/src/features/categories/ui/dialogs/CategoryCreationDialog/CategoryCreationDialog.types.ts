import type { Category } from '../../../model/category';

export interface CategoryCreationDialogProps {
  readonly name: string;
  readonly onCreated: (category: Category) => void;
  readonly onCancel: () => void;
  readonly finalFocus?: (() => HTMLElement | null) | undefined;
}
