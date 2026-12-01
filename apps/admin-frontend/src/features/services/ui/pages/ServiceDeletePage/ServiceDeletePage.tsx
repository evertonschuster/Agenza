import { ConfirmDialog } from '@/widgets/confirm-dialog';
import { useServiceDeletePage } from './useServiceDeletePage';

export function ServiceDeletePage() {
  const { service, onOpenChange, onConfirm } = useServiceDeletePage();

  return (
    <ConfirmDialog
      loading={!service}
      onOpenChange={onOpenChange}
      onConfirm={onConfirm}
      confirmation={{
        title: 'Excluir serviço?',
        description: service && (
          <>
            <span className="block">Tem certeza que deseja excluir {service.name}?</span>
            <span className="block">Essa ação não pode ser desfeita.</span>
          </>
        ),
      }}
      success={{
        title: 'Serviço excluído',
        description: service && `O serviço ${service.name} foi excluído.`,
      }}
    />
  );
}
