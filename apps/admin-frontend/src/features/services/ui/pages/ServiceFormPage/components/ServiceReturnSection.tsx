import { useFormContext, useWatch } from 'react-hook-form';
import { ControlledField, UnitField } from '@/shared/form/fields';
import { CheckboxGroup } from '@/shared/ui/checkbox-group';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_RETURN_MAX_DAYS, SERVICE_RETURN_MIN_DAYS } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';

const RETURN_OPTIONS = [{ value: 'return', label: 'Sugerir retorno depois do atendimento' }];

function ServiceReturnSection() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const hasReturn = useWatch({ control, name: 'hasReturn' });

  return (
    <PageSection title="Retorno">
      <div className="space-y-4">
        <ControlledField<ServiceFormFieldValues, 'hasReturn'>
          name="hasReturn"
          label="Retorno"
          hint="opcional"
          labelHtmlFor={false}
        >
          {(field, controlProps) => (
            <CheckboxGroup
              ref={field.ref}
              options={RETURN_OPTIONS}
              value={field.value ? ['return'] : []}
              onValueChange={(value) => field.onChange(value.length > 0)}
              onBlur={field.onBlur}
              aria-label="Retorno do serviço"
              aria-invalid={controlProps['aria-invalid']}
              aria-describedby={controlProps['aria-describedby']}
            />
          )}
        </ControlledField>

        {hasReturn ? (
          <UnitField<ServiceFormFieldValues>
            name="returnSuggestionDays"
            label="Sugerir retorno em"
            hint={`de ${SERVICE_RETURN_MIN_DAYS} a ${SERVICE_RETURN_MAX_DAYS} dias`}
            suffix="dias"
            inputMode="numeric"
            autoComplete="off"
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Desligado: o serviço é avulso, sem retorno sugerido.
          </p>
        )}
      </div>
    </PageSection>
  );
}

export { ServiceReturnSection };
