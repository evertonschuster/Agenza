import { useId, type ComponentProps } from 'react';
import { useFormContext, type FieldValues } from 'react-hook-form';
import { FormField } from '@/shared/ui/form-field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/shared/ui/input-group';
import type { BaseFieldProps, FormFieldOwnedProps, RegisterOwnedProps } from '../fields.types';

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
  const { register, getFieldState, formState } = useFormContext<T>();
  const { error } = getFieldState(name, formState);
  const unitId = useId();
  const prefixId = `${unitId}-prefix`;
  const suffixId = `${unitId}-suffix`;

  return (
    <FormField label={label} hint={hint} error={error?.message}>
      {(controlProps) => (
        <InputGroup className="pointer-coarse:h-11">
          {prefix && (
            <InputGroupAddon>
              <InputGroupText id={prefixId}>{prefix}</InputGroupText>
            </InputGroupAddon>
          )}
          <InputGroupInput
            {...controlProps}
            aria-describedby={describedBy(controlProps['aria-describedby'], [
              prefix && prefixId,
              suffix && suffixId,
            ])}
            {...register(name)}
            {...inputProps}
          />
          {suffix && (
            <InputGroupAddon align="inline-end">
              <InputGroupText id={suffixId}>{suffix}</InputGroupText>
            </InputGroupAddon>
          )}
        </InputGroup>
      )}
    </FormField>
  );
}

function describedBy(existing: string | undefined, unitIds: (string | false | undefined)[]) {
  return [existing, ...unitIds].filter(Boolean).join(' ') || undefined;
}
