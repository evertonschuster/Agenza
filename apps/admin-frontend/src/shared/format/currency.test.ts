import { describe, expect, it } from 'vitest';
import { formatCurrency } from './currency';

describe('formatCurrency', () => {
  it('formata em reais, com vírgula decimal e ponto de milhar', () => {
    expect(formatCurrency(1234.5)).toBe('R$ 1.234,50');
  });

  it('mostra duas casas mesmo para valores inteiros', () => {
    expect(formatCurrency(80)).toBe('R$ 80,00');
  });
});
