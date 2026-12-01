import { PowerIcon, PowerOffIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';
import { defaultActionLabel } from '../active-status-change-copy';
import type { ActiveStatusChangeButtonProps } from '../active-status-change.types';

const DEFAULT_ICONS = { active: PowerOffIcon, inactive: PowerIcon } as const satisfies Record<
  ActiveStatus,
  unknown
>;

function ActiveStatusChangeButton({ change, actions, disabled }: ActiveStatusChangeButtonProps) {
  const { status, subject, onOpen } = change;
  const label = actions?.[status]?.label ?? defaultActionLabel(subject, status);
  const Icon = actions?.[status]?.icon ?? DEFAULT_ICONS[status];

  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onOpen}>
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

export { ActiveStatusChangeButton };
