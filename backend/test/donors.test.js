import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp, testConfig } from './helpers.js';

// Todos los datos son ficticios.
const person = {
  nif: '12345678Z', firstName: 'Ana', lastName: 'Pérez Inventada',
  address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid', policyAck: true,
};
const company = {
  nif: 'B12345674', companyName: 'Taller Ejemplo S.L.',
  address: 'Avenida Ficticia 5', postalCode: '08001', municipality: 'Barcelona', policyAck: true,
};
const create = (app, body) => request(app).post('/api/donors').send(body);

describe('alta de donantes', () => {
  it('guarda el donante y registra la política en el servidor', async () => {
    const { app } = makeTestApp();
    const res = await create(app, { ...person, policyAckAt: '1999-01-01', policyVersion: 'falsa', extra: 'x' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nif: '12345678Z', nature: 'física', postalCode: '28001', policyAck: true, policyVersion: testConfig.policyVersion });
    expect(res.body.policyAckAt).not.toBe('1999-01-01');
    expect(res.body.extra).toBeUndefined();
  });

  it('acepta una persona jurídica con razón social', async () => {
    const { app } = makeTestApp();
    const res = await create(app, company);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nature: 'jurídica', companyName: 'Taller Ejemplo S.L.', firstName: null });
  });

  it.each([undefined, false, 'true', 1, null])('exige policyAck verdadero (%s)', async (ack) => {
    const { app, db } = makeTestApp();
    const res = await create(app, { ...person, policyAck: ack });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('POLICY_ACK_REQUIRED');
    expect(db.prepare('SELECT COUNT(*) c FROM donors').get().c).toBe(0);
  });

  it('rechaza un NIF inválido con INVALID_NIF', async () => {
    const { app } = makeTestApp();
    const res = await create(app, { ...person, nif: '12345678A' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_NIF');
  });

  it('responde 409 si el NIF ya existe (aunque cambien mayúsculas y guiones)', async () => {
    const { app } = makeTestApp();
    await create(app, person);
    const res = await create(app, { ...person, nif: '12345678-z' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_NIF');
  });

  it('devuelve un mensaje por cada campo erróneo y no guarda nada', async () => {
    const { app, db } = makeTestApp();
    const res = await create(app, { ...person, postalCode: '2800', address: '', municipality: 'x'.repeat(61), firstName: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.map((f) => f.field).sort()).toEqual(['address', 'firstName', 'municipality', 'postalCode']);
    expect(db.prepare('SELECT COUNT(*) c FROM donors').get().c).toBe(0);
  });

  it('trata SQL en los datos como texto literal', async () => {
    const { app, db } = makeTestApp();
    const evil = "Robert'); DROP TABLE donors;--";
    const res = await create(app, { ...person, lastName: evil });
    expect(res.status).toBe(201);
    expect(db.prepare('SELECT last_name FROM donors').get().last_name).toBe(evil);
  });
});

describe('listado, ficha, edición y baja', () => {
  it('lista ordenado en es-ES con NIF enmascarado y recuento de donaciones', async () => {
    const { app, db } = makeTestApp();
    await create(app, { ...person, nif: '12345678Z', firstName: 'Bea', lastName: 'Zapata' });
    await create(app, { ...person, nif: '00000001R', firstName: 'Luis', lastName: 'Álvarez' });
    await create(app, company);
    db.prepare("INSERT INTO donations (donor_id, donated_on, amount_cents, payment_method) VALUES (1, '2025-01-01', 500, 'bizum')").run();
    const res = await request(app).get('/api/donors');
    expect(res.body.map((d) => d.displayName)).toEqual(['Álvarez, Luis', 'Taller Ejemplo S.L.', 'Zapata, Bea']);
    expect(res.body[2]).toMatchObject({ nifMasked: '12345***Z', donationCount: 1 });
    expect(JSON.stringify(res.body)).not.toContain('12345678Z');
  });

  it('muestra el NIF completo en la ficha y 404 si no existe', async () => {
    const { app } = makeTestApp();
    await create(app, person);
    expect((await request(app).get('/api/donors/1')).body.nif).toBe('12345678Z');
    const res = await request(app).get('/api/donors/99');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DONOR_NOT_FOUND');
    expect((await request(app).get('/api/donors/abc')).status).toBe(404);
  });

  it('edita sin tocar la política y permite conservar el propio NIF', async () => {
    const { app } = makeTestApp();
    const created = (await create(app, person)).body;
    const res = await request(app).put('/api/donors/1').send({ ...person, municipality: 'Getafe', policyAck: false });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ municipality: 'Getafe', policyAckAt: created.policyAckAt, policyAck: true });
  });

  it('rechaza editar con el NIF de otro donante y con datos inválidos', async () => {
    const { app } = makeTestApp();
    await create(app, person);
    await create(app, company);
    expect((await request(app).put('/api/donors/2').send(person)).status).toBe(409);
    expect((await request(app).put('/api/donors/2').send({ ...company, postalCode: 'abc' })).status).toBe(400);
    expect((await request(app).put('/api/donors/99').send(person)).status).toBe(404);
  });

  it('elimina el donante con sus donaciones y certificados en cascada', async () => {
    const { app, db } = makeTestApp();
    await create(app, person);
    db.prepare("INSERT INTO donations (donor_id, donated_on, amount_cents, payment_method) VALUES (1, '2025-01-01', 500, 'bizum')").run();
    db.prepare("INSERT INTO certificates (reference, kind, year, donation_id) VALUES ('CERT-2025-000001', 'individual', 2025, 1)").run();
    const res = await request(app).delete('/api/donors/1');
    expect(res.status).toBe(204);
    for (const t of ['donors', 'donations', 'certificates']) {
      expect(db.prepare(`SELECT COUNT(*) c FROM ${t}`).get().c).toBe(0);
    }
    expect((await request(app).delete('/api/donors/1')).status).toBe(404);
  });
});