import { AppError } from '../errors.js';
import { checkNif, checkText, str, throwIfErrors } from './validation.js';

/**
 * Valida y normaliza los datos de un donante. Descarta cualquier campo no previsto (minimización).
 * @param {object} b Cuerpo de la petición.
 * @param {{requireAck: boolean}} opts `requireAck` exige la casilla "He leído la política de privacidad".
 * @returns {object} Datos listos para guardar.
 * @throws {AppError} POLICY_ACK_REQUIRED, INVALID_NIF o VALIDATION_ERROR (400).
 */
export function parseDonor(b = {}, { requireAck }) {
  if (requireAck && b.policyAck !== true) {
    throw new AppError('POLICY_ACK_REQUIRED', 400, 'Marca que has leído la política de privacidad para continuar.');
  }
  const errors = [];
  const nifRes = checkNif(errors, b.nif);
  const address = checkText(errors, 'address', 'La dirección', b.address, 150);
  const postalCode = str(b.postalCode);
  if (!/^\d{5}$/.test(postalCode)) {
    errors.push({ field: 'postalCode', message: 'El código postal debe tener 5 dígitos (por ejemplo 28001).' });
  }
  const municipality = checkText(errors, 'municipality', 'El municipio', b.municipality, 60);

  let firstName = null;
  let lastName = null;
  let companyName = null;
  if (nifRes.valid && nifRes.nature === 'física') {
    firstName = checkText(errors, 'firstName', 'El nombre', b.firstName, 50);
    lastName = checkText(errors, 'lastName', 'Los apellidos', b.lastName, 100);
  } else if (nifRes.valid) {
    companyName = checkText(errors, 'companyName', 'La razón social', b.companyName, 120);
  }
  throwIfErrors(errors);
  return { firstName, lastName, companyName, nif: nifRes.normalized, nature: nifRes.nature, address, postalCode, municipality };
}