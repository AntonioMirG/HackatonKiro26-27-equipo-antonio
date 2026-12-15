import { Router } from 'express';
import { donationController } from '../controllers/donationController.js';
import { certificateController } from '../controllers/certificateController.js';

/** Rutas de donaciones bajo /api/donations. */
export function donationRoutes(ctx) {
  const c = donationController(ctx);
  const cert = certificateController(ctx);
  const router = Router();
  router.route('/').get(c.list).post(c.create);
  router.route('/:id').get(c.get).put(c.update).delete(c.remove);
  router.get('/:id/certificate', cert.individual);
  router.post('/:id/collect', c.collect);
  return router;
}