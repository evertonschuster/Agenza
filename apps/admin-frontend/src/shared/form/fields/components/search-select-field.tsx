import type { ControllerRenderProps, FieldValues, Path } from 'react-hook-form';
import {
  SearchSelect,
  useIdSelection,
  type SearchSelectFieldBaseProps,
  type SearchSelectItem,
  type SearchSelectProps,
} from '@/shared/ui/search-select';
import type { BaseFieldProps, FormFieldOwnedProps } from '../fields.types';
import { ControlledField } from './controlled-field';

type SearchSelectOwnedProps =
  'inputRef' | 'onBlur' | 'disabled' | 'aria-label' | FormFieldOwnedProps;

export type SearchSelectFieldProps<T extends FieldValues, I> = BaseFieldProps<T> &
  Omit<SearchSelectFieldBaseProps<I & SearchSelectItem>, SearchSelectOwnedProps>;

type SearchSelectControlProps<T extends FieldValues, I extends SearchSelectItem> = Omit<
  SearchSelectFieldBaseProps<I>,
  SearchSelectOwnedProps
> & { field: ControllerRenderProps<T, Path<T>> };

function SearchSelectControl<T extends FieldValues, I extends SearchSelectItem>(
  props: SearchSelectControlProps<T, I>,
) {
  const { field, ...selectProps } = props;
  const selection = useIdSelection<I>({
    selected: field.value,
    single: selectProps.selection === 'single',
    loadItems: selectProps.loadItems,
    onChange: field.onChange,
    maxSelected: selectProps.maxSelected,
  });
  const controlled = { inputRef: field.ref, onBlur: field.onBlur, disabled: field.disabled };

  return (
    <SearchSelect
      {...(selectProps as SearchSelectProps<I>)}
      {...(selection as object)}
      {...controlled}
    />
  );
}

export function SearchSelectField<T extends FieldValues, I>(props: SearchSelectFieldProps<T, I>) {
  const { name, label, hint, ...selectProps } = props;

  return (
    <ControlledField<T> name={name} label={label} hint={hint}>
      {(field, controlProps) => (
        <SearchSelectControl<T, I & SearchSelectItem>
          {...selectProps}
          {...controlProps}
          field={field}
        />
      )}
    </ControlledField>
  );
}
