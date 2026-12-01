import { useFormContext, useWatch } from 'react-hook-form';
import { CheckboxGroupField, UnitField } from '@/shared/form/fields';
import { parseInteger } from '@/shared/values/integer';
import { PageSection } from '@/widgets/page-section';
import {
  SERVICE_BUFFER_MAX_MINUTES,
  SERVICE_DURATION_MAX_MINUTES,
  blockedMinutes,
} from '../../../../model/service';
import { SERVICE_MODALITY_OPTIONS } from '../../../../model/serviceModality';
import type { ServiceFormFieldValues } from '../serviceForm';
import { SERVICE_FORM_SECTIONS } from '../serviceFormSections';

const minutesOrZero = (raw: string) => parseInteger(raw, 0, SERVICE_DURATION_MAX_MINUTES) ?? 0;

function BlockedTimePreview() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const [before, shortest, duration, longest, after] = useWatch({
    control,
    name: [
      'bufferBeforeMinutes',
      'minMinutes',
      'defaultMinutes',
      'maxMinutes',
      'bufferAfterMinutes',
    ],
  });
  const beforeMinutes = minutesOrZero(before);
  const afterMinutes = minutesOrZero(after);
  const durationMinutes = minutesOrZero(duration);
  const shortestMinutes = minutesOrZero(shortest) || durationMinutes;
  const longestMinutes = minutesOrZero(longest) || durationMinutes;
  const least = blockedMinutes({
    durationMinutes: Math.min(shortestMinutes, longestMinutes),
    beforeMinutes,
    afterMinutes,
  });
  const most = blockedMinutes({
    durationMinutes: Math.max(shortestMinutes, longestMinutes),
    beforeMinutes,
    afterMinutes,
  });
  const amount = least === most ? `${least} min` : `de ${least} a ${most} min`;

  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-sm" aria-live="polite">
      Sua agenda fica ocupada por <strong className="tabular-nums">{amount}</strong>{' '}
      <span className="text-muted-foreground">
        ({beforeMinutes} de preparo + atendimento + {afterMinutes} de intervalo)
      </span>
    </p>
  );
}

function ServiceAttendanceSection() {
  return (
    <PageSection
      title={SERVICE_FORM_SECTIONS.attendance.title}
      description={SERVICE_FORM_SECTIONS.attendance.description}
    >
      <div className="space-y-4">
        <CheckboxGroupField<ServiceFormFieldValues>
          name="modality"
          label="Onde é atendido"
          hint="escolha ao menos um"
          options={SERVICE_MODALITY_OPTIONS}
          aria-label="Onde o serviço é atendido"
        />

        <div className="grid gap-4 md:grid-cols-3">
          <UnitField<ServiceFormFieldValues>
            name="minMinutes"
            label="Duração mínima"
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
          />
          <UnitField<ServiceFormFieldValues>
            name="defaultMinutes"
            label="Duração padrão"
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
          />
          <UnitField<ServiceFormFieldValues>
            name="maxMinutes"
            label="Duração máxima"
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <UnitField<ServiceFormFieldValues>
            name="bufferBeforeMinutes"
            label="Preparo antes"
            hint={`opcional · até ${SERVICE_BUFFER_MAX_MINUTES} min`}
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
          />
          <UnitField<ServiceFormFieldValues>
            name="bufferAfterMinutes"
            label="Intervalo depois"
            hint={`opcional · até ${SERVICE_BUFFER_MAX_MINUTES} min`}
            suffix="min"
            inputMode="numeric"
            autoComplete="off"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Preparo e intervalo bloqueiam a agenda do profissional. A pessoa não os vê.
        </p>

        <BlockedTimePreview />
      </div>
    </PageSection>
  );
}

export { ServiceAttendanceSection };
