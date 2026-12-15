import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { seedEntity, seedDonor, seedDonation } from './fixtures.js';

describe('cobro de donaciones', () => {
  it('las donaciones de gestión nacen cobradas y se pueden marcar de nuevo sin efecto', async () => {
    const { app, db } = makeTestApp();
    seedEntity(db);
    seedDonation(db, seedDonor(db));
    expect((await request(app).get('/api/donations/1')).body.status).toBe('paid');
    const res = await request(app).post('/api/donations/1/collect');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
  });

  it('responde 404 al cobrar una donación que no existe', async () => {
    const { app } = makeTestApp();
    const res = await request(app).post('/api/donations/99/collect');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DONATION_NOT_FOUND');
  });

  it('el panel solo cuenta las donaciones cobradas', async () => {
    const { app, db } = makeTestApp();
    const d = seedDonor(db);
    seedDonation(db, d, { amountCents: 1000 });
    seedDonation(db, d, { amountCents: 5000 });
    db.prepare("UPDATE donations SET status = 'pending' WHERE id = 2").run();
    const res = await request(app).get('/api/dashboard');
    expect(res.body.totals).toMatchObject({ amountCents: 1000, donations: 1 });
    await request(app).post('/api/donations/2/collect');
    expect((await request(app).get('/api/dashboard')).body.totals.amountCents).toBe(6000);
  });
});