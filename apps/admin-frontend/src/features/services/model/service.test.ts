import { describe, expect, it } from 'vitest';
import { blockedMinutes, lowestPrice } from './service';

describe('blockedMinutes', () => {
  it('soma o preparo, o atendimento e o intervalo', () => {
    expect(blockedMinutes(45, 5, 10)).toBe(60);
  });

  it('sem preparo nem intervalo, é só a duração do atendimento', () => {
    expect(blockedMinutes(45, 0, 0)).toBe(45);
  });
});

describe('lowestPrice', () => {
  it('desconta a porcentagem máxima do preço', () => {
    expect(lowestPrice(200, 15)).toBe(170);
  });

  it('arredonda para centavos', () => {
    expect(lowestPrice(99.99, 33.33)).toBe(66.66);
  });

  it('sem desconto, o piso é o próprio preço', () => {
    expect(lowestPrice(120, 0)).toBe(120);
  });
});
