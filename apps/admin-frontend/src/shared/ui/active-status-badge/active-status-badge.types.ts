export type ActiveStatus = 'active' | 'inactive';

export interface ActiveStatusBadgeProps {
  status: ActiveStatus;
  labels: Readonly<Record<ActiveStatus, string>>;
  className?: string | undefined;
}
