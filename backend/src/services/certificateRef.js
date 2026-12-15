/**
 * Referencias correlativas de certificado (CERT-AAAA-NNNNNN), un contador por ejercicio.
 * La asignación va en una transacción: si algo falla, el contador no avanza (req. 9.16).
 * @param {import('better-sqlite3').Database} db
 */
export function certificateRefService(db) {
  const findIndividual = db.prepare("SELECT reference FROM certificates WHERE kind = 'individual' AND donation_id = ?");
  const findAnnual = db.prepare("SELECT reference FROM certificates WHERE kind = 'annual' AND donor_id = ? AND year = ?");
  const bump = db.prepare(`
    INSERT INTO certificate_counters (year, last_number) VALUES (?, 1)
    ON CONFLICT(year) DO UPDATE SET last_number = last_number + 1 RETURNING last_number`);
  const insert = db.prepare(`
    INSERT INTO certificates (reference, kind, year, donation_id, donor_id, public_token)
    VALUES (@reference, @kind, @year, @donationId, @donorId, @token)`);

  const assign = db.transaction((spec) => {
    const existing =
      spec.kind === 'individual' ? findIndividual.get(spec.donationId) : findAnnual.get(spec.donorId, spec.year);
    // Reemisión: devuelve la misma referencia y no consume número (req. 9.15).
    if (existing) return existing.reference;
    const { last_number: n } = bump.get(spec.year);
    const reference = `CERT-${spec.year}-${String(n).padStart(6, '0')}`;
    insert.run({
      reference, kind: spec.kind, year: spec.year,
      donationId: spec.kind === 'individual' ? spec.donationId : null,
      donorId: spec.kind === 'annual' ? spec.donorId : null,
      token: spec.token ?? null,
    });
    return reference;
  });

  return {
    /**
     * Devuelve la referencia del certificado, asignándola la primera vez.
     * @param {{kind: 'individual', donationId: number, year: number, token?: string}
     *   | {kind: 'annual', donorId: number, year: number}} spec
     * @returns {string} p. ej. CERT-2025-000001
     */
    getOrAssign: (spec) => assign(spec),
  };
}