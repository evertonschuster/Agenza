import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Checkbox } from './index';

describe('Checkbox', () => {
  it('usa o texto como nome acessível e reflete o estado marcado', () => {
    render(<Checkbox label="Sugerir retorno" checked onCheckedChange={vi.fn()} />);

    expect(screen.getByRole('checkbox', { name: 'Sugerir retorno' })).toBeChecked();
  });

  it('avisa o novo estado ao clicar no texto ou na caixa', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Sugerir retorno" checked={false} onCheckedChange={onCheckedChange} />);

    await userEvent.setup().click(screen.getByText('Sugerir retorno'));

    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });

  it('marca o campo como inválido e entrega o ref à caixa', () => {
    const ref = createRef<HTMLElement>();
    render(<Checkbox ref={ref} label="Sugerir retorno" aria-invalid />);

    expect(screen.getByRole('checkbox', { name: 'Sugerir retorno' })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(ref.current).not.toBeNull();
  });

  it('não deixa marcar quando está desabilitada', async () => {
    const onCheckedChange = vi.fn();
    render(<Checkbox label="Sugerir retorno" disabled onCheckedChange={onCheckedChange} />);

    await userEvent.setup().click(screen.getByText('Sugerir retorno'));

    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
