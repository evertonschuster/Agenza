import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { PagedResult } from '@/shared/pagination/paging';
import { ok } from '@/shared/result';
import { SearchSelect, type SearchItemsQuery } from '.';

interface Category {
  id: string;
  name: string;
}

type Answer = ApiResult<PagedResult<Category>>;

const FISIO: Category = { id: 'c1', name: 'Fisioterapia' };
const MASSO: Category = { id: 'c2', name: 'Massoterapia' };

const loadItems = vi.fn<(query: SearchItemsQuery, signal: AbortSignal) => Promise<Answer>>(() =>
  Promise.resolve(ok({ items: [FISIO, MASSO], totalCount: 2, page: 1, pageSize: 20 })),
);

function Harness({ initial = null }: { initial?: Category | null }) {
  const [value, setValue] = useState<Category | null>(initial);
  return (
    <>
      <SearchSelect<Category>
        aria-label="Categoria"
        selection="single"
        loadItems={loadItems}
        value={value}
        onValueChange={setValue}
      />
      <output aria-label="escolhida">{value?.name ?? 'nenhuma'}</output>
    </>
  );
}

describe('SearchSelect de seleção única', () => {
  it('escolher outra opção troca a escolha atual', async () => {
    const user = userEvent.setup();
    render(<Harness initial={FISIO} />);

    await user.click(screen.getByLabelText('Categoria'));
    await user.click(await screen.findByRole('option', { name: 'Massoterapia' }));

    expect(screen.getByLabelText('escolhida')).toHaveTextContent('Massoterapia');
    expect(screen.getByLabelText('Categoria')).toHaveValue('Massoterapia');
    expect(screen.queryByRole('button', { name: /^Remover / })).not.toBeInTheDocument();
  });

  it('não anuncia seleção múltipla às tecnologias assistivas', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByLabelText('Categoria'));

    expect(await screen.findByRole('listbox')).not.toHaveAttribute('aria-multiselectable', 'true');
  });

  it('remover a escolha deixa o campo sem valor', async () => {
    const user = userEvent.setup();
    render(<Harness initial={FISIO} />);

    await user.clear(screen.getByLabelText('Categoria'));

    expect(screen.getByLabelText('escolhida')).toHaveTextContent('nenhuma');
  });

  it('externaliza o id da escolha junto com o objeto, e null ao limpar', async () => {
    const user = userEvent.setup();
    const onIdsChange = vi.fn<(id: string | null, cleared: boolean) => void>();
    const onValueChange = vi.fn<(value: Category | null) => void>();
    render(
      <SearchSelect<Category>
        aria-label="Categoria"
        selection="single"
        loadItems={loadItems}
        value={FISIO}
        onValueChange={onValueChange}
        onIdsChange={onIdsChange}
      />,
    );

    await user.click(screen.getByLabelText('Categoria'));
    await user.click(await screen.findByRole('option', { name: 'Massoterapia' }));
    expect(onValueChange).toHaveBeenLastCalledWith(MASSO);
    expect(onIdsChange).toHaveBeenLastCalledWith('c2', false);

    await user.clear(screen.getByLabelText('Categoria'));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(onIdsChange).toHaveBeenLastCalledWith(null, false);
  });

  it('não mostra o rodapé de contagem da seleção múltipla', async () => {
    const user = userEvent.setup();
    render(<Harness initial={FISIO} />);

    await user.click(screen.getByLabelText('Categoria'));
    await screen.findByRole('option', { name: 'Massoterapia' });

    expect(screen.queryByText(/Selecionadas/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Limpar seleção' })).not.toBeInTheDocument();
  });
});
