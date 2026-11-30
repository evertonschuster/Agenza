import { servicesApi } from '@/shared/api/servicesApi';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Service, ServiceInput } from '../model/service';

function create(input: ServiceInput): Promise<ApiResult<Service>> {
  return servicesApi.post('/api/v{version}/services', { body: input });
}

export const servicesRepository = { create };
