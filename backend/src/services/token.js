import { randomBytes } from 'node:crypto';

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * Token público opaco de 256 bits (43 caracteres base64url), generado con CSPRNG.
 * No deriva de ids ni de datos personales (req. 29.3).
 * @returns {string}
 */
export function generateToken() {
  return randomBytes(32).toString('base64url');
}

/**
 * Comprueba el formato antes de consultar la base de datos.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidTokenFormat(value) {
  return typeof value === 'string' && TOKEN_PATTERN.test(value);
}