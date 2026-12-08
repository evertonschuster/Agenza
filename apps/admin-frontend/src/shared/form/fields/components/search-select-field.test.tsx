import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, useFormState, useWatch } from 'react-hook-form';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { PagedResult } from '@/shared/pagination/paging';
import { fail, ok } from '@/shared/result';
import type { SearchItemsQuery, SearchSelectCreation } from '@/shared/ui/search-select';
import { SearchSelectField } from './search-select-field';

interface Tag {
  id: string;
  name: string;
}

interface DummyValues {
  tags: string[];
}

const VIP: Tag = { id: 't1', name: 'VIP' };
const RETORNO: Tag = { id: 't2', name: 'Retorno' };

const loadItems = vi.fn((query: SearchItemsQuery) => {
  const items = [VIP, RETORNO].filter((tag) => !query.ids || query.ids.includes(tag.id));
  return Promise.resolve(ok({ items, totalCount: items.length, page: 1, pageSize: 20 }));
});

function ValueProbe() {
  const tags = useWatch<DummyValues, 'tags'>({ name: 'tags' });
  const { touchedFields } = useFormState<DummyValues>();
  return (
    <>
      <output aria-label="valor">{tags.join(',')}</output>
      <output aria-label="tocado">{touchedFields.tags ? 'sim' : 'não'}</output>
    </>
  );
}

const CREATION: SearchSelectCreation<Tag> = {
  actionLabel: 'Nova etiqueta',
  actionLabelFor: (text) => `Criar etiqueta «${text}»`,
  render: (request) => (
    <button type="button" onClick={() => request.complete({ id: 'n1', name: 'Nova' })}>
      Concluir
    </button>
  ),
};

type Loader = (query: SearchItemsQuery) => Promise<ApiResult<PagedResult<Tag>>>;

const neverResolvesIds: Loader = (query) =>
  query.ids ? new Promise(() => undefined) : loadItems(query);

interface HarnessProps {
  load?: Loader;
  maxSelected?: number;
  initial?: string[];
  error?: string;
  creation?: SearchSelectCreation<Tag>;
}

function Harness({ initial = [], error, creation, load = loadItems, maxSelected }: HarnessProps) {
  const methods = useForm<DummyValues>({ defaultValues: { tags: initial } });

  useEffect(() => {
    if (error) methods.setError('tags', { type: 'test', message: error }, { shouldFocus: true });
  }, [error, methods]);

  return (
    <FormProvider {...methods}>
      <SearchSelectField<DummyValues, Tag>
        name="tags"
        label="Etiquetas"
        hint="opcional"
        loadItems={load}
        {...(maxSelected === undefined ? {} : { maxSelected })}
        creation={creation}
      />
      <ValueProbe />
    </FormProvider>
  );
}

interface SingleValues {
  tag: string | null;
}

function SingleHarness({ initial }: { initial: string | null }) {
  const methods = useForm<SingleValues>({ defaultValues: { tag: initial } });
  return (
    <FormProvider {...methods}>
      <SearchSelectField<SingleValues, Tag>
        name="tag"
        label="Etiqueta"
        selection="single"
        loadItems={loadItems}
      />
    </FormProvider>
  );
}

describe('SearchSelectField', () => {
  it('resolves the label of an id that was not chosen on screen by asking for those ids', async () => {
    render(<Harness initial={['t1']} />);

    expect(await screen.findByRole('button', { name: 'Remover VIP' })).toBeInTheDocument();
    expect(loadItems).toHaveBeenCalledWith(
      expect.objectContaining({ ids: ['t1'] }),
      expect.any(AbortSignal),
    );
  });

  it('keeps the resolved ids when another item is chosen', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['t1']} />);
    await screen.findByRole('button', { name: 'Remover VIP' });

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    await user.click(await screen.findByRole('option', { name: 'Retorno' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent('t1,t2');
  });

  it('lets go of an id that no longer exists as soon as the selection changes', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['gone']} />);
    await waitFor(() => expect(loadItems).toHaveBeenCalled());

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    await user.click(await screen.findByRole('option', { name: 'Retorno' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent(/^t2$/);
  });

  it('counts the ids still being resolved toward the limit', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['t1']} load={neverResolvesIds} maxSelected={1} />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));

    expect(await screen.findByRole('option', { name: 'Retorno' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByText('Selecionadas: 1 de 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar seleção' })).toBeEnabled();
  });

  it('does not ask again for the other batches when one of them finishes or fails', async () => {
    const ids = Array.from({ length: 101 }, (_, index) => `x${index}`);
    const load = vi.fn<Loader>((query) =>
      query.ids?.length === 1
        ? Promise.resolve(fail({ status: 500, code: 'Server', title: 'Falhou.' }))
        : loadItems(query),
    );
    render(<Harness initial={ids} load={load} />);

    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('clears the ids still being resolved when the whole selection is cleared', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['t1']} load={neverResolvesIds} />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    await user.click(await screen.findByRole('option', { name: 'Retorno' }));
    expect(screen.getByLabelText('valor')).toHaveTextContent('t1,t2');
    await user.click(screen.getByRole('button', { name: 'Limpar seleção' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent(/^$/);
  });

  it('does not repeat an id that is chosen again while it is still being resolved', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['t1']} load={neverResolvesIds} />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    await user.click(await screen.findByRole('option', { name: 'VIP' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent(/^t1$/);
  });

  it('asks for at most 100 ids per request', async () => {
    const ids = Array.from({ length: 101 }, (_, index) => `x${index}`);
    loadItems.mockClear();
    render(<Harness initial={ids} />);

    await waitFor(() => expect(loadItems).toHaveBeenCalledTimes(2));
    const sizes = loadItems.mock.calls.map(([query]) => query.ids?.length);
    expect(sizes).toEqual([100, 1]);
  });

  it('shows the saved choice of a single field by its id', async () => {
    render(<SingleHarness initial="t1" />);

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('VIP'),
    );
  });

  it('passes the creation through and keeps only the created id in the form value', async () => {
    const user = userEvent.setup();
    render(<Harness creation={CREATION} />);

    await user.click(screen.getByRole('button', { name: 'Nova etiqueta' }));
    await user.click(screen.getByRole('button', { name: 'Concluir' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent('n1');
    expect(screen.getByRole('button', { name: 'Remover Nova' })).toBeInTheDocument();
  });

  it('names the control by its label and describes it by the hint', () => {
    render(<Harness />);

    const control = screen.getByRole('combobox', { name: 'Etiquetas' });
    expect(control).toHaveAccessibleDescription('opcional');
    expect(control).toHaveAttribute('aria-invalid', 'false');
  });

  it('keeps only the ids of the chosen items in the form value', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    const list = await screen.findByRole('listbox');
    await user.click(await within(list).findByRole('option', { name: 'Retorno' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent('t2');
    expect(screen.getByRole('button', { name: 'Remover Retorno' })).toBeInTheDocument();
  });

  it('marks the field touched when the focus leaves it', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    await user.keyboard('{Escape}');
    await user.tab();

    expect(screen.getByLabelText('tocado')).toHaveTextContent('sim');
  });

  it('shows the field error under the control, marks it invalid and focuses it', () => {
    render(<Harness error="Escolha no máximo 20 etiquetas." />);

    const control = screen.getByRole('combobox', { name: 'Etiquetas' });
    expect(screen.getByText('Escolha no máximo 20 etiquetas.')).toBeInTheDocument();
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(control).toHaveFocus();
  });
});
