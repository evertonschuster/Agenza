import { Plus } from 'lucide-react';
import { NEW_SERVICE_PATH } from '@/shared/routes/servicePaths';
import { ActionLink } from '@/shared/ui/action-link';
import { PageHeader } from '@/widgets/page-header';

export function Services() {
  return (
    <PageHeader
      description="A lista dos seus serviços, com categorias e etiquetas, vai aparecer aqui."
      actions={
        <ActionLink to={NEW_SERVICE_PATH} icon={Plus}>
          Novo serviço
        </ActionLink>
      }
    />
  );
}
