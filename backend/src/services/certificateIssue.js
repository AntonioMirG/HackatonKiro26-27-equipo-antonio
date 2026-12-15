import { donationRepo } from '../db/repositories/donationRepo.js';
import { donorRepo } from '../db/repositories/donorRepo.js';
import { entityRepo } from '../db/repositories/entityRepo.js';
import { AppError } from '../errors.js';
import { certificateRefService } from './certificateRef.js';
import { buildIndividualCertificate } from './certificateContent.js';
import { isValidTokenFormat } from './token.js';
import { isoToEs, todayMadrid } from './dates.js';
import { formatCents } from './money.js';

const REQUIRED = { name: 'denominación', nif: 'NIF', address: 'domicilio', purpose: 'destino de las donaciones' };

/**
 * Comprueba que la entidad puede emitir certificados. Se llama ANTES de asignar referencia
 * para que un error no consuma número (req. 9.17).
 * @throws {AppError} ENTITY_INCOMPLETE (422) o ENTITY_NOT_ELIGIBLE (409).
 */
export function assertEntityCanIssue(entity) {
  const missing = Object.entries(REQUIRED).filter(([k]) => !entity[k]?.trim());
  if (missing.length) {
    throw new AppError(
      'ENTITY_INCOMPLETE', 422,
      `Faltan datos de la ficha de la entidad: ${missing.map(([, label]) => label).join(', ')}.`,
      missing.map(([field, label]) => ({ field, message: `Falta ${label}.` })),
    );
  }
  if (!entity.regime49) {
    throw new AppError(
      'ENTITY_NOT_ELIGIBLE', 409,
      'La ficha de la entidad debe indicar la acogida a la Ley 49/2002 para emitir certificados.',
    );
  }
}

/** @throws {AppError} PAYMENT_PENDING (409) si la donación aún no se ha cobrado. */
function assertPaid(donation) {
  if (donation.status !== 'paid') {
    throw new AppError('PAYMENT_PENDING', 409, 'La donación está pendiente de cobro. El certificado se emite cuando se confirma el cobro.');
  }
}

/**
 * Emite (o reemite) el certificado individual de una donación.
 * @param {import('better-sqlite3').Database} db
 * @param {number} donationId
 * @returns {object} Modelo de vista del certificado.
 * @throws {AppError} DONATION_NOT_FOUND, ENTITY_INCOMPLETE o ENTITY_NOT_ELIGIBLE.
 */
export function issueIndividualCertificate(db, donationId) {
  const donation = donationRepo(db).findById(donationId);
  if (!donation) throw new AppError('DONATION_NOT_FOUND', 404, 'No se encontró la donación.');
  assertPaid(donation);
  const entity = entityRepo(db).get();
  assertEntityCanIssue(entity);
  const donor = donorRepo(db).findById(donation.donorId);
  const reference = certificateRefService(db).getOrAssign({
    kind: 'individual', donationId, year: Number(donation.date.slice(0, 4)),
  });
  return buildIndividualCertificate({ entity, donor, donation, reference, issuedOn: todayMadrid() });
}
/**
 * Resuelve el token público de una donación: pendiente de cobro o certificado emitido.
 * Un token con formato inválido o inexistente da siempre el mismo 404 genérico (sin revelar datos).
 * @param {import('better-sqlite3').Database} db
 * @param {unknown} token
 * @returns {{status: 'pending', donations: object[]} | ({status: 'issued'} & object)}
 * @throws {AppError} CERTIFICATE_NOT_FOUND (404), ENTITY_INCOMPLETE o ENTITY_NOT_ELIGIBLE.
 */
export function certificateByToken(db, token) {
  if (!isValidTokenFormat(token)) throw notFoundCertificate();
  const donation = donationRepo(db).findByToken(token);
  if (!donation) throw notFoundCertificate();
  if (donation.status === 'pending') {
    return { status: 'pending', donations: [{ date: donation.date, dateEs: isoToEs(donation.date), amountEs: formatCents(donation.amountCents) }] };
  }
  return { status: 'issued', ...issueIndividualCertificate(db, donation.id) };
}

const notFoundCertificate = () => new AppError('CERTIFICATE_NOT_FOUND', 404, 'No se encontró el certificado. Comprueba el enlace.');