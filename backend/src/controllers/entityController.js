import { entityRepo } from '../db/repositories/entityRepo.js';
import { checkNif, checkText, str, throwIfErrors } from './validation.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkOptional(errors, field, label, value, max) {
  const v = str(value);
  if (v.length > max) errors.push({ field, message: `${label} no puede superar ${max} caracteres.` });
  return v;
}

/**
 * Valida el cuerpo de la ficha de la entidad. Misión y contacto son opcionales, pero si vienen deben ser correctos.
 * @param {object} b Cuerpo de la petición.
 * @returns {object} Ficha normalizada.
 * @throws {AppError} 400 con un mensaje por campo erróneo.
 */
export function parseEntity(b = {}) {
  const errors = [];
  const name = checkText(errors, 'name', 'La denominación', b.name, 150);
  const nifRes = checkNif(errors, b.nif);
  const address = checkText(errors, 'address', 'El domicilio', b.address, 250);
  const purpose = checkText(errors, 'purpose', 'El destino de las donaciones', b.purpose, 500);
  const mission = checkOptional(errors, 'mission', 'La misión', b.mission, 500);
  const contactEmail = checkOptional(errors, 'contactEmail', 'El correo de contacto', b.contactEmail, 120);
  if (contactEmail && !EMAIL.test(contactEmail)) {
    errors.push({ field: 'contactEmail', message: 'El correo de contacto no es válido (por ejemplo contacto@ejemplo.org).' });
  }
  const contactPhone = checkOptional(errors, 'contactPhone', 'El teléfono de contacto', b.contactPhone, 30);
  const digits = contactPhone.replace(/\D/g, '').length;
  if (contactPhone && (!/^\+?[\d ]+$/.test(contactPhone) || digits < 9 || digits > 15)) {
    errors.push({ field: 'contactPhone', message: 'El teléfono debe tener entre 9 y 15 dígitos.' });
  }
  throwIfErrors(errors);
  return { name, nif: nifRes.normalized, address, purpose, regime49: b.regime49 === true, mission, contactEmail, contactPhone };
}

/** @param {{db: import('better-sqlite3').Database}} ctx */
export function entityController({ db }) {
  const repo = entityRepo(db);
  return {
    get: (_req, res) => res.json(repo.get()),
    put: (req, res) => res.json(repo.save(parseEntity(req.body ?? {}))),
  };
}