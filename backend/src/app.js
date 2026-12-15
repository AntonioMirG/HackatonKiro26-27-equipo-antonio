import express from 'express';
import { requestLogger } from './logger.js';
import { securityMiddleware } from './middleware/security.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { buildRouter } from './routes/index.js';

/**
 * Crea la aplicación Express (sin escuchar en ningún puerto, para poder probarla).
 * @param {{config: object, db?: object, router?: import('express').Router, log?: (line: string) => void}} deps
 *   `router` permite a las pruebas sustituir las rutas reales.
 * @returns {import('express').Express}
 */
export function createApp({ config, db, router, log }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestLogger(log));
  app.use(securityMiddleware(config));
  app.use('/api', router ?? buildRouter({ config, db }));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}