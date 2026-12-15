import { AppError } from '../errors.js';
import { validate as validateNif } from '../services/nif.js';

/** @param {unknown} v @returns {string} Texto recortado, o '' si no es texto. */
export function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

/**
 * Comprueba un texto obligatorio con longitud máxima y acumula el error por campo.
 * @param {{field: string, message: string}[]} errors Lista de errores acumulados.
 * @returns {string} El texto recortado.
 */
export function checkText(errors, field, label, value, max) {
  const v = str(value);
  if (!v) errors.push({ field, message: `${label} es obligatorio.` });
  else if (v.length > max) errors.push({ field, message: `${label} no puede superar ${max} caracteres.` });
  return v;
}

/** Valida el NIF y devuelve el resultado; acumula el error si no es válido. */
export function checkNif(errors, value) {
  const res = validateNif(value);
  if (!res.valid) errors.push({ field: 'nif', message: res.message });
  return res;
}

/**
 * Lanza un AppError si hay errores. Un único error de NIF usa el código INVALID_NIF.
 * @param {{field: string, message: string}[]} errors
 */
export function throwIfErrors(errors) {
  if (!errors.length) return;
  const onlyNif = errors.length === 1 && errors[0].field === 'nif';
  throw new AppError(
    onlyNif ? 'INVALID_NIF' : 'VALIDATION_ERROR',
    400,
    errors.length === 1 ? errors[0].message : 'Hay datos que corregir. Revisa los campos indicados.',
    errors,
  );
}

/** @param {unknown} v @returns {number | null} Entero positivo o null. */
export function positiveInt(v) {
  const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v;
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}