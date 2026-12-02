import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type { Status } from '@/shared/values/status';
import type { ActiveStatusChangeButtonProps } from './active-status-change.types';

const DEFAULT_ICONS = { active: PowerOffIcon, inactive: PowerIcon } as const satisfies Record<
  Status,
  unknown
>;

function ActiveStatusChangeButton({ change, actions, disabled }: ActiveStatusChangeButtonProps) {
  const { status, subject, onOpen } = change;
  const label =
    actions?.[status]?.label ?? `${status === 'active' ? 'Desativar' : 'Reativar'} ${subject.noun}`;
  const Icon = actions?.[status]?.icon ?? DEFAULT_ICONS[status];

  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onOpen}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export { ActiveStatusChangeButton };
