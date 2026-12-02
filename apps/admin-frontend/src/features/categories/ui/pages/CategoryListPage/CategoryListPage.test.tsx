import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { pending } from '@/test/pending';
import { routerAt } from '@/test/renderRoutes';
import type { Category } from '../../../model/category';
import type { CategoryList } from '../../../model/categoryList';
import { CategoryListPage } from './CategoryListPage';

const { mockList } = vi.hoisted(() => ({ mockList: vi.fn() }));

vi.mock('../../../api/categoriesRepository', () => ({
  categoriesRepository: { list: mockList },
}));

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Fisioterapia' },
  { id: 'c2', name: 'Massoterapia' },
];
const SEARCH_LABEL = 'Buscar categorias por nome';
const success = (data = CATEGORIES): ApiResult<CategoryList> => ({ ok: true, data: pageOf(data) });

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

function pageAt(entry = '/categorias') {
  return routerAt(
    [
      {
        path: 'categorias',
        handle: { crumb: 'Categorias' },
        element: (
          <>
            <CategoryListPage />
            <LocationProbe />
          </>
        ),
      },
    ],
    [entry],
  );
}

function submitSearch(term: string) {
  fireEvent.change(screen.getByLabelText(SEARCH_LABEL), { target: { value: term } });
  fireEvent.submit(screen.getByRole('search'));
}

function signalOf(call: number): AbortSignal {
  return mockList.mock.calls[call]![1] as AbortSignal;
}

function pageOf(items: Category[]) {
  return { items, totalCount: items.length, page: 1, pageSize: 20 };
}

describe('CategoryListPage', () => {
  beforeEach(() => {
    mockList.mockReset();
    mockList.mockResolvedValue(success());
  });

  it('lista o nome e oferece cadastro e edição de categorias', async () => {
    render(pageAt());

    expect(await screen.findByRole('table', { name: 'Categorias' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Categorias' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Nome',
      'Ações',
    ]);
    expect(screen.getByText('Fisioterapia')).toBeInTheDocument();
    expect(screen.getByText('Massoterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledExactlyOnceWith(
      { search: '', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    expect(screen.getByRole('link', { name: 'Nova categoria' })).toHaveAttribute(
      'href',
      '/categorias/nova',
    );
    expect(screen.getByRole('link', { name: 'Editar Fisioterapia' })).toHaveAttribute(
      'href',
      '/categorias/c1/editar',
    );
    expect(screen.getByRole('navigation', { name: 'Paginação' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Excluir Fisioterapia' })).toHaveAttribute(
      'href',
      '/categorias/c1/excluir',
    );
  });

  it('mostra o carregamento até receber a primeira resposta', async () => {
    const answer = pending<ApiResult<CategoryList>>();
    mockList.mockReturnValueOnce(answer.promise);
    const { container } = render(pageAt());

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma categoria ainda')).not.toBeInTheDocument();

    await act(async () => {
      answer.resolve(success());
      await answer.promise;
    });

    expect(await screen.findByText('Fisioterapia')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeInTheDocument();
  });

  it('distingue o catálogo vazio de uma falha e orienta o primeiro cadastro', async () => {
    mockList.mockResolvedValue(success([]));
    render(pageAt());

    expect(await screen.findByText('Nenhuma categoria ainda')).toBeInTheDocument();
    expect(
      screen.getByText('Use o botão Nova categoria para cadastrar a primeira.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('restaura a busca do endereço e só consulta novamente ao enviar o formulário', async () => {
    const user = userEvent.setup();
    render(pageAt('/categorias?search=fisio&view=compact'));
    await screen.findByText('Fisioterapia');
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('fisio');
    expect(mockList).toHaveBeenCalledExactlyOnceWith(
      { search: 'fisio', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );

    await user.clear(screen.getByLabelText(SEARCH_LABEL));
    await user.type(screen.getByLabelText(SEARCH_LABEL), ' masso ');
    expect(mockList).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(
      { search: 'masso', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        '/categorias?search=masso&view=compact',
      ),
    );
  });

  it('limpa a busca sem resultados, o campo e o parâmetro do endereço', async () => {
    const user = userEvent.setup();
    render(pageAt());
    await screen.findByText('Fisioterapia');
    mockList.mockResolvedValueOnce(success([]));

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'inexistente{Enter}');
    expect(
      await screen.findByText('Nenhuma categoria encontrada para “inexistente”'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar busca' }));

    expect(await screen.findByText('Fisioterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenLastCalledWith(
      { search: '', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('');
    expect(screen.getByTestId('location').textContent).toBe('/categorias');
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).not.toBeInTheDocument();
  });

  it('limpa os filtros pela barra de busca e trata somente espaços como busca vazia', async () => {
    const user = userEvent.setup();
    render(pageAt('/categorias?search=fisio'));
    await screen.findByText('Fisioterapia');

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(mockList).toHaveBeenLastCalledWith(
      { search: '', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    await user.type(screen.getByLabelText(SEARCH_LABEL), '   {Enter}');

    expect(mockList).toHaveBeenCalledTimes(3);
    expect(mockList).toHaveBeenLastCalledWith(
      { search: '', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('');
  });

  it('exibe a falha e permite tentar novamente com a busca aplicada', async () => {
    const user = userEvent.setup();
    mockList.mockResolvedValueOnce({
      ok: false,
      error: { code: 'Network.Unreachable', title: 'Sem conexão com o servidor.' },
    });
    render(pageAt('/categorias?search=fisio'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar as categorias.',
    );
    expect(screen.queryByText('Nenhuma categoria ainda')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Fisioterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(
      { search: 'fisio', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
  });

  it('ignora uma resposta anterior que chega depois da busca mais recente', async () => {
    const initial = pending<ApiResult<CategoryList>>();
    const searched = pending<ApiResult<CategoryList>>();
    mockList.mockReturnValueOnce(initial.promise).mockReturnValueOnce(searched.promise);
    render(pageAt());

    act(() => submitSearch('masso'));
    expect(signalOf(0).aborted).toBe(true);
    await act(async () => {
      searched.resolve(success([CATEGORIES[1]!]));
      await searched.promise;
    });
    expect(await screen.findByText('Massoterapia')).toBeInTheDocument();

    await act(async () => {
      initial.resolve(success());
      await initial.promise;
    });

    expect(screen.queryByText('Fisioterapia')).not.toBeInTheDocument();
    expect(screen.getByText('Massoterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it('cancela a consulta ao sair da página e ignora sua resposta tardia', async () => {
    const answer = pending<ApiResult<CategoryList>>();
    mockList.mockReturnValueOnce(answer.promise);
    const { unmount } = render(pageAt());

    unmount();
    expect(signalOf(0).aborted).toBe(true);
    await act(async () => {
      answer.resolve(success());
      await answer.promise;
    });

    expect(screen.queryByText('Fisioterapia')).not.toBeInTheDocument();
  });

  it('cancela a primeira execução de desenvolvimento no StrictMode', async () => {
    render(<StrictMode>{pageAt()}</StrictMode>);

    expect(await screen.findByText('Fisioterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(signalOf(0).aborted).toBe(true);
    expect(signalOf(1).aborted).toBe(false);
  });
});
