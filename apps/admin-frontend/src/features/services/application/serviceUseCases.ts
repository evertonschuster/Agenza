import type { ApiResult } from '@/shared/api/servicesFacade';
import { servicesRepository } from '../api/servicesRepository';
import type { Service, ServiceInput } from '../model/service';
import { serviceCreated, serviceDeleted, serviceUpdated } from '../model/serviceEvents';

export async function createService(input: ServiceInput): Promise<ApiResult<Service>> {
  const result = await servicesRepository.create(input);
  if (result.ok) serviceCreated.publish({ id: result.data.id });
  return result;
}

export async function updateService(id: string, input: ServiceInput): Promise<ApiResult<Service>> {
  const result = await servicesRepository.update(id, input);
  if (result.ok) serviceUpdated.publish({ id: result.data.id });
  return result;
}

export async function deleteService(id: string): Promise<ApiResult<void>> {
  const result = await servicesRepository.delete(id);
  if (result.ok) serviceDeleted.publish({ id });
  return result;
}
