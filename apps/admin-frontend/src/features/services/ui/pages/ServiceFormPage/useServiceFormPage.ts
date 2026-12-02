import { useEffect, useRef, type SubmitEvent } from 'react';
import { useParams } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applyApiProblem } from '@/shared/form/applyApiProblem';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import { SERVICES_PATH } from '@/shared/routes/servicePaths';
import { toast } from '@/shared/ui/toast';
import { useActiveStatusChange } from '@/widgets/active-status-change';
import { servicesRepository } from '../../../api/servicesRepository';
import { createService, updateService } from '../../../application/serviceUseCases';
import {
  SERVICE_FORM_FIELD_ALIASES,
  emptyServiceFormFieldValues,
  serviceFormSchema,
  toServiceFormFieldValues,
  type ServiceFormFieldValues,
  type ServiceFormValues,
} from './serviceForm';
import { ServiceFormStatus, type UseServiceFormPageResult } from './useServiceFormPage.types';

export function useServiceFormPage(): UseServiceFormPageResult {
  const { id } = useParams();
  const backToList = useCloseRoute(SERVICES_PATH);
  const isMountedRef = useRef(true);
  const isEdit = id !== undefined;

  const methods = useForm<ServiceFormFieldValues, unknown, ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: emptyServiceFormFieldValues(),
  });
  const serviceStatus = useWatch({ control: methods.control, name: 'status' });
  const serviceCode = useWatch({ control: methods.control, name: 'code' });
  const isLoading = isEdit && serviceStatus === undefined;
  const isSaving = methods.formState.isSubmitting;
  const canSubmit = !isLoading && !isSaving;
  const leaveGuard = useUnsavedChangesGuard(methods.formState.isDirty);
  const statusChange = useActiveStatusChange({
    id,
    name: methods.formState.defaultValues?.name ?? '',
    noun: 'serviço',
    status: serviceStatus,
    deactivate: servicesRepository.deactivate,
    reactivate: servicesRepository.reactivate,
    onChanged: (changed) => {
      methods.reset(
        { ...methods.formState.defaultValues, status: changed.status },
        { keepValues: true, keepDirty: true, keepErrors: true, keepTouched: true },
      );
      methods.setValue('status', changed.status);
    },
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

    void servicesRepository.get(id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;

      if (result.ok) {
        methods.reset(toServiceFormFieldValues(result.data));
        return;
      }

      toast.serverError('Não foi possível abrir o serviço', result.error);
      backToList();
    });

    return () => {
      controller.abort();
    };
  }, [id, methods, backToList]);

  async function onValid(values: ServiceFormValues) {
    const result = isEdit ? await updateService(id, values) : await createService(values);

    if (result.ok) {
      toast.add({
        title: isEdit ? 'Serviço atualizado' : 'Serviço cadastrado',
        description: isEdit
          ? `O serviço ${result.data.name} foi atualizado.`
          : `O serviço ${result.data.name} foi criado.`,
        type: 'success',
      });
      leaveGuard.allowLeaving();
      if (isMountedRef.current) backToList();
      return;
    }

    applyApiProblem({ problem: result.error, methods, aliases: SERVICE_FORM_FIELD_ALIASES });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit) void methods.handleSubmit(onValid)(event);
  }

  return {
    status: isLoading ? ServiceFormStatus.Loading : ServiceFormStatus.Ready,
    serviceCode,
    statusChange,
    methods,
    isSaving,
    canSubmit,
    onSubmit: submit,
    onCancel: backToList,
    leaveGuard,
  };
}
