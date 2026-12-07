import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm, useFormState, useWatch } from 'react-hook-form';
import { ok } from '@/shared/result';
import type { SearchSelectCreation } from '@/shared/ui/search-select';
import { SearchSelectField } from './search-select-field';

interface Tag {
  id: string;
  name: string;
}

interface DummyValues {
  tags: Tag[];
}

const VIP: Tag = { id: 't1', name: 'VIP' };
const RETORNO: Tag = { id: 't2', name: 'Retorno' };

const loadItems = vi.fn(() =>
  Promise.resolve(ok({ items: [VIP, RETORNO], totalCount: 2, page: 1, pageSize: 20 })),
);

const loadItem = vi.fn((id: string) => Promise.resolve(ok(id === VIP.id ? VIP : RETORNO)));

function IdHarness() {
  const methods = useForm<{ tagId: string }>({ defaultValues: { tagId: VIP.id } });
  const tagId = useWatch({ control: methods.control, name: 'tagId' });
  return (
    <FormProvider {...methods}>
      <SearchSelectField<{ tagId: string }, Tag>
        name="tagId"
        label="Etiqueta"
        selection="single"
        loadItems={loadItems}
        loadItem={loadItem}
      />
      <output aria-label="ID no formulário">{tagId || 'nenhum'}</output>
      <output aria-label="alterado">{methods.formState.isDirty ? 'sim' : 'não'}</output>
      <button type="button" onClick={() => methods.reset()}>
        Restaurar
      </button>
    </FormProvider>
  );
}

function ValueProbe() {
  const tags = useWatch<DummyValues, 'tags'>({ name: 'tags' });
  const { touchedFields } = useFormState<DummyValues>();
  return (
    <>
      <output aria-label="valor">{tags.map((tag) => tag.id).join(',')}</output>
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

interface HarnessProps {
  initial?: Tag[];
  error?: string;
  creation?: SearchSelectCreation<Tag>;
}

function Harness({ initial = [], error, creation }: HarnessProps) {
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
        loadItems={loadItems}
        creation={creation}
      />
      <ValueProbe />
    </FormProvider>
  );
}

describe('SearchSelectField', () => {
  it('resolve o nome sem alterar o ID do formulário e mantém seleção, limpeza e reset por ID', async () => {
    const user = userEvent.setup();
    render(<IdHarness />);
    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('VIP'));
    expect(screen.getByLabelText('ID no formulário')).toHaveTextContent(VIP.id);
    expect(screen.getByLabelText('alterado')).toHaveTextContent('não');

    await user.click(screen.getByLabelText('Etiqueta'));
    await user.click(await screen.findByRole('option', { name: 'Retorno' }));
    expect(screen.getByLabelText('ID no formulário')).toHaveTextContent(RETORNO.id);
    expect(screen.getByLabelText('alterado')).toHaveTextContent('sim');

    await user.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(screen.getByLabelText('ID no formulário')).toHaveTextContent('nenhum');
    await user.click(screen.getByRole('button', { name: 'Restaurar' }));
    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('VIP'));
    expect(screen.getByLabelText('ID no formulário')).toHaveTextContent(VIP.id);
    expect(screen.getByLabelText('alterado')).toHaveTextContent('não');
  });

  it('passes the creation through and keeps the created item in the form value', async () => {
    const user = userEvent.setup();
    render(<Harness initial={[VIP]} creation={CREATION} />);

    await user.click(screen.getByRole('button', { name: 'Nova etiqueta' }));
    await user.click(screen.getByRole('button', { name: 'Concluir' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent('t1,n1');
  });

  it('names the control by its label, describes it by the hint and shows the current value', () => {
    render(<Harness initial={[VIP]} />);

    const control = screen.getByRole('combobox', { name: 'Etiquetas' });
    expect(control).toHaveAccessibleDescription('opcional');
    expect(control).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByRole('button', { name: 'Remover VIP' })).toBeInTheDocument();
  });

  it('keeps the chosen items in the form value', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('combobox', { name: 'Etiquetas' }));
    const list = await screen.findByRole('listbox');
    await user.click(await within(list).findByRole('option', { name: 'Retorno' }));

    expect(screen.getByLabelText('valor')).toHaveTextContent('t2');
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
