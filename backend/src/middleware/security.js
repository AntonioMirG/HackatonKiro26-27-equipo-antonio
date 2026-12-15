import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { AppError } from '../errors.js';

/**
 * Rechaza con 403 cualquier petición cuyo origen no sea FRONTEND_ORIGIN (req. 13.5).
 * Las peticiones sin cabecera Origin (mismo origen, curl, pruebas) se admiten.
 */
function originGuard(allowedOrigin) {
  return (req, _res, next) => {
    const origin = req.headers.origin;
    if (origin && origin !== allowedOrigin) {
      return next(new AppError('FORBIDDEN_ORIGIN', 403, 'Origen no permitido.'));
    }
    next();
  };
}

/** Exige JSON en las operaciones con cuerpo (req. 12.7). */
function requireJson(req, _res, next) {
  const hasBody = Number(req.headers['content-length'] ?? 0) > 0;
  if (hasBody && !req.is('application/json')) {
    return next(new AppError('UNSUPPORTED_MEDIA_TYPE', 415, 'La petición debe enviarse como JSON.'));
  }
  next();
}

/**
 * Cabeceras seguras (helmet), CORS limitado, cuerpo JSON de hasta 100 kB.
 * @param {{frontendOrigin: string}} config
 * @returns {import('express').RequestHandler[]}
 */
export function securityMiddleware(config) {
  return [
    helmet(),
    originGuard(config.frontendOrigin),
    // Con función, un origen distinto no recibe cabeceras CORS de aceptación.
    cors({ origin: (origin, cb) => cb(null, !origin || origin === config.frontendOrigin) }),
    requireJson,
    express.json({ limit: '100kb' }),
  ];
}