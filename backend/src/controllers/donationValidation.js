import { AppError } from '../errors.js';
import { validateDonationDate } from '../services/dates.js';
import { validateAmount } from '../services/money.js';
import { PAYMENT_METHODS } from '../services/paymentMethods.js';
import { positiveInt } from './validation.js';

/**
 * Comprueba importe (céntimos) y forma de pago. Lo comparten el alta de gestión y la pública.
 * @throws {AppError} INVALID_AMOUNT o INVALID_PAYMENT_METHOD (400).
 */
export function checkAmountAndMethod(b = {}) {
  if (!validateAmount(b.amountCents)) {
    throw new AppError('INVALID_AMOUNT', 400, 'El importe debe estar entre 0,01 y 1.000.000,00 EUR.');
  }
  if (!PAYMENT_METHODS.includes(b.paymentMethod)) {
    throw new AppError('INVALID_PAYMENT_METHOD', 400, 'Elige una forma de pago de la lista.');
  }
}

/**
 * Valida una donación: fecha, importe, forma de pago y existencia del donante.
 * @param {object} b Cuerpo { donorId, date, amountCents, paymentMethod }.
 * @param {(id: number) => boolean} donorExists Comprueba que el donante existe.
 * @param {string} [today] Fecha de hoy aaaa-mm-dd (inyectable en pruebas).
 * @returns {{donorId: number, date: string, amountCents: number, paymentMethod: string}}
 * @throws {AppError} INVALID_DATE, INVALID_AMOUNT, INVALID_PAYMENT_METHOD (400) o DONOR_NOT_FOUND (404).
 */
export function parseDonation(b = {}, donorExists, today) {
  if (!validateDonationDate(b.date, today)) {
    throw new AppError('INVALID_DATE', 400, 'La fecha no es válida. Debe existir y no ser posterior a hoy (formato aaaa-mm-dd).');
  }
  checkAmountAndMethod(b);

  const donorId = positiveInt(b.donorId);
  if (!donorId || !donorExists(donorId)) {
    throw new AppError('DONOR_NOT_FOUND', 404, 'No se encontró el donante indicado.');
  }
  return { donorId, date: b.date, amountCents: b.amountCents, paymentMethod: b.paymentMethod };
}