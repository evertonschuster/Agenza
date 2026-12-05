import { servicesApi } from '@/shared/api/servicesApi';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Service, ServiceInput } from '../model/service';
import type { ServiceList } from '../model/serviceList';
import type { ServiceListQuery } from '../model/serviceListFilters';

function list(query: ServiceListQuery, signal?: AbortSignal): Promise<ApiResult<ServiceList>> {
  const { search, status, categoryId, tagId, page, pageSize } = query;
  return servicesApi.get('/api/v{version}/services', {
    query: {
      Page: page,
      PageSize: pageSize,
      Status: status === 'active' ? 'Active' : status === 'inactive' ? 'Inactive' : 'All',
      ...(search ? { Search: search } : {}),
      ...(categoryId ? { CategoryId: categoryId } : {}),
      ...(tagId ? { TagId: tagId } : {}),
    },
    signal,
  });
}

function get(id: string, signal?: AbortSignal): Promise<ApiResult<Service>> {
  return servicesApi.get('/api/v{version}/services/{id}', { path: { id }, signal });
}

function create(input: ServiceInput): Promise<ApiResult<Service>> {
  return servicesApi.post('/api/v{version}/services', { body: input });
}

function update(id: string, input: ServiceInput): Promise<ApiResult<Service>> {
  return servicesApi.put('/api/v{version}/services/{id}', {
    path: { id },
    body: { serviceId: id, ...input },
  });
}

function deactivate(id: string): Promise<ApiResult<Service>> {
  return servicesApi.post('/api/v{version}/services/{id}/deactivate', { path: { id } });
}

function reactivate(id: string): Promise<ApiResult<Service>> {
  return servicesApi.post('/api/v{version}/services/{id}/reactivate', { path: { id } });
}

function deleteService(id: string): Promise<ApiResult<void>> {
  return servicesApi.del('/api/v{version}/services/{id}', { path: { id } });
}

export const servicesRepository = {
  list,
  get,
  create,
  update,
  deactivate,
  reactivate,
  delete: deleteService,
};
