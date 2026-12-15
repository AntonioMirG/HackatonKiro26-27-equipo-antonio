import { entityRepo } from '../src/db/repositories/entityRepo.js';
import { donorRepo } from '../src/db/repositories/donorRepo.js';
import { donationRepo } from '../src/db/repositories/donationRepo.js';

// Datos ficticios para las pruebas.
export const entityData = {
  name: 'Asociación Ejemplo Solidaria', nif: 'G12345674', address: 'Calle Inventada 1, 28000 Madrid',
  purpose: 'Programas de ayuda a la infancia.', regime49: true, mission: '', contactEmail: '', contactPhone: '',
};

export const donorData = {
  firstName: 'Ana', lastName: 'Pérez Inventada', companyName: null, nif: '12345678Z', nature: 'física',
  address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid', ackAt: '2026-01-01T10:00:00.000Z', version: 'test-1',
};

/** Guarda la ficha de la entidad con datos válidos (sobrescribibles). */
export function seedEntity(db, over = {}) {
  entityRepo(db).save({ ...entityData, ...over });
}

/** Crea un donante y devuelve su id. */
export function seedDonor(db, over = {}) {
  return donorRepo(db).create({ ...donorData, ...over });
}

/** Crea una donación y devuelve su id. */
export function seedDonation(db, donorId, over = {}) {
  return donationRepo(db).create({ donorId, date: '2025-03-05', amountCents: 123456, paymentMethod: 'transferencia', ...over });
}