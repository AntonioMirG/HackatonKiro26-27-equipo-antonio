import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { todayMadrid } from '../src/services/dates.js';

const donor = {
  nif: '12345678Z', firstName: 'Ana', lastName: 'Pérez', address: 'Calle Falsa 1',
  postalCode: '28001', municipality: 'Madrid', policyAck: true,
};
const base = { donorId: 1, date: '2025-03-05', amountCents: 123456, paymentMethod: 'transferencia' };
let app;
const post = (body) => request(app).post('/api/donations').send(body);

beforeEach(async () => {
  ({ app } = makeTestApp());
  await request(app).post('/api/donors').send(donor);
});

describe('alta de donaciones', () => {
  it('guarda la donación y devuelve céntimos y fecha ISO', async () => {
    const res = await post(base);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: 1, donorId: 1, donorName: 'Pérez, Ana', date: '2025-03-05', amountCents: 123456, paymentMethod: 'transferencia' });
  });

  it('acepta los importes límite y la fecha de hoy', async () => {
    expect((await post({ ...base, amountCents: 1 })).status).toBe(201);
    expect((await post({ ...base, amountCents: 100_000_000 })).status).toBe(201);
    expect((await post({ ...base, date: todayMadrid() })).status).toBe(201);
  });

  it.each([
    ['fecha futura', { date: '2999-01-01' }, 'INVALID_DATE'],
    ['fecha inexistente', { date: '2025-02-30' }, 'INVALID_DATE'],
    ['fecha ausente', { date: undefined }, 'INVALID_DATE'],
    ['importe cero', { amountCents: 0 }, 'INVALID_AMOUNT'],
    ['importe excesivo', { amountCents: 100_000_001 }, 'INVALID_AMOUNT'],
    ['importe decimal', { amountCents: 10.5 }, 'INVALID_AMOUNT'],
    ['importe como texto', { amountCents: '500' }, 'INVALID_AMOUNT'],
    ['forma de pago desconocida', { paymentMethod: 'cheque' }, 'INVALID_PAYMENT_METHOD'],
    ['forma de pago ausente', { paymentMethod: undefined }, 'INVALID_PAYMENT_METHOD'],
  ])('rechaza %s con %s', async (_name, change, code) => {
    const res = await post({ ...base, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(code);
  });

  it('responde 404 DONOR_NOT_FOUND si el donante no existe o falta', async () => {
    for (const donorId of [99, undefined, 'x']) {
      const res = await post({ ...base, donorId });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('DONOR_NOT_FOUND');
    }
  });
});

describe('listado, edición y baja', () => {
  it('ordena por fecha descendente y filtra por ejercicio', async () => {
    await post({ ...base, date: '2024-12-31' });
    await post({ ...base, date: '2025-01-01' });
    await post({ ...base, date: '2025-12-31' });
    const all = (await request(app).get('/api/donations')).body.map((d) => d.date);
    expect(all).toEqual(['2025-12-31', '2025-01-01', '2024-12-31']);
    const y2025 = (await request(app).get('/api/donations?year=2025')).body.map((d) => d.date);
    expect(y2025).toEqual(['2025-12-31', '2025-01-01']);
    expect((await request(app).get('/api/donations?year=25')).status).toBe(400);
  });

  it('edita conservando el id y rechaza datos inválidos sin cambiar la donación', async () => {
    await post(base);
    const ok = await request(app).put('/api/donations/1').send({ ...base, amountCents: 5000, paymentMethod: 'bizum' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ id: 1, amountCents: 5000, paymentMethod: 'bizum' });
    const ko = await request(app).put('/api/donations/1').send({ ...base, amountCents: 0 });
    expect(ko.status).toBe(400);
    expect((await request(app).get('/api/donations/1')).body.amountCents).toBe(5000);
  });

  it('elimina la donación sin borrar al donante y responde 404 si no existe', async () => {
    await post(base);
    expect((await request(app).delete('/api/donations/1')).status).toBe(204);
    expect((await request(app).get('/api/donors/1')).status).toBe(200);
    const res = await request(app).delete('/api/donations/1');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DONATION_NOT_FOUND');
    expect((await request(app).put('/api/donations/9').send(base)).status).toBe(404);
  });
});