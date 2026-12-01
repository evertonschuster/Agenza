import type { SubmitEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { ActiveStatusChange } from '@/widgets/active-status-change';
import type { Client } from '../../../model/client';
import type { ClientFormFieldValues, ClientFormValues } from './clientForm';

export const ClientFormStatus = {
  Loading: 'loading',
  Ready: 'ready',
} as const;

export type ClientFormStatus = (typeof ClientFormStatus)[keyof typeof ClientFormStatus];

export interface UseClientFormPageResult {
  status: ClientFormStatus;
  methods: UseFormReturn<ClientFormFieldValues, unknown, ClientFormValues>;
  isSaving: boolean;
  canSubmit: boolean;
  statusChange: ActiveStatusChange<Client> | undefined;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}
