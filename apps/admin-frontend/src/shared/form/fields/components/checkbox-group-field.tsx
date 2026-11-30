import type { FieldValues } from 'react-hook-form';
import { CheckboxGroup, type CheckboxGroupProps } from '@/shared/ui/checkbox-group';
import type { BaseFieldProps } from '../fields.types';
import { ControlledField } from './controlled-field';

export interface CheckboxGroupFieldProps<T extends FieldValues>
  extends BaseFieldProps<T>, Pick<CheckboxGroupProps, 'options'> {
  'aria-label'?: string | undefined;
}

export function CheckboxGroupField<T extends FieldValues>({
  name,
  label,
  hint,
  options,
  'aria-label': ariaLabel = label,
}: Readonly<CheckboxGroupFieldProps<T>>) {
  return (
    <ControlledField name={name} label={label} hint={hint} labelHtmlFor={false}>
      {(field, controlProps) => (
        <CheckboxGroup
          ref={field.ref}
          options={options}
          value={field.value}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          aria-label={ariaLabel}
          aria-invalid={controlProps['aria-invalid']}
          aria-describedby={controlProps['aria-describedby']}
        />
      )}
    </ControlledField>
  );
}
