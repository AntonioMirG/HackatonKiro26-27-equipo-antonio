import { describe, it, expect } from 'vitest';
import { calcDeduction } from '../lib/irpf.js';

describe('calcDeduction', () => {
  it('aplica el 80 % hasta 250 EUR', () => {
    expect(calcDeduction(10_000, false)).toMatchObject({ firstCents: 8000, restCents: 0, totalCents: 8000, effectivePercent: 80 });
    expect(calcDeduction(25_000, true)).toMatchObject({ firstCents: 20_000, restCents: 0, totalCents: 20_000 });
  });

  it('aplica el 40 % al exceso de 250 EUR si no es recurrente', () => {
    // 1.000 EUR: 80 % de 250 = 200 y 40 % de 750 = 300.
    expect(calcDeduction(100_000, false)).toMatchObject({
      firstBaseCents: 25_000, firstCents: 20_000, restBaseCents: 75_000, restPercent: 40, restCents: 30_000, totalCents: 50_000, effectivePercent: 50,
    });
  });

  it('aplica el 45 % al exceso si es recurrente (el primer tramo sigue al 80 %)', () => {
    // 1.000 EUR: 200 + 45 % de 750 = 337,50.
    expect(calcDeduction(100_000, true)).toMatchObject({ firstCents: 20_000, restPercent: 45, restCents: 33_750, totalCents: 53_750, effectivePercent: 53.75 });
  });

  it('con importe 0 devuelve 0 sin dividir por cero', () => {
    expect(calcDeduction(0, true)).toMatchObject({ totalCents: 0, effectivePercent: 0 });
  });

  it('redondea al céntimo con la mitad hacia arriba', () => {
    // 0,01 EUR al 80 % = 0,008 -> 0,01; 250,03 EUR: 3 céntimos de exceso al 40 % = 1,2 -> 1.
    expect(calcDeduction(1, false).totalCents).toBe(1);
    expect(calcDeduction(25_003, false)).toMatchObject({ restCents: 1, totalCents: 20_001 });
  });

  it('cumple los invariantes en un barrido de importes', () => {
    let prev = { false: 0, true: 0 };
    for (let c = 0; c <= 200_000; c += 137) {
      const non = calcDeduction(c, false);
      const rec = calcDeduction(c, true);
      for (const [key, r] of [['false', non], ['true', rec]]) {
        expect(r.totalCents).toBeGreaterThanOrEqual(0);
        expect(r.totalCents).toBeLessThanOrEqual(c);
        expect(r.totalCents).toBeGreaterThanOrEqual(prev[key]);
        prev[key] = r.totalCents;
      }
      expect(rec.totalCents).toBeGreaterThanOrEqual(non.totalCents);
      if (c <= 25_000) expect(rec.totalCents).toBe(non.totalCents);
    }
  });
});