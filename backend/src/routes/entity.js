import { Router } from 'express';
import { entityController } from '../controllers/entityController.js';

/** Rutas de la ficha de la entidad: GET y PUT /api/entity. */
export function entityRoutes(ctx) {
  const c = entityController(ctx);
  return Router().get('/', c.get).put('/', c.put);
}