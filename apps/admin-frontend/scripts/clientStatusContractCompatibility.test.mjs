import { describe, expect, it } from 'vitest';
import { normalizeClientStatusContract } from './clientStatusContractCompatibility.mjs';

const current = `export interface paths {
  '/api/v{version}/clients': {
    parameters: {
      query?: never;
    };
    get: {
      parameters: {
        query?: {
          Status?: 'Active' | 'Inactive' | 'All';
          Page?: number;
        };
      };
    };
  };
}
export interface components {
  schemas: {
    /** @enum {unknown} */
    ClientStatus: 'active' | 'inactive';
  };
}
`;
describe('checagem de contrato do filtro Status', () => {
  it('gera o filtro equivalente com os valores usados pelo painel', () => {
    expect(normalizeClientStatusContract(current)).toBe(
      current.replace("'Active' | 'Inactive' | 'All'", "'active' | 'inactive' | 'all'"),
    );
  });

  it('nao normaliza outro endpoint nem um conjunto diferente de valores', () => {
    const other = current.replace('/clients', '/tags');
    const extended = current.replace(" | 'All'", " | 'All' | 'Pending'");
    expect(normalizeClientStatusContract(other)).toBe(other);
    expect(normalizeClientStatusContract(extended)).toBe(extended);
  });
});
