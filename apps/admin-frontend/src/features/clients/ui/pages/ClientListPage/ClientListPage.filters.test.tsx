import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { routerAt } from '@/test/renderRoutes';
import { pending } from '@/test/pending';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Tag } from '@/features/tags';
import type { ClientListQuery } from '../../../model/clientListQuery';
import { ClientListPage } from './ClientListPage';

const { mockList, mockTagList, mockTagGet } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockTagList: vi.fn(),
  mockTagGet: vi.fn(),
}));

vi.mock('../../../api/clientsRepository', () => ({ clientsRepository: { list: mockList } }));
vi.mock('@/features/tags', () => ({
  tagsRepository: { list: mockTagList, get: mockTagGet },
  TAG_SEARCH_MAX_LENGTH: 254,
}));

const INITIAL_REQUEST = {
  search: '',
  status: 'active',
  tagId: '',
  birthdayMonth: 0,
  page: 1,
  pageSize: 20,
};

const VIP: Tag = {
  id: '0198a000-0000-7000-8000-000000000111',
  name: 'VIP',
  color: '#0d9488',
  description: null,
};
const ANA = {
  id: 'c1',
  fullName: 'Ana Souza',
  phone: '11912345678',
  email: null,
  cpf: null,
  status: 'active',
};

function Location() {
  return <output aria-label="Endereço da lista">{useLocation().search}</output>;
}

function renderPage(path = '/pessoas') {
  return render(
    routerAt(
      [
        {
          path: 'pessoas',
          handle: { crumb: 'Pessoas' },
          element: (
            <>
              <ClientListPage />
              <Location />
            </>
          ),
        },
      ],
      [path],
    ),
  );
}

type User = ReturnType<typeof userEvent.setup>;

async function chooseMonth(user: User, name: string) {
  await user.click(screen.getByRole('combobox', { name: 'Aniversariantes' }));
  await user.click(await screen.findByRole('option', { name }));
}

function applyButton() {
  return screen.getByRole('button', { name: 'Buscar' });
}

describe('filtros de pessoas', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockList.mockImplementation((query: ClientListQuery) =>
      Promise.resolve({
        ok: true,
        data: { items: [ANA], totalCount: 100, page: query.page, pageSize: query.pageSize },
      }),
    );
    mockTagList.mockResolvedValue({
      ok: true,
      data: { items: [VIP], totalCount: 1, page: 1, pageSize: 20 },
    });
    mockTagGet.mockResolvedValue({ ok: true, data: VIP });
  });

  it('aplica busca por telefone, etiqueta e mês juntos somente ao buscar', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Ana Souza');
    expect(screen.getByPlaceholderText('Nome, e-mail, CPF ou telefone')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Buscar pessoas'), '(11) 91234-5678');
    await user.click(screen.getByRole('combobox', { name: 'Etiqueta' }));
    await user.click(await screen.findByRole('option', { name: 'VIP' }));
    await chooseMonth(user, 'Março');

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(mockTagGet).not.toHaveBeenCalled();
    expect(screen.getByText('Há filtros alterados. Clique em Buscar para aplicar.')).toBeVisible();
    await user.click(applyButton());

    expect(mockList).toHaveBeenLastCalledWith(
      {
        ...INITIAL_REQUEST,
        search: '(11) 91234-5678',
        tagId: VIP.id,
        birthdayMonth: 3,
      },
      expect.any(AbortSignal),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Endereço da lista')).toHaveTextContent('birthdayMonth=3'),
    );
    expect(screen.getByLabelText('Endereço da lista')).toHaveTextContent(`tagId=${VIP.id}`);
    expect(
      screen.queryByText('Há filtros alterados. Clique em Buscar para aplicar.'),
    ).not.toBeInTheDocument();
  });

  it('abre a URL com todos os filtros e carrega a etiqueta diretamente pelo ID', async () => {
    renderPage(
      `/pessoas?search=ana&status=inactive&tagId=${VIP.id}&birthdayMonth=2&page=2&pageSize=10`,
    );

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('VIP'),
    );
    expect(mockList).toHaveBeenCalledWith(
      {
        search: 'ana',
        status: 'inactive',
        tagId: VIP.id,
        birthdayMonth: 2,
        page: 2,
        pageSize: 10,
      },
      expect.any(AbortSignal),
    );
    expect(mockTagGet).toHaveBeenCalledWith(VIP.id, expect.any(AbortSignal));
    expect(mockTagList).not.toHaveBeenCalled();
    expect(screen.getByRole('combobox', { name: 'Aniversariantes' })).toHaveTextContent(
      'Fevereiro',
    );
  });

  it('limpa a etiqueta escolhida sem aplicar a mudança antes de buscar', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Ana Souza');
    await user.click(screen.getByRole('combobox', { name: 'Etiqueta' }));
    await user.click(await screen.findByRole('option', { name: 'VIP' }));
    await user.click(applyButton());

    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, tagId: VIP.id },
      expect.any(AbortSignal),
    );
    expect(mockTagGet).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Limpar etiqueta' }));
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('');
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Há filtros alterados. Clique em Buscar para aplicar.')).toBeVisible();

    await user.click(applyButton());
    expect(mockList).toHaveBeenLastCalledWith(INITIAL_REQUEST, expect.any(AbortSignal));
  });

  it('substitui uma etiqueta indisponível sem manter o erro ou restaurar o ID antigo', async () => {
    const user = userEvent.setup();
    const missingTagId = '0198a000-0000-7000-8000-000000000222';
    mockTagGet.mockResolvedValue({ ok: false, error: { status: 404, code: 'Tag.NotFound' } });
    renderPage(`/pessoas?tagId=${missingTagId}`);
    await screen.findByText('A etiqueta selecionada não está disponível.');

    await user.click(screen.getByRole('combobox', { name: 'Etiqueta' }));
    await user.click(await screen.findByRole('option', { name: 'VIP' }));
    await waitFor(() =>
      expect(
        screen.queryByText('A etiqueta selecionada não está disponível.'),
      ).not.toBeInTheDocument(),
    );
    await user.click(applyButton());
    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, tagId: VIP.id },
      expect.any(AbortSignal),
    );

    await user.clear(screen.getByRole('combobox', { name: 'Etiqueta' }));
    await user.click(applyButton());
    expect(mockList).toHaveBeenLastCalledWith(INITIAL_REQUEST, expect.any(AbortSignal));
    expect(mockTagGet).toHaveBeenCalledTimes(1);
  });

  it('envia mês zero para todos os meses e preserva a etiqueta', async () => {
    const user = userEvent.setup();
    renderPage(`/pessoas?tagId=${VIP.id}&birthdayMonth=3`);
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('VIP'),
    );

    await chooseMonth(user, 'Todos os meses');
    await user.click(applyButton());

    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, tagId: VIP.id },
      expect.any(AbortSignal),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Endereço da lista')).not.toHaveTextContent('birthdayMonth'),
    );
  });

  it('limpa os quatro filtros e volta à primeira página preservando o tamanho', async () => {
    const user = userEvent.setup();
    renderPage(`/pessoas?search=ana&status=all&tagId=${VIP.id}&birthdayMonth=3&page=2&pageSize=50`);
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('VIP'),
    );

    await user.click(
      within(screen.getByRole('search')).getByRole('button', { name: 'Limpar filtros' }),
    );

    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, pageSize: 50 },
      expect.any(AbortSignal),
    );
    expect(screen.getByLabelText('Buscar pessoas')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Aniversariantes' })).toHaveTextContent(
      'Todos os meses',
    );
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveTextContent('Ativas');
    await waitFor(() =>
      expect(screen.getByLabelText('Endereço da lista')).toHaveTextContent('?pageSize=50'),
    );
  });

  it('explica ausência de resultados por mês sem afirmar que não há cadastros', async () => {
    const user = userEvent.setup();
    mockList.mockResolvedValue({
      ok: true,
      data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
    });
    renderPage('/pessoas?birthdayMonth=3');

    await screen.findByText('Nenhuma pessoa encontrada com esses filtros');
    expect(screen.queryByText('Nenhuma pessoa ainda')).not.toBeInTheDocument();
    const emptyClear = screen.getAllByRole('button', { name: 'Limpar filtros' }).at(-1);
    if (!emptyClear) throw new Error('A ação de limpar deve estar disponível no estado vazio.');
    await user.click(emptyClear);

    expect(mockList).toHaveBeenLastCalledWith(INITIAL_REQUEST, expect.any(AbortSignal));
  });

  it('preserva o ID aplicado quando a etiqueta da URL não está mais disponível', async () => {
    const user = userEvent.setup();
    mockTagGet.mockResolvedValue({ ok: false, error: { status: 404, code: 'Tag.NotFound' } });
    renderPage(`/pessoas?tagId=${VIP.id}&birthdayMonth=3`);
    await screen.findByText('A etiqueta selecionada não está disponível.');
    expect(screen.getByRole('alert')).toHaveTextContent('Tag.NotFound');

    await user.click(applyButton());
    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, tagId: VIP.id, birthdayMonth: 3 },
      expect.any(AbortSignal),
    );

    await user.click(screen.getByRole('button', { name: 'Limpar etiqueta' }));
    expect(mockList).toHaveBeenCalledTimes(2);
    await user.click(applyButton());
    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, birthdayMonth: 3 },
      expect.any(AbortSignal),
    );
  });

  it('permite tentar carregar a etiqueta novamente sem refazer a lista', async () => {
    const user = userEvent.setup();
    mockTagGet.mockResolvedValueOnce({
      ok: false,
      error: { status: 0, code: 'Server.Unavailable' },
    });
    renderPage(`/pessoas?tagId=${VIP.id}`);
    await screen.findByText('Não foi possível carregar a etiqueta selecionada.');

    await user.click(screen.getByRole('button', { name: 'Tentar carregar etiqueta novamente' }));

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('VIP'),
    );
    expect(mockTagGet).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('ignora a leitura atrasada de uma etiqueta removida durante o carregamento', async () => {
    const user = userEvent.setup();
    const loadingTag = pending<ApiResult<Tag>>();
    mockTagGet.mockReturnValue(loadingTag.promise);
    renderPage(`/pessoas?tagId=${VIP.id}&birthdayMonth=2`);
    await screen.findByText('Ana Souza');
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Limpar etiqueta' }));
    await user.click(applyButton());
    await act(async () => {
      loadingTag.resolve({ ok: true, data: VIP });
      await loadingTag.promise;
    });

    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toBeEnabled();
    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, birthdayMonth: 2 },
      expect.any(AbortSignal),
    );
  });

  it('usa os filtros aplicados ao mudar de página e mantém a edição pendente', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Ana Souza');
    await chooseMonth(user, 'Dezembro');

    await user.click(screen.getByRole('button', { name: 'Ir para a página 2' }));

    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_REQUEST, page: 2 },
      expect.any(AbortSignal),
    );
    expect(screen.getByRole('combobox', { name: 'Aniversariantes' })).toHaveTextContent('Dezembro');
    expect(screen.getByText('Há filtros alterados. Clique em Buscar para aplicar.')).toBeVisible();
  });

  it('encaminha o mês da URL sem normalizar e exibe a recusa da API', async () => {
    mockList.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: 'Client.BirthdayMonthInvalid',
        title: 'O mês de aniversário deve ser entre 1 e 12.',
      },
    });
    renderPage('/pessoas?birthdayMonth=13');

    expect(await screen.findByText('O mês de aniversário deve ser entre 1 e 12.')).toBeVisible();
    expect(mockList).toHaveBeenCalledWith(
      { ...INITIAL_REQUEST, birthdayMonth: 13 },
      expect.any(AbortSignal),
    );
  });
});
