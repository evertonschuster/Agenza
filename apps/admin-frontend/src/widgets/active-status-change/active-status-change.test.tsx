import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ApiResult } from '@/shared/api/servicesFacade';
import type { Status } from '@/shared/values/status';
import { toast } from '@/shared/ui/toast';
import { ActiveStatusChangeButton, ActiveStatusChangeDialog, useActiveStatusChange } from '.';

interface Thing {
  id: string;
  status: Status;
}

const { mockDeactivate, mockReactivate, mockChanged } = vi.hoisted(() => ({
  mockDeactivate: vi.fn(),
  mockReactivate: vi.fn(),
  mockChanged: vi.fn(),
}));

interface HarnessProps {
  status?: Status | undefined;
  id?: string | undefined;
  noun?: string;
  isSaving?: boolean;
}

function Harness({
  status = 'active',
  id = 't1',
  noun = 'coisa',
  isSaving = false,
}: Readonly<HarnessProps>) {
  const change = useActiveStatusChange<Thing>({
    id,
    name: 'Alfa',
    noun,
    status,
    deactivate: mockDeactivate,
    reactivate: mockReactivate,
    onChanged: mockChanged,
  });

  return (
    <>
      {change && <ActiveStatusChangeButton change={change} disabled={isSaving} />}
      <ActiveStatusChangeDialog change={change} />
    </>
  );
}

function done(thing: Thing): ApiResult<Thing> {
  return { ok: true, data: thing };
}

describe('useActiveStatusChange', () => {
  const options = {
    name: 'Alfa',
    noun: 'coisa',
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

describe('useActiveStatusChange, troca de id', () => {
  it('não reabre a confirmação para outro cadastro quando o id muda', () => {
    const base = { name: 'Alfa', noun: 'coisa', status: 'active' as const };
    const { result, rerender } = renderHook(
      ({ id }: { id: string }) =>
        useActiveStatusChange<Thing>({
          ...base,
          id,
          deactivate: mockDeactivate,
          reactivate: mockReactivate,
          onChanged: mockChanged,
        }),
      { initialProps: { id: 't1' } },
    );
    act(() => result.current?.onOpen());
    expect(result.current?.isConfirming).toBe(true);

    rerender({ id: 't2' });

    expect(result.current?.isConfirming).toBe(false);
  });

  it('não reabre a confirmação ao voltar para o cadastro em que ela foi aberta', () => {
    const base = { name: 'Alfa', noun: 'coisa', status: 'active' as const };
    const { result, rerender } = renderHook(
      ({ id }: { id: string }) =>
        useActiveStatusChange<Thing>({
          ...base,
          id,
          deactivate: mockDeactivate,
          reactivate: mockReactivate,
          onChanged: mockChanged,
        }),
      { initialProps: { id: 't1' } },
    );
    act(() => result.current?.onOpen());

    rerender({ id: 't2' });
    rerender({ id: 't1' });

    expect(result.current?.isConfirming).toBe(false);
  });
});

describe('useActiveStatusChange, situação indisponível', () => {
  it('não reabre a confirmação quando a situação some e volta para o mesmo id', () => {
    const { result, rerender } = renderHook(
      ({ status }: { status: Status | undefined }) =>
        useActiveStatusChange<Thing>({
          id: 't1',
          name: 'Alfa',
          noun: 'coisa',
          status,
          deactivate: mockDeactivate,
          reactivate: mockReactivate,
          onChanged: mockChanged,
        }),
      { initialProps: { status: 'active' as Status | undefined } },
    );
    act(() => result.current?.onOpen());
    expect(result.current?.isConfirming).toBe(true);

    rerender({ status: undefined });
    rerender({ status: 'active' });

    expect(result.current?.isConfirming).toBe(false);
  });
});

describe('ActiveStatusChangeButton e ActiveStatusChangeDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('monta o rótulo do botão com o substantivo e fica desabilitado quando pedido', () => {
    const { rerender } = render(<Harness status="active" />);
    expect(screen.getByRole('button', { name: 'Desativar coisa' })).toBeEnabled();

    rerender(<Harness status="inactive" isSaving />);
    expect(screen.getByRole('button', { name: 'Reativar coisa' })).toBeDisabled();
  });

  it('não desenha o diálogo antes de o botão ser clicado', () => {
    render(<Harness />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('pergunta antes de desativar, com textos e botão destrutivo gerados, e só então chama deactivate', async () => {
    const user = userEvent.setup();
    const toastAdd = vi.spyOn(toast, 'add');
    const changed: Thing = { id: 't1', status: 'inactive' };
    mockDeactivate.mockResolvedValue(done(changed));
    render(<Harness status="active" />);

    await user.click(screen.getByRole('button', { name: 'Desativar coisa' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Desativar coisa?' })).toBeInTheDocument();
    expect(
      within(dialog).getByText(/O cadastro de Alfa deixa de aparecer entre os ativos\./),
    ).toBeInTheDocument();
    const confirm = within(dialog).getByRole('button', { name: 'Desativar' });
    expect(confirm).toHaveAttribute('data-variant', 'destructive');
    expect(mockDeactivate).not.toHaveBeenCalled();

    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockDeactivate).toHaveBeenCalledExactlyOnceWith('t1');
    expect(mockReactivate).not.toHaveBeenCalled();
    expect(mockChanged).toHaveBeenCalledExactlyOnceWith(changed);
    expect(toastAdd).toHaveBeenCalledWith({
      title: 'Cadastro desativado',
      description: 'O cadastro de Alfa foi desativado.',
      type: 'success',
    });
    toastAdd.mockRestore();
  });

  it('gera os textos de reativação a partir do substantivo', async () => {
    const user = userEvent.setup();
    const toastAdd = vi.spyOn(toast, 'add');
    mockReactivate.mockResolvedValue(done({ id: 't1', status: 'active' }));
    render(<Harness status="inactive" noun="item" />);

    await user.click(screen.getByRole('button', { name: 'Reativar item' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Reativar item?' })).toBeInTheDocument();
    expect(
      within(dialog).getByText('O cadastro de Alfa volta a aparecer entre os ativos.'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Reativar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toastAdd).toHaveBeenCalledWith({
      title: 'Cadastro reativado',
      description: 'O cadastro de Alfa foi reativado.',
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
    const confirm = within(dialog).getByRole('button', { name: 'Reativar' });
    expect(confirm).toHaveAttribute('data-variant', 'default');

    await user.click(confirm);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockReactivate).toHaveBeenCalledExactlyOnceWith('t1');
    expect(mockDeactivate).not.toHaveBeenCalled();
    expect(mockChanged).toHaveBeenCalledExactlyOnceWith(changed);
  });

  it('mostra o motivo da recusa ao pé da letra, com o título padrão da situação, e não avisa a mudança', async () => {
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
