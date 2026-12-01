import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StarIcon } from 'lucide-react';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { ActiveStatus } from '@/shared/ui/active-status-badge';
import { toast } from '@/shared/ui/toast';
import {
  ActiveStatusChangeButton,
  ActiveStatusChangeDialog,
  useActiveStatusChange,
  type ActiveStatusActions,
  type ActiveStatusDialogCopyByStatus,
} from '.';

interface Thing {
  id: string;
  status: ActiveStatus;
}

const ACTIONS: ActiveStatusActions = {
  active: { label: 'Desativar coisa' },
  inactive: { label: 'Reativar coisa' },
};

const COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
    title: 'Desativar coisa?',
    description: `${name} deixa de aparecer.`,
    success: { title: 'Coisa desativada', description: `A coisa ${name} foi desativada.` },
  }),
  inactive: (name) => ({
    title: 'Reativar coisa?',
    description: `${name} volta a aparecer.`,
    success: { title: 'Coisa reativada', description: `A coisa ${name} foi reativada.` },
  }),
};

const CUSTOM_COPY: ActiveStatusDialogCopyByStatus = {
  active: (name) => ({
    ...COPY.active(name),
    icon: StarIcon,
    confirmLabel: 'Sim, desativar',
    blockedTitle: 'Não dá para desativar agora',
  }),
  inactive: (name) => COPY.inactive(name),
};

const { mockDeactivate, mockReactivate, mockChanged } = vi.hoisted(() => ({
  mockDeactivate: vi.fn(),
  mockReactivate: vi.fn(),
  mockChanged: vi.fn(),
}));

interface HarnessProps {
  status?: ActiveStatus | undefined;
  id?: string | undefined;
  isSaving?: boolean;
  actions?: ActiveStatusActions | undefined;
  copy?: ActiveStatusDialogCopyByStatus;
}

function Harness({
  status = 'active',
  id = 't1',
  isSaving = false,
  actions = ACTIONS,
  copy = COPY,
}: Readonly<HarnessProps>) {
  const change = useActiveStatusChange<Thing>({
    id,
    name: 'Alfa',
    status,
    deactivate: mockDeactivate,
    reactivate: mockReactivate,
    onChanged: mockChanged,
  });

  return (
    <>
      {change && <ActiveStatusChangeButton change={change} actions={actions} disabled={isSaving} />}
      <ActiveStatusChangeDialog change={change} copy={copy} />
    </>
  );
}

function done(thing: Thing): ApiResult<Thing> {
  return { ok: true, data: thing };
}

describe('useActiveStatusChange', () => {
  const options = {
    name: 'Alfa',
    deactivate: mockDeactivate,
    reactivate: mockReactivate,
    onChanged: mockChanged,
  };

  it('não oferece a mudança sem id (cadastro novo) nem sem situação (ainda carregando)', () => {
    const withoutId = renderHook(() =>
      useActiveStatusChange<Thing>({ ...options, id: undefined, status: 'active' }),
    );
    const withoutStatus = renderHook(() =>
      useActiveStatusChange<Thing>({ ...options, id: 't1', status: undefined }),
    );

    expect(withoutId.result.current).toBeUndefined();
    expect(withoutStatus.result.current).toBeUndefined();
  });
});

describe('ActiveStatusChangeButton e ActiveStatusChangeDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('mostra a ação da situação atual e fica desabilitado quando pedido', () => {
    const { rerender } = render(<Harness status="active" />);
    expect(screen.getByRole('button', { name: 'Desativar coisa' })).toBeEnabled();

    rerender(<Harness status="inactive" isSaving />);
    expect(screen.getByRole('button', { name: 'Reativar coisa' })).toBeDisabled();
  });

  it('usa Desativar e Reativar quando nenhuma ação é passada', () => {
    const { rerender } = render(<Harness status="active" actions={{}} />);
    expect(screen.getByRole('button', { name: 'Desativar' })).toBeInTheDocument();

    rerender(<Harness status="inactive" actions={{}} />);
    expect(screen.getByRole('button', { name: 'Reativar' })).toBeInTheDocument();
  });

  it('usa os textos padrão do diálogo e só troca o que a entidade personaliza', async () => {
    const user = userEvent.setup();
    mockDeactivate.mockResolvedValue({
      ok: false,
      error: { status: 409, code: 'Thing.Blocked', title: 'Motivo.' },
    });
    render(<Harness status="active" copy={CUSTOM_COPY} />);

    await user.click(screen.getByRole('button', { name: 'Desativar coisa' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Desativar coisa?' })).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Sim, desativar' });
    expect(confirm).toHaveAttribute('data-variant', 'destructive');

    await user.click(confirm);

    expect(
      await within(await screen.findByRole('dialog')).findByRole('heading', {
        name: 'Não dá para desativar agora',
      }),
    ).toBeInTheDocument();
  });

  it('não desenha o diálogo antes de o botão ser clicado', () => {
    render(<Harness />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pergunta antes de desativar, com botão destrutivo, e só então chama deactivate com o id', async () => {
    const user = userEvent.setup();
    const toastAdd = vi.spyOn(toast, 'add');
    const changed: Thing = { id: 't1', status: 'inactive' };
    mockDeactivate.mockResolvedValue(done(changed));
    render(<Harness status="active" />);

    await user.click(screen.getByRole('button', { name: 'Desativar coisa' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Desativar coisa?' })).toBeInTheDocument();
    expect(within(dialog).getByText('Alfa deixa de aparecer.')).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Desativar' });
    expect(confirm).toHaveAttribute('data-variant', 'destructive');
    expect(mockDeactivate).not.toHaveBeenCalled();

    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockDeactivate).toHaveBeenCalledExactlyOnceWith('t1');
    expect(mockReactivate).not.toHaveBeenCalled();
    expect(mockChanged).toHaveBeenCalledExactlyOnceWith(changed);
    expect(toastAdd).toHaveBeenCalledWith({
      title: 'Coisa desativada',
      description: 'A coisa Alfa foi desativada.',
      type: 'success',
    });
    toastAdd.mockRestore();
  });

  it('reativa com um botão de confirmar simples e chama reactivate com o id', async () => {
    const user = userEvent.setup();
    const changed: Thing = { id: 't1', status: 'active' };
    mockReactivate.mockResolvedValue(done(changed));
    render(<Harness status="inactive" />);

    await user.click(screen.getByRole('button', { name: 'Reativar coisa' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Reativar coisa?' })).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Reativar' });
    expect(confirm).toHaveAttribute('data-variant', 'default');

    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockReactivate).toHaveBeenCalledExactlyOnceWith('t1');
    expect(mockDeactivate).not.toHaveBeenCalled();
    expect(mockChanged).toHaveBeenCalledExactlyOnceWith(changed);
  });

  it('mostra o motivo da recusa ao pé da letra, com o título da situação, e não avisa a mudança', async () => {
    const user = userEvent.setup();
    const reason = 'Não é possível desativar porque há agendamentos futuros.';
    mockDeactivate.mockResolvedValue({
      ok: false,
      error: { status: 409, code: 'Thing.HasUpcomingAppointments', title: reason },
    });
    render(<Harness status="active" />);

    await user.click(screen.getByRole('button', { name: 'Desativar coisa' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar' }),
    );

    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByRole('heading', { name: 'Não é possível desativar' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(reason)).toBeInTheDocument();
    expect(mockChanged).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Entendi' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('fecha sem chamar nada ao cancelar', async () => {
    const user = userEvent.setup();
    render(<Harness status="active" />);

    await user.click(screen.getByRole('button', { name: 'Desativar coisa' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockDeactivate).not.toHaveBeenCalled();
    expect(mockReactivate).not.toHaveBeenCalled();
    expect(mockChanged).not.toHaveBeenCalled();
  });
});
