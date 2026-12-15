import { donorRepo } from '../db/repositories/donorRepo.js';
import { AppError } from '../errors.js';
import { maskNif } from '../services/nif.js';
import { parseDonor } from './donorValidation.js';
import { positiveInt } from './validation.js';

const collator = new Intl.Collator('es');
const notFound = () => new AppError('DONOR_NOT_FOUND', 404, 'No se encontró el donante.');
const duplicate = () => new AppError('DUPLICATE_NIF', 409, 'Ya existe un donante registrado con ese NIF.');

const displayName = (d) => (d.nature === 'física' ? `${d.lastName}, ${d.firstName}` : d.companyName);

/** @param {{db: import('better-sqlite3').Database, config: {policyVersion: string}}} ctx */
export function donorController({ db, config }) {
  const repo = donorRepo(db);
  function idOf(req) {
    const id = positiveInt(req.params.id);
    if (!id) throw notFound();
    return id;
  }
  function getOr404(req) {
    const donor = repo.findById(idOf(req));
    if (!donor) throw notFound();
    return donor;
  }

  return {
    list(_req, res) {
      const items = repo.listWithCounts()
        .map((d) => ({ id: d.id, nature: d.nature, displayName: displayName(d), nifMasked: maskNif(d.nif), donationCount: d.donationCount }))
        .sort((a, b) => collator.compare(a.displayName, b.displayName));
      res.json(items);
    },

    create(req, res) {
      const data = parseDonor(req.body ?? {}, { requireAck: true });
      if (repo.findByNif(data.nif)) throw duplicate();
      // La fecha y la versión de la política las pone el servidor: se ignora lo que envíe el cliente.
      const id = repo.create({ ...data, ackAt: new Date().toISOString(), version: config.policyVersion });
      res.status(201).json(repo.findById(id));
    },

    get: (req, res) => res.json(getOr404(req)),

    update(req, res) {
      const current = getOr404(req);
      const data = parseDonor(req.body ?? {}, { requireAck: false });
      const other = repo.findByNif(data.nif);
      if (other && other.id !== current.id) throw duplicate();
      repo.update(current.id, data);
      res.json(repo.findById(current.id));
    },

    remove(req, res) {
      const id = idOf(req);
      if (!repo.remove(id)) throw notFound();
      res.status(204).end();
    },
  };
}