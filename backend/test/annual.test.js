import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { seedEntity, seedDonor, seedDonation } from './fixtures.js';

function setup(entityOver) {
  const { app, db } = makeTestApp();
  seedEntity(db, entityOver);
  const ana = seedDonor(db);
  const luis = seedDonor(db, { nif: '00000001R', firstName: 'Luis', lastName: 'Álvarez' });
  seedDonation(db, ana, { date: '2025-05-02', amountCents: 5000 });
  seedDonation(db, ana, { date: '2025-01-10', amountCents: 12345 });
  seedDonation(db, ana, { date: '2024-12-31', amountCents: 999 });
  seedDonation(db, luis, { date: '2025-03-03', amountCents: 7000 });
  return { app, db };
}
const annual = (app, id = 1, year = 2025) => request(app).get(`/api/donors/${id}/annual-certificate?year=${year}`);

describe('GET /api/donors/:id/annual-certificate', () => {
  it('agrupa las donaciones del ejercicio por fecha ascendente con el total exacto', async () => {
    const { app } = setup();
    const res = await annual(app);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ kind: 'annual', year: 2025, reference: 'CERT-2025-000001', totalCents: 17345, totalEs: '173,45 EUR' });
    expect(res.body.donations.map((d) => d.date)).toEqual(['2025-01-10', '2025-05-02']);
    expect(res.body.donor.nif).toBe('12345678Z');
    expect(res.body.legal.irrevocable).toContain('Las donaciones tienen carácter irrevocable');
  });

  it('mantiene la misma referencia al reemitir y comparte contador con el individual', async () => {
    const { app } = setup();
    const first = (await annual(app)).body.reference;
    expect((await annual(app)).body.reference).toBe(first);
    const individual = await request(app).get('/api/donations/4/certificate');
    expect(individual.body.reference).toBe('CERT-2025-000002');
  });

  it('no incluye donaciones pendientes de cobro ni de otros donantes', async () => {
    const { app, db } = setup();
    db.prepare("UPDATE donations SET status = 'pending' WHERE id = 1").run();
    const res = await annual(app);
    expect(res.body.donations).toHaveLength(1);
    expect(res.body.totalCents).toBe(12345);
  });

  it.each([['abc', 400, 'VALIDATION_ERROR'], ['25', 400, 'VALIDATION_ERROR'], ['2023', 404, 'NO_DONATIONS_IN_YEAR']])(
    'ejercicio %s responde %s %s sin consumir número', async (year, status, code) => {
      const { app, db } = setup();
      const res = await annual(app, 1, year);
      expect(res.status).toBe(status);
      expect(res.body.error.code).toBe(code);
      expect(db.prepare('SELECT COUNT(*) c FROM certificate_counters').get().c).toBe(0);
    });

  it('responde 404 si el donante no existe', async () => {
    const { app } = setup();
    for (const id of [99, 'x']) {
      const res = await annual(app, id);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('DONOR_NOT_FOUND');
    }
  });

  it('responde 409 si la entidad no está acogida y no consume número', async () => {
    const { app, db } = setup({ regime49: false });
    const res = await annual(app);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ENTITY_NOT_ELIGIBLE');
    expect(db.prepare('SELECT COUNT(*) c FROM certificate_counters').get().c).toBe(0);
  });
});