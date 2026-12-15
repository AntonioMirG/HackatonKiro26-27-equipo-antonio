import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';
import { seedEntity } from './fixtures.js';
import { todayMadrid } from '../src/services/dates.js';

// Datos ficticios.
const body = {
  nif: '12345678Z', firstName: 'Ana', lastName: 'Pérez Inventada', address: 'Calle Falsa 123',
  postalCode: '28001', municipality: 'Madrid', policyAck: true, amountCents: 5000, paymentMethod: 'tarjeta',
};
const count = (db, t) => db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c;
const setup = (entityOver) => {
  const ctx = makeTestApp();
  seedEntity(ctx.db, entityOver);
  return ctx;
};
const post = (app, b = body) => request(app).post('/api/public/donations').send(b);

describe('GET /api/public/entity', () => {
  it('devuelve los datos públicos y la versión de la política', async () => {
    const { app } = setup({ mission: 'Misión ficticia.', contactEmail: 'contacto@ejemplo.org' });
    const res = await request(app).get('/api/public/entity');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Asociación Ejemplo Solidaria', mission: 'Misión ficticia.', policyVersion: 'test-1' });
  });
});

describe('POST /api/public/donations', () => {
  it('registra donante, donación y certificado y devuelve referencia y token', async () => {
    const { app, db } = setup();
    const res = await post(app, { ...body, date: '1999-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
    expect(res.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Object.keys(res.body).sort()).toEqual(['status', 'token']);
    expect(count(db, 'certificates')).toBe(0);
    expect(db.prepare('SELECT donated_on FROM donations').get().donated_on).toBe(todayMadrid());
    expect(count(db, 'donors')).toBe(1);
  });

  it('muestra "pendiente" con el token y emite el certificado al marcar la donación como cobrada', async () => {
    const { app } = setup();
    const { body: created } = await post(app);
    const pending = await request(app).get(`/api/public/certificates/${created.token}`);
    expect(pending.status).toBe(200);
    expect(pending.body).toMatchObject({ status: 'pending', donations: [{ amountEs: '50,00 EUR' }] });
    expect(JSON.stringify(pending.body)).not.toContain('12345678Z');
    // Mientras está pendiente no se puede emitir el certificado desde la gestión.
    const blocked = await request(app).get('/api/donations/1/certificate');
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('PAYMENT_PENDING');

    expect((await request(app).post('/api/donations/1/collect')).body.status).toBe('paid');
    const issued = await request(app).get(`/api/public/certificates/${created.token}`);
    expect(issued.body).toMatchObject({ status: 'issued', reference: `CERT-${todayMadrid().slice(0, 4)}-000001` });
    expect(issued.body.donor.nif).toBe('12345678Z');
    expect(issued.body.donations[0].amountEs).toBe('50,00 EUR');
  });

  it.each([
    ['sin policyAck', { policyAck: false }, 'POLICY_ACK_REQUIRED'],
    ['NIF inválido', { nif: '12345678A' }, 'INVALID_NIF'],
    ['importe inválido', { amountCents: 0 }, 'INVALID_AMOUNT'],
    ['forma de pago inválida', { paymentMethod: 'cheque' }, 'INVALID_PAYMENT_METHOD'],
    ['campos vacíos', { address: '' }, 'VALIDATION_ERROR'],
  ])('rechaza %s', async (_n, change, code) => {
    const { app, db } = setup();
    const res = await post(app, { ...body, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe(code);
    expect(count(db, 'donors') + count(db, 'donations') + count(db, 'certificate_counters')).toBe(0);
  });

  it('responde 409 genérico si el NIF ya existe, sin revelar sus datos', async () => {
    const { app, db } = setup();
    await post(app);
    const res = await post(app, { ...body, firstName: 'Otra', lastName: 'Persona' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DONOR_ALREADY_REGISTERED');
    expect(JSON.stringify(res.body)).not.toMatch(/Ana|Pérez|28001|12345678Z/);
    expect(count(db, 'donations')).toBe(1);
  });

  it('responde 409 si la entidad no está acogida y no guarda nada', async () => {
    const { app, db } = setup({ regime49: false });
    const res = await post(app);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ENTITY_NOT_ELIGIBLE');
    expect(count(db, 'donors') + count(db, 'certificate_counters')).toBe(0);
  });

  it('es atómico: si falla la emisión no queda nada guardado', async () => {
    const { app, db } = setup();
    db.exec('DROP TABLE donations');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await post(app);
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(count(db, 'donors')).toBe(0);
  });

  it('limita a 10 peticiones por minuto con 429 RATE_LIMITED', async () => {
    const { app } = setup();
    let last;
    for (let i = 0; i < 11; i++) last = await post(app, { ...body, policyAck: false });
    expect(last.status).toBe(429);
    expect(last.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/public/certificates/:token', () => {
  it('responde 404 genérico para tokens desconocidos o mal formados', async () => {
    const { app } = setup();
    for (const t of ['x', 'a'.repeat(43), 'a'.repeat(50)]) {
      const res = await request(app).get(`/api/public/certificates/${t}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('CERTIFICATE_NOT_FOUND');
    }
  });
});