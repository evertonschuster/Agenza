import { PlusIcon } from 'lucide-react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { FieldError } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { PageSection } from '@/widgets/page-section';
import { ADULT_AGE_IN_YEARS } from '@/shared/values/birthDate';
import { CLIENT_FORM_SECTIONS } from '../clientFormSections';
import { MAX_GUARDIANS, needsGuardian } from '../../../../model/client';
import { emptyGuardian, type ClientFormFieldValues } from '../clientForm';
import { ClientGuardianItem } from './ClientGuardianItem';

function ClientGuardiansSection() {
  const { control } = useFormContext<ClientFormFieldValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'guardians' });
  const birthDate = useWatch({ control, name: 'birthDate' });

  const hasGuardians = fields.length > 0;
  const hasReachedGuardianLimit = fields.length >= MAX_GUARDIANS;

  const showGuardianNotice = needsGuardian(birthDate, fields.length);

  return (
    <PageSection
      title={CLIENT_FORM_SECTIONS.guardians.title}
      description={CLIENT_FORM_SECTIONS.guardians.description}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={hasReachedGuardianLimit}
          onClick={() => append(emptyGuardian())}
        >
          <PlusIcon aria-hidden="true" />
          {CLIENT_FORM_SECTIONS.guardians.addLabel}
        </Button>
      }
    >
      {showGuardianNotice && (
        <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm">
          Esta pessoa tem menos de {ADULT_AGE_IN_YEARS} anos. Informe ao menos um responsável.
        </p>
      )}

      {hasGuardians && (
        <div className="divide-y divide-border border-t border-border">
          {fields.map((field, index) => (
            <ClientGuardianItem key={field.id} index={index} onRemove={() => remove(index)} />
          ))}
        </div>
      )}

      <FieldError<ClientFormFieldValues> name="guardians" />
    </PageSection>
  );
}

export { ClientGuardiansSection };
