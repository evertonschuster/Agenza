import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, useLocation } from 'react-router';
import { routerAt } from '@/test/renderRoutes';
import { pending } from '@/test/pending';
import { toast } from '@/shared/ui/toast';
import type { Service } from '../../../model/service';
import { ServiceFormPage } from './ServiceFormPage';

const {
  mockCreate,
  mockGet,
  mockUpdate,
  mockListTags,
  mockListCategories,
  mockCreateCategory,
  mockDeactivate,
  mockReactivate,
} = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockGet: vi.fn(),
  mockUpdate: vi.fn(),
  mockListTags: vi.fn(),
  mockListCategories: vi.fn(),
  mockCreateCategory: vi.fn(),
  mockDeactivate: vi.fn(),
  mockReactivate: vi.fn(),
}));

vi.mock('../../../api/servicesRepository', () => ({
  servicesRepository: {
    create: mockCreate,
    get: mockGet,
    update: mockUpdate,
    deactivate: mockDeactivate,
    reactivate: mockReactivate,
  },
}));

vi.mock('@/features/categories/api/categoriesRepository', () => ({
  categoriesRepository: { list: mockListCategories, create: mockCreateCategory },
}));

vi.mock('@/features/tags/api/tagsRepository', () => ({
  tagsRepository: { list: mockListTags, create: vi.fn() },
}));

const CATEGORY_ID = '0197f2a0-0000-7000-8000-0000000000c1';
const CATEGORY = { id: CATEGORY_ID, name: 'Fisioterapia' };
const TAG = { id: 't1', name: 'Popular', color: '#7c5cbf', description: null };

const CREATED = { id: 's1', name: 'Sessão de fisioterapia' } as Service;

const EXISTING: Service = {
  id: 's1',
  code: 7,
  name: 'Sessão de fisioterapia',
  description: 'Atendimento individual.',
  duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
  scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
  pricing: { price: 120.5, maxDiscountPercentage: 15 },
  categoryId: CATEGORY_ID,
  categoryName: 'Fisioterapia',
  tags: [{ id: 't1', name: 'Popular', color: '#7c5cbf' }],
  status: 'active',
  modality: { attendsInPerson: true, attendsOnline: true },
  patientGuidance: { before: 'Use roupa confortável.', after: null },
  returnSuggestionDays: 7,
};

function pageOf(items: unknown[]) {
  return { ok: true, data: { items, totalCount: items.length, page: 1, pageSize: 20 } };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderPage(entry = '/servicos/novo') {
  return render(
    routerAt(
      [
        {
          element: (
            <>
              <Outlet />
              <LocationProbe />
            </>
          ),
          children: [
            {
              path: 'servicos',
              handle: { crumb: 'Serviços' },
              children: [
                { index: true, element: <h1>Lista de serviços</h1> },
                { path: 'novo', handle: { crumb: 'Novo serviço' }, element: <ServiceFormPage /> },
                {
                  path: ':id/editar',
                  handle: { crumb: 'Editar serviço' },
                  element: <ServiceFormPage />,
                },
              ],
            },
          ],
        },
      ],
      [entry],
    ),
  );
}

async function fillRequired(user: ReturnType<typeof userEvent.setup>, name: string, price: string) {
  await user.type(screen.getByLabelText('Nome'), name);
  await user.type(screen.getByRole('textbox', { name: 'Preço' }), price);
  await user.type(screen.getByLabelText('Duração mínima'), '30');
  await user.type(screen.getByLabelText('Duração padrão'), '45');
  await user.type(screen.getByLabelText('Duração máxima'), '60');
  await user.click(screen.getByRole('checkbox', { name: 'Presencial' }));
}

function lastPayload() {
  return mockCreate.mock.calls.at(-1)?.[0] as Record<string, unknown>;
}

describe('ServiceFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({ ok: true, data: CREATED });
    mockListTags.mockResolvedValue(pageOf([TAG]));
    mockListCategories.mockResolvedValue(pageOf([CATEGORY]));
  });

  it('abre como página inteira, com todas as seções do cadastro', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Novo serviço', level: 1 })).toBeInTheDocument();
    for (const label of ['Nome', 'Descrição', 'Categoria', 'Etiquetas']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    for (const title of ['Atendimento', 'Preço', 'Orientações para a pessoa', 'Retorno']) {
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('não envia sem nome nem preço e mostra os dois erros nos campos', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('O nome do serviço é obrigatório.')).toBeInTheDocument();
    expect(screen.getByText('Informe o preço do serviço.')).toBeInTheDocument();
    expect(screen.getByText('Informe a duração padrão.')).toBeInTheDocument();
    expect(
      screen.getByText('Escolha se o serviço é presencial, online ou os dois.'),
    ).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('cadastra, avisa e volta para a lista', async () => {
    const user = userEvent.setup();
    const toastSpy = vi.spyOn(toast, 'add');
    renderPage();

    await fillRequired(user, 'Sessão de fisioterapia', '120,50');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/servicos'));
    expect(lastPayload()).toMatchObject({
      name: 'Sessão de fisioterapia',
      pricing: { price: 120.5, maxDiscountPercentage: 0 },
      categoryId: null,
      tagIds: [],
      modality: { attendsInPerson: true, attendsOnline: false },
      returnSuggestionDays: null,
    });
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Serviço cadastrado', type: 'success' }),
    );
    toastSpy.mockRestore();
  });

  it('envia a categoria e a etiqueta escolhidas', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillRequired(user, 'Massagem', '180');
    await user.click(screen.getByLabelText('Categoria'));
    await user.click(await screen.findByRole('option', { name: 'Fisioterapia' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByLabelText('Etiquetas'));
    await user.click(await screen.findByRole('option', { name: 'Popular' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(lastPayload()).toMatchObject({ categoryId: CATEGORY_ID, tagIds: ['t1'] });
  });

  it('cadastra uma categoria pelo seletor e a envia com o serviço', async () => {
    const user = userEvent.setup();
    mockListCategories.mockResolvedValue(pageOf([]));
    mockCreateCategory.mockResolvedValue({ ok: true, data: { id: 'c9', name: 'Pilates' } });
    renderPage();

    await fillRequired(user, 'Aula de pilates', '90');
    await user.type(screen.getByLabelText('Categoria'), 'Pilates');
    await user.click(await screen.findByRole('button', { name: 'Criar categoria «Pilates»' }));
    await user.click(await screen.findByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('button', { name: 'Remover Pilates' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(mockCreateCategory).toHaveBeenCalledWith({ name: 'Pilates' });
    expect(lastPayload()).toMatchObject({ categoryId: 'c9' });
  });

  it('envia o serviço sem categoria depois de remover a categoria escolhida', async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({ ok: true, data: EXISTING });
    mockGet.mockResolvedValue({ ok: true, data: EXISTING });
    renderPage('/servicos/s1/editar');

    await user.click(await screen.findByRole('button', { name: 'Remover Fisioterapia' }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(mockUpdate.mock.calls.at(-1)?.[1]).toMatchObject({ categoryId: null });
  });

  it('mostra o campo de dias só quando o retorno está marcado e envia o valor', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.queryByLabelText('Sugerir retorno em')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: 'Sugerir retorno depois do atendimento' }),
    );
    await user.type(screen.getByLabelText('Sugerir retorno em'), '30');
    await fillRequired(user, 'Limpeza de pele', '220');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(lastPayload()).toMatchObject({ returnSuggestionDays: 30 });
  });

  it('mostra a faixa de agenda ocupada, da duração mínima à máxima, com preparo e intervalo', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Duração mínima'), '30');
    await user.type(screen.getByLabelText('Duração padrão'), '45');
    await user.type(screen.getByLabelText('Duração máxima'), '60');

    await user.clear(screen.getByLabelText('Preparo antes'));
    await user.type(screen.getByLabelText('Preparo antes'), '5');
    await user.clear(screen.getByLabelText('Intervalo depois'));
    await user.type(screen.getByLabelText('Intervalo depois'), '10');

    expect(screen.getByText(/Sua agenda fica ocupada por/)).toHaveTextContent('de 45 a 75 min');
  });

  it('mantém a faixa de agenda ocupada em ordem crescente quando a mínima passa da máxima', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Duração mínima'), '60');
    await user.type(screen.getByLabelText('Duração máxima'), '20');
    await user.clear(screen.getByLabelText('Preparo antes'));
    await user.type(screen.getByLabelText('Preparo antes'), '10');

    expect(screen.getByText(/Sua agenda fica ocupada por/)).toHaveTextContent('de 30 a 70 min');
  });

  it('mostra o menor valor com desconto a partir do preço e do desconto máximo', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox', { name: 'Preço' }), '200');
    await user.type(screen.getByLabelText('Desconto máximo'), '15');

    expect(screen.getByText(/Menor valor com desconto/)).toHaveTextContent('R$ 170,00');
  });

  it('mostra a porcentagem com vírgula e calcula o menor valor com desconto fracionário', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox', { name: 'Preço' }), '200');
    await user.type(screen.getByLabelText('Desconto máximo'), '15,5');

    const preview = screen.getByText(/Menor valor com desconto/);
    expect(preview).toHaveTextContent('até 15,5% de R$ 200,00');
    expect(preview).toHaveTextContent('R$ 169,00');
  });

  it('não calcula o menor valor quando o desconto digitado é inválido', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByRole('textbox', { name: 'Preço' }), '120');
    await user.type(screen.getByLabelText('Desconto máximo'), '150');

    expect(screen.queryByText(/Menor valor com desconto:/)).not.toBeInTheDocument();
    expect(
      screen.getByText('Corrija o desconto máximo para ver o menor valor com desconto.'),
    ).toBeInTheDocument();
  });

  it('mostra no banner o nome repetido, que o backend envia sem campo, e não sai da página', async () => {
    const user = userEvent.setup();
    mockCreate.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'Service.DuplicateName',
        title: "Já existe um serviço chamado 'X'.",
      },
    });
    renderPage();

    await fillRequired(user, 'X', '10');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText("Já existe um serviço chamado 'X'.")).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/novo');
  });

  it('avisa que o serviço fica sem cobrança quando o preço é zero, e ainda deixa salvar', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillRequired(user, 'Avaliação inicial', '0');

    expect(screen.getByText('Serviço sem cobrança.')).toBeInTheDocument();
    expect(screen.queryByText(/Menor valor com desconto:/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(lastPayload()).toMatchObject({ pricing: { price: 0, maxDiscountPercentage: 0 } });
  });

  it('cancela e volta para a lista sem enviar quando nada foi preenchido', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('pede confirmação ao cancelar com o formulário alterado e fica na página se a pessoa continuar editando', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Nome'), 'Massagem');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Descartar alterações?' });
    await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/novo');
    expect(screen.getByLabelText('Nome')).toHaveValue('Massagem');
  });

  it('descarta o que foi preenchido e volta para a lista quando a pessoa confirma', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Nome'), 'Massagem');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Descartar alterações?' });
    await user.click(within(dialog).getByRole('button', { name: 'Descartar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('também pede confirmação ao sair pelo link do cabeçalho com o formulário alterado', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText('Nome'), 'Massagem');
    const trail = within(screen.getByRole('navigation', { name: 'Caminho de navegação' }));
    await user.click(trail.getByRole('link', { name: 'Serviços' }));

    expect(
      await screen.findByRole('dialog', { name: 'Descartar alterações?' }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/novo');
  });

  it('não pergunta nada ao voltar para a lista depois de salvar', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillRequired(user, 'Sessão de fisioterapia', '120');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('avisa o navegador antes de fechar a aba com o formulário alterado', async () => {
    const user = userEvent.setup();
    renderPage();

    const untouched = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(untouched);
    expect(untouched.defaultPrevented).toBe(false);

    await user.type(screen.getByLabelText('Nome'), 'Massagem');

    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
  });

  it('mostra o caminho de volta para Serviços no cabeçalho', () => {
    renderPage();

    const trail = within(screen.getByRole('navigation', { name: 'Caminho de navegação' }));
    expect(trail.getByRole('link', { name: 'Serviços' })).toHaveAttribute('href', '/servicos');
  });
});

describe('ServiceFormPage ao editar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({ ok: true, data: EXISTING });
    mockUpdate.mockResolvedValue({ ok: true, data: EXISTING });
    mockListTags.mockResolvedValue(pageOf([TAG]));
    mockListCategories.mockResolvedValue(pageOf([CATEGORY]));
  });

  it('pede o serviço da rota ao backend e mostra o título Editar serviço', async () => {
    renderPage('/servicos/s1/editar');

    expect(await screen.findByDisplayValue('Sessão de fisioterapia')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('s1', expect.any(AbortSignal));
    expect(screen.getByRole('heading', { name: 'Editar serviço', level: 1 })).toBeInTheDocument();
  });

  it('mostra o esqueleto e não deixa salvar enquanto o serviço carrega', async () => {
    const loading = pending<{ ok: true; data: Service }>();
    mockGet.mockImplementationOnce(() => loading.promise);

    renderPage('/servicos/s1/editar');

    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
    expect(document.querySelectorAll('[aria-busy="true"]')).toHaveLength(1);

    loading.resolve({ ok: true, data: EXISTING });

    expect(await screen.findByLabelText('Nome')).toHaveValue('Sessão de fisioterapia');
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('desenha o esqueleto com as mesmas seções do formulário, já com os títulos no lugar', async () => {
    const loading = pending<{ ok: true; data: Service }>();
    mockGet.mockImplementationOnce(() => loading.promise);

    renderPage('/servicos/s1/editar');

    for (const title of ['Atendimento', 'Preço', 'Orientações para a pessoa', 'Retorno']) {
      expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    }
    expect(
      screen.getByText('Texto simples, para a pessoa ler antes e depois do atendimento.'),
    ).toBeVisible();
    expect(document.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(20);

    loading.resolve({ ok: true, data: EXISTING });
    await screen.findByLabelText('Nome');
    expect(document.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('preenche todos os campos com o serviço, com vírgula decimal e duas casas no preço', async () => {
    renderPage('/servicos/s1/editar');

    expect(await screen.findByLabelText('Nome')).toHaveValue('Sessão de fisioterapia');
    expect(screen.getByLabelText('Descrição')).toHaveValue('Atendimento individual.');
    expect(screen.getByRole('button', { name: 'Remover Fisioterapia' })).toBeInTheDocument();
    expect(screen.getByLabelText('Duração mínima')).toHaveValue('40');
    expect(screen.getByLabelText('Duração padrão')).toHaveValue('50');
    expect(screen.getByLabelText('Duração máxima')).toHaveValue('60');
    expect(screen.getByLabelText('Preparo antes')).toHaveValue('5');
    expect(screen.getByLabelText('Intervalo depois')).toHaveValue('10');
    expect(screen.getByRole('textbox', { name: 'Preço' })).toHaveValue('120,50');
    expect(screen.getByLabelText('Desconto máximo')).toHaveValue('15');
    expect(screen.getByLabelText('Antes do atendimento')).toHaveValue('Use roupa confortável.');
    expect(screen.getByLabelText('Sugerir retorno em')).toHaveValue('7');
    expect(screen.getByRole('checkbox', { name: 'Presencial' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Online' })).toBeChecked();
    expect(screen.getByText('Popular')).toBeInTheDocument();
  });

  it('mostra o código do serviço ao lado do título, só para ler', async () => {
    renderPage('/servicos/s1/editar');

    const code = await screen.findByText('#7');
    expect(code).toHaveTextContent('Código #7');
    expect(screen.queryByRole('textbox', { name: /Código/ })).not.toBeInTheDocument();
  });

  it('não mostra código ao cadastrar um serviço novo', () => {
    renderPage('/servicos/novo');

    expect(screen.queryByText(/^#\d+/)).not.toBeInTheDocument();
  });

  it('mostra a situação do serviço ao lado do título', async () => {
    renderPage('/servicos/s1/editar');

    expect(await screen.findByText('Ativo(a)')).toHaveAttribute('data-variant', 'success');
  });

  it('mostra o selo de inativo para um serviço inativo, que também pode ser editado', async () => {
    mockGet.mockResolvedValue({ ok: true, data: { ...EXISTING, status: 'inactive' } });

    renderPage('/servicos/s1/editar');

    expect(await screen.findByText('Inativo(a)')).toHaveAttribute('data-variant', 'muted');
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('salva pelo update, com o id da rota e o corpo inteiro, avisa e volta para a lista', async () => {
    const user = userEvent.setup();
    const toastSpy = vi.spyOn(toast, 'add');
    renderPage('/servicos/s1/editar');
    const name = await screen.findByLabelText('Nome');

    await user.clear(name);
    await user.type(name, 'Sessão de fisioterapia pélvica');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(mockUpdate).toHaveBeenCalledWith('s1', {
      name: 'Sessão de fisioterapia pélvica',
      description: 'Atendimento individual.',
      duration: { minMinutes: 40, defaultMinutes: 50, maxMinutes: 60 },
      pricing: { price: 120.5, maxDiscountPercentage: 15 },
      categoryId: CATEGORY_ID,
      tagIds: ['t1'],
      modality: { attendsInPerson: true, attendsOnline: true },
      scheduleBuffer: { beforeMinutes: 5, afterMinutes: 10 },
      patientGuidance: { before: 'Use roupa confortável.', after: null },
      returnSuggestionDays: 7,
    });
    expect(mockCreate).not.toHaveBeenCalled();
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Serviço atualizado', type: 'success' }),
    );
    toastSpy.mockRestore();
  });

  it('avisa antes de sair com alterações não salvas e fica na página ao escolher ficar', async () => {
    const user = userEvent.setup();
    renderPage('/servicos/s1/editar');
    const name = await screen.findByLabelText('Nome');

    await user.type(name, ' nova');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    const dialog = await screen.findByRole('dialog', { name: 'Descartar alterações?' });
    await user.click(within(dialog).getByRole('button', { name: 'Continuar editando' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/s1/editar');
    expect(screen.getByLabelText('Nome')).toHaveValue('Sessão de fisioterapia nova');
  });

  it('sai sem avisar quando nada foi alterado depois de carregar', async () => {
    const user = userEvent.setup();
    renderPage('/servicos/s1/editar');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mostra no banner o nome repetido e não sai da página', async () => {
    const user = userEvent.setup();
    mockUpdate.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'Service.DuplicateName',
        title: "Já existe um serviço chamado 'X'.",
      },
    });
    renderPage('/servicos/s1/editar');
    const name = await screen.findByLabelText('Nome');

    await user.clear(name);
    await user.type(name, 'X');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText("Já existe um serviço chamado 'X'.")).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/s1/editar');
  });

  it('avisa e volta para a lista quando o serviço não abre', async () => {
    const serverErrorSpy = vi.spyOn(toast, 'serverError');
    mockGet.mockResolvedValue({
      ok: false,
      error: { status: 404, code: 'Service.NotFound', title: 'Serviço não encontrado.' },
    });

    renderPage('/servicos/s1/editar');

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(serverErrorSpy).toHaveBeenCalledWith(
      'Não foi possível abrir o serviço',
      expect.objectContaining({ code: 'Service.NotFound' }),
    );
    serverErrorSpy.mockRestore();
  });

  it('não pede nenhum serviço ao cadastrar um novo', async () => {
    renderPage('/servicos/novo');

    expect(await screen.findByLabelText('Nome')).toHaveValue('');
    expect(mockGet).not.toHaveBeenCalled();
  });
});

describe('ServiceFormPage, situação do serviço', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({ ok: true, data: EXISTING });
    mockListTags.mockResolvedValue(pageOf([TAG]));
    mockListCategories.mockResolvedValue(pageOf([CATEGORY]));
  });

  it('não oferece desativar ao cadastrar nem enquanto o serviço carrega', async () => {
    const loading = pending<{ ok: true; data: Service }>();
    mockGet.mockImplementationOnce(() => loading.promise);

    renderPage('/servicos/s1/editar');

    expect(screen.queryByRole('button', { name: /Desativar|Reativar/ })).not.toBeInTheDocument();
    loading.resolve({ ok: true, data: EXISTING });
    expect(await screen.findByRole('button', { name: 'Desativar serviço' })).toBeEnabled();
  });

  it('não oferece desativar ao cadastrar um serviço novo', () => {
    renderPage('/servicos/novo');

    expect(screen.queryByRole('button', { name: /Desativar|Reativar/ })).not.toBeInTheDocument();
  });

  it('pergunta antes de desativar e depois mostra o serviço inativo, sem perder o que foi digitado', async () => {
    const user = userEvent.setup();
    const toastAdd = vi.spyOn(toast, 'add');
    mockDeactivate.mockResolvedValue({ ok: true, data: { ...EXISTING, status: 'inactive' } });
    renderPage('/servicos/s1/editar');
    const name = await screen.findByLabelText('Nome');
    await user.clear(name);
    await user.type(name, 'Sessão de fisioterapia 2');

    await user.click(screen.getByRole('button', { name: 'Desativar serviço' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Desativar serviço?' })).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        /O cadastro de Sessão de fisioterapia deixa de aparecer entre os ativos/,
      ),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Desativar' });
    expect(confirm).toHaveAttribute('data-variant', 'destructive');
    expect(mockDeactivate).not.toHaveBeenCalled();

    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockDeactivate).toHaveBeenCalledExactlyOnceWith('s1');
    expect(mockReactivate).not.toHaveBeenCalled();
    expect(screen.getByText('Inativo(a)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reativar serviço' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('Sessão de fisioterapia 2');
    expect(toastAdd).toHaveBeenCalledWith({
      title: 'Cadastro desativado',
      description: 'O cadastro de Sessão de fisioterapia foi desativado.',
      type: 'success',
    });
    toastAdd.mockRestore();
  });

  it('não pede para descartar alterações depois de desativar quando nada mais foi alterado', async () => {
    const user = userEvent.setup();
    mockDeactivate.mockResolvedValue({ ok: true, data: { ...EXISTING, status: 'inactive' } });
    renderPage('/servicos/s1/editar');
    const name = await screen.findByLabelText('Nome');
    await user.click(screen.getByRole('button', { name: 'Desativar serviço' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.clear(name);
    await user.type(name, 'Outro nome');
    await user.clear(name);
    await user.type(name, EXISTING.name);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/servicos$/));
    expect(screen.queryByRole('dialog', { name: 'Descartar alterações?' })).not.toBeInTheDocument();
  });

  it('reativa um serviço inativo com um botão de confirmar simples', async () => {
    const user = userEvent.setup();
    mockGet.mockResolvedValue({ ok: true, data: { ...EXISTING, status: 'inactive' } });
    mockReactivate.mockResolvedValue({ ok: true, data: EXISTING });
    renderPage('/servicos/s1/editar');
    await screen.findByLabelText('Nome');
    expect(screen.getByText('Inativo(a)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reativar serviço' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Reativar serviço?' })).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Reativar' });
    expect(confirm).toHaveAttribute('data-variant', 'default');
    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockReactivate).toHaveBeenCalledExactlyOnceWith('s1');
    expect(screen.getByText('Ativo(a)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Desativar serviço' })).toBeInTheDocument();
  });

  it('explica a recusa do backend ao desativar e mantém o serviço ativo', async () => {
    const user = userEvent.setup();
    const reason = 'Não é possível desativar este serviço porque ele tem agendamentos futuros.';
    mockDeactivate.mockResolvedValue({
      ok: false,
      error: { status: 409, code: 'Service.HasUpcomingAppointments', title: reason },
    });
    renderPage('/servicos/s1/editar');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Desativar serviço' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar' }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByRole('heading', { name: 'Não é possível desativar' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(reason)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Entendi' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Ativo(a)')).toBeInTheDocument();
  });

  it('não muda nada quando a pessoa cancela a confirmação', async () => {
    const user = userEvent.setup();
    renderPage('/servicos/s1/editar');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Desativar serviço' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockDeactivate).not.toHaveBeenCalled();
    expect(screen.getByText('Ativo(a)')).toBeInTheDocument();
  });

  it('não deixa a situação mudar enquanto o salvamento está em andamento', async () => {
    const user = userEvent.setup();
    mockUpdate.mockReturnValue(pending<unknown>().promise);
    renderPage('/servicos/s1/editar');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await screen.findByRole('button', { name: 'Salvando…' });
    expect(screen.getByRole('button', { name: 'Desativar serviço' })).toBeDisabled();
  });
});
