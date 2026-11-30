import { describe, expect, it } from 'vitest';
import {
  blockedMinutes,
  fitsInOneDay,
  isDefaultAtLeastMin,
  isMaxAtLeastDefault,
  lowestPrice,
} from './service';

describe('blockedMinutes', () => {
  it('soma o preparo, o atendimento e o intervalo', () => {
    expect(blockedMinutes({ durationMinutes: 45, beforeMinutes: 5, afterMinutes: 10 })).toBe(60);
  });

  it('sem preparo nem intervalo, é só a duração do atendimento', () => {
    expect(blockedMinutes({ durationMinutes: 45, beforeMinutes: 0, afterMinutes: 0 })).toBe(45);
  });
});

describe('fitsInOneDay', () => {
  it('aceita preparo, duração e intervalo que somam exatamente 1440 minutos', () => {
    expect(fitsInOneDay({ durationMinutes: 1400, beforeMinutes: 20, afterMinutes: 20 })).toBe(true);
  });

  it('recusa quando a soma passa de 1440 minutos', () => {
    expect(fitsInOneDay({ durationMinutes: 1400, beforeMinutes: 20, afterMinutes: 21 })).toBe(
      false,
    );
  });

  it('sem preparo nem intervalo, a duração de 1440 minutos cabe no dia', () => {
    expect(fitsInOneDay({ durationMinutes: 1440, beforeMinutes: 0, afterMinutes: 0 })).toBe(true);
  });
});

describe('isDefaultAtLeastMin', () => {
  const bounds = { minMinutes: 30, maxMinutes: 90 };

  it('aceita a duração padrão igual ou maior que a mínima', () => {
    expect(isDefaultAtLeastMin({ ...bounds, defaultMinutes: 30 })).toBe(true);
    expect(isDefaultAtLeastMin({ ...bounds, defaultMinutes: 45 })).toBe(true);
  });

  it('recusa a duração padrão menor que a mínima', () => {
    expect(isDefaultAtLeastMin({ ...bounds, defaultMinutes: 29 })).toBe(false);
  });
});

describe('isMaxAtLeastDefault', () => {
  const bounds = { minMinutes: 30, defaultMinutes: 60 };

  it('aceita a duração máxima igual ou maior que a padrão', () => {
    expect(isMaxAtLeastDefault({ ...bounds, maxMinutes: 60 })).toBe(true);
    expect(isMaxAtLeastDefault({ ...bounds, maxMinutes: 90 })).toBe(true);
  });

  it('recusa a duração máxima menor que a padrão', () => {
    expect(isMaxAtLeastDefault({ ...bounds, maxMinutes: 59 })).toBe(false);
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
