/**
 * Consultas agregadas del panel. Todo en céntimos enteros; sin datos personales salvo las últimas donaciones.
 * @param {import('better-sqlite3').Database} db
 */
export function dashboardRepo(db) {
  const totals = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS total, COUNT(*) AS n FROM donations');
  const donors = db.prepare('SELECT COUNT(*) AS n FROM donors');
  const byYear = db.prepare(`
    SELECT CAST(substr(donated_on, 1, 4) AS INTEGER) AS year, SUM(amount_cents) AS total
    FROM donations GROUP BY year ORDER BY year`);
  const byMonth = db.prepare(`
    SELECT CAST(substr(donated_on, 6, 2) AS INTEGER) AS month, SUM(amount_cents) AS total
    FROM donations WHERE substr(donated_on, 1, 4) = ? GROUP BY month`);
  const byMethod = db.prepare('SELECT payment_method AS method, SUM(amount_cents) AS total FROM donations GROUP BY payment_method');
  const latest = db.prepare(`
    SELECT n.donated_on AS date, n.amount_cents AS amountCents, n.payment_method AS paymentMethod, d.nif,
      CASE WHEN d.nature = 'física' THEN d.last_name || ', ' || d.first_name ELSE d.company_name END AS donorName
    FROM donations n JOIN donors d ON d.id = n.donor_id
    ORDER BY n.donated_on DESC, n.created_at DESC, n.id DESC LIMIT 5`);

  return {
    totals: () => ({ ...totals.get(), donors: donors.get().n }),
    byYear: () => byYear.all(),
    byMonth: (year) => byMonth.all(String(year)),
    byMethod: () => byMethod.all(),
    latest: () => latest.all(),
  };
}