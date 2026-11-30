import type { FieldValues } from 'react-hook-form';
import { Checkbox } from '@/shared/ui/checkbox';
import type { BaseFieldProps } from '../fields.types';
import { ControlledField } from './controlled-field';

export interface CheckboxFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  checkboxLabel: string;
}

export function CheckboxField<T extends FieldValues>({
  name,
  label,
  hint,
  checkboxLabel,
}: Readonly<CheckboxFieldProps<T>>) {
  return (
    <ControlledField name={name} label={label} hint={hint} labelHtmlFor={false}>
      {(field, controlProps) => (
        <Checkbox
          ref={field.ref}
          label={checkboxLabel}
          checked={field.value === true}
          onCheckedChange={field.onChange}
          onBlur={field.onBlur}
          aria-invalid={controlProps['aria-invalid']}
          aria-describedby={controlProps['aria-describedby']}
        />
      )}
    </ControlledField>
  );
}
