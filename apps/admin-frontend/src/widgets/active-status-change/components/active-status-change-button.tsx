import { Button } from '@/shared/ui/button';
import type { ActiveStatusChangeButtonProps } from '../active-status-change.types';

function ActiveStatusChangeButton({ change, actions, disabled }: ActiveStatusChangeButtonProps) {
  const { label, icon: Icon } = actions[change.status];

  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={change.onOpen}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export { ActiveStatusChangeButton };
