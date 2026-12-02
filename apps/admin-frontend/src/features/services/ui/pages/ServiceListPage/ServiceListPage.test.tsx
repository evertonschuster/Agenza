import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router';
import { routerAt } from '@/test/renderRoutes';
import { pending } from '@/test/pending';
import type { Service } from '../../../model/service';
import { serviceCreated, serviceDeleted, serviceUpdated } from '../../../model/serviceEvents';
import type { ServiceList } from '../../../model/serviceList';
import type { ServiceListQuery } from '../../../model/serviceListFilters';
import { ServiceListPage } from './ServiceListPage';

const { mockList } = vi.hoisted(() => ({ mockList: vi.fn() }));

vi.mock('../../../api/servicesRepository', () => ({
  servicesRepository: { list: mockList },
}));

const SEARCH_LABEL = 'Buscar serviços por nome';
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

const FIRST_PAGE: ServiceListQuery = { search: '', page: 1, pageSize: 20 };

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
      { search: 'massa', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );

    retry.resolve(listOf([MASSAGEM]));

    expect(await screen.findByText('Massagem relaxante')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('diz que ainda não há serviços, sem ação de busca, quando a lista está vazia e nada foi buscado', async () => {
    renderPage([]);

    expect(await screen.findByText('Nenhum serviço ainda')).toBeInTheDocument();
    expect(screen.getByText('Use o botão Novo serviço para cadastrar o primeiro.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Limpar busca' })).not.toBeInTheDocument();
  });

  it('cita o termo buscado, e oferece limpar, quando a busca não encontra nada', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');

    await user.type(screen.getByLabelText(SEARCH_LABEL), 'zzz{Enter}');

    expect(await screen.findByText('Nenhum serviço encontrado para «zzz»')).toBeInTheDocument();
    expect(screen.queryByText('Nenhum serviço ainda')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar busca' })).toBeInTheDocument();
  });

  it('limpa a busca e o campo, e lista tudo de novo, em "Limpar busca"', async () => {
    const user = userEvent.setup();
    renderPage(SERVICES);
    await screen.findByText('Massagem relaxante');
    await user.type(screen.getByLabelText(SEARCH_LABEL), 'zzz{Enter}');

    await user.click(await screen.findByRole('button', { name: 'Limpar busca' }));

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
      { search: 'sessão', page: 1, pageSize: 20 },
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
        { search: 'serviço', page: 2, pageSize: 10 },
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
      { search: '', page: 3, pageSize: 10 },
      expect.any(AbortSignal),
    );
  });
});
