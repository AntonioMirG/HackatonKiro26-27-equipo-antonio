import { describe, it } from 'vitest';
import fc from 'fast-check';
import { makeTestApp } from './helpers.js';
import { seedEntity } from './fixtures.js';
import { generateToken } from '../src/services/token.js';
import { certificateByToken } from '../src/services/certificateIssue.js';
import { createPublicDonation } from '../src/services/publicDonation.js';

const base = {
  nif: '12345678Z', firstName: 'Ana', lastName: 'Pérez', address: 'Calle 1', postalCode: '28001',
  municipality: 'Madrid', policyAck: true, amountCents: 1000, paymentMethod: 'bizum',
};

describe('propiedades del token público', () => {
  // Propiedad 16: entropía y unicidad.
  it('cada token decodifica a 32 bytes y no se repite', () => {
    fc.assert(
      fc.property(fc.integer({ min: 50, max: 300 }), (n) => {
        const tokens = Array.from({ length: n }, generateToken);
        return new Set(tokens).size === n && tokens.every((t) => t.length === 43 && Buffer.from(t, 'base64url').length >= 16);
      }),
      { numRuns: 20 },
    );
  });

  it('cualquier cadena que no sea un token existente da 404 sin datos del donante', () => {
    const { db } = makeTestApp();
    seedEntity(db);
    createPublicDonation(db, { policyVersion: 'test-1' }, base);
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.stringMatching(/^[A-Za-z0-9_-]{43}$/)), (t) => {
        try {
          certificateByToken(db, t);
          return false;
        } catch (e) {
          return e.code === 'CERTIFICATE_NOT_FOUND' && !JSON.stringify(e).includes('12345678Z');
        }
      }),
      { numRuns: 300 },
    );
  });
});