import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { Router } from 'express';
import { makeTestApp, TEST_ORIGIN } from './helpers.js';
import { loadConfig } from '../src/config.js';

describe('seguridad base de la API', () => {
  it('envía cabeceras de helmet en las respuestas', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/nada');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('admite el origen configurado y rechaza otro con 403', async () => {
    const { app } = makeTestApp();
    const ok = await request(app).get('/api/nada').set('Origin', TEST_ORIGIN);
    expect(ok.headers['access-control-allow-origin']).toBe(TEST_ORIGIN);
    const ko = await request(app).get('/api/nada').set('Origin', 'http://malo.example');
    expect(ko.status).toBe(403);
    expect(ko.body.error.code).toBe('FORBIDDEN_ORIGIN');
    expect(ko.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('responde 413 si el cuerpo supera 100 kB', async () => {
    const { app } = makeTestApp();
    const big = JSON.stringify({ x: 'a'.repeat(110 * 1024) });
    const res = await request(app).post('/api/nada').set('Content-Type', 'application/json').send(big);
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('responde 400 con JSON inválido', async () => {
    const { app } = makeTestApp();
    const res = await request(app).post('/api/nada').set('Content-Type', 'application/json').send('{no es json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('responde 415 si el cuerpo no es JSON', async () => {
    const { app } = makeTestApp();
    const res = await request(app).post('/api/nada').set('Content-Type', 'text/plain').send('hola');
    expect(res.status).toBe(415);
  });

  it('responde 404 en JSON para rutas inexistentes', async () => {
    const { app } = makeTestApp();
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error).toEqual({ code: 'NOT_FOUND', message: expect.any(String) });
  });

  it('responde 500 genérico sin detalles internos', async () => {
    const router = Router();
    router.get('/boom', () => {
      throw new Error('SELECT * FROM donors WHERE nif = 12345678Z');
    });
    const { app } = makeTestApp({ router });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app).get('/api/boom');
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toMatch(/SELECT|12345678Z|stack/i);
  });
});

describe('configuración', () => {
  it('falla con un mensaje claro si falta FRONTEND_ORIGIN', () => {
    expect(() => loadConfig({ SECRETO: 'no-debe-aparecer' })).toThrow(/FRONTEND_ORIGIN/);
    expect(() => loadConfig({ SECRETO: 'no-debe-aparecer' })).not.toThrow(/no-debe-aparecer/);
  });

  it('lee el puerto y el origen', () => {
    const cfg = loadConfig({ FRONTEND_ORIGIN: 'http://localhost:5173', PORT: '4000' });
    expect(cfg.port).toBe(4000);
    expect(cfg.frontendOrigin).toBe('http://localhost:5173');
  });
});

describe('esquema de la base', () => {
  it('crea las 5 tablas y es idempotente', async () => {
    const { db } = makeTestApp();
    const { migrate } = await import('../src/db/migrate.js');
    migrate(db);
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
    for (const t of ['entity', 'donors', 'donations', 'certificate_counters', 'certificates']) {
      expect(tables).toContain(t);
    }
  });
});