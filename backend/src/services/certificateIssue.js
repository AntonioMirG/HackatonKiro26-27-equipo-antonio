import { donationRepo } from '../db/repositories/donationRepo.js';
import { donorRepo } from '../db/repositories/donorRepo.js';
import { entityRepo } from '../db/repositories/entityRepo.js';
import { AppError } from '../errors.js';
import { certificateRefService } from './certificateRef.js';
import { buildIndividualCertificate } from './certificateContent.js';
import { isValidTokenFormat } from './token.js';
import { todayMadrid } from './dates.js';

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
  const entity = entityRepo(db).get();
  assertEntityCanIssue(entity);
  const donor = donorRepo(db).findById(donation.donorId);
  const reference = certificateRefService(db).getOrAssign({
    kind: 'individual', donationId, year: Number(donation.date.slice(0, 4)),
  });
  return buildIndividualCertificate({ entity, donor, donation, reference, issuedOn: todayMadrid() });
}
/**
 * Devuelve el certificado individual al que da acceso un token público.
 * Un token con formato inválido o inexistente da siempre el mismo 404 genérico (sin revelar datos).
 * @param {import('better-sqlite3').Database} db
 * @param {unknown} token
 * @returns {object} Modelo de vista del certificado.
 * @throws {AppError} CERTIFICATE_NOT_FOUND (404), ENTITY_INCOMPLETE o ENTITY_NOT_ELIGIBLE.
 */
export function certificateByToken(db, token) {
  const notFound = () => new AppError('CERTIFICATE_NOT_FOUND', 404, 'No se encontró el certificado. Comprueba el enlace.');
  if (!isValidTokenFormat(token)) throw notFound();
  const row = db
    .prepare("SELECT reference, donation_id FROM certificates WHERE kind = 'individual' AND public_token = ?")
    .get(token);
  if (!row) throw notFound();
  const donation = donationRepo(db).findById(row.donation_id);
  const entity = entityRepo(db).get();
  assertEntityCanIssue(entity);
  const donor = donorRepo(db).findById(donation.donorId);
  return buildIndividualCertificate({ entity, donor, donation, reference: row.reference, issuedOn: todayMadrid() });
}