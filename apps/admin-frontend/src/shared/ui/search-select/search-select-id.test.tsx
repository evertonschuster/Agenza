import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ApiResult } from '@/shared/api/servicesFacade';
import { pending } from '@/test/pending';
import { SearchSelect } from '.';

interface Item {
  id: string;
  name: string;
}

const VIP: Item = { id: 't1', name: 'VIP' };
const RETORNO: Item = { id: 't2', name: 'Retorno' };
const loadItem = vi.fn<(id: string, signal: AbortSignal) => Promise<ApiResult<Item>>>();
const loadItems = vi.fn(() =>
  Promise.resolve({
    ok: true as const,
    data: { items: [VIP, RETORNO], totalCount: 2, page: 1, pageSize: 20 },
  }),
);

function Harness({ initial = '', disabled = false }: { initial?: string; disabled?: boolean }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <SearchSelect<Item>
        aria-label="Etiqueta"
        selection="single"
        value={value}
        onValueChange={setValue}
        loadItems={loadItems}
        loadItem={loadItem}
        disabled={disabled}
      />
      <output aria-label="ID selecionado">{value || 'nenhum'}</output>
      <button type="button" onClick={() => setValue(RETORNO.id)}>
        Trocar ID
      </button>
    </>
  );
}

describe('SearchSelect com valor por ID', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadItem.mockResolvedValue({ ok: true, data: VIP });
  });

  it('carrega o nome pelo ID sem consultar a lista ou alterar o valor controlado', async () => {
    render(<Harness initial={VIP.id} />);

    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('VIP'));
    expect(loadItem).toHaveBeenCalledWith(VIP.id, expect.any(AbortSignal));
    expect(loadItems).not.toHaveBeenCalled();
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent(VIP.id);
  });

  it('retorna apenas o ID escolhido e reutiliza o objeto que veio da lista', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(loadItem).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText('Etiqueta'));
    await user.click(await screen.findByRole('option', { name: 'Retorno' }));

    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent(RETORNO.id);
    expect(screen.getByLabelText('Etiqueta')).toHaveValue('Retorno');
    expect(loadItem).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent('nenhum');
    expect(screen.getByLabelText('Etiqueta')).toHaveValue('');
  });

  it('mantém o ID ao falhar e permite tentar novamente sem abrir a lista', async () => {
    const user = userEvent.setup();
    loadItem.mockResolvedValueOnce({
      ok: false,
      error: { status: 503, code: 'Server.Unavailable' },
    });
    render(<Harness initial={VIP.id} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server.Unavailable');
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent(VIP.id);
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('VIP'));
    expect(loadItem).toHaveBeenCalledTimes(2);
    expect(loadItems).not.toHaveBeenCalled();
  });

  it('permite limpar durante o carregamento e ignora a resposta atrasada', async () => {
    const user = userEvent.setup();
    const reading = pending<ApiResult<Item>>();
    loadItem.mockReturnValueOnce(reading.promise);
    render(<Harness initial={VIP.id} />);
    const signal = loadItem.mock.calls[0]![1];
    expect(screen.getByLabelText('Etiqueta')).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(signal.aborted).toBe(true);
    await act(async () => {
      reading.resolve({ ok: true, data: VIP });
      await reading.promise;
    });

    expect(screen.getByLabelText('Etiqueta')).toBeEnabled();
    expect(screen.getByLabelText('Etiqueta')).toHaveValue('');
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent('nenhum');
  });

  it('cancela o ID anterior ao trocar o valor e não mostra uma resposta antiga', async () => {
    const user = userEvent.setup();
    const first = pending<ApiResult<Item>>();
    loadItem.mockReturnValueOnce(first.promise).mockResolvedValueOnce({ ok: true, data: RETORNO });
    render(<Harness initial={VIP.id} />);
    const signal = loadItem.mock.calls[0]![1];

    await user.click(screen.getByRole('button', { name: 'Trocar ID' }));
    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('Retorno'));
    expect(signal.aborted).toBe(true);
    await act(async () => {
      first.resolve({ ok: true, data: VIP });
      await first.promise;
    });

    expect(screen.getByLabelText('Etiqueta')).toHaveValue('Retorno');
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent(RETORNO.id);
  });

  it('cancela a leitura quando o seletor é desmontado', () => {
    loadItem.mockReturnValueOnce(pending<ApiResult<Item>>().promise);
    const { unmount } = render(<Harness initial={VIP.id} />);
    const signal = loadItem.mock.calls[0]![1];

    unmount();

    expect(signal.aborted).toBe(true);
  });

  it('respeita o bloqueio externo também na ação de limpar', async () => {
    const user = userEvent.setup();
    render(<Harness initial={VIP.id} disabled />);
    await waitFor(() => expect(screen.getByLabelText('Etiqueta')).toHaveValue('VIP'));

    const clear = screen.getByRole('button', { name: 'Limpar seleção' });
    expect(clear).toBeDisabled();
    await user.click(clear);
    expect(screen.getByLabelText('ID selecionado')).toHaveTextContent(VIP.id);
  });
});
