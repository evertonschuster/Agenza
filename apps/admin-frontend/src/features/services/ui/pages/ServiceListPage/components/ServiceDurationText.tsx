import type { ServiceDuration } from '../../../../model/service';

interface ServiceDurationTextProps {
  readonly duration: ServiceDuration;
}

export function ServiceDurationText({ duration }: ServiceDurationTextProps) {
  const { minMinutes, defaultMinutes, maxMinutes } = duration;
  const hasRange = minMinutes !== defaultMinutes || maxMinutes !== defaultMinutes;

  return (
    <span className="whitespace-nowrap">
      {defaultMinutes} min
      {hasRange && (
        <span className="text-muted-foreground">
          {' '}
          ({minMinutes}–{maxMinutes})
        </span>
      )}
    </span>
  );
}
