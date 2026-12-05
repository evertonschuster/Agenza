import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { routerAt } from '@/test/renderRoutes';
import { pending } from '@/test/pending';
import type { Service } from '../../../model/service';
import { serviceCreated, serviceDeleted, serviceUpdated } from '../../../model/serviceEvents';
import type { ServiceList } from '../../../model/serviceList';
import {
  INITIAL_SERVICE_LIST_FILTERS,
  type ServiceListQuery,
} from '../../../model/serviceListFilters';
import { ServiceListPage } from './ServiceListPage';

const { mockList, mockCategoryList, mockCategoryGet, mockTagList, mockTagGet, mockServerError } =
  vi.hoisted(() => ({
    mockList: vi.fn(),
    mockCategoryList: vi.fn(),
    mockCategoryGet: vi.fn(),
    mockTagList: vi.fn(),
    mockTagGet: vi.fn(),
    mockServerError: vi.fn(),
  }));

vi.mock('../../../api/servicesRepository', () => ({
  servicesRepository: { list: mockList },
}));

vi.mock('../../../../categories/api/categoriesRepository', () => ({
  categoriesRepository: { list: mockCategoryList, get: mockCategoryGet },
}));

vi.mock('../../../../tags/api/tagsRepository', () => ({
  tagsRepository: { list: mockTagList, get: mockTagGet },
}));

vi.mock('@/shared/ui/toast', () => ({ toast: { serverError: mockServerError } }));

const SEARCH_LABEL = 'Nome ou código';
const PAGE_SIZE_LABEL = 'Itens por página';

function service(overrides: Partial<Service> = {}): Service {
  return {
    id: 's1',
    code: 1,
    name: 'Sessão de fisioterapia',
    description: null,
    duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
    scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
    pricing: { price: 120, maxDiscountPercentage: 15 },
    categoryId: 'c1',
    categoryName: 'Fisioterapia',
    tags: [{ id: 't1', name: 'Popular', color: '#7c5cbf' }],
    status: 'active',
    modality: { attendsInPerson: true, attendsOnline: false },
    patientGuidance: {},
    returnSuggestionDays: 7,
    ...overrides,
  };
}

const SESSAO = service();

const MASSAGEM = service({
  id: 's2',
  code: 2,
  name: 'Massagem relaxante',
  duration: { minMinutes: 60, defaultMinutes: 60, maxMinutes: 60 },
  pricing: { price: 1234.5 },
  categoryId: null,
  categoryName: null,
  tags: [],
  status: 'inactive',
  modality: { attendsInPerson: true, attendsOnline: true },
});

const ONLINE = service({
  id: 's3',
  code: 3,
  name: 'Orientação online',
  modality: { attendsInPerson: false, attendsOnline: true },
});

const SERVICES = [SESSAO, MASSAGEM];

const FIRST_PAGE: ServiceListQuery = { ...INITIAL_SERVICE_LIST_FILTERS, page: 1, pageSize: 20 };

function listOf(
  items: Service[],
  paging: Partial<ServiceList> = {},
): { ok: true; data: ServiceList } {
  return {
    ok: true,
    data: { items, totalCount: items.length, page: 1, pageSize: 20, ...paging },
  };
}

function manyServices(count: number): Service[] {
  return Array.from({ length: count }, (_, index) =>
    service({
      id: `s${index + 1}`,
      code: index + 1,
      name: `Serviço ${String(index + 1).padStart(3, '0')}`,
    }),
  );
}

function serve(everyone: Service[]) {
  mockList.mockImplementation(({ search, page, pageSize }: ServiceListQuery) => {
    const needle = search.toLowerCase();
    const matching = needle
      ? everyone.filter((item) => item.name.toLowerCase().includes(needle))
      : everyone;
    const start = (page - 1) * pageSize;
    return Promise.resolve(
      listOf(matching.slice(start, start + pageSize), {
        totalCount: matching.length,
        page,
        pageSize,
      }),
    );
  });
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`location: ${location.pathname}${location.search}`}</div>;
}

function renderServiceListPage(initialEntries: string[] = ['/servicos']) {
  return render(
    routerAt(
      [
        {
          path: 'servicos',
          handle: { crumb: 'Serviços' },
          element: (
            <>
              <ServiceListPage />
              <LocationProbe />
            </>
          ),
        },
      ],
      initialEntries,
    ),
  );
}

function renderPage(services: Service[]) {
  serve(services);
  return renderServiceListPage();
}

function location() {
  return screen.getByTestId('location').textContent;
}

describe('ServiceListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCategoryList.mockResolvedValue({
      ok: true,
      data: { items: [{ id: 'c1', name: 'Fisioterapia' }], totalCount: 1, page: 1, pageSize: 20 },
    });
    mockTagList.mockResolvedValue({
      ok: true,
      data: {
        items: [{ id: 't1', name: 'Popular', color: '#7c5cbf', description: null }],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      },
    });
    mockCategoryGet.mockResolvedValue({ ok: true, data: { id: 'c1', name: 'Fisioterapia' } });
    mockTagGet.mockResolvedValue({
      ok: true,
      data: { id: 't1', name: 'Popular', color: '#7c5cbf', description: null },
    });
  });

  it('mostra o esqueleto da tabela antes de a primeira busca responder', async () => {
    const initial = pending<ReturnType<typeof listOf>>();
    mockList.mockImplementationOnce(() => initial.promise);

    const { container } = renderServiceListPage();

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByText('Nenhum serviço ainda')).not.toBeInTheDocument();

    initial.resolve(listOf(SERVICES));

    await waitFor(() => expect(screen.getByText('Massagem relaxante')).toBeInTheDocument());
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('pede a primeira página de 20 serviços, sem busca, na primeira carga', async () => {
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledWith(FIRST_PAGE, expect.any(AbortSignal));
  });

  it('mostra o título Serviços e o link Novo serviço para o formulário de cadastro', async () => {
    renderPage(SERVICES);

    expect(await screen.findByRole('heading', { name: 'Serviços' })).toBeInTheDocument();
    const novo = screen.getByRole('link', { name: 'Novo serviço' });
    expect(novo).toHaveAttribute('href', '/servicos/novo');
    expect(novo.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('lista nome, categoria, etiquetas, duração, preço e situação, cada um sob o seu cabeçalho', async () => {
    renderPage(SERVICES);

    const table = await screen.findByRole('table', { name: 'Serviços' });
    const headers = within(table)
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    expect(headers).toEqual([
      'Nome',
      'Categoria',
      'Etiquetas',
      'Duração',
      'Modalidade',
      'Preço',
      'Situação',
      'Ações',
    ]);
  });

  it('mostra só o código embaixo do nome', async () => {
    renderPage(SERVICES);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    const massagem = screen.getByRole('row', { name: /Massagem relaxante/ });
    expect(within(sessao).getByText('#1')).toBeInTheDocument();
    expect(within(massagem).getByText('#2')).toBeInTheDocument();
  });

  it('mostra a modalidade de cada serviço na coluna Modalidade: Presencial, Online ou Ambos', async () => {
    renderPage([SESSAO, MASSAGEM, ONLINE]);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    const massagem = screen.getByRole('row', { name: /Massagem relaxante/ });
    const orientacao = screen.getByRole('row', { name: /Orientação online/ });
    expect(within(sessao).getByText('Presencial')).toBeInTheDocument();
    expect(within(massagem).getByText('Ambos', { exact: false })).toHaveTextContent(
      'Ambos (presencial e online)',
    );
    expect(within(orientacao).getByText('Online')).toBeInTheDocument();
  });

  it('mostra a categoria e as etiquetas do serviço', async () => {
    renderPage(SERVICES);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    expect(within(sessao).getByText('Fisioterapia')).toBeInTheDocument();
    expect(within(sessao).getByText('Popular')).toBeInTheDocument();
  });

  it('diz "Não informado" aos leitores de tela, e mostra um traço, sem categoria e sem etiquetas', async () => {
    renderPage([MASSAGEM]);

    const row = await screen.findByRole('row', { name: /Massagem relaxante/ });

    expect(within(row).getAllByText('Não informado')).toHaveLength(2);
    expect(within(row).getAllByText('—')).toHaveLength(2);
  });

  it('mostra a duração padrão e, quando há faixa, a mínima e a máxima', async () => {
    renderPage(SERVICES);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    const massagem = screen.getByRole('row', { name: /Massagem relaxante/ });
    expect(sessao).toHaveTextContent('50 min (40–60)');
    expect(massagem).toHaveTextContent('60 min');
    expect(massagem).not.toHaveTextContent('60 min (');
  });

  it('mostra o preço em reais', async () => {
    renderPage(SERVICES);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    const massagem = screen.getByRole('row', { name: /Massagem relaxante/ });
    expect(within(sessao).getByText('R$ 120,00')).toBeInTheDocument();
    expect(within(massagem).getByText('R$ 1.234,50')).toBeInTheDocument();
  });

  it('marca o serviço ativo em verde e o inativo em cinza neutro', async () => {
    renderPage(SERVICES);

    const sessao = await screen.findByRole('row', { name: /Sessão de fisioterapia/ });
    const massagem = screen.getByRole('row', { name: /Massagem relaxante/ });

    expect(within(sessao).getByText('Ativo(a)')).toHaveAttribute('data-variant', 'success');
    expect(within(massagem).getByText('Inativo(a)')).toHaveAttribute('data-variant', 'muted');
  });

  it('leva o nome de cada serviço para a edição, em /servicos/:id/editar', async () => {
    renderPage(SERVICES);

    expect(await screen.findByRole('link', { name: 'Sessão de fisioterapia' })).toHaveAttribute(
      'href',
      '/servicos/s1/editar',
    );
    expect(screen.getByRole('link', { name: 'Massagem relaxante' })).toHaveAttribute(
      'href',
      '/servicos/s2/editar',
    );
  });

  it('oferece o lápis de editar em cada serviço, ativo ou inativo', async () => {
    renderPage(SERVICES);

    const edit = await screen.findByRole('link', { name: 'Editar Sessão de fisioterapia' });
    expect(edit).toHaveAttribute('href', '/servicos/s1/editar');
    expect(edit.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'Editar Massagem relaxante' })).toHaveAttribute(
      'href',
      '/servicos/s2/editar',
    );
  });

  it('não leva o endereço da lista para os links de editar', async () => {
    serve(SERVICES);
    renderServiceListPage(['/servicos?search=sessão']);
    await screen.findByText('Sessão de fisioterapia');

    expect(screen.getByRole('link', { name: 'Editar Sessão de fisioterapia' })).toHaveAttribute(
      'href',
      '/servicos/s1/editar',
    );
  });

  it('oferece a lixeira de excluir em cada serviço, ativo ou inativo', async () => {
    renderPage(SERVICES);

    const remove = await screen.findByRole('link', { name: 'Excluir Sessão de fisioterapia' });
    expect(remove).toHaveAttribute('href', '/servicos/s1/excluir');
    expect(remove.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'Excluir Massagem relaxante' })).toHaveAttribute(
      'href',
      '/servicos/s2/excluir',
    );
  });

  it('refaz a busca, uma vez, quando um serviço é excluído, tirando-o da lista', async () => {
    serve(SERVICES);
    renderServiceListPage();
    await screen.findByText('Massagem relaxante');
    mockList.mockResolvedValueOnce(listOf([SESSAO]));

    act(() => {
      serviceDeleted.publish({ id: 's2' });
    });

    await waitFor(() => expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument());
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(FIRST_PAGE, expect.any(AbortSignal));
  });

  it('refaz a busca, uma vez, quando um serviço é atualizado, mantendo as linhas até a resposta', async () => {
    serve(SERVICES);
    const { container } = renderServiceListPage();
    await screen.findByText('Massagem relaxante');
    const refetched = pending<ReturnType<typeof listOf>>();
    mockList.mockImplementationOnce(() => refetched.promise);

    act(() => {
      serviceUpdated.publish({ id: 's2' });
      expect(mockList).toHaveBeenCalledTimes(2);
      expect(mockList).toHaveBeenLastCalledWith(FIRST_PAGE, expect.any(AbortSignal));
    });

    expect(screen.getByText('Massagem relaxante')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();

    await act(async () => {
      refetched.resolve(listOf([SESSAO]));
      await refetched.promise;
    });

    expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument();
  });

  it('refaz a busca com os filtros da tela, uma vez, quando um serviço é criado, mantendo as linhas até a resposta', async () => {
    serve(SERVICES);
    const { container } = renderServiceListPage();
    await screen.findByText('Massagem relaxante');
    const refetched = pending<ReturnType<typeof listOf>>();
    mockList.mockImplementationOnce(() => refetched.promise);

    act(() => {
      serviceCreated.publish({ id: 's9' });
      expect(mockList).toHaveBeenCalledTimes(2);
      expect(mockList).toHaveBeenLastCalledWith(FIRST_PAGE, expect.any(AbortSignal));
    });

    expect(screen.getByText('Massagem relaxante')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();

    await act(async () => {
      refetched.resolve(listOf([SESSAO]));
      await refetched.promise;
    });

    expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument();
    expect(screen.getByText('Sessão de fisioterapia')).toBeInTheDocument();
  });

  it('limita o campo de busca ao que o backend aceita', async () => {
    renderPage(SERVICES);

    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveAttribute('maxlength', '254');
    await screen.findByText('Massagem relaxante');
  });

  it('mostra a falha com a mensagem do backend e o código, e não uma lista vazia, quando a busca falha', async () => {
    mockList.mockResolvedValue({
      ok: false,
      error: {
        status: 0,
        code: 'Server.Unavailable',
        title: 'O servidor está instável. Tente novamente em instantes.',
      },
    });

    renderServiceListPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar os serviços.');
    expect(alert).toHaveTextContent('O servidor está instável. Tente novamente em instantes.');
    expect(alert).toHaveTextContent('Código: Server.Unavailable');
    expect(screen.queryByText('Nenhum serviço ainda')).not.toBeInTheDocument();
  });

  it('repete a mesma busca a partir da falha, mostrando o esqueleto enquanto recarrega', async () => {
    const user = userEvent.setup();
    mockList.mockResolvedValueOnce(listOf(SERVICES));
    mockList.mockResolvedValueOnce({
      ok: false,
      error: { title: 'Sem conexão com o servidor. Tente novamente.' },
    });
    const retry = pending<ReturnType<typeof listOf>>();
    mockList.mockImplementationOnce(() => retry.promise);
    const { container } = renderServiceListPage();
    await screen.findByText('Massagem relaxante');
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'massa{Enter}');

    await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(mockList).toHaveBeenLastCalledWith(
      { ...FIRST_PAGE, search: 'massa' },
      expect.any(AbortSignal),
    );

    retry.resolve(listOf([MASSAGEM]));

    expect(await screen.findByText('Massagem relaxante')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('não afirma que não há cadastros quando a consulta inicial de ativos está vazia', async () => {
    renderPage([]);

    expect(
      await screen.findByText('Nenhum serviço encontrado com estes filtros.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum serviço ainda')).not.toBeInTheDocument();
    expect(screen.getByText('Altere os filtros ou selecione Todos na situação.')).toBeVisible();
  });

  it('oferece limpar os filtros quando a busca não encontra nada', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'zzz{Enter}');

    expect(
      await screen.findByText('Nenhum serviço encontrado com estes filtros.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Nenhum serviço ainda')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Limpar filtros' })).toHaveLength(2);
  });

  it('limpa a busca e o campo pela ação do estado vazio', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'zzz{Enter}');

    await screen.findByText('Nenhum serviço encontrado com estes filtros.');
    await user.click(screen.getAllByRole('button', { name: 'Limpar filtros' })[1]!);

    expect(await screen.findByText('Massagem relaxante')).toBeInTheDocument();
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('');
  });

  it('não busca enquanto a pessoa digita, só quando envia', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'sessão');

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Massagem relaxante')).toBeInTheDocument();
  });

  it('filtra pelo termo enviado e o escreve no endereço', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'sessão{Enter}');

    await waitFor(() => expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument());
    expect(screen.getByText('Sessão de fisioterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenLastCalledWith(
      { ...FIRST_PAGE, search: 'sessão' },
      expect.any(AbortSignal),
    );
    expect(decodeURIComponent(location() ?? '')).toBe('location: /servicos?search=sessão');
  });

  it('busca também pelo botão Buscar', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'sessão');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    await waitFor(() => expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument());
    expect(screen.getByText('Sessão de fisioterapia')).toBeInTheDocument();
  });

  describe('o endereço', () => {
    it('abre na busca, na página e no tamanho que ele traz, com o campo preenchido', async () => {
      serve(manyServices(87));
      renderServiceListPage(['/servicos?search=serviço&page=2&pageSize=10']);

      expect(await screen.findByText('Serviço 011')).toBeInTheDocument();
      expect(mockList).toHaveBeenCalledTimes(1);
      expect(mockList).toHaveBeenCalledWith(
        { ...FIRST_PAGE, search: 'serviço', page: 2, pageSize: 10 },
        expect.any(AbortSignal),
      );
      expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('serviço');
      expect(screen.getByRole('status')).toHaveTextContent('Exibindo 11–20 de 87 serviços');
    });

    it('fica em /servicos enquanto a lista está na busca, na página e no tamanho iniciais', async () => {
      renderPage(SERVICES);
      await screen.findByText('Massagem relaxante');

      expect(mockList).toHaveBeenCalledWith(FIRST_PAGE, expect.any(AbortSignal));
      expect(location()).toBe('location: /servicos');
    });

    it('escreve a última página que existe quando o endereço pede uma além do fim', async () => {
      serve(manyServices(25));
      renderServiceListPage(['/servicos?page=9']);

      expect(await screen.findByText('Serviço 021')).toBeInTheDocument();
      await waitFor(() => expect(location()).toBe('location: /servicos?page=2'));
    });

    it('tira a busca do endereço em "Limpar filtros", mantendo o tamanho', async () => {
      const user = userEvent.setup();
      serve(SERVICES);
      renderServiceListPage(['/servicos?search=sessão&pageSize=50']);
      await screen.findByText('Sessão de fisioterapia');

      await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));

      expect(location()).toBe('location: /servicos?pageSize=50');
    });

    it('não leva o endereço da lista para o link Novo serviço', async () => {
      serve(SERVICES);
      renderServiceListPage(['/servicos?search=sessão']);
      await screen.findByText('Sessão de fisioterapia');

      expect(screen.getByRole('link', { name: 'Novo serviço' })).toHaveAttribute(
        'href',
        '/servicos/novo',
      );
    });
  });

  it('lista tudo de novo quando a busca é enviada em branco', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'sessão{Enter}');
    await waitFor(() => expect(screen.queryByText('Massagem relaxante')).not.toBeInTheDocument());

    await user.clear(screen.getByLabelText(SEARCH_LABEL));
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Massagem relaxante')).toBeInTheDocument();
    expect(mockList).toHaveBeenLastCalledWith(FIRST_PAGE, expect.any(AbortSignal));
  });

  it('muda de página e de tamanho, pedindo a página certa ao backend', async () => {
    const user = userEvent.setup();
    renderPage(manyServices(87));
    await screen.findByText('Serviço 001');

    await user.click(await screen.findByRole('combobox', { name: PAGE_SIZE_LABEL }));
    await user.click(await screen.findByRole('option', { name: '10' }));
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(11));
    await user.click(screen.getByRole('button', { name: 'Ir para a página 3' }));

    expect(await screen.findByText('Serviço 021')).toBeInTheDocument();
    expect(mockList).toHaveBeenLastCalledWith(
      { ...FIRST_PAGE, page: 3, pageSize: 10 },
      expect.any(AbortSignal),
    );
  });

  it('inicia com Ativos e permite limpar uma busca ainda não aplicada', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveTextContent('Ativos');
    const clear = within(screen.getByRole('search')).getByRole('button', {
      name: 'Limpar filtros',
    });
    expect(clear).toBeDisabled();

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'rascunho');
    expect(screen.getByText('Alterações não aplicadas')).toBeVisible();
    expect(clear).toBeEnabled();
    await user.click(clear);

    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('');
    expect(screen.queryByText('Alterações não aplicadas')).not.toBeInTheDocument();
    expect(mockList).toHaveBeenLastCalledWith(FIRST_PAGE, expect.any(AbortSignal));
  });

  it('combina uma categoria e uma etiqueta com a situação e a busca somente ao enviar', async () => {
    const user = userEvent.setup();
    serve(manyServices(45));
    renderServiceListPage(['/servicos?page=2']);
    await screen.findByText('Serviço 021');
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'Serviço');
    await user.click(screen.getByRole('combobox', { name: 'Situação' }));
    await user.click(await screen.findByRole('option', { name: 'Todos' }));
    await user.click(screen.getByRole('combobox', { name: 'Categoria' }));
    await user.click(await screen.findByRole('option', { name: 'Fisioterapia' }));
    await user.click(screen.getByRole('combobox', { name: 'Etiqueta' }));
    await user.click(await screen.findByRole('option', { name: 'Popular' }));

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(location()).toBe('location: /servicos?page=2');
    expect(screen.queryByRole('button', { name: 'Nova categoria' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nova etiqueta' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    await screen.findByText('Serviço 001');
    const expected = {
      ...FIRST_PAGE,
      search: 'Serviço',
      status: 'all',
      categoryId: 'c1',
      tagId: 't1',
    };
    expect(mockList).toHaveBeenLastCalledWith(expected, expect.any(AbortSignal));
    const params = new URLSearchParams(location()?.split('?')[1]);
    expect(Object.fromEntries(params)).toEqual({
      search: 'Serviço',
      status: 'all',
      categoryId: 'c1',
      tagId: 't1',
    });
    expect(screen.queryByText('Alterações não aplicadas')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(SEARCH_LABEL));
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'rascunho');
    await user.click(screen.getByRole('button', { name: 'Ir para a página 2' }));
    await screen.findByText('Serviço 021');
    expect(mockList).toHaveBeenLastCalledWith({ ...expected, page: 2 }, expect.any(AbortSignal));
    await user.click(screen.getByRole('combobox', { name: PAGE_SIZE_LABEL }));
    await user.click(await screen.findByRole('option', { name: '10' }));
    await screen.findByText('Serviço 001');
    expect(mockList).toHaveBeenLastCalledWith(
      { ...expected, pageSize: 10 },
      expect.any(AbortSignal),
    );
  });

  it('restaura os nomes de categoria e etiqueta da URL sem buscar serviços novamente', async () => {
    serve(SERVICES);
    renderServiceListPage(['/servicos?search=2&status=inactive&categoryId=c1&tagId=t1']);

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('Fisioterapia'),
    );
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('Popular');
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveTextContent('Inativos');
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('2');
    expect(mockCategoryGet).toHaveBeenCalledWith('c1', expect.any(AbortSignal));
    expect(mockTagGet).toHaveBeenCalledWith('t1', expect.any(AbortSignal));
    expect(mockList).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledWith(
      { ...FIRST_PAGE, search: '2', status: 'inactive', categoryId: 'c1', tagId: 't1' },
      expect.any(AbortSignal),
    );
  });

  it('limpa todos os filtros, volta aos ativos e à primeira página e preserva o tamanho', async () => {
    const user = userEvent.setup();
    serve(manyServices(120));
    renderServiceListPage(['/servicos?status=all&categoryId=c1&tagId=t1&page=2&pageSize=50']);
    await screen.findByText('Serviço 051');
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('Fisioterapia'),
    );
    await user.click(
      within(screen.getByRole('search')).getByRole('button', { name: 'Limpar filtros' }),
    );

    await screen.findByText('Serviço 001');
    expect(mockList).toHaveBeenLastCalledWith(
      { ...FIRST_PAGE, pageSize: 50 },
      expect.any(AbortSignal),
    );
    expect(location()).toBe('location: /servicos?pageSize=50');
    expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveTextContent('Ativos');
  });

  it('não restaura uma seleção limpa enquanto o nome ainda estava carregando', async () => {
    const user = userEvent.setup();
    const category = pending<{ ok: true; data: { id: string; name: string } }>();
    mockCategoryGet.mockReturnValueOnce(category.promise);
    serve(SERVICES);
    renderServiceListPage(['/servicos?categoryId=c1']);
    await screen.findByText('Massagem relaxante');
    await user.click(
      within(screen.getByRole('search')).getByRole('button', { name: 'Limpar filtros' }),
    );
    await act(async () => {
      category.resolve({ ok: true, data: { id: 'c1', name: 'Fisioterapia' } });
      await category.promise;
    });

    expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('');
    expect(location()).toBe('location: /servicos');
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it('mantém um filtro indisponível visível e removível quando seu nome não pode ser carregado', async () => {
    const user = userEvent.setup();
    const error = { status: 404, code: 'Category.NotFound', title: 'Categoria não encontrada.' };
    mockCategoryGet.mockResolvedValueOnce({ ok: false, error });
    mockTagGet.mockResolvedValueOnce({ ok: false, error: { ...error, code: 'Tag.NotFound' } });
    serve(SERVICES);
    renderServiceListPage(['/servicos?categoryId=c1&tagId=t1']);

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue(
        'Categoria indisponível',
      ),
    );
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('Etiqueta indisponível');
    expect(mockServerError).toHaveBeenCalledWith(
      'Não foi possível carregar a categoria selecionada',
      error,
    );
    expect(mockList).toHaveBeenCalledWith(
      { ...FIRST_PAGE, categoryId: 'c1', tagId: 't1' },
      expect.any(AbortSignal),
    );
    await user.click(
      within(screen.getByRole('search')).getByRole('button', { name: 'Limpar filtros' }),
    );
    expect(screen.getByRole('combobox', { name: 'Categoria' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Etiqueta' })).toHaveValue('');
  });

  it('oferece repetir o carregamento das opções quando o seletor de categoria falha', async () => {
    const user = userEvent.setup();
    mockCategoryList.mockResolvedValueOnce({
      ok: false,
      error: { status: 0, code: 'Network', title: 'Sem conexão.' },
    });
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    await user.click(screen.getByRole('combobox', { name: 'Categoria' }));
    await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('option', { name: 'Fisioterapia' })).toBeVisible();
    expect(mockCategoryList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('envia a busca numérica sem interpretar o código no front-end', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    await user.type(screen.getByLabelText(SEARCH_LABEL), ' 00123 {Enter}');
    expect(mockList).toHaveBeenLastCalledWith(
      { ...FIRST_PAGE, search: '00123' },
      expect.any(AbortSignal),
    );
    expect(screen.getByLabelText(SEARCH_LABEL)).toHaveValue('00123');
  });

  it('considera Ativos quando a URL traz uma situação desconhecida', async () => {
    serve(SERVICES);
    renderServiceListPage(['/servicos?status=unknown']);
    await screen.findByText('Massagem relaxante');
    expect(screen.getByRole('combobox', { name: 'Situação' })).toHaveTextContent('Ativos');
    expect(mockList).toHaveBeenCalledWith(FIRST_PAGE, expect.any(AbortSignal));
  });

  it('ignora falhas tardias do carregamento dos nomes depois de sair da lista', async () => {
    const category = pending<{ ok: false; error: { status: number; code: string } }>();
    mockCategoryGet.mockReturnValueOnce(category.promise);
    serve(SERVICES);
    const { unmount } = renderServiceListPage(['/servicos?categoryId=c1']);
    await screen.findByText('Massagem relaxante');
    const signal = mockCategoryGet.mock.calls[0]![1] as AbortSignal;
    unmount();

    await act(async () => {
      category.resolve({ ok: false, error: { status: 0, code: 'Network' } });
      await category.promise;
    });

    expect(signal.aborted).toBe(true);
    expect(mockServerError).not.toHaveBeenCalled();
  });

  it('oferece o cadastro inicial apenas quando Todos também não retorna serviços', async () => {
    const user = userEvent.setup();
    renderPage([]);
    await screen.findByText('Nenhum serviço encontrado com estes filtros.');
    await user.click(screen.getByRole('combobox', { name: 'Situação' }));
    await user.click(await screen.findByRole('option', { name: 'Todos' }));
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Nenhum serviço ainda')).toBeInTheDocument();
    expect(screen.getByText('Use o botão Novo serviço para cadastrar o primeiro.')).toBeVisible();
  });
});
