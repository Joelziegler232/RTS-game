import { describe, expect, it } from 'vitest';
import { describeResources, formatAmount, missingResources } from './resources';

describe('formatAmount', () => {
  it('muestra enteros con separador de miles', () => {
    expect(formatAmount(1234567.9)).toBe('1.234.567');
    expect(formatAmount(1234)).toBe('1.234');
  });
  it('trata lo ausente o inválido como cero', () => {
    expect(formatAmount(undefined)).toBe('0');
    expect(formatAmount(Number.NaN)).toBe('0');
    expect(formatAmount(0)).toBe('0');
  });
});

describe('missingResources', () => {
  it('lista lo que no alcanza y cuenta lo ausente como cero', () => {
    expect(missingResources({ lumber: 50, money: 100 }, { lumber: 49.9 })).toEqual(['lumber', 'money']);
  });
  it('no falta nada si alcanza justo o es gratis', () => {
    expect(missingResources({ lumber: 50 }, { lumber: 50 })).toEqual([]);
    expect(missingResources({}, {})).toEqual([]);
  });
});

describe('describeResources', () => {
  it('nombra en español solo lo que tiene cantidad', () => {
    expect(describeResources({ gold: 1500, lumber: 20, food: 0 })).toBe('20 madera, 1.500 oro');
  });
  it('avisa si no hay nada', () => {
    expect(describeResources({})).toBe('nada');
  });
});
