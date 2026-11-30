import { describe, expect, it } from 'vitest';
import { blockedMinutes, lowestPrice } from './service';

describe('blockedMinutes', () => {
  it('soma o preparo, o atendimento e o intervalo', () => {
    expect(blockedMinutes({ durationMinutes: 45, beforeMinutes: 5, afterMinutes: 10 })).toBe(60);
  });

  it('sem preparo nem intervalo, é só a duração do atendimento', () => {
    expect(blockedMinutes({ durationMinutes: 45, beforeMinutes: 0, afterMinutes: 0 })).toBe(45);
  });
});

describe('lowestPrice', () => {
  it('desconta a porcentagem máxima do preço', () => {
    expect(lowestPrice(200, 15)).toBe(170);
  });

  it('arredonda para centavos', () => {
    expect(lowestPrice(99.99, 33.33)).toBe(66.66);
  });

  it('arredonda meio centavo para cima, como o decimal do backend', () => {
    expect(lowestPrice(1.15, 10)).toBe(1.04);
  });

  it('aceita desconto fracionário', () => {
    expect(lowestPrice(80, 12.5)).toBe(70);
    expect(lowestPrice(19.99, 12.5)).toBe(17.49);
  });

  it('com 100% de desconto, o piso é zero', () => {
    expect(lowestPrice(150, 100)).toBe(0);
  });

  it('sem desconto, o piso é o próprio preço', () => {
    expect(lowestPrice(120, 0)).toBe(120);
  });
});
