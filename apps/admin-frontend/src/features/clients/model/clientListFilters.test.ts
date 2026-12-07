import { describe, expect, it } from 'vitest';
import {
  INITIAL_CLIENT_LIST_QUERY,
  hasClientListFilters,
  normalizeClientListQuery,
  type ClientStatusFilter,
} from './clientListFilters';

describe('filtros de pessoas na URL', () => {
  it('restaura os valores da tela quando etiqueta e mês não são informados', () => {
    expect(
      normalizeClientListQuery({ search: '', status: 'active', page: 1, pageSize: 20 }),
    ).toEqual(INITIAL_CLIENT_LIST_QUERY);
  });

  it.each([-1, 0, 13, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'trata o mês %s como ausência de filtro',
    (birthdayMonth) => {
      expect(
        normalizeClientListQuery({ ...INITIAL_CLIENT_LIST_QUERY, birthdayMonth }).birthdayMonth,
      ).toBe(0);
    },
  );

  it.each([1, 2, 12])('preserva o mês válido %s', (birthdayMonth) => {
    expect(
      normalizeClientListQuery({ ...INITIAL_CLIENT_LIST_QUERY, birthdayMonth }).birthdayMonth,
    ).toBe(birthdayMonth);
  });

  it('preserva um UUID de etiqueta sem depender da página de opções', () => {
    const tagId = '0198a000-0000-7000-8000-000000000111';
    expect(normalizeClientListQuery({ ...INITIAL_CLIENT_LIST_QUERY, tagId }).tagId).toBe(tagId);
  });

  it('descarta identificadores malformados antes de consultar a API', () => {
    expect(
      normalizeClientListQuery({ ...INITIAL_CLIENT_LIST_QUERY, tagId: 'invalido' }).tagId,
    ).toBe('');
  });

  it('restaura Ativas quando a situação da URL não é reconhecida', () => {
    const query = { ...INITIAL_CLIENT_LIST_QUERY, status: 'desconhecida' as ClientStatusFilter };
    expect(normalizeClientListQuery(query).status).toBe('active');
  });

  it('reconhece mês ou etiqueta como filtros mesmo sem texto de busca', () => {
    expect(hasClientListFilters(INITIAL_CLIENT_LIST_QUERY)).toBe(false);
    expect(hasClientListFilters({ ...INITIAL_CLIENT_LIST_QUERY, birthdayMonth: 3 })).toBe(true);
    expect(hasClientListFilters({ ...INITIAL_CLIENT_LIST_QUERY, tagId: 'etiqueta' })).toBe(true);
  });
});
