import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActiveStatusBadge } from './index';

const LABELS = { active: 'Ativa', inactive: 'Inativa' };

describe('ActiveStatusBadge', () => {
  it('mostra o rótulo de ativo, em verde, quando o status é active', () => {
    render(<ActiveStatusBadge status="active" labels={LABELS} />);

    expect(screen.getByText('Ativa')).toHaveAttribute('data-variant', 'success');
  });

  it('mostra o rótulo de inativo, em cinza neutro, quando o status é inactive', () => {
    render(<ActiveStatusBadge status="inactive" labels={LABELS} />);

    expect(screen.getByText('Inativa')).toHaveAttribute('data-variant', 'muted');
  });

  it('usa os rótulos que quem chama passa, para concordar o gênero com o que descreve', () => {
    render(<ActiveStatusBadge status="active" labels={{ active: 'Ativo', inactive: 'Inativo' }} />);

    expect(screen.getByText('Ativo')).toBeInTheDocument();
    expect(screen.queryByText('Ativa')).not.toBeInTheDocument();
  });

  it('repassa a classe de quem chama ao selo', () => {
    render(<ActiveStatusBadge status="active" labels={LABELS} className="align-top" />);

    expect(screen.getByText('Ativa')).toHaveClass('align-top');
  });
});
