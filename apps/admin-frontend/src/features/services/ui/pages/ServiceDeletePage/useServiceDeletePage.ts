import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useCloseRoute } from '@/shared/hooks/useCloseRoute';
import { SERVICES_PATH } from '@/shared/routes/servicePaths';
import { toast } from '@/shared/ui/toast';
import { servicesRepository } from '../../../api/servicesRepository';
import { deleteService } from '../../../application/serviceUseCases';
import type { Service } from '../../../model/service';
import type { UseServiceDeletePageResult } from './useServiceDeletePage.types';

export function useServiceDeletePage(): UseServiceDeletePageResult {
  const { id = '' } = useParams();
  const close = useCloseRoute(SERVICES_PATH);
  const [service, setService] = useState<Service>();

  useEffect(() => {
    const controller = new AbortController();

    void servicesRepository.get(id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;

      if (result.ok) {
        setService(result.data);
        return;
      }

      toast.serverError('Não foi possível abrir o serviço', result.error);
      close();
    });

    return () => {
      controller.abort();
    };
  }, [id, close]);

  return {
    service: service?.id === id ? service : undefined,
    onOpenChange: (open) => {
      if (!open) close();
    },
    onConfirm: () => deleteService(id),
  };
}
