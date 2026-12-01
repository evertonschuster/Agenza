export const CATEGORY_NAME_MAX_LENGTH = 60;

export interface Category {
  id: string;
  name: string;
}

export type CategoryInput = Pick<Category, 'name'>;
