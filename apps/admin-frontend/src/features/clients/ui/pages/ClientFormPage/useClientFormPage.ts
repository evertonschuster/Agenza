import { useEffect, useRef, type SubmitEvent } from 'react';
import { useParams } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applyApiProblem } from '@/shared/form/applyApiProblem';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { toast } from '@/shared/ui/toast';
import { useActiveStatusChange, type ActiveStatusSubject } from '@/widgets/active-status-change';
import { clientsRepository } from '../../../api/clientsRepository';
import { createClient, updateClient } from '../../../application/clientUseCases';
import { CLIENTS_PATH } from '@/shared/routes/clientPaths';
import {
  CLIENT_FORM_FIELD_ALIASES,
  clientFormSchema,
  emptyClientFormFieldValues,
  toClientFormFieldValues,
  type ClientFormFieldValues,
  type ClientFormValues,
} from './clientForm';
import { ClientFormStatus, type UseClientFormPageResult } from './useClientFormPage.types';

const CLIENT_SUBJECT: ActiveStatusSubject = {
  noun: 'pessoa',
  nounPlural: 'pessoas',
  gender: 'feminine',
};

export function useClientFormPage(): UseClientFormPageResult {
  const { id } = useParams();
  const backToList = useCloseRoute(CLIENTS_PATH);
  const isMountedRef = useRef(true);
  const isEdit = id !== undefined;

  const methods = useForm<ClientFormFieldValues, unknown, ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: emptyClientFormFieldValues(),
  });
  const status = useWatch({ control: methods.control, name: 'status' });
  const isLoading = isEdit && status === undefined;
  const isSaving = methods.formState.isSubmitting;
  const canSubmit = !isLoading && !isSaving;
  const statusChange = useActiveStatusChange({
    id,
    name: methods.formState.defaultValues?.fullName ?? '',
    subject: CLIENT_SUBJECT,
    status,
    deactivate: clientsRepository.deactivate,
    reactivate: clientsRepository.reactivate,
    onChanged: (changed) => methods.setValue('status', changed.status),
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    void clientsRepository.get(id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;

      if (result.ok) {
        methods.reset(toClientFormFieldValues(result.data));
        return;
      }

      toast.serverError('Não foi possível abrir a pessoa', result.error);
      backToList();
    });

    return () => {
      controller.abort();
    };
  }, [id, methods, backToList]);

  async function onValid(values: ClientFormValues) {
    const result = isEdit ? await updateClient(id, values) : await createClient(values);

    if (result.ok) {
      toast.add({
        title: isEdit ? 'Pessoa atualizada' : 'Pessoa cadastrada',
        description: isEdit
          ? `O cadastro de ${result.data.fullName} foi atualizado.`
          : `O cadastro de ${result.data.fullName} foi criado.`,
        type: 'success',
      });
      if (isMountedRef.current) backToList();
      return;
    }

    applyApiProblem({ problem: result.error, methods, aliases: CLIENT_FORM_FIELD_ALIASES });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit) void methods.handleSubmit(onValid)(event);
  }

  return {
    status: isLoading ? ClientFormStatus.Loading : ClientFormStatus.Ready,
    methods,
    isSaving,
    canSubmit,
    statusChange,
    onSubmit: submit,
    onCancel: backToList,
  };
}
