import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type {
  ActiveStatusAction,
  ActiveStatusChangeButtonProps,
} from '../active-status-change.types';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';

const DEFAULT_ACTIONS: Record<ActiveStatus, ActiveStatusAction> = {
  active: { label: 'Desativar', icon: PowerOffIcon },
  inactive: { label: 'Reativar', icon: PowerIcon },
};

function ActiveStatusChangeButton({ change, actions, disabled }: ActiveStatusChangeButtonProps) {
  const defaults = DEFAULT_ACTIONS[change.status];
  const label = actions?.[change.status]?.label ?? defaults.label;
  const Icon = actions?.[change.status]?.icon ?? defaults.icon;

  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={change.onOpen}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export { ActiveStatusChangeButton };
