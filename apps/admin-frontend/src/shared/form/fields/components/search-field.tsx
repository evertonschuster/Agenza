import type { ComponentProps } from 'react';
import { SearchIcon } from 'lucide-react';
import { Controller, useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { cn } from '@/shared/lib/utils';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/ui/input-group';
import type { FieldLabelPlacement, FormFieldOwnedProps, RegisterOwnedProps } from '../fields.types';
import { ControlledField } from './controlled-field';

export type SearchFieldProps<T extends FieldValues> = {
  name: Path<T>;
  label: string;
  className?: string | undefined;
} & Omit<
  ComponentProps<typeof InputGroupInput>,
  RegisterOwnedProps | FormFieldOwnedProps | 'aria-label' | 'className' | 'type'
> &
  FieldLabelPlacement;

export function SearchField<T extends FieldValues>({
  name,
  label,
  className,
  labelPlacement,
  hint,
  ...inputProps
}: SearchFieldProps<T>) {
  if (labelPlacement === 'inline') {
    return <InlineSearchField<T> name={name} label={label} className={className} {...inputProps} />;
  }

  return (
    <ControlledField<T> name={name} label={label} hint={hint}>
      {(field, controlProps) => (
        <InputGroup className={cn('pointer-coarse:h-11', className)}>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            {...controlProps}
            {...inputProps}
            ref={field.ref}
            name={field.name}
            value={typeof field.value === 'string' ? field.value : ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        </InputGroup>
      )}
    </ControlledField>
  );
}

type InlineSearchFieldProps<T extends FieldValues> = Omit<
  SearchFieldProps<T>,
  'labelPlacement' | 'hint'
>;

function InlineSearchField<T extends FieldValues>({
  name,
  label,
  className,
  ...inputProps
}: InlineSearchFieldProps<T>) {
  const { control } = useFormContext<T>();

  return (
    <Controller<T>
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <InputGroup className={cn('pointer-coarse:h-11', className)}>
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            {...inputProps}
            ref={field.ref}
            name={field.name}
            value={typeof field.value === 'string' ? field.value : ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
            aria-label={label}
            aria-invalid={!!fieldState.error}
          />
        </InputGroup>
      )}
    />
  );
}
