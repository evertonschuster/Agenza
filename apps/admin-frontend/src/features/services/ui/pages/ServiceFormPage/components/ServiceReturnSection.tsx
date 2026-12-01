import { useFormContext, useWatch } from 'react-hook-form';
import { CheckboxField, UnitField } from '@/shared/form/fields';
import { PageSection } from '@/widgets/page-section';
import { SERVICE_RETURN_MAX_DAYS, SERVICE_RETURN_MIN_DAYS } from '../../../../model/service';
import type { ServiceFormFieldValues } from '../serviceForm';
import { SERVICE_FORM_SECTIONS } from '../serviceFormSections';

function ServiceReturnSection() {
  const { control } = useFormContext<ServiceFormFieldValues>();
  const hasReturn = useWatch({ control, name: 'hasReturn' });

  return (
    <PageSection title={SERVICE_FORM_SECTIONS.returnVisit.title}>
      <div className="space-y-4">
        <CheckboxField<ServiceFormFieldValues>
          name="hasReturn"
          label="Retorno"
          hint="opcional"
          checkboxLabel="Sugerir retorno depois do atendimento"
        />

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
