import { describe, it } from 'vitest';
import fc from 'fast-check';
import { parseEurToCents, formatCents } from '../src/services/money.js';
import { isoToEs, esToIso, isValidIsoDate } from '../src/services/dates.js';

describe('propiedades de importes y fechas', () => {
  // Propiedad 3: ida y vuelta de importes.
  it('parse(format(c)) devuelve c para 1 a 100.000.000 céntimos', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100_000_000 }), (c) => parseEurToCents(formatCents(c)) === c),
      { numRuns: 500 },
    );
  });

  it('convierte con exactitud texto con coma decimal de 0 a 2 decimales', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000 }), fc.integer({ min: 0, max: 99 }), fc.constantFrom(0, 1, 2), (e, c, dec) => {
        const text = dec === 0 ? String(e) : dec === 1 ? `${e},${Math.floor(c / 10)}` : `${e},${String(c).padStart(2, '0')}`;
        const expected = e * 100 + (dec === 0 ? 0 : dec === 1 ? Math.floor(c / 10) * 10 : c);
        return parseEurToCents(text) === expected;
      }),
      { numRuns: 300 },
    );
  });

  // Propiedad 4: ida y vuelta de fechas.
  it('esToIso(isoToEs(d)) devuelve d para fechas entre 1900 y 2100', () => {
    const isoDate = fc
      .tuple(fc.integer({ min: 1900, max: 2100 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 31 }))
      .map(([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
      .filter(isValidIsoDate);
    fc.assert(
      fc.property(isoDate, (iso) => {
        const es = isoToEs(iso);
        return /^\d{2}\/\d{2}\/\d{4}$/.test(es) && esToIso(es) === iso;
      }),
      { numRuns: 500 },
    );
  });
});