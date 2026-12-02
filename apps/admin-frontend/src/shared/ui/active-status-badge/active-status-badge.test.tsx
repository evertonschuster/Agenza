import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActiveStatusBadge } from './index';

describe('ActiveStatusBadge', () => {
  it('mostra o rótulo de ativo em destaque de sucesso', () => {
    render(<ActiveStatusBadge status="active" />);

    expect(screen.getByText('Ativo(a)')).toHaveAttribute('data-variant', 'success');
  });

  it('mostra o rótulo de inativo em destaque neutro', () => {
    render(<ActiveStatusBadge status="inactive" />);

    expect(screen.getByText('Inativo(a)')).toHaveAttribute('data-variant', 'muted');
  });

  it('repassa a classe recebida ao selo', () => {
    render(<ActiveStatusBadge status="active" className="align-top" />);

    expect(screen.getByText('Ativo(a)')).toHaveClass('align-top');
  });
});
