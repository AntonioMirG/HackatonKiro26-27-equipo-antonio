import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
    // La ruta relativa se resuelve desde la raíz del repositorio, donde vive data/.
    dbPath: path.resolve(backendDir, '..', env.DB_PATH ?? 'data/app.db'),
    frontendOrigin,
    policyVersion: env.POLICY_VERSION ?? '2026-12-15',
  };
}