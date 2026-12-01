import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { SidebarNav } from './SidebarNav';

describe('SidebarNav', () => {
  it('oferece categorias e marca seu destino como ativo', () => {
    render(
      <MemoryRouter initialEntries={['/categorias']}>
        <SidebarNav compact={false} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Categorias' })).toHaveAttribute('href', '/categorias');
    expect(screen.getByRole('link', { name: 'Categorias' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('marks the active destination with aria-current="page"', () => {
    render(
      <MemoryRouter initialEntries={['/servicos']}>
        <SidebarNav compact={false} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Serviços/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Início/ })).not.toHaveAttribute('aria-current');
  });

  it('keeps every destination reachable and named in full mode, including the coming-soon ones', () => {
    render(
      <MemoryRouter>
        <SidebarNav compact={false} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Agenda \(em breve\)/ })).toBeInTheDocument();
  });

  it('keeps an accessible name for each link in compact mode, even without a visible label', () => {
    render(
      <MemoryRouter>
        <SidebarNav compact />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Início/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Agenda \(em breve\)/ })).toBeInTheDocument();
  });

  it('marks a coming-soon destination with a dot on its icon in compact mode, matching BottomNav', () => {
    render(
      <MemoryRouter>
        <SidebarNav compact />
      </MemoryRouter>,
    );

    const agenda = screen.getByRole('link', { name: /Agenda \(em breve\)/ });
    const inicio = screen.getByRole('link', { name: 'Início' });

    expect(agenda.querySelector('.rounded-full')).toBeInTheDocument();
    expect(inicio.querySelector('.rounded-full')).not.toBeInTheDocument();
  });
});
