import { donationRepo } from '../db/repositories/donationRepo.js';
import { donorRepo } from '../db/repositories/donorRepo.js';
import { entityRepo } from '../db/repositories/entityRepo.js';
import { checkAmountAndMethod } from '../controllers/donationValidation.js';
import { parseDonor } from '../controllers/donorValidation.js';
import { AppError } from '../errors.js';
import { assertEntityCanIssue } from './certificateIssue.js';
import { todayMadrid } from './dates.js';
import { generateToken } from './token.js';

/**
 * Alta pública: donante + donación pendiente de cobro + token en una única transacción.
 * El pago es simulado (no hay pasarela). La fecha es la de hoy en Madrid; la del cliente se ignora.
 * @param {import('better-sqlite3').Database} db
 * @param {{policyVersion: string}} config
 * @param {object} body Datos del donante (con policyAck), amountCents y paymentMethod.
 * @returns {{status: 'pending', token: string}}
 * @throws {AppError} POLICY_ACK_REQUIRED, INVALID_NIF, VALIDATION_ERROR, INVALID_AMOUNT,
 *   INVALID_PAYMENT_METHOD (400), ENTITY_NOT_ELIGIBLE, DONOR_ALREADY_REGISTERED (409).
 */
export function createPublicDonation(db, config, body = {}) {
  const donorData = parseDonor(body, { requireAck: true });
  checkAmountAndMethod(body);
  assertEntityCanIssue(entityRepo(db).get());

  const donors = donorRepo(db);
  if (donors.findByNif(donorData.nif)) {
    // Mensaje genérico: no se revela ningún dato del donante ya registrado.
    throw new AppError(
      'DONOR_ALREADY_REGISTERED', 409,
      'No hemos podido completar la donación con estos datos. Si ya has donado antes, contacta con la entidad.',
    );
  }
  const date = todayMadrid();
  const token = generateToken();

  return db.transaction(() => {
    const donorId = donors.create({ ...donorData, ackAt: new Date().toISOString(), version: config.policyVersion });
    // Pago simulado: la donación queda pendiente de cobro y el certificado se emite al cobrarla.
    donationRepo(db).create({
      donorId, date, amountCents: body.amountCents, paymentMethod: body.paymentMethod, status: 'pending', publicToken: token,
    });
    return { status: 'pending', token };
  })();
}