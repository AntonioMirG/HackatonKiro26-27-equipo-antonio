// SEED DE DATOS FICTICIOS: todos los datos que carga este script son inventados.
// No usar nunca datos personales ni NIF reales. Idempotente: se puede ejecutar varias veces.
import { pathToFileURL } from 'node:url';
import { DEFAULT_POLICY_VERSION, loadDotenv, resolveDbPath } from '../config.js';
import { todayMadrid } from '../services/dates.js';
import { maskNif } from '../services/nif.js';
import { donationRepo } from './repositories/donationRepo.js';
import { donorRepo } from './repositories/donorRepo.js';
import { entityRepo } from './repositories/entityRepo.js';
import { openDatabase } from './connection.js';
import { DONORS, ENTITY, PLANS } from './seedData.js';

const pad = (n) => String(n).padStart(2, '0');

/**
 * Carga la entidad, los donantes y sus donaciones de demostración en una sola transacción.
 * Si algo falla no queda ningún registro parcial. Solo crea lo que no existe (por NIF).
 * @param {import('better-sqlite3').Database} db
 * @param {{today?: string, policyVersion?: string}} [opts]
 * @returns {{entityCreated: boolean, donors: number, donations: number, maskedNifs: string[]}}
 */
export function seedDatabase(db, { today = todayMadrid(), policyVersion = DEFAULT_POLICY_VERSION } = {}) {
  const endYear = Number(today.slice(0, 4));
  const year = (i) => endYear - 2 + i;
  // Una fecha futura se sustituye por el 1 de enero del ejercicio, que nunca es posterior a hoy.
  const safeDate = (y, m, d) => (`${y}-${pad(m)}-${pad(d)}` <= today ? `${y}-${pad(m)}-${pad(d)}` : `${y}-01-01`);
  const ackAt = `${year(0)}-01-10T09:00:00.000Z`;

  return db.transaction(() => {
    const entities = entityRepo(db);
    const entityCreated = entities.get().name === '';
    if (entityCreated) entities.save(ENTITY);

    const donors = donorRepo(db);
    const donations = donationRepo(db);
    const result = { entityCreated, donors: 0, donations: 0, maskedNifs: [] };
    for (const { key, ...donor } of DONORS) {
      if (donors.findByNif(donor.nif)) continue;
      const donorId = donors.create({ ...donor, ackAt, version: policyVersion });
      result.donors += 1;
      result.maskedNifs.push(maskNif(donor.nif));
      for (const [yi, m, d, euros, method] of PLANS[key]) {
        donations.create({ donorId, date: safeDate(year(yi), m, d), amountCents: euros * 100, paymentMethod: method });
        result.donations += 1;
      }
    }
    return result;
  })();
}

// Ejecución desde la línea de comandos: npm run seed
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    loadDotenv();
    const db = openDatabase(resolveDbPath());
    const r = seedDatabase(db);
    // Solo recuentos y NIF parcialmente ocultos (req. 11.10).
    console.log(`Seed completado: ${r.donors} donantes y ${r.donations} donaciones nuevos${r.entityCreated ? ', ficha de la entidad creada' : ''}.`);
    if (r.maskedNifs.length) console.log(`NIF cargados (ocultos): ${r.maskedNifs.join(', ')}`);
  } catch (err) {
    console.error(`El seed ha fallado y no se ha guardado nada: ${err.message}`);
    process.exit(1);
  }
}