import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/connection.js';

export const TEST_ORIGIN = 'http://localhost:5173';

/** Configuración de pruebas: BD en memoria y origen fijo. */
export const testConfig = {
  port: 0,
  dbPath: ':memory:',
  frontendOrigin: TEST_ORIGIN,
  policyVersion: 'test-1',
};

/**
 * App y BD en memoria para pruebas con supertest (sin escribir logs).
 * @param {{router?: import('express').Router}} [opts]
 */
export function makeTestApp(opts = {}) {
  const db = openDatabase(':memory:');
  const app = createApp({ config: testConfig, db, router: opts.router, log: () => {} });
  return { app, db };
}