import { useId, type ComponentProps } from 'react';
import type { FieldValues } from 'react-hook-form';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/shared/ui/input-group';
import type { BaseFieldProps, FormFieldOwnedProps, RegisterOwnedProps } from '../fields.types';
import { ControlledField } from './controlled-field';

export type UnitFieldProps<T extends FieldValues> = BaseFieldProps<T> & {
  prefix?: string | undefined;
  suffix?: string | undefined;
} & Omit<ComponentProps<typeof InputGroupInput>, RegisterOwnedProps | FormFieldOwnedProps>;

export function UnitField<T extends FieldValues>({
  name,
  label,
  hint,
  prefix,
  suffix,
  ...inputProps
}: UnitFieldProps<T>) {
  const unitId = useId();
  const prefixId = `${unitId}-prefix`;
  const suffixId = `${unitId}-suffix`;

  return (
    <ControlledField<T>
      name={name}
      label={label}
      hint={hint}
      describedBy={[...(prefix ? [prefixId] : []), ...(suffix ? [suffixId] : [])]}
    >
      {(field, controlProps) => (
        <InputGroup className="pointer-coarse:h-11">
          {prefix && (
            <InputGroupAddon>
              <InputGroupText id={prefixId}>{prefix}</InputGroupText>
            </InputGroupAddon>
          )}
          <InputGroupInput
            {...controlProps}
            {...inputProps}
            ref={field.ref}
            name={field.name}
            value={typeof field.value === 'string' ? field.value : ''}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
          {suffix && (
            <InputGroupAddon align="inline-end">
              <InputGroupText id={suffixId}>{suffix}</InputGroupText>
            </InputGroupAddon>
          )}
        </InputGroup>
      )}
    </ControlledField>
  );
}
