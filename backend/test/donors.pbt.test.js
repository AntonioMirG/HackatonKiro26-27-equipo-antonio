import { describe, it } from 'vitest';
import fc from 'fast-check';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { maskNif } from '../src/services/nif.js';

describe('propiedades de donantes', () => {
  // Propiedad 6: sin policyAck === true no se guarda nada.
  it('rechaza el alta con cualquier policyAck distinto de true', async () => {
    const { app, db } = makeTestApp();
    await fc.assert(
      fc.asyncProperty(fc.oneof(fc.constant(undefined), fc.boolean().map((b) => !b ? false : 'true'), fc.string(), fc.integer()), async (ack) => {
        const res = await request(app).post('/api/donors').send({
          nif: '12345678Z', firstName: 'Ana', lastName: 'Pérez', address: 'Calle 1', postalCode: '28001', municipality: 'Madrid', policyAck: ack,
        });
        return res.status === 400 && res.body.error.code === 'POLICY_ACK_REQUIRED' && db.prepare('SELECT COUNT(*) c FROM donors').get().c === 0;
      }),
      { numRuns: 40 },
    );
  });

  // Propiedad 11: NIF enmascarado.
  it('maskNif muestra 5 caracteres, *** y el último, sin el NIF completo', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9A-Z]{9}$/), (nif) => {
        const m = maskNif(nif);
        return m === `${nif.slice(0, 5)}***${nif.slice(-1)}` && m !== nif && m.length === 9;
      }),
      { numRuns: 200 },
    );
  });
});