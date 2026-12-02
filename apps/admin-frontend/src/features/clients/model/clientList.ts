import type { PagedResult } from '@/shared/pagination/paging';
import type { Status } from '@/shared/values/status';

export interface ClientListItem {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  cpf: string | null;
  status: Status;
}

export type ClientList = PagedResult<ClientListItem>;
