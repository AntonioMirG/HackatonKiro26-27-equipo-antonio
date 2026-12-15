import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController.js';

/** GET /api/dashboard?year=aaaa: datos agregados del panel de impacto. */
export function dashboardRoutes(ctx) {
  return Router().get('/', dashboardController(ctx).get);
}