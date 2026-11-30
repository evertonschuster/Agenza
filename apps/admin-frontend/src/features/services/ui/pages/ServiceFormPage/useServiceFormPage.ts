import { useEffect, useRef, type SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { applyApiProblem } from '@/shared/form/applyApiProblem';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { useUnsavedChangesGuard } from '@/shared/hooks/useUnsavedChangesGuard';
import { SERVICES_PATH } from '@/shared/routes/servicePaths';
import { toast } from '@/shared/ui/toast';
import { createService } from '../../../application/serviceUseCases';
import {
  SERVICE_FORM_FIELD_ALIASES,
  emptyServiceFormFieldValues,
  serviceFormSchema,
  type ServiceFormFieldValues,
  type ServiceFormValues,
} from './serviceForm';
import type { UseServiceFormPageResult } from './useServiceFormPage.types';

export function useServiceFormPage(): UseServiceFormPageResult {
  const backToList = useCloseRoute(SERVICES_PATH);
  const isMountedRef = useRef(true);

  const methods = useForm<ServiceFormFieldValues, unknown, ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: emptyServiceFormFieldValues(),
  });
  const isSaving = methods.formState.isSubmitting;
  const canSubmit = !isSaving;
  const leaveGuard = useUnsavedChangesGuard(methods.formState.isDirty);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  async function onValid(values: ServiceFormValues) {
    const result = await createService(values);

    if (result.ok) {
      toast.add({
        title: 'Serviço cadastrado',
        description: `O serviço ${result.data.name} foi criado.`,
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

  return { methods, isSaving, canSubmit, onSubmit: submit, onCancel: backToList, leaveGuard };
}
