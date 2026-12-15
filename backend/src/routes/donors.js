import { Router } from 'express';
import { donorController } from '../controllers/donorController.js';

/** Rutas de donantes bajo /api/donors. */
export function donorRoutes(ctx) {
  const c = donorController(ctx);
  const router = Router();
  router.route('/').get(c.list).post(c.create);
  router.route('/:id').get(c.get).put(c.update).delete(c.remove);
  return router;
}