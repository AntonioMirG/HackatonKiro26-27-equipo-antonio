import { describe, it } from 'vitest';
import fc from 'fast-check';
import { makeTestApp } from './helpers.js';
import { seedDonor, seedDonation } from './fixtures.js';
import { buildDashboard } from '../src/services/dashboard.js';
import { PAYMENT_METHODS } from '../src/services/paymentMethods.js';

const donation = fc.record({
  year: fc.constantFrom(2023, 2024, 2025),
  month: fc.integer({ min: 1, max: 12 }),
  cents: fc.integer({ min: 1, max: 100_000_000 }),
  method: fc.constantFrom(...PAYMENT_METHODS),
});
const sum = (xs) => xs.reduce((s, x) => s + x, 0);

describe('propiedades del panel', () => {
  // Propiedad 10 (apartado c): las sumas parciales igualan el total.
  it('meses, ejercicios y formas de pago suman el total recaudado', () => {
    fc.assert(
      fc.property(fc.array(donation, { maxLength: 40 }), (list) => {
        const { db } = makeTestApp();
        const d = seedDonor(db);
        for (const x of list) {
          seedDonation(db, d, { date: `${x.year}-${String(x.month).padStart(2, '0')}-15`, amountCents: x.cents, paymentMethod: x.method });
        }
        const dash = buildDashboard(db);
        const total = sum(list.map((x) => x.cents));
        const yearTotal = sum(list.filter((x) => x.year === dash.selectedYear).map((x) => x.cents));
        return (
          dash.totals.amountCents === total &&
          sum(dash.years.map((y) => y.totalCents)) === total &&
          sum(dash.paymentMethods.map((p) => p.totalCents)) === total &&
          sum(dash.months.map((m) => m.totalCents)) === yearTotal &&
          (list.length === 0 || Math.abs(dash.totals.averageCents - total / list.length) <= 0.5)
        );
      }),
      { numRuns: 60 },
    );
  });
});