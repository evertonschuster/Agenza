export const SERVICES_PATH = '/servicos';
export const NEW_SERVICE_PATH = `${SERVICES_PATH}/novo`;

export function editServicePath(id: string): string {
  return `${SERVICES_PATH}/${id}/editar`;
}

export function deleteServicePath(id: string): string {
  return `${SERVICES_PATH}/${id}/excluir`;
}
