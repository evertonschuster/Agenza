import type { ComponentProps } from 'react';
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { CheckIcon } from 'lucide-react';

type CheckboxProps = Omit<
  ComponentProps<typeof CheckboxPrimitive.Root>,
  'children' | 'className'
> & {
  label: string;
};

function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
      <CheckboxPrimitive.Root
        {...props}
        className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input bg-transparent outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground aria-invalid:border-destructive dark:bg-input/30"
      >
        <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
          <CheckIcon aria-hidden="true" className="size-3.5" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label}
    </label>
  );
}

export { Checkbox };
export type { CheckboxProps };
