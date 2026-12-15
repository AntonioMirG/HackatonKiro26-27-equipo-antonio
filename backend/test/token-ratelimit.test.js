import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { generateToken, isValidTokenFormat } from '../src/services/token.js';
import { rateLimit } from '../src/middleware/rateLimit.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

describe('token público', () => {
  it('tiene al menos 128 bits y formato base64url', () => {
    const t = generateToken();
    expect(isValidTokenFormat(t)).toBe(true);
    expect(Buffer.from(t, 'base64url').length).toBeGreaterThanOrEqual(16);
  });

  it('es único en un lote grande', () => {
    const set = new Set(Array.from({ length: 2000 }, generateToken));
    expect(set.size).toBe(2000);
  });

  it('rechaza formatos inválidos', () => {
    for (const v of ['', 'abc', 'a'.repeat(42), 'a'.repeat(44), `${'a'.repeat(42)}!`, null, 123, undefined]) {
      expect(isValidTokenFormat(v)).toBe(false);
    }
  });
});

describe('límite de peticiones', () => {
  function appWith(opts) {
    const app = express();
    app.get('/x', rateLimit(opts), (_req, res) => res.json({ ok: true }));
    app.use(errorHandler);
    return app;
  }

  it('permite 10 peticiones y responde 429 en la 11 con Retry-After', async () => {
    const app = appWith();
    for (let i = 0; i < 10; i++) expect((await request(app).get('/x')).status).toBe(200);
    const res = await request(app).get('/x');
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('reinicia el contador al terminar la ventana', async () => {
    let t = 1000;
    const app = appWith({ max: 2, windowMs: 60_000, now: () => t });
    await request(app).get('/x');
    await request(app).get('/x');
    expect((await request(app).get('/x')).status).toBe(429);
    t += 60_001;
    expect((await request(app).get('/x')).status).toBe(200);
  });
});