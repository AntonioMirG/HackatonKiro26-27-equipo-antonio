import { Router } from 'express';

/**
 * Router principal bajo /api. Cada tarea de API registra aquí sus rutas.
 * @param {object} _ctx Dependencias compartidas (db, config).
 * @returns {import('express').Router}
 */
export function buildRouter(_ctx) {
  const router = Router();
  // Las rutas de entidad, donantes, donaciones, certificados, públicas y panel se añaden en las tareas 4 a 9.
  return router;
}