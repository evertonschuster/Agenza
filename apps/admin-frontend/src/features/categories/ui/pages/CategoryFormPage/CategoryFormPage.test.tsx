import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { pending } from '@/test/pending';
import type { Category } from '../../../model/category';
import type { CategoryList } from '../../../model/categoryList';
import { CategoryListPage } from '../CategoryListPage/CategoryListPage';
import { CategoryFormPage } from './CategoryFormPage';

const { mockList, mockGet, mockCreate, mockUpdate, mockToast, mockServerError } = vi.hoisted(
  () => ({
    mockList: vi.fn(),
    mockGet: vi.fn(),
    mockCreate: vi.fn(),
    mockUpdate: vi.fn(),
    mockToast: vi.fn(),
    mockServerError: vi.fn(),
  }),
);

vi.mock('../../../api/categoriesRepository', () => ({
  categoriesRepository: { list: mockList, get: mockGet, create: mockCreate, update: mockUpdate },
}));

vi.mock('@/shared/ui/toast', () => ({ toast: { add: mockToast, serverError: mockServerError } }));

const CATEGORIES: Category[] = [
  { id: 'c1', name: 'Fisioterapia' },
  { id: 'c2', name: 'Massoterapia' },
];
const success = (data: Category): ApiResult<Category> => ({ ok: true, data });
const SEARCH_LABEL = 'Buscar categorias por nome';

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
        children: [
          { path: 'nova', element: <CategoryFormPage /> },
          { path: ':id/editar', element: <CategoryFormPage /> },
        ],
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

async function fillName(value: string) {
  const user = userEvent.setup();
  const input = await screen.findByLabelText('Nome');
  await user.clear(input);
  await user.type(input, value);
  return user;
}

function pageOf(items: Category[]) {
  return { items, totalCount: items.length, page: 1, pageSize: 20 };
}

describe('CategoryFormPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockList.mockResolvedValue({ ok: true, data: pageOf(CATEGORIES) });
    mockGet.mockImplementation((id: string) =>
      Promise.resolve(success(CATEGORIES.find((c) => c.id === id)!)),
    );
  });

  it('impede dois envios no mesmo instante, antes de atualizar o estado visual', async () => {
    const saved = pending<ApiResult<Category>>();
    mockCreate.mockReturnValue(saved.promise);
    renderAt('/categorias/nova');
    await fillName('Pilates');
    const form = screen.getByLabelText('Nome').closest('form')!;

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreate).toHaveBeenCalledTimes(1);
    await act(async () => {
      saved.resolve(success({ id: 'c3', name: 'Pilates' }));
      await saved.promise;
    });
  });

  it('libera um novo envio após corrigir a validação e um conflito da API', async () => {
    const user = userEvent.setup();
    mockCreate
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'Category.DuplicateName', title: 'Nome já utilizado.' },
      })
      .mockResolvedValueOnce(success({ id: 'c3', name: 'Pilates individual' }));
    renderAt('/categorias/nova');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('O nome da categoria é obrigatório.');
    expect(mockCreate).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText('Nome'), 'Pilates');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await screen.findByText('Nome já utilizado.');
    await user.clear(screen.getByLabelText('Nome'));
    await user.type(screen.getByLabelText('Nome'), 'Pilates individual');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categorias'));
    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(mockCreate).toHaveBeenLastCalledWith({ name: 'Pilates individual' });
  });

  it('abre o cadastro por URL direta com somente o nome vazio e em foco', async () => {
    renderAt('/categorias/nova');

    expect(await screen.findByRole('dialog', { name: 'Nova categoria' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('');
    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus());
    expect(screen.queryByLabelText('Descrição')).not.toBeInTheDocument();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('valida o nome obrigatório e impede o cadastro vazio', async () => {
    const user = userEvent.setup();
    renderAt('/categorias/nova');
    await screen.findByRole('heading', { name: 'Nova categoria' });

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('O nome da categoria é obrigatório.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('limita a digitação do nome a 60 caracteres', async () => {
    const user = userEvent.setup();
    renderAt('/categorias/nova');
    await screen.findByLabelText('Nome');

    await user.paste('a'.repeat(61));

    expect(screen.getByLabelText('Nome')).toHaveValue('a'.repeat(60));
  });

  it('cadastra, atualiza a lista com a busca aplicada e volta ao endereço anterior', async () => {
    const user = userEvent.setup();
    const created = { id: 'c3', name: 'Fisioterapia neurológica' };
    mockCreate.mockResolvedValue(success(created));
    renderAt('/categorias?search=fisio');
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Nova categoria' }));
    await screen.findByRole('heading', { name: 'Nova categoria' });
    await user.type(screen.getByLabelText('Nome'), '  Fisioterapia neurológica  ');
    const refreshed = pending<ApiResult<CategoryList>>();
    mockList.mockReturnValueOnce(refreshed.promise);

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockList).toHaveBeenCalledTimes(2));
    expect(mockCreate).toHaveBeenCalledExactlyOnceWith({ name: created.name });
    expect(mockList).toHaveBeenLastCalledWith(
      { search: 'fisio', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    expect(screen.getByText('Fisioterapia')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/categorias?search=fisio'),
    );
    await act(async () => {
      refreshed.resolve({ ok: true, data: pageOf([created]) });
      await refreshed.promise;
    });
    expect(await screen.findByText(created.name)).toBeInTheDocument();
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('fisio');
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Categoria cadastrada', type: 'success' }),
    );
  });

  it('cancela o cadastro e preserva a busca da listagem sem consultar novamente', async () => {
    const user = userEvent.setup();
    renderAt('/categorias?search=fisio');
    await screen.findByText('Fisioterapia');
    await user.click(screen.getByRole('link', { name: 'Nova categoria' }));
    await screen.findByLabelText('Nome');
    await user.type(screen.getByLabelText('Nome'), 'Rascunho');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe('/categorias?search=fisio'),
    );
    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('fisio');
  });

  it('fecha uma URL direta para a listagem e não reabre o modal pelo histórico', async () => {
    const user = userEvent.setup();
    const { router } = renderAt('/categorias/nova');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categorias'));
    await act(() => router.navigate(-1));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/categorias');
  });

  it('bloqueia cancelar, fechar, Esc e novos envios durante a gravação', async () => {
    const saved = pending<ApiResult<Category>>();
    mockCreate.mockReturnValueOnce(saved.promise);
    renderAt('/categorias/nova');
    const user = await fillName('Pilates');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('button', { name: 'Salvando…' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
    fireEvent.submit(screen.getByLabelText('Nome').closest('form')!);
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('location').textContent).toBe('/categorias/nova');
    expect(mockCreate).toHaveBeenCalledTimes(1);

    await act(async () => {
      saved.resolve(success({ id: 'c3', name: 'Pilates' }));
      await saved.promise;
    });
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categorias'));
  });

  it('mostra conflito de nome no formulário e permite cancelar após a falha', async () => {
    mockCreate.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'Category.DuplicateName',
        title: 'Já existe uma categoria chamada Pilates.',
      },
    });
    renderAt('/categorias/nova');
    const user = await fillName('Pilates');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Já existe uma categoria chamada Pilates.',
    );
    expect(screen.getByLabelText('Nome')).toHaveValue('Pilates');
    expect(mockList).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categorias'));
  });

  it('associa a validação do backend ao campo Nome e devolve o foco', async () => {
    mockCreate.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: 'Validation.Failed',
        errors: { Name: [{ code: 'Category.Invalid', message: 'Nome recusado pelo servidor.' }] },
      },
    });
    renderAt('/categorias/nova');
    const user = await fillName('Pilates');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Nome recusado pelo servidor.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('carrega a edição pelo ID e usa os dados atuais do servidor', async () => {
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);
    renderAt('/categorias/c1/editar');
    await screen.findByRole('heading', { name: 'Editar categoria' });

    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
    await act(async () => {
      loaded.resolve(success({ id: 'c1', name: 'Nome atualizado no servidor' }));
      await loaded.promise;
    });

    expect(await screen.findByLabelText('Nome')).toHaveValue('Nome atualizado no servidor');
    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus());
    expect(mockGet).toHaveBeenCalledExactlyOnceWith('c1', expect.any(AbortSignal));
  });

  it('salva a edição no ID correto e atualiza a listagem', async () => {
    const renamed = { id: 'c1', name: 'Fisioterapia esportiva' };
    mockUpdate.mockResolvedValue(success(renamed));
    renderAt('/categorias/c1/editar');
    const user = await fillName(renamed.name);
    mockList.mockResolvedValueOnce({ ok: true, data: pageOf([renamed, CATEGORIES[1]!]) });

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText(renamed.name)).toBeInTheDocument();
    expect(mockUpdate).toHaveBeenCalledExactlyOnceWith('c1', { name: renamed.name });
    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Categoria atualizada' }),
    );
  });

  it('mantém a edição aberta quando o servidor recusa a atualização', async () => {
    mockUpdate.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'Category.DuplicateName',
        title: 'Nome já utilizado por outra categoria.',
      },
    });
    renderAt('/categorias/c1/editar');
    const user = await fillName('Massoterapia');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nome já utilizado por outra categoria.',
    );
    expect(screen.getByLabelText('Nome')).toHaveValue('Massoterapia');
    expect(mockList).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location').textContent).toBe('/categorias/c1/editar');
  });

  it.each([404, 503])('informa a falha de leitura %s e fecha a edição', async (status) => {
    const error = {
      status,
      code: status === 404 ? 'Category.NotFound' : 'Server.Unavailable',
      title: 'Não foi possível consultar a categoria.',
    };
    mockGet.mockResolvedValueOnce({ ok: false, error });
    renderAt('/categorias/c1/editar');

    await waitFor(() =>
      expect(mockServerError).toHaveBeenCalledWith('Não foi possível abrir a categoria', error),
    );
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categorias'));
  });

  it('abre a edição por URL mesmo enquanto a lista não respondeu', async () => {
    mockList.mockReturnValueOnce(pending<ApiResult<CategoryList>>().promise);
    renderAt('/categorias/c1/editar');

    expect(await screen.findByLabelText('Nome')).toHaveValue('Fisioterapia');
  });

  it('cancela uma leitura pendente e ignora sua resposta após fechar o modal', async () => {
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);
    const user = userEvent.setup();
    renderAt('/categorias/c1/editar');
    await screen.findByRole('heading', { name: 'Editar categoria' });
    const signal = mockGet.mock.calls[0]![1] as AbortSignal;

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(signal.aborted).toBe(true));
    await act(async () => {
      loaded.resolve(success(CATEGORIES[0]!));
      await loaded.promise;
    });

    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
    expect(screen.getByTestId('location').textContent).toBe('/categorias');
  });

  it('troca de categoria sem exibir ou salvar o registro anterior', async () => {
    const { router } = renderAt('/categorias/c1/editar');
    expect(await screen.findByLabelText('Nome')).toHaveValue('Fisioterapia');
    const loaded = pending<ApiResult<Category>>();
    mockGet.mockReturnValueOnce(loaded.promise);

    await act(() => router.navigate('/categorias/c2/editar'));
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    await act(async () => {
      loaded.resolve(success(CATEGORIES[1]!));
      await loaded.promise;
    });
    expect(await screen.findByLabelText('Nome')).toHaveValue('Massoterapia');

    mockUpdate.mockResolvedValue(success(CATEGORIES[1]!));
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(mockUpdate).toHaveBeenCalledExactlyOnceWith('c2', { name: 'Massoterapia' }),
    );
  });

  it('abre um cadastro vazio ao sair de uma edição para a rota de nova categoria', async () => {
    const { router } = renderAt('/categorias/c1/editar');
    expect(await screen.findByLabelText('Nome')).toHaveValue('Fisioterapia');

    await act(() => router.navigate('/categorias/nova'));

    expect(await screen.findByRole('heading', { name: 'Nova categoria' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  it('não redireciona após a pessoa sair durante uma gravação', async () => {
    const saved = pending<ApiResult<Category>>();
    mockCreate.mockReturnValueOnce(saved.promise);
    const { router } = renderAt('/categorias/nova');
    const user = await fillName('Pilates');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));

    await act(() => router.navigate('/fora'));
    await act(async () => {
      saved.resolve(success({ id: 'c3', name: 'Pilates' }));
      await saved.promise;
    });

    expect(screen.getByText('Outra página')).toBeInTheDocument();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('cancela a primeira leitura de desenvolvimento no StrictMode', async () => {
    const router = makeRouter('/categorias/c1/editar');
    render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );

    expect(await screen.findByLabelText('Nome')).toHaveValue('Fisioterapia');
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect((mockGet.mock.calls[0]![1] as AbortSignal).aborted).toBe(true);
    expect((mockGet.mock.calls[1]![1] as AbortSignal).aborted).toBe(false);
  });
});
