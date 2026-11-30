import type { ComponentProps } from 'react';
import type { FieldValues } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import type { BaseFieldProps, FormFieldOwnedProps, RegisterOwnedProps } from '../fields.types';
import { ControlledField } from './controlled-field';

export type TextFieldProps<T extends FieldValues> = BaseFieldProps<T> &
  Omit<ComponentProps<typeof Input>, RegisterOwnedProps | FormFieldOwnedProps>;

export type TextareaFieldProps<T extends FieldValues> = BaseFieldProps<T> &
  Omit<ComponentProps<typeof Textarea>, RegisterOwnedProps | FormFieldOwnedProps>;

export function TextField<T extends FieldValues>({
  name,
  label,
  hint,
  ...inputProps
}: TextFieldProps<T>) {
  return (
    <ControlledField<T> name={name} label={label} hint={hint}>
      {(field, controlProps) => (
        <Input
          {...controlProps}
          {...inputProps}
          ref={field.ref}
          name={field.name}
          value={typeof field.value === 'string' ? field.value : ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    </ControlledField>
  );
}

export function TextareaField<T extends FieldValues>({
  name,
  label,
  hint,
  ...textareaProps
}: TextareaFieldProps<T>) {
  return (
    <ControlledField<T> name={name} label={label} hint={hint}>
      {(field, controlProps) => (
        <Textarea
          {...controlProps}
          {...textareaProps}
          ref={field.ref}
          name={field.name}
          value={typeof field.value === 'string' ? field.value : ''}
          onChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    </ControlledField>
  );
}
