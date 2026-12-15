import { donationRepo } from '../db/repositories/donationRepo.js';
import { donorRepo } from '../db/repositories/donorRepo.js';
import { entityRepo } from '../db/repositories/entityRepo.js';
import { AppError } from '../errors.js';
import { buildAnnualCertificate } from './certificateContent.js';
import { assertEntityCanIssue } from './certificateIssue.js';
import { certificateRefService } from './certificateRef.js';
import { todayMadrid } from './dates.js';

/**
 * Emite (o reemite) el certificado anual de un donante. Todas las comprobaciones van ANTES de
 * asignar la referencia, para que un error no consuma número (req. 9.17).
 * @param {import('better-sqlite3').Database} db
 * @param {number} donorId
 * @param {unknown} yearParam Ejercicio de cuatro cifras.
 * @returns {object} Modelo de vista del certificado anual.
 * @throws {AppError} VALIDATION_ERROR (400), DONOR_NOT_FOUND y NO_DONATIONS_IN_YEAR (404),
 *   ENTITY_INCOMPLETE (422) o ENTITY_NOT_ELIGIBLE (409).
 */
export function issueAnnualCertificate(db, donorId, yearParam) {
  if (!/^\d{4}$/.test(String(yearParam ?? ''))) {
    throw new AppError('VALIDATION_ERROR', 400, 'El ejercicio debe ser un año de cuatro cifras.', [
      { field: 'year', message: 'El ejercicio debe ser un año de cuatro cifras.' },
    ]);
  }
  const year = Number(yearParam);
  const donor = donorRepo(db).findById(donorId);
  if (!donor) throw new AppError('DONOR_NOT_FOUND', 404, 'No se encontró el donante.');
  const entity = entityRepo(db).get();
  assertEntityCanIssue(entity);
  // Solo cuentan las donaciones cobradas; por fecha ascendente y, a igual fecha, por orden de registro.
  const donations = donationRepo(db)
    .list(year)
    .filter((d) => d.donorId === donorId && d.status === 'paid')
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  if (!donations.length) {
    throw new AppError('NO_DONATIONS_IN_YEAR', 404, `${donor.nature === 'física' ? donor.firstName : donor.companyName} no tiene donaciones cobradas en ${year}.`);
  }
  const reference = certificateRefService(db).getOrAssign({ kind: 'annual', donorId, year });
  return buildAnnualCertificate({ entity, donor, donations, year, reference, issuedOn: todayMadrid() });
}