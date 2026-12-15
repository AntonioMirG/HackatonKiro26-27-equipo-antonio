import { AppError } from '../errors.js';
import { logInternalError } from '../logger.js';

/** Responde 404 en JSON para cualquier ruta sin manejador (nunca HTML). */
export function notFound(_req, _res, next) {
  next(new AppError('NOT_FOUND', 404, 'No se encontró el recurso solicitado.'));
}

/**
 * Manejador final de errores con el cuerpo común { error: { code, message } }.
 * El 500 es genérico: sin trazas, rutas, SQL ni datos personales (req. 12.6).
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const error = { code: err.code, message: err.message };
    if (err.fields?.length) error.fields = err.fields;
    return res.status(err.status).json({ error });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'El tamaño máximo permitido de la petición es 100 kB.' },
    });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'El cuerpo de la petición no es un JSON válido.' },
    });
  }
  logInternalError(err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Ha ocurrido un error inesperado. Inténtalo de nuevo más tarde.' },
  });
}