import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation, type RouteObject } from 'react-router';
import { toast } from '@/shared/ui/toast';
import { routerAt } from '@/test/renderRoutes';
import { pending } from '@/test/pending';
import type { Service } from '../../../model/service';
import type { ServiceList } from '../../../model/serviceList';
import { INITIAL_SERVICE_LIST_FILTERS } from '../../../model/serviceListFilters';
import { ServiceListPage } from '../ServiceListPage/ServiceListPage';
import { ServiceDeletePage } from './ServiceDeletePage';

const { mockList, mockGet, mockDelete } = vi.hoisted(() => ({
  mockList: vi.fn(),
  mockGet: vi.fn(),
  mockDelete: vi.fn(),
}));

vi.mock('../../../api/servicesRepository', () => ({
  servicesRepository: { list: mockList, get: mockGet, delete: mockDelete },
}));

const SESSAO: Service = {
  id: 's1',
  code: 1,
  name: 'Sessão de fisioterapia',
  description: null,
  duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
  scheduleBuffer: { beforeMinutes: 0, afterMinutes: 0 },
  pricing: { price: 120 },
  categoryId: null,
  categoryName: null,
  tags: [],
  status: 'active',
  modality: { attendsInPerson: true, attendsOnline: false },
  patientGuidance: {},
  returnSuggestionDays: null,
};

const MASSAGEM: Service = {
  ...SESSAO,
  id: 's2',
  code: 2,
  name: 'Massagem relaxante',
  status: 'inactive',
};

const SERVICES = [SESSAO, MASSAGEM];

const SESSAO_CONFIRMATION = 'Tem certeza que deseja excluir Sessão de fisioterapia?';

function listOf(items: Service[], totalCount = items.length): { ok: true; data: ServiceList } {
  return { ok: true, data: { items, totalCount, page: 1, pageSize: 20 } };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`location: ${location.pathname}${location.search}`}</div>;
}

function routes(): RouteObject[] {
  return [
    {
      path: '/servicos',
      handle: { crumb: 'Serviços' },
      element: (
        <>
          <ServiceListPage />
          <LocationProbe />
        </>
      ),
      children: [{ path: ':id/excluir', element: <ServiceDeletePage /> }],
    },
  ];
}

function renderAt(initialEntries: string[]) {
  return render(routerAt(routes(), initialEntries));
}

function location() {
  return screen.getByTestId('location').textContent;
}

async function openDeletionOfSessao(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByText('Sessão de fisioterapia');
  await user.click(screen.getByRole('link', { name: 'Excluir Sessão de fisioterapia' }));
  await screen.findByText(SESSAO_CONFIRMATION);
}

describe('ServiceDeletePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockList.mockResolvedValue(listOf(SERVICES));
    mockGet.mockImplementation((id: string) => {
      const service = SERVICES.find((candidate) => candidate.id === id);
      return Promise.resolve(
        service
          ? { ok: true, data: service }
          : {
              ok: false,
              error: {
                status: 404,
                code: 'Service.NotFound',
                title: "Serviço 'missing' não foi encontrado.",
              },
            },
      );
    });
  });

  it('abre a confirmação sobre a lista, com o nome do serviço clicado', async () => {
    const user = userEvent.setup();
    renderAt(['/servicos']);

    await openDeletionOfSessao(user);

    expect(screen.getByRole('heading', { name: 'Excluir serviço?' })).toBeInTheDocument();
    expect(screen.getByText('Essa ação não pode ser desfeita.')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Serviços', hidden: true })).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('s1', expect.any(AbortSignal));
  });

  it('abre por link direto buscando o serviço, inclusive um inativo', async () => {
    renderAt(['/servicos/s2/excluir']);

    expect(
      await screen.findByText('Tem certeza que deseja excluir Massagem relaxante?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled();
  });

  it('anuncia o carregamento e mantém Excluir desabilitado até o serviço chegar', async () => {
    const loading = pending<{ ok: true; data: Service }>();
    mockGet.mockReturnValue(loading.promise);
    renderAt(['/servicos/s1/excluir']);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('status')).toHaveTextContent('Carregando…');
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeDisabled();

    loading.resolve({ ok: true, data: SESSAO });

    expect(await screen.findByText(SESSAO_CONFIRMATION)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled();
  });

  it('não nomeia nem deixa excluir o serviço anterior quando o id da rota muda e o novo ainda carrega', async () => {
    const router = createMemoryRouter(routes(), { initialEntries: ['/servicos/s1/excluir'] });
    render(<RouterProvider router={router} />);
    expect(await screen.findByText(SESSAO_CONFIRMATION)).toBeInTheDocument();
    const loading = pending<{ ok: true; data: Service }>();
    mockGet.mockReturnValue(loading.promise);

    await act(() => router.navigate('/servicos/s2/excluir'));

    expect(screen.queryByText(SESSAO_CONFIRMATION)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeDisabled();

    loading.resolve({ ok: true, data: MASSAGEM });

    expect(
      await screen.findByText('Tem certeza que deseja excluir Massagem relaxante?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeEnabled();
  });

  it('aborta a requisição em andamento quando o diálogo some', async () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    const { unmount } = renderAt(['/servicos/s1/excluir']);
    await screen.findByRole('dialog');
    const signal = (mockGet.mock.calls as [string, AbortSignal][])[0]?.[1];
    expect(signal?.aborted).toBe(false);

    unmount();

    expect(signal?.aborted).toBe(true);
  });

  it('no StrictMode aborta a primeira das duas requisições de desenvolvimento e mantém a segunda', async () => {
    render(<StrictMode>{routerAt(routes(), ['/servicos/s1/excluir'])}</StrictMode>);

    expect(await screen.findByText(SESSAO_CONFIRMATION)).toBeInTheDocument();
    const signals = (mockGet.mock.calls as [string, AbortSignal][]).map(([, signal]) => signal);
    expect(signals).toHaveLength(2);
    expect(signals[0]?.aborted).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
  });

  it('exclui o serviço, avisa, recarrega a lista e volta a ela com a busca', async () => {
    const user = userEvent.setup();
    const toastAddSpy = vi.spyOn(toast, 'add');
    mockDelete.mockResolvedValue({ ok: true, data: undefined });
    renderAt(['/servicos?search=a']);
    await openDeletionOfSessao(user);
    mockList.mockResolvedValue(listOf([MASSAGEM]));

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(mockDelete).toHaveBeenCalledWith('s1');
    await waitFor(() => expect(mockList).toHaveBeenCalledTimes(2));
    expect(mockList).toHaveBeenLastCalledWith(
      { ...INITIAL_SERVICE_LIST_FILTERS, search: 'a', page: 1, pageSize: 20 },
      expect.any(AbortSignal),
    );
    await waitFor(() =>
      expect(screen.queryByText('Sessão de fisioterapia')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(location()).toBe('location: /servicos?search=a'));
    expect(screen.queryByRole('heading', { name: 'Excluir serviço?' })).not.toBeInTheDocument();
    expect(toastAddSpy).toHaveBeenCalledWith({
      title: 'Serviço excluído',
      description: 'O serviço Sessão de fisioterapia foi excluído.',
      type: 'success',
    });
    toastAddSpy.mockRestore();
  });

  it.each(['antes', 'depois'] as const)(
    'mantém a página corrigida e a busca no endereço quando a resposta da última página chega %s de o diálogo fechar',
    async (timing) => {
      const user = userEvent.setup();
      const refresh = pending<ReturnType<typeof listOf>>();
      mockList
        .mockResolvedValueOnce(listOf([SESSAO], 21))
        .mockReturnValueOnce(timing === 'antes' ? Promise.resolve(listOf([], 20)) : refresh.promise)
        .mockResolvedValue(listOf([MASSAGEM], 20));
      mockDelete.mockResolvedValue({ ok: true, data: undefined });
      const router = createMemoryRouter(routes(), {
        initialEntries: ['/servicos?search=a&page=2'],
      });
      render(<RouterProvider router={router} />);
      await openDeletionOfSessao(user);

      await user.click(screen.getByRole('button', { name: 'Excluir' }));
      await waitFor(() =>
        expect(screen.queryByRole('heading', { name: 'Excluir serviço?' })).not.toBeInTheDocument(),
      );
      if (timing === 'depois') {
        await act(async () => {
          refresh.resolve(listOf([], 20));
          await refresh.promise;
        });
      }

      await screen.findByText('Massagem relaxante');
      await waitFor(() => expect(location()).toBe('location: /servicos?search=a'));
      expect(mockList).toHaveBeenCalledTimes(3);
      expect(mockList).toHaveBeenLastCalledWith(
        { ...INITIAL_SERVICE_LIST_FILTERS, search: 'a', page: 1, pageSize: 20 },
        expect.any(AbortSignal),
      );

      await act(() => router.navigate(-1));

      expect(location()).toBe('location: /servicos?search=a');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    },
  );

  it('mostra o motivo do backend ao pé da letra e mantém o serviço quando a exclusão é recusada', async () => {
    const user = userEvent.setup();
    const reason = 'Não é possível excluir este serviço porque ele tem agendamentos registrados.';
    mockDelete.mockResolvedValue({
      ok: false,
      error: { status: 409, code: 'Service.HasAppointments', title: reason },
    });
    renderAt(['/servicos']);
    await openDeletionOfSessao(user);

    await user.click(screen.getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByText('Não é possível excluir')).toBeInTheDocument();
    expect(screen.getByText(reason)).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Sessão de fisioterapia')).toBeInTheDocument();
  });

  it('fecha sem excluir ao clicar em Cancelar, com a busca ainda no endereço', async () => {
    const user = userEvent.setup();
    renderAt(['/servicos?search=a']);
    await openDeletionOfSessao(user);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mockDelete).not.toHaveBeenCalled();
    await waitFor(() => expect(location()).toBe('location: /servicos?search=a'));
    expect(screen.getByText('Sessão de fisioterapia')).toBeInTheDocument();
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it('volta à lista depois de excluir, para o botão Voltar do navegador não reabrir a confirmação', async () => {
    const user = userEvent.setup();
    mockDelete.mockResolvedValue({ ok: true, data: undefined });
    const router = createMemoryRouter(routes(), { initialEntries: ['/servicos'] });
    render(<RouterProvider router={router} />);
    await openDeletionOfSessao(user);

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(location()).toBe('location: /servicos'));

    await act(() => router.navigate(-1));

    expect(location()).toBe('location: /servicos');
    expect(screen.queryByRole('heading', { name: 'Excluir serviço?' })).not.toBeInTheDocument();
  });

  it('avisa com a mensagem do backend e vai à lista quando o serviço não pode ser aberto', async () => {
    const serverErrorSpy = vi.spyOn(toast, 'serverError');
    renderAt(['/servicos/missing/excluir?search=a']);

    await waitFor(() =>
      expect(serverErrorSpy).toHaveBeenCalledWith('Não foi possível abrir o serviço', {
        status: 404,
        code: 'Service.NotFound',
        title: "Serviço 'missing' não foi encontrado.",
      }),
    );
    await waitFor(() => expect(location()).toBe('location: /servicos'));
    expect(mockDelete).not.toHaveBeenCalled();
    serverErrorSpy.mockRestore();
  });
});
