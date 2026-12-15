import { donationRepo } from '../db/repositories/donationRepo.js';
import { donorRepo } from '../db/repositories/donorRepo.js';
import { AppError } from '../errors.js';
import { parseDonation } from './donationValidation.js';
import { positiveInt } from './validation.js';

const notFound = () => new AppError('DONATION_NOT_FOUND', 404, 'No se encontró la donación.');

/** @param {{db: import('better-sqlite3').Database}} ctx */
export function donationController({ db }) {
  const repo = donationRepo(db);
  const donors = donorRepo(db);
  const donorExists = (id) => Boolean(donors.findById(id));

  function idOf(req) {
    const id = positiveInt(req.params.id);
    if (!id) throw notFound();
    return id;
  }
  function getOr404(req) {
    const donation = repo.findById(idOf(req));
    if (!donation) throw notFound();
    return donation;
  }

  return {
    list(req, res) {
      const { year } = req.query;
      if (year !== undefined && !/^\d{4}$/.test(String(year))) {
        throw new AppError('VALIDATION_ERROR', 400, 'El ejercicio debe ser un año de cuatro cifras.', [
          { field: 'year', message: 'El ejercicio debe ser un año de cuatro cifras.' },
        ]);
      }
      res.json(repo.list(year));
    },
    create(req, res) {
      const id = repo.create(parseDonation(req.body ?? {}, donorExists));
      res.status(201).json(repo.findById(id));
    },
    get: (req, res) => res.json(getOr404(req)),
    /** Marca una donación como cobrada; desde ese momento puede emitirse su certificado. */
    collect(req, res) {
      const current = getOr404(req);
      repo.collect(current.id);
      res.json(repo.findById(current.id));
    },
    update(req, res) {
      const current = getOr404(req);
      repo.update(current.id, parseDonation(req.body ?? {}, donorExists));
      res.json(repo.findById(current.id));
    },
    remove(req, res) {
      if (!repo.remove(idOf(req))) throw notFound();
      res.status(204).end();
    },
  };
}