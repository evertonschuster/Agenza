import { describe, expect, it } from 'vitest';
import { INITIAL_CLIENT_LIST_QUERY, hasClientListFilters } from './clientListFilters';

describe('estado dos filtros de pessoas', () => {
  it('reconhece mês ou etiqueta como filtros mesmo sem texto de busca', () => {
    expect(hasClientListFilters(INITIAL_CLIENT_LIST_QUERY)).toBe(false);
    expect(hasClientListFilters({ ...INITIAL_CLIENT_LIST_QUERY, birthdayMonth: 3 })).toBe(true);
    expect(hasClientListFilters({ ...INITIAL_CLIENT_LIST_QUERY, tagId: 'etiqueta' })).toBe(true);
  });
});
