import type { FocusEventHandler, Ref } from 'react';
import { CheckboxGroup as CheckboxGroupPrimitive } from '@base-ui/react/checkbox-group';
import { Checkbox } from '@/shared/ui/checkbox';

interface CheckboxGroupOption {
  value: string;
  label: string;
}

interface CheckboxGroupProps {
  options: readonly CheckboxGroupOption[];
  value: readonly string[];
  onValueChange: (value: string[]) => void;
  onBlur?: FocusEventHandler<HTMLDivElement> | undefined;
  ref?: Ref<HTMLElement> | undefined;
  'aria-label': string;
  'aria-invalid'?: boolean | undefined;
  'aria-describedby'?: string | undefined;
}

function CheckboxGroup({
  options,
  value,
  onValueChange,
  onBlur,
  ref,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: CheckboxGroupProps) {
  return (
    <CheckboxGroupPrimitive
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      value={[...value]}
      onValueChange={onValueChange}
      onBlur={onBlur}
      className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6"
    >
      {options.map((option, index) => (
        <Checkbox
          key={option.value}
          ref={index === 0 ? ref : undefined}
          value={option.value}
          label={option.label}
          aria-invalid={ariaInvalid}
        />
      ))}
    </CheckboxGroupPrimitive>
  );
}

export { CheckboxGroup };
export type { CheckboxGroupOption, CheckboxGroupProps };
