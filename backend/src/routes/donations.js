import { Router } from 'express';
import { donationController } from '../controllers/donationController.js';

/** Rutas de donaciones bajo /api/donations. */
export function donationRoutes(ctx) {
  const c = donationController(ctx);
  const router = Router();
  router.route('/').get(c.list).post(c.create);
  router.route('/:id').get(c.get).put(c.update).delete(c.remove);
  return router;
}