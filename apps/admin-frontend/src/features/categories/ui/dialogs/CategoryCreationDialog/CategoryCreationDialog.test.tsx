import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as toastModule from '@/shared/ui/toast';
import { CATEGORY_NAME_MAX_LENGTH, type Category } from '../../../model/category';
import { categoryCreated } from '../../../model/categoryEvents';
import { CategoryCreationDialog } from './CategoryCreationDialog';

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock('../../../api/categoriesRepository', () => ({
  categoriesRepository: { create: mockCreate },
}));

const CREATED: Category = { id: '9', name: 'Fisioterapia' };

function renderDialog(name = 'Fisioterapia') {
  const onCreated = vi.fn();
  const onCancel = vi.fn();
  render(<CategoryCreationDialog name={name} onCreated={onCreated} onCancel={onCancel} />);
  return { onCreated, onCancel };
}

describe('CategoryCreationDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreate.mockResolvedValue({ ok: true, data: CREATED });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('abre como "Nova categoria" com o nome recebido', async () => {
    renderDialog('Fisioterapia');

    expect(await screen.findByRole('heading', { name: 'Nova categoria' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveValue('Fisioterapia');
  });

  it('corta o nome recebido no limite do nome', async () => {
    renderDialog('x'.repeat(CATEGORY_NAME_MAX_LENGTH + 20));

    expect(await screen.findByLabelText('Nome')).toHaveValue('x'.repeat(CATEGORY_NAME_MAX_LENGTH));
  });

  it('cadastra a categoria, avisa e devolve a categoria criada', async () => {
    const user = userEvent.setup();
    const addToast = vi.spyOn(toastModule.toast, 'add');
    const created = vi.fn();
    onTestFinished(categoryCreated.subscribe(created));
    const { onCreated, onCancel } = renderDialog('Fisioterapia');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(CREATED));
    expect(mockCreate).toHaveBeenCalledWith({ name: 'Fisioterapia' });
    expect(created).toHaveBeenCalledWith({ id: '9' });
    expect(addToast).toHaveBeenCalledWith({
      title: 'Categoria criada',
      description: '"Fisioterapia" foi criada e selecionada.',
      type: 'success',
    });
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('exige o nome antes de cadastrar', async () => {
    const user = userEvent.setup();
    const { onCreated } = renderDialog('');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('O nome da categoria é obrigatório.')).toBeInTheDocument();
    expect(mockCreate).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('mostra o nome repetido no campo Nome', async () => {
    const user = userEvent.setup();
    const message = "Já existe uma categoria chamada 'Fisioterapia'.";
    mockCreate.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'Category.DuplicateName',
        title: message,
        errors: { Name: [{ code: 'Category.DuplicateName', message }] },
      },
    });
    const { onCreated } = renderDialog('Fisioterapia');
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true');
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('cancela pelo botão Cancelar', async () => {
    const user = userEvent.setup();
    const { onCancel, onCreated } = renderDialog();
    await screen.findByLabelText('Nome');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('cancela com Esc', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderDialog();
    await screen.findByLabelText('Nome');

    await user.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
