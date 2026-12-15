import { Router } from 'express';
import { certificateController } from '../controllers/certificateController.js';
import { donorController } from '../controllers/donorController.js';

/** Rutas de donantes bajo /api/donors. */
export function donorRoutes(ctx) {
  const c = donorController(ctx);
  const router = Router();
  router.route('/').get(c.list).post(c.create);
  router.route('/:id').get(c.get).put(c.update).delete(c.remove);
  router.get('/:id/annual-certificate', certificateController(ctx).annual);
  return router;
}