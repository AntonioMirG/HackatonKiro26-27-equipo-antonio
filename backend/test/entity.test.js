import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { makeTestApp } from './helpers.js';

const valid = {
  name: 'Asociación Ejemplo Solidaria',
  nif: 'g-1234567 4'.replace(' ', ''),
  address: 'Calle Inventada 1, 28000 Madrid',
  purpose: 'Programas de ayuda a la infancia.',
  regime49: true,
  mission: 'Acompañar a familias en situación vulnerable.',
  contactEmail: 'contacto@ejemplo.org',
  contactPhone: '+34 600 000 000',
};

describe('API de la entidad', () => {
  it('devuelve una ficha vacía si aún no existe', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/entity');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: '', nif: '', regime49: false, mission: '' });
  });

  it('guarda y vuelve a leer los 8 campos con el NIF normalizado', async () => {
    const { app } = makeTestApp();
    const put = await request(app).put('/api/entity').send(valid);
    expect(put.status).toBe(200);
    const get = await request(app).get('/api/entity');
    expect(get.body).toMatchObject({ ...valid, nif: 'G12345674' });
  });

  it('rechaza un NIF inválido y conserva la ficha anterior', async () => {
    const { app } = makeTestApp();
    await request(app).put('/api/entity').send(valid);
    const res = await request(app).put('/api/entity').send({ ...valid, name: 'Otro nombre', nif: '12345678A' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_NIF');
    expect((await request(app).get('/api/entity')).body.name).toBe(valid.name);
  });

  it('rechaza campos vacíos o solo espacios, con un mensaje por campo', async () => {
    const { app } = makeTestApp();
    const res = await request(app).put('/api/entity').send({ ...valid, name: '   ', address: '', purpose: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.map((f) => f.field).sort()).toEqual(['address', 'name', 'purpose']);
  });

  it('rechaza longitudes excedidas indicando el máximo', async () => {
    const { app } = makeTestApp();
    const res = await request(app).put('/api/entity').send({ ...valid, name: 'a'.repeat(151) });
    expect(res.status).toBe(400);
    expect(res.body.error.fields[0]).toMatchObject({ field: 'name' });
    expect(res.body.error.message).toContain('150');
  });

  it('rechaza correo o teléfono inválidos', async () => {
    const { app } = makeTestApp();
    const res = await request(app).put('/api/entity').send({ ...valid, contactEmail: 'sin-arroba', contactPhone: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.map((f) => f.field).sort()).toEqual(['contactEmail', 'contactPhone']);
  });

  it('acepta misión y contacto vacíos', async () => {
    const { app } = makeTestApp();
    const res = await request(app).put('/api/entity').send({ ...valid, mission: '', contactEmail: '', contactPhone: '' });
    expect(res.status).toBe(200);
  });
});