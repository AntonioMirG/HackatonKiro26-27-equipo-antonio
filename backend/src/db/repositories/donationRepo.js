const BASE = `
  SELECT n.id, n.donor_id, n.donated_on, n.amount_cents, n.payment_method, n.status,
    CASE WHEN d.nature = 'física' THEN d.last_name || ', ' || d.first_name ELSE d.company_name END AS donor_name
  FROM donations n JOIN donors d ON d.id = n.donor_id`;

const toModel = (r) =>
  r && {
    id: r.id, donorId: r.donor_id, donorName: r.donor_name, date: r.donated_on,
    amountCents: r.amount_cents, paymentMethod: r.payment_method, status: r.status,
  };

/**
 * Repositorio de donaciones. Importes en céntimos y fechas ISO.
 * @param {import('better-sqlite3').Database} db
 */
export function donationRepo(db) {
  const insert = db.prepare(`
    INSERT INTO donations (donor_id, donated_on, amount_cents, payment_method, status, public_token)
    VALUES (@donorId, @date, @amountCents, @paymentMethod, @status, @publicToken)`);
  const update = db.prepare(
    'UPDATE donations SET donor_id = @donorId, donated_on = @date, amount_cents = @amountCents, payment_method = @paymentMethod WHERE id = @id',
  );
  const byId = db.prepare(`${BASE} WHERE n.id = ?`);
  const byToken = db.prepare(`${BASE} WHERE n.public_token = ?`);
  const markPaid = db.prepare("UPDATE donations SET status = 'paid' WHERE id = ?");
  const remove = db.prepare('DELETE FROM donations WHERE id = ?');
  const order = 'ORDER BY n.donated_on DESC, n.created_at DESC, n.id DESC';
  const all = db.prepare(`${BASE} ${order}`);
  const byYear = db.prepare(`${BASE} WHERE n.donated_on BETWEEN ? AND ? ${order}`);

  return {
    /** @returns {number} id de la donación creada (por defecto cobrada; la pública entra pendiente). */
    create: (d) => Number(insert.run({ status: 'paid', publicToken: null, ...d }).lastInsertRowid),
    update: (id, d) => update.run({ ...d, id }).changes > 0,
    findById: (id) => toModel(byId.get(id)),
    findByToken: (token) => toModel(byToken.get(token)),
    /** Marca la donación como cobrada (idempotente). */
    collect: (id) => markPaid.run(id).changes > 0,
    remove: (id) => remove.run(id).changes > 0,
    /** Lista por fecha descendente; con `year` solo las del 1 de enero al 31 de diciembre. */
    list: (year) => (year ? byYear.all(`${year}-01-01`, `${year}-12-31`) : all.all()).map(toModel),
  };
}