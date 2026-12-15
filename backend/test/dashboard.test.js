import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { seedDonor, seedDonation } from './fixtures.js';

function world() {
  const { app, db } = makeTestApp();
  const a = seedDonor(db);
  const b = seedDonor(db, { nif: 'B12345674', nature: 'jurídica', firstName: null, lastName: null, companyName: 'Taller Ejemplo S.L.' });
  seedDonation(db, a, { date: '2024-11-20', amountCents: 10000, paymentMethod: 'bizum' });
  seedDonation(db, a, { date: '2025-01-10', amountCents: 5001, paymentMethod: 'tarjeta' });
  seedDonation(db, b, { date: '2025-01-25', amountCents: 20000, paymentMethod: 'transferencia' });
  seedDonation(db, b, { date: '2025-06-01', amountCents: 2, paymentMethod: 'tarjeta' });
  return app;
}

describe('GET /api/dashboard', () => {
  it('calcula totales, media y desglose en céntimos', async () => {
    const res = await request(world()).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({ amountCents: 35003, donations: 4, donors: 2, averageCents: 8751 });
    expect(res.body.years).toEqual([{ year: 2024, totalCents: 10000 }, { year: 2025, totalCents: 25003 }]);
    expect(res.body.selectedYear).toBe(2025);
    expect(res.body.availableYears).toEqual([2025, 2024]);
    expect(res.body.months).toHaveLength(12);
    expect(res.body.months[0]).toEqual({ month: 1, totalCents: 25001 });
    expect(res.body.months[5]).toEqual({ month: 6, totalCents: 2 });
    expect(res.body.paymentMethods.find((p) => p.method === 'tarjeta').totalCents).toBe(5003);
    expect(res.body.paymentMethods.find((p) => p.method === 'efectivo').totalCents).toBe(0);
  });

  it('permite elegir ejercicio y enmascara el NIF en las últimas donaciones', async () => {
    const res = await request(world()).get('/api/dashboard?year=2024');
    expect(res.body.selectedYear).toBe(2024);
    expect(res.body.months[10].totalCents).toBe(10000);
    expect(res.body.latest).toHaveLength(4);
    expect(res.body.latest[0]).toMatchObject({ date: '2025-06-01', donorName: 'Taller Ejemplo S.L.', nifMasked: 'B1234***4' });
    expect(JSON.stringify(res.body)).not.toContain('12345678Z');
  });

  it('devuelve ceros sin donaciones', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({ amountCents: 0, donations: 0, donors: 0, averageCents: 0 });
    expect(res.body.selectedYear).toBeNull();
    expect(res.body.latest).toEqual([]);
  });

  it('rechaza un ejercicio que no es un año de cuatro cifras', async () => {
    const res = await request(world()).get('/api/dashboard?year=25');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});