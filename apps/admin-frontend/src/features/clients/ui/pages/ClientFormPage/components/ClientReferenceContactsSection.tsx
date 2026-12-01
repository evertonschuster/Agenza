import { PlusIcon } from 'lucide-react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { FieldError } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import { PageSection } from '@/widgets/page-section';
import { MAX_REFERENCE_CONTACTS } from '../../../../model/client';
import { CLIENT_FORM_SECTIONS } from '../clientFormSections';
import { emptyReferenceContact, type ClientFormFieldValues } from '../clientForm';
import { ClientReferenceContactItem } from './ClientReferenceContactItem';

function ClientReferenceContactsSection() {
  const { control } = useFormContext<ClientFormFieldValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'referenceContacts' });

  const hasReferenceContacts = fields.length > 0;
  const hasReachedReferenceContactLimit = fields.length >= MAX_REFERENCE_CONTACTS;

  return (
    <PageSection
      title={CLIENT_FORM_SECTIONS.referenceContacts.title}
      description={CLIENT_FORM_SECTIONS.referenceContacts.description}
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={hasReachedReferenceContactLimit}
          onClick={() => append(emptyReferenceContact())}
        >
          <PlusIcon aria-hidden="true" />
          {CLIENT_FORM_SECTIONS.referenceContacts.addLabel}
        </Button>
      }
    >
      {hasReferenceContacts && (
        <div className="divide-y divide-border border-t border-border">
          {fields.map((field, index) => (
            <ClientReferenceContactItem
              key={field.id}
              index={index}
              onRemove={() => remove(index)}
            />
          ))}
        </div>
      )}

      <FieldError<ClientFormFieldValues> name="referenceContacts" />
    </PageSection>
  );
}

export { ClientReferenceContactsSection };
