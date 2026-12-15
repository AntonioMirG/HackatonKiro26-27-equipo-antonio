import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Versión de la política de privacidad vigente si no se indica otra. */
export const DEFAULT_POLICY_VERSION = '2026-12-15';

/**
 * Ruta absoluta de la base de datos (relativa a la raíz del repositorio, donde vive data/).
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function resolveDbPath(env = process.env) {
  return path.resolve(backendDir, '..', env.DB_PATH ?? 'data/app.db');
}

/**
 * Carga backend/.env si existe (sin pisar variables ya definidas en el entorno).
 * Las credenciales de AWS se leen siempre de variables de entorno, nunca del código.
 */
export function loadDotenv() {
  const file = path.join(backendDir, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

/**
 * Construye la configuración a partir de variables de entorno.
 * @param {Record<string, string | undefined>} [env] Variables de entorno.
 * @returns {{port:number, dbPath:string, frontendOrigin:string, policyVersion:string}}
 * @throws {Error} Si falta FRONTEND_ORIGIN (el arranque debe fallar con mensaje claro).
 */
export function loadConfig(env = process.env) {
  const frontendOrigin = (env.FRONTEND_ORIGIN ?? '').trim();
  if (!frontendOrigin) {
    throw new Error('Falta la variable de entorno FRONTEND_ORIGIN (por ejemplo http://localhost:5173).');
  }
  return {
    port: Number(env.PORT) || 3001,
    dbPath: resolveDbPath(env),
    frontendOrigin,
    policyVersion: env.POLICY_VERSION ?? DEFAULT_POLICY_VERSION,
  };
}