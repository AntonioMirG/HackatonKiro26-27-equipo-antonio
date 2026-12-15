import { Router } from 'express';
import { publicController } from '../controllers/publicController.js';
import { rateLimit } from '../middleware/rateLimit.js';

/** Rutas públicas bajo /api/public: sin autenticación, con límite de 10 peticiones/min por IP. */
export function publicRoutes(ctx) {
  const c = publicController(ctx);
  const limiter = rateLimit();
  const router = Router();
  router.get('/entity', c.entity);
  router.post('/donations', limiter, c.createDonation);
  router.get('/certificates/:token', limiter, c.certificate);
  return router;
}