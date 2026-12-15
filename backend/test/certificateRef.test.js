import { describe, it, expect } from 'vitest';
import { makeTestApp } from './helpers.js';
import { seedDonor, seedDonation } from './fixtures.js';
import { certificateRefService } from '../src/services/certificateRef.js';

function setup() {
  const { db } = makeTestApp();
  const donorId = seedDonor(db);
  return { db, donorId, refs: certificateRefService(db) };
}
const ind = (donationId, year = 2025) => ({ kind: 'individual', donationId, year });

describe('referencia correlativa de certificado', () => {
  it('asigna CERT-AAAA-NNNNNN correlativas por ejercicio', () => {
    const { db, donorId, refs } = setup();
    const a = seedDonation(db, donorId);
    const b = seedDonation(db, donorId);
    const c = seedDonation(db, donorId, { date: '2024-06-01' });
    expect(refs.getOrAssign(ind(a))).toBe('CERT-2025-000001');
    expect(refs.getOrAssign(ind(b))).toBe('CERT-2025-000002');
    expect(refs.getOrAssign(ind(c, 2024))).toBe('CERT-2024-000001');
  });

  it('en la reemisión devuelve la misma referencia sin consumir número', () => {
    const { db, donorId, refs } = setup();
    const a = seedDonation(db, donorId);
    const first = refs.getOrAssign(ind(a));
    expect(refs.getOrAssign(ind(a))).toBe(first);
    expect(db.prepare('SELECT last_number n FROM certificate_counters WHERE year = 2025').get().n).toBe(1);
  });

  it('comparte el contador entre certificados individuales y anuales', () => {
    const { db, donorId, refs } = setup();
    const a = seedDonation(db, donorId);
    refs.getOrAssign(ind(a));
    expect(refs.getOrAssign({ kind: 'annual', donorId, year: 2025 })).toBe('CERT-2025-000002');
    expect(refs.getOrAssign({ kind: 'annual', donorId, year: 2025 })).toBe('CERT-2025-000002');
  });

  it('no reutiliza el número de un certificado borrado', () => {
    const { db, donorId, refs } = setup();
    const a = seedDonation(db, donorId);
    const b = seedDonation(db, donorId);
    refs.getOrAssign(ind(a));
    refs.getOrAssign(ind(b));
    db.prepare('DELETE FROM donations WHERE id = ?').run(b);
    const c = seedDonation(db, donorId);
    expect(refs.getOrAssign(ind(c))).toBe('CERT-2025-000003');
  });

  it('si falla la inserción, el contador no avanza', () => {
    const { db, refs } = setup();
    expect(() => refs.getOrAssign(ind(999))).toThrow();
    expect(db.prepare('SELECT COUNT(*) c FROM certificate_counters').get().c).toBe(0);
  });
});