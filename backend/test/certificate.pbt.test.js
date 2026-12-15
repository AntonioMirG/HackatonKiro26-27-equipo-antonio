import { describe, it } from 'vitest';
import fc from 'fast-check';
import { makeTestApp } from './helpers.js';
import { seedDonor, seedDonation, entityData, donorData } from './fixtures.js';
import { certificateRefService } from '../src/services/certificateRef.js';
import { buildIndividualCertificate } from '../src/services/certificateContent.js';

const YEARS = [2023, 2024, 2025];
const num = (ref) => Number(ref.slice(-6));
const year = (ref) => Number(ref.slice(5, 9));

// Prepara 3 donaciones por ejercicio para dos donantes.
function world() {
  const { db } = makeTestApp();
  const donors = [seedDonor(db), seedDonor(db, { nif: '00000001R', firstName: 'Luis' })];
  const donations = [];
  for (const d of donors) for (const y of YEARS) for (let i = 0; i < 3; i++) donations.push({ id: seedDonation(db, d, { date: `${y}-05-0${i + 1}` }), year: y, donor: d });
  return { db, donors, donations, refs: certificateRefService(db) };
}

const op = fc.oneof(
  fc.record({ kind: fc.constant('individual'), i: fc.integer({ min: 0, max: 17 }) }),
  fc.record({ kind: fc.constant('annual'), d: fc.integer({ min: 0, max: 1 }), y: fc.constantFrom(...YEARS) }),
);
const run = (w, o) =>
  o.kind === 'individual'
    ? w.refs.getOrAssign({ kind: 'individual', donationId: w.donations[o.i].id, year: w.donations[o.i].year })
    : w.refs.getOrAssign({ kind: 'annual', donorId: w.donors[o.d], year: o.y });

describe('propiedades de la referencia correlativa', () => {
  // Propiedad 8: unicidad y correlatividad por ejercicio.
  it('las referencias de cada ejercicio son únicas y forman 1..N sin huecos', () => {
    fc.assert(
      fc.property(fc.array(op, { minLength: 1, maxLength: 30 }), (ops) => {
        const w = world();
        const refs = ops.map((o) => run(w, o));
        for (const y of YEARS) {
          const nums = [...new Set(refs.filter((r) => year(r) === y))].map(num).sort((a, b) => a - b);
          if (!nums.every((n, k) => n === k + 1)) return false;
        }
        return true;
      }),
      { numRuns: 60 },
    );
  });

  // Propiedad 9: reemisión estable y número no reutilizable.
  it('repetir un certificado da la misma referencia y un número borrado no se reasigna', () => {
    fc.assert(
      fc.property(fc.array(op, { minLength: 1, maxLength: 15 }), (ops) => {
        const w = world();
        const first = ops.map((o) => run(w, o));
        if (!ops.every((o, k) => run(w, o) === first[k])) return false;
        const max = Math.max(...first.filter((r) => year(r) === 2025).map(num), 0);
        w.db.prepare('DELETE FROM donations WHERE id = ?').run(w.donations[17].id);
        const fresh = seedDonation(w.db, w.donors[1], { date: '2025-11-11' });
        return num(w.refs.getOrAssign({ kind: 'individual', donationId: fresh, year: 2025 })) > max;
      }),
      { numRuns: 40 },
    );
  });
});

describe('propiedades del contenido del certificado', () => {
  // Propiedad 7: el contenido siempre lleva los datos obligatorios.
  it('incluye NIF, domicilio, fecha, importe, destino y menciones legales', () => {
    const text = fc.string({ minLength: 1, maxLength: 40 }).filter((s) => s.trim());
    fc.assert(
      fc.property(text, text, fc.integer({ min: 1, max: 100_000_000 }), (purpose, street, cents) => {
        const c = buildIndividualCertificate({
          entity: { ...entityData, purpose },
          donor: { ...donorData, address: street },
          donation: { date: '2025-03-05', amountCents: cents },
          reference: 'CERT-2025-000001', issuedOn: '2026-12-15',
        });
        return (
          c.purpose === purpose && c.donor.address === street && c.donor.nif === donorData.nif &&
          c.entity.nif === entityData.nif && /^\d{2}\/\d{2}\/\d{4}$/.test(c.donations[0].dateEs) &&
          /^[\d.]+,\d{2} EUR$/.test(c.donations[0].amountEs) && c.legal.irrevocable.includes('irrevocable') &&
          c.legal.beneficiary.includes('título III de la Ley 49/2002') && /^CERT-\d{4}-\d{6}$/.test(c.reference)
        );
      }),
      { numRuns: 200 },
    );
  });
});