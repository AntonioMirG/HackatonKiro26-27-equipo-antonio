import { describe, it } from 'vitest';
import fc from 'fast-check';
import { parseDonation } from '../src/controllers/donationValidation.js';
import { PAYMENT_METHODS } from '../src/services/paymentMethods.js';
import { isValidIsoDate } from '../src/services/dates.js';

const TODAY = '2026-12-15';
const run = (b) => {
  try {
    parseDonation(b, () => true, TODAY);
    return null;
  } catch (e) {
    return e.code;
  }
};

describe('propiedades de la validación de donaciones', () => {
  // Propiedad 5: acepta si y solo si fecha, importe y forma de pago son válidos.
  it('acepta exactamente cuando fecha, importe y forma de pago son válidos', () => {
    const date = fc.oneof(
      fc.date({ min: new Date('1990-01-01'), max: new Date('2030-12-31'), noInvalidDate: true }).map((d) => d.toISOString().slice(0, 10)),
      fc.string({ maxLength: 12 }),
      fc.constant(undefined),
    );
    const amount = fc.oneof(fc.integer({ min: -5, max: 100_000_010 }), fc.double({ noNaN: true }), fc.string(), fc.constant(undefined));
    const method = fc.oneof(fc.constantFrom(...PAYMENT_METHODS), fc.string(), fc.constant(undefined));
    fc.assert(
      fc.property(date, amount, method, (d, a, m) => {
        const dateOk = isValidIsoDate(d) && d <= TODAY;
        const amountOk = Number.isInteger(a) && a >= 1 && a <= 100_000_000;
        const methodOk = PAYMENT_METHODS.includes(m);
        const code = run({ donorId: 1, date: d, amountCents: a, paymentMethod: m });
        if (dateOk && amountOk && methodOk) return code === null;
        if (!dateOk) return code === 'INVALID_DATE';
        if (!amountOk) return code === 'INVALID_AMOUNT';
        return code === 'INVALID_PAYMENT_METHOD';
      }),
      { numRuns: 500 },
    );
  });
});