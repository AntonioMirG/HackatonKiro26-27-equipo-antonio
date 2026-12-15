import { AppError } from '../errors.js';

/**
 * Limita las peticiones por IP en una ventana fija (por defecto 10 por minuto).
 * Guarda la IP solo en memoria como clave del contador; nunca la escribe en logs (req. 29.7).
 * @param {{max?: number, windowMs?: number, now?: () => number}} [opts]
 * @returns {import('express').RequestHandler}
 */
export function rateLimit({ max = 10, windowMs = 60_000, now = Date.now } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const t = now();
    const key = req.ip ?? 'desconocida';
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= t) {
      entry = { count: 0, resetAt: t + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    // Evita que el mapa crezca sin límite con muchas IP distintas.
    if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k);
    if (entry.count > max) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - t) / 1000))));
      return next(new AppError('RATE_LIMITED', 429, 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.'));
    }
    next();
  };
}