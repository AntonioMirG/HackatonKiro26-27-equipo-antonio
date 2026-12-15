import { entityRepo } from '../db/repositories/entityRepo.js';
import { certificateByToken } from '../services/certificateIssue.js';
import { createPublicDonation } from '../services/publicDonation.js';

/** @param {{db: import('better-sqlite3').Database, config: {policyVersion: string}}} ctx */
export function publicController({ db, config }) {
  const entity = entityRepo(db);
  return {
    /** Datos públicos de la entidad (sin datos personales de donantes). */
    entity(_req, res) {
      const e = entity.get();
      res.json({
        name: e.name, nif: e.nif, address: e.address, purpose: e.purpose, mission: e.mission,
        contactEmail: e.contactEmail, contactPhone: e.contactPhone, regime49: e.regime49,
        policyVersion: config.policyVersion,
      });
    },
    createDonation: (req, res) => res.status(201).json(createPublicDonation(db, config, req.body ?? {})),
    certificate: (req, res) => res.json(certificateByToken(db, req.params.token)),
  };
}