import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type { Status } from '@/shared/values/status';
import type { ActiveStatusChangeButtonProps } from './active-status-change.types';

const ICONS = { active: PowerOffIcon, inactive: PowerIcon } as const satisfies Record<
  Status,
  unknown
>;

function ActiveStatusChangeButton({ change, disabled }: ActiveStatusChangeButtonProps) {
  const { status, noun, onOpen } = change;
  const label = `${status === 'active' ? 'Desativar' : 'Reativar'} ${noun}`;
  const Icon = ICONS[status];

  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onOpen}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export { ActiveStatusChangeButton };
