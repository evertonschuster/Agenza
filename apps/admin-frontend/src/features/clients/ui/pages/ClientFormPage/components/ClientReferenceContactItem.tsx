import { useId } from 'react';
import { XIcon } from 'lucide-react';
import { CheckboxGroupField, PhoneField, TextField } from '@/shared/form/fields';
import { Button } from '@/shared/ui/button';
import {
  CONTACT_NAME_MAX_LENGTH,
  CONTACT_RELATIONSHIP_MAX_LENGTH,
} from '../../../../model/clientContact';
import { CONTACT_PURPOSE_OPTIONS } from '../../../../model/contactPurpose';
import type { ClientFormFieldValues } from '../clientForm';

interface ClientReferenceContactItemProps {
  index: number;
  onRemove: () => void;
}

function ClientReferenceContactItem({ index, onRemove }: ClientReferenceContactItemProps) {
  const headingId = useId();
  const position = index + 1;

  return (
    <div role="group" aria-labelledby={headingId} className="space-y-3 py-4 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <h3 id={headingId} className="text-sm font-medium">
          Pessoa de referência {position}
        </h3>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onRemove}
          aria-label={`Remover pessoa de referência ${position}`}
        >
          <XIcon aria-hidden="true" />
          Remover
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TextField<ClientFormFieldValues>
          name={`referenceContacts.${index}.name`}
          label="Nome"
          hint="obrigatório"
          maxLength={CONTACT_NAME_MAX_LENGTH}
          autoComplete="off"
        />
        <TextField<ClientFormFieldValues>
          name={`referenceContacts.${index}.relationship`}
          label="Vínculo"
          hint="obrigatório"
          maxLength={CONTACT_RELATIONSHIP_MAX_LENGTH}
          placeholder="Ex.: tio, vizinha, amigo"
          autoComplete="off"
        />
        <PhoneField<ClientFormFieldValues> name={`referenceContacts.${index}.phone`} />
        <CheckboxGroupField<ClientFormFieldValues>
          name={`referenceContacts.${index}.purposes`}
          label="Finalidades"
          hint="escolha ao menos uma"
          options={CONTACT_PURPOSE_OPTIONS}
          aria-label={`Finalidades da pessoa de referência ${position}`}
        />
      </div>
    </div>
  );
}

export { ClientReferenceContactItem };
