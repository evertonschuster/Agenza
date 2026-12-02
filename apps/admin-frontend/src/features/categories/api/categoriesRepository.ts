import { servicesApi } from '@/shared/api/servicesApi';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Category, CategoryInput } from '../model/category';
import type { CategoryList } from '../model/categoryList';
import type { CategoryListQuery } from '../model/categoryListFilters';

function list(query: CategoryListQuery, signal?: AbortSignal): Promise<ApiResult<CategoryList>> {
  const { search, page, pageSize } = query;
  return servicesApi.get('/api/v{version}/categories', {
    query: { Page: page, PageSize: pageSize, ...(search ? { Search: search } : {}) },
    signal,
  });
}

function get(id: string, signal?: AbortSignal): Promise<ApiResult<Category>> {
  return servicesApi.get('/api/v{version}/categories/{id}', { path: { id }, signal });
}

function create(input: CategoryInput): Promise<ApiResult<Category>> {
  return servicesApi.post('/api/v{version}/categories', { body: input });
}

function update(id: string, input: CategoryInput): Promise<ApiResult<Category>> {
  return servicesApi.put('/api/v{version}/categories/{id}', {
    path: { id },
    body: { categoryId: id, ...input },
  });
}

function deleteCategory(id: string): Promise<ApiResult<void>> {
  return servicesApi.del('/api/v{version}/categories/{id}', { path: { id } });
}

export const categoriesRepository = { list, get, create, update, delete: deleteCategory };
