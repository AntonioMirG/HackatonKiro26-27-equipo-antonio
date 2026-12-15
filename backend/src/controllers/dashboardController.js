import { buildDashboard } from '../services/dashboard.js';

/** @param {{db: import('better-sqlite3').Database}} ctx */
export function dashboardController({ db }) {
  return { get: (req, res) => res.json(buildDashboard(db, req.query.year)) };
}