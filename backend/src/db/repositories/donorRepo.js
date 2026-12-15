const toModel = (r) =>
  r && {
    id: r.id, nature: r.nature, firstName: r.first_name, lastName: r.last_name, companyName: r.company_name,
    nif: r.nif, address: r.address, postalCode: r.postal_code, municipality: r.municipality,
    policyAck: r.policy_ack === 1, policyAckAt: r.policy_ack_at, policyVersion: r.policy_version,
  };

/**
 * Repositorio de donantes. Todas las consultas usan parámetros enlazados.
 * @param {import('better-sqlite3').Database} db
 */
export function donorRepo(db) {
  const insert = db.prepare(`
    INSERT INTO donors (first_name, last_name, company_name, nif, nature, address, postal_code, municipality,
      policy_ack, policy_ack_at, policy_version)
    VALUES (@firstName, @lastName, @companyName, @nif, @nature, @address, @postalCode, @municipality, 1, @ackAt, @version)`);
  const update = db.prepare(`
    UPDATE donors SET first_name = @firstName, last_name = @lastName, company_name = @companyName, nif = @nif,
      nature = @nature, address = @address, postal_code = @postalCode, municipality = @municipality WHERE id = @id`);
  const byId = db.prepare('SELECT * FROM donors WHERE id = ?');
  const byNif = db.prepare('SELECT * FROM donors WHERE nif = ?');
  const remove = db.prepare('DELETE FROM donors WHERE id = ?');
  const list = db.prepare(`
    SELECT d.*, (SELECT COUNT(*) FROM donations WHERE donor_id = d.id) AS donation_count FROM donors d`);

  return {
    /** @returns {number} id del donante creado. */
    create: (d) => Number(insert.run(d).lastInsertRowid),
    update: (id, d) => update.run({ ...d, id }).changes > 0,
    findById: (id) => toModel(byId.get(id)),
    findByNif: (nif) => toModel(byNif.get(nif)),
    /** @returns {boolean} true si existía y se eliminó (donaciones y certificados caen en cascada). */
    remove: (id) => remove.run(id).changes > 0,
    /** Todos los donantes con su número de donaciones (sin ordenar). */
    listWithCounts: () => list.all().map((r) => ({ ...toModel(r), donationCount: r.donation_count })),
  };
}