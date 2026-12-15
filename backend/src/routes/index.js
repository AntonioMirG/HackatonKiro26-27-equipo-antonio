import { Router } from 'express';
import { entityRoutes } from './entity.js';
import { donorRoutes } from './donors.js';
import { donationRoutes } from './donations.js';
import { publicRoutes } from './public.js';
import { dashboardRoutes } from './dashboard.js';

/**
 * Router principal bajo /api. Cada tarea de API registra aquí sus rutas.
 * @param {{db: import('better-sqlite3').Database, config: object}} ctx Dependencias compartidas.
 * @returns {import('express').Router}
 */
export function buildRouter(ctx) {
  const router = Router();
  router.use('/entity', entityRoutes(ctx));
  router.use('/donors', donorRoutes(ctx));
  router.use('/donations', donationRoutes(ctx));
  router.use('/public', publicRoutes(ctx));
  router.use('/dashboard', dashboardRoutes(ctx));
  return router;
}