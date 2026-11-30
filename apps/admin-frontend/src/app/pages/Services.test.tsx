import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderRoutes } from '@/test/renderRoutes';
import { Services } from './Services';

function renderPage() {
  renderRoutes(
    [
      { path: 'servicos', handle: { crumb: 'Serviços' }, element: <Services /> },
      { path: 'servicos/novo', element: <p>Formulário do serviço</p> },
    ],
    '/servicos',
  );
}

describe('Services', () => {
  it('mostra o título e a ação principal', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Serviços' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Novo serviço' })).toBeInTheDocument();
  });

  it('abre o formulário de novo serviço ao clicar em Novo serviço', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('link', { name: 'Novo serviço' }));

    expect(screen.getByTestId('location')).toHaveTextContent('/servicos/novo');
    expect(screen.getByText('Formulário do serviço')).toBeInTheDocument();
  });
});
