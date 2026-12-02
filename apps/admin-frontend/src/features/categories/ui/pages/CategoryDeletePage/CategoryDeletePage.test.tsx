import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { pending } from '@/test/pending';
import type { Category } from '../../../model/category';
import type { CategoryList } from '../../../model/categoryList';
import { CategoryListPage } from '../CategoryListPage/CategoryListPage';
import { CategoryDeletePage } from './CategoryDeletePage';

const { mockList, mockGet, mockDelete, mockToast, mockServerError } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockGet: vi.fn(),
  mockDelete: vi.fn(),
  mockToast: vi.fn(),
  mockServerError: vi.fn(),
}));

vi.mock('../../../api/categoriesRepository', () => ({
  categoriesRepository: { list: mockList, get: mockGet, delete: mockDelete },
}));

vi.mock('@/shared/ui/toast', () => ({ toast: { add: mockToast, serverError: mockServerError } }));

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Fisioterapia' },
  { id: 'c2', name: 'Massoterapia' },
];
const CONFIRMATION = 'Tem certeza que deseja excluir a categoria "Fisioterapia"?';
const IN_USE = {
  ok: false,
  error: {
    status: 409,
    code: 'Category.InUse',
    title: 'Esta categoria está em uso por 2 serviço(s) e não pode ser excluída.',
  },
};
const DELETED: ApiResult<void> = { ok: true, data: undefined };

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{location.pathname + location.search}</span>;
}

function makeRouter(entry = '/categorias') {
  return createMemoryRouter(
    [
      {
        path: '/categorias',
        handle: { crumb: 'Categorias' },
        element: (
          <>
            <CategoryListPage />
            <LocationProbe />
          </>
        ),
        children: [{ path: ':id/excluir', element: <CategoryDeletePage /> }],
      },
      { path: '/fora', element: <p>Outra página</p> },
    ],
    { initialEntries: [entry] },
  );
}

function renderAt(entry = '/categorias') {
  const router = makeRouter(entry);
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}

async function waitForList(path = '/categorias') {
  await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(path));
}

function pageOf(items: Category[]) {
  return { items, totalCount: items.length, page: 1, pageSize: 20 };
}

describe('CategoryDeletePage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockList.mockImplementation(({ search }: { search: string }) =>
      Promise.resolve({
        ok: true,
        data: pageOf(
          CATEGORIES.filter((category) =>
            category.name.toLowerCase().includes(search.toLowerCase()),
          ),
        ),
      }),
    );
    mockGet.mockImplementation((id: string) =>
      Promise.resolve({ ok: true, data: CATEGORIES.find((category) => category.id === id) }),
    );
    mockDelete.mockResolvedValue(DELETED);
  });

  it('abre pela listagem e confirma o nome atual obtido pelo ID', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValueOnce({ ok: true, data: { id: 'c1', name: 'Fisioterapia esportiva' } });
    renderAt();
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Excluir Fisioterapia' }));

    expect(
      await screen.findByText(
        'Tem certeza que deseja excluir a categoria "Fisioterapia esportiva"?',
      ),
    ).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledExactlyOnceWith('c1', expect.any(AbortSignal));
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('mantém a confirmação desabilitada enquanto carrega uma URL direta', async () => {
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);
    renderAt('/categorias/c1/excluir');
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByRole('status')).toHaveTextContent(/Carregando/);
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
    await act(async () => {
      loaded.resolve({ ok: true, data: CATEGORIES[0]! });
      await loaded.promise;
    });

    expect(await screen.findByText(CONFIRMATION)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled();
  });

  it('exclui, preserva a busca e mantém as linhas durante a atualização', async () => {
    const user = userEvent.setup();
    renderAt('/categorias?search=fisio');
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Excluir Fisioterapia' }));
    await screen.findByText(CONFIRMATION);
    const refreshed = pending<ApiResult<CategoryList>>();
    mockList.mockReturnValueOnce(refreshed.promise);

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    await waitForList('/categorias?search=fisio');
    expect(mockDelete).toHaveBeenCalledExactlyOnceWith('c1');
    expect(mockList).toHaveBeenLastCalledWith(
      { search: 'fisio', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    expect(screen.getByText('Fisioterapia')).toBeInTheDocument();
    await act(async () => {
      refreshed.resolve({ ok: true, data: pageOf([]) });
      await refreshed.promise;
    });
    await screen.findByText(/Nenhuma categoria encontrada/);
    expect(screen.queryByText('Fisioterapia')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Buscar categorias por nome')).toHaveValue('fisio');
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Categoria excluída', type: 'success' }),
    );
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it('apresenta o catálogo vazio ao excluir a última categoria', async () => {
    const user = userEvent.setup();
    mockList.mockResolvedValueOnce({ ok: true, data: pageOf([CATEGORIES[0]!]) });
    const { router } = renderAt();
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Excluir Fisioterapia' }));
    await screen.findByText(CONFIRMATION);
    mockList.mockResolvedValueOnce({ ok: true, data: pageOf([]) });
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    await waitForList();
    expect(await screen.findByText('Nenhuma categoria ainda')).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mantém o foco em Cancelar e retorna com a busca preservada sem excluir', async () => {
    const user = userEvent.setup();
    renderAt('/categorias?search=fisio');
    await screen.findByText('Fisioterapia');
    screen.getByRole('link', { name: 'Excluir Fisioterapia' }).focus();
    await user.keyboard('{Enter}');
    await screen.findByText(CONFIRMATION);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus());
    await user.keyboard('{Enter}');

    await waitForList('/categorias?search=fisio');
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('bloqueia a categoria em uso e permite tentar excluir novamente', async () => {
    const user = userEvent.setup();
    mockDelete.mockResolvedValueOnce(IN_USE).mockResolvedValueOnce(DELETED);
    renderAt('/categorias/c1/excluir');
    await screen.findByText(CONFIRMATION);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(
      await screen.findByRole('heading', { name: 'Não é possível excluir a categoria' }),
    ).toBeInTheDocument();
    expect(screen.getByText(IN_USE.error.title)).toBeInTheDocument();
    expect(screen.getByText('Código: Category.InUse')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Serviços' })).not.toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(1);
    mockList.mockResolvedValueOnce({ ok: true, data: pageOf([CATEGORIES[1]!]) });
    await user.click(screen.getByRole('button', { name: 'Tentar excluir novamente' }));

    await waitForList();
    expect(mockDelete).toHaveBeenCalledTimes(2);
    expect(mockGet).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText('Fisioterapia')).not.toBeInTheDocument());
  });

  it('permite fechar o impedimento sem repetir a exclusão', async () => {
    const user = userEvent.setup();
    mockDelete.mockResolvedValueOnce(IN_USE);
    renderAt('/categorias/c1/excluir');
    await screen.findByText(CONFIRMATION);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await screen.findByRole('button', { name: 'Entendi' });
    await user.click(screen.getByRole('button', { name: 'Entendi' }));

    await waitForList();
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('mostra a falha de conexão com nova tentativa e mantém a categoria na lista', async () => {
    const user = userEvent.setup();
    mockDelete
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 0, code: 'Network.Unreachable', title: 'Sem conexão com o servidor.' },
      })
      .mockResolvedValueOnce(DELETED);
    renderAt('/categorias/c1/excluir');
    await screen.findByText(CONFIRMATION);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor.');
    expect(mockList).toHaveBeenCalledTimes(1);
    mockList.mockResolvedValueOnce({ ok: true, data: pageOf([CATEGORIES[1]!]) });
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitForList();
    expect(mockDelete).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it('ignora confirmações repetidas e impede fechar enquanto exclui', async () => {
    const deleted = pending<ApiResult<void>>();
    mockDelete.mockReturnValueOnce(deleted.promise);
    const user = userEvent.setup();
    renderAt('/categorias/c1/excluir');
    await screen.findByText(CONFIRMATION);
    const confirm = screen.getByRole('button', { name: 'Excluir' });

    act(() => {
      fireEvent.click(confirm);
      fireEvent.click(confirm);
    });

    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('location').textContent).toBe('/categorias/c1/excluir');
    await act(async () => {
      deleted.resolve(DELETED);
      await deleted.promise;
    });
    await waitForList();
  });

  it.each([404, 503])('fecha a confirmação quando a leitura falha com %s', async (status) => {
    const error = {
      status,
      code: status === 404 ? 'Category.NotFound' : 'Server.Unavailable',
      title: 'Não foi possível consultar a categoria.',
    };
    mockGet.mockResolvedValueOnce({ ok: false, error });
    renderAt('/categorias/c1/excluir');

    await waitFor(() =>
      expect(mockServerError).toHaveBeenCalledWith('Não foi possível abrir a categoria', error),
    );
    await waitForList();
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('cancela a leitura e ignora uma falha tardia após sair', async () => {
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);
    const user = userEvent.setup();
    renderAt('/categorias/c1/excluir');
    await screen.findByRole('heading', { name: 'Excluir categoria?' });
    const signal = mockGet.mock.calls[0]![1] as AbortSignal;
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitForList();
    expect(signal.aborted).toBe(true);
    await act(async () => {
      loaded.resolve({ ok: false, error: { code: 'Category.NotFound' } });
      await loaded.promise;
    });
    expect(mockServerError).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reinicia a confirmação ao mudar o ID, inclusive após um impedimento', async () => {
    const user = userEvent.setup();
    mockDelete.mockResolvedValueOnce(IN_USE).mockResolvedValueOnce(DELETED);
    const { router } = renderAt();
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Excluir Fisioterapia' }));
    await screen.findByText(CONFIRMATION);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await screen.findByRole('heading', { name: 'Não é possível excluir a categoria' });
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);
    await act(() => router.navigate('/categorias/c2/excluir', { replace: true }));

    expect(screen.getByRole('heading', { name: 'Excluir categoria?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeDisabled();
    expect(screen.queryByText(IN_USE.error.title)).not.toBeInTheDocument();
    await act(async () => {
      loaded.resolve({ ok: true, data: CATEGORIES[1]! });
      await loaded.promise;
    });
    await screen.findByText('Tem certeza que deseja excluir a categoria "Massoterapia"?');
    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    await waitForList();
    expect(mockDelete).toHaveBeenLastCalledWith('c2');
  });

  it('não redireciona quando a exclusão termina depois de sair da página', async () => {
    const deleted = pending<ApiResult<void>>();
    mockDelete.mockReturnValueOnce(deleted.promise);
    const user = userEvent.setup();
    const { router } = renderAt('/categorias/c1/excluir');
    await screen.findByText(CONFIRMATION);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledTimes(1));
    await act(() => router.navigate('/fora'));
    await act(async () => {
      deleted.resolve(DELETED);
      await deleted.promise;
    });

    expect(screen.getByText('Outra página')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('cancela a primeira leitura de desenvolvimento no StrictMode', async () => {
    const router = makeRouter('/categorias/c1/excluir');
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );

    expect(await screen.findByText(CONFIRMATION)).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect((mockGet.mock.calls[0]![1] as AbortSignal).aborted).toBe(true);
    expect((mockGet.mock.calls[1]![1] as AbortSignal).aborted).toBe(false);
  });
});
