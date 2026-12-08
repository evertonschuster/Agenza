import type { ControllerRenderProps, FieldValues, Path } from 'react-hook-form';
import {
  SearchSelect,
  type SearchSelectFieldBaseProps,
  type SearchSelectItem,
  type SearchSelectProps,
} from '@/shared/ui/search-select';
import type { BaseFieldProps, FormFieldOwnedProps } from '../fields.types';
import { ControlledField } from './controlled-field';
import { useKnownItems } from './use-known-items';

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
  const single = selectProps.selection === 'single';
  const ids: string[] = single ? (field.value ? [field.value] : []) : (field.value ?? []);
  const known = useKnownItems(ids, selectProps.loadItems);
  const items = ids.flatMap((id) => known.items.get(id) ?? []);

  const remember = (next: I | I[] | null) => {
    known.remember(Array.isArray(next) ? next : next ? [next] : []);
  };

  const keepPending = (next: string | string[] | null) => {
    if (single || !Array.isArray(next)) return field.onChange(next);
    field.onChange([...ids.filter(known.pending), ...next]);
  };

  const controlled = {
    value: single ? (items[0] ?? null) : items,
    onValueChange: remember,
    onIdsChange: keepPending,
    inputRef: field.ref,
    onBlur: field.onBlur,
    disabled: field.disabled,
  };

  return <SearchSelect {...(selectProps as SearchSelectProps<I>)} {...(controlled as object)} />;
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
