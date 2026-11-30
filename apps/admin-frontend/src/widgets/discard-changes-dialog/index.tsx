import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';

interface DiscardChangesDialogProps {
  open: boolean;
  onStay: () => void;
  onDiscard: () => void;
}

function DiscardChangesDialog({ open, onStay, onDiscard }: DiscardChangesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onStay()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Descartar alterações?</DialogTitle>
          <DialogDescription>
            O que você preencheu ainda não foi salvo e será perdido se você sair agora.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onStay}>
            Continuar editando
          </Button>
          <Button variant="destructive" onClick={onDiscard}>
            Descartar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { DiscardChangesDialog };
export type { DiscardChangesDialogProps };
