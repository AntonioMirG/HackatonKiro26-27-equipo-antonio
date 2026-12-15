import { issueIndividualCertificate } from '../services/certificateIssue.js';
import { issueAnnualCertificate } from '../services/certificateAnnual.js';
import { AppError } from '../errors.js';
import { positiveInt } from './validation.js';

/** @param {{db: import('better-sqlite3').Database}} ctx */
export function certificateController({ db }) {
  return {
    individual(req, res) {
      const id = positiveInt(req.params.id);
      if (!id) throw new AppError('DONATION_NOT_FOUND', 404, 'No se encontró la donación.');
      res.json(issueIndividualCertificate(db, id));
    },
    annual(req, res) {
      const id = positiveInt(req.params.id);
      if (!id) throw new AppError('DONOR_NOT_FOUND', 404, 'No se encontró el donante.');
      res.json(issueAnnualCertificate(db, id, req.query.year));
    },
  };
}