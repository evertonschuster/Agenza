import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ServiceModalityBadge } from './ServiceModalityBadge';

describe('ServiceModalityBadge', () => {
  it('diz Presencial quando o serviço só atende presencialmente', () => {
    render(<ServiceModalityBadge modality={{ attendsInPerson: true, attendsOnline: false }} />);

    expect(screen.getByText('Presencial')).toBeInTheDocument();
    expect(screen.queryByText(/presencial e online/)).not.toBeInTheDocument();
  });

  it('diz Online quando o serviço só atende online', () => {
    render(<ServiceModalityBadge modality={{ attendsInPerson: false, attendsOnline: true }} />);

    expect(screen.getByText('Online')).toBeInTheDocument();
  });

  it('diz Ambos, e explica para leitores de tela, quando atende nos dois formatos', () => {
    render(<ServiceModalityBadge modality={{ attendsInPerson: true, attendsOnline: true }} />);

    const badge = screen.getByText('Ambos', { exact: false });
    expect(badge).toHaveTextContent('Ambos (presencial e online)');
    expect(screen.getByText('(presencial e online)')).toHaveClass('sr-only');
  });

  it('usa um selo de cor diferente para cada modalidade', () => {
    const { container } = render(
      <>
        <ServiceModalityBadge modality={{ attendsInPerson: true, attendsOnline: false }} />
        <ServiceModalityBadge modality={{ attendsInPerson: false, attendsOnline: true }} />
        <ServiceModalityBadge modality={{ attendsInPerson: true, attendsOnline: true }} />
      </>,
    );

    const [inPerson, online, both] = Array.from(container.querySelectorAll('[data-slot="badge"]'));
    expect(inPerson?.className).toContain('bg-chart-3/15');
    expect(online?.className).toContain('bg-chart-2/15');
    expect(both?.className).toContain('bg-primary/15');
  });
});
