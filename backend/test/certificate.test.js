import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { seedEntity, seedDonor, seedDonation } from './fixtures.js';

function setup(entityOver) {
  const { app, db } = makeTestApp();
  if (entityOver !== null) seedEntity(db, entityOver);
  const donationId = seedDonation(db, seedDonor(db));
  return { app, db, donationId };
}
const counters = (db) => db.prepare('SELECT COUNT(*) c FROM certificate_counters').get().c;

describe('GET /api/donations/:id/certificate', () => {
  it('devuelve el certificado con referencia y contenido legal', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/donations/1/certificate');
    expect(res.status).toBe(200);
    expect(res.body.reference).toBe('CERT-2025-000001');
    expect(res.body.donor.nif).toBe('12345678Z');
    expect(res.body.legal.irrevocable).toContain('irrevocable');
  });

  it('mantiene la referencia al pedirlo de nuevo', async () => {
    const { app } = setup();
    const a = await request(app).get('/api/donations/1/certificate');
    const b = await request(app).get('/api/donations/1/certificate');
    expect(b.body.reference).toBe(a.body.reference);
  });

  it('responde 404 si la donación no existe o el id no es válido', async () => {
    const { app } = setup();
    for (const id of ['99', 'abc', '0', '-1']) {
      const res = await request(app).get(`/api/donations/${id}/certificate`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('DONATION_NOT_FOUND');
    }
  });

  it('responde 409 si la entidad no está acogida y no consume número', async () => {
    const { app, db } = setup({ regime49: false });
    const res = await request(app).get('/api/donations/1/certificate');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ENTITY_NOT_ELIGIBLE');
    expect(counters(db)).toBe(0);
  });

  it('responde 422 con los datos que faltan y no consume número', async () => {
    const { app, db } = setup({ purpose: '', address: '' });
    const res = await request(app).get('/api/donations/1/certificate');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('ENTITY_INCOMPLETE');
    expect(res.body.error.fields.map((f) => f.field).sort()).toEqual(['address', 'purpose']);
    expect(counters(db)).toBe(0);
  });

  it('responde 422 si la ficha de la entidad no existe', async () => {
    const { app } = setup(null);
    expect((await request(app).get('/api/donations/1/certificate')).status).toBe(422);
  });
});