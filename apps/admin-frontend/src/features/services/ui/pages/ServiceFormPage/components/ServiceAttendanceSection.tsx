import { useFormContext, useWatch } from 'react-hook-form';
import { ControlledField, UnitField } from '@/shared/form/fields';
import { CheckboxGroup } from '@/shared/ui/checkbox-group';
import { parseInteger } from '@/shared/values/integer';
import { PageSection } from '@/widgets/page-section';
import {
  SERVICE_BUFFER_MAX_MINUTES,
  SERVICE_DURATION_MAX_MINUTES,
  blockedMinutes,
} from '../../../../model/service';
import { SERVICE_MODALITY_OPTIONS } from '../../../../model/serviceModality';
import type { ServiceFormFieldValues } from '../serviceForm';

const minutesOrZero = (raw: string) => parseInteger(raw, 0, SERVICE_DURATION_MAX_MINUTES) ?? 0;

function BlockedTimePreview() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const [before, duration, after] = useWatch({
    control,
    name: ['bufferBeforeMinutes', 'defaultMinutes', 'bufferAfterMinutes'],
  });
  const beforeMinutes = minutesOrZero(before);
  const durationMinutes = minutesOrZero(duration);
  const afterMinutes = minutesOrZero(after);
  const total = blockedMinutes(durationMinutes, beforeMinutes, afterMinutes);

  return (
    <p className="rounded-lg bg-secondary px-3 py-2 text-sm" aria-live="polite">
      Sua agenda fica ocupada por <strong className="tabular-nums">{total} min</strong>{' '}
      <span className="text-muted-foreground">
        ({beforeMinutes} de preparo + {durationMinutes} de atendimento + {afterMinutes} de
        intervalo)
      </span>
    </p>
  );
}

function ServiceAttendanceSection() {
  return (
    <PageSection
      title="Atendimento"
      description="O que a pessoa vê ao agendar, e o tempo que fica reservado na sua agenda."
    >
      <div className="space-y-4">
        <ControlledField<ServiceFormFieldValues, 'modality'>
          name="modality"
          label="Onde é atendido"
          hint="escolha ao menos um"
          labelHtmlFor={false}
        >
          {(field, controlProps) => (
            <CheckboxGroup
              ref={field.ref}
              options={SERVICE_MODALITY_OPTIONS}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              aria-label="Onde o serviço é atendido"
              aria-invalid={controlProps['aria-invalid']}
              aria-describedby={controlProps['aria-describedby']}
            />
          )}
        </ControlledField>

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
