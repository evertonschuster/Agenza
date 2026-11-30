import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Outlet, useLocation } from 'react-router';
import { routerAt } from '@/test/renderRoutes';
import { toast } from '@/shared/ui/toast';
import type { Service } from '../../../model/service';
import { ServiceFormPage } from './ServiceFormPage';

const { mockCreate, mockListTags } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockListTags: vi.fn(),
}));

vi.mock('../../../api/servicesRepository', () => ({
  servicesRepository: { create: mockCreate },
}));

vi.mock('@/features/tags/api/tagsRepository', () => ({
  tagsRepository: { list: mockListTags, create: vi.fn() },
}));

const CATEGORY_ID = '0197f2a0-0000-7000-8000-0000000000c1';
const TAG = { id: 't1', name: 'Popular', color: '#7c5cbf', description: null };

const CREATED = { id: 's1', name: 'Sessão de fisioterapia' } as Service;

function pageOf(items: unknown[]) {
  return { ok: true, data: { items, totalCount: items.length, page: 1, pageSize: 20 } };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderPage() {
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
              ],
            },
          ],
        },
      ],
      ['/servicos/novo'],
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
  });

  it('abre como página inteira, com todas as seções do cadastro', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Novo serviço', level: 1 })).toBeInTheDocument();
    for (const label of ['Nome', 'Descrição', 'ID da categoria', 'Etiquetas']) {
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

  it('envia o ID da categoria digitado e a etiqueta escolhida', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillRequired(user, 'Massagem', '180');
    await user.type(screen.getByLabelText('ID da categoria'), CATEGORY_ID);
    await user.click(screen.getByLabelText('Etiquetas'));
    await user.click(await screen.findByRole('option', { name: 'Popular' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(lastPayload()).toMatchObject({ categoryId: CATEGORY_ID, tagIds: ['t1'] });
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
