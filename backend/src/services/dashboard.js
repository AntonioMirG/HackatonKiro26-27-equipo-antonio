import { dashboardRepo } from '../db/repositories/dashboardRepo.js';
import { AppError } from '../errors.js';
import { maskNif } from './nif.js';
import { PAYMENT_METHODS } from './paymentMethods.js';

/** Media redondeada al céntimo (mitad hacia arriba) con enteros. */
const average = (total, n) => (n > 0 ? Math.floor((total * 2 + n) / (2 * n)) : 0);

/**
 * Construye los datos del panel de impacto.
 * @param {import('better-sqlite3').Database} db
 * @param {string | undefined} yearParam Ejercicio pedido; por defecto el más reciente con donaciones.
 * @returns {object} Totales, por ejercicio, por mes, por forma de pago y últimas 5 donaciones.
 * @throws {AppError} VALIDATION_ERROR (400) si el ejercicio no es un año de cuatro cifras.
 */
export function buildDashboard(db, yearParam) {
  if (yearParam !== undefined && !/^\d{4}$/.test(String(yearParam))) {
    throw new AppError('VALIDATION_ERROR', 400, 'El ejercicio debe ser un año de cuatro cifras.', [
      { field: 'year', message: 'El ejercicio debe ser un año de cuatro cifras.' },
    ]);
  }
  const repo = dashboardRepo(db);
  const t = repo.totals();
  const years = repo.byYear().map((r) => ({ year: r.year, totalCents: r.total }));
  const selectedYear = yearParam !== undefined ? Number(yearParam) : (years.at(-1)?.year ?? null);

  const months = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, totalCents: 0 }));
  if (selectedYear !== null) for (const r of repo.byMonth(selectedYear)) months[r.month - 1].totalCents = r.total;

  const methodTotals = new Map(repo.byMethod().map((r) => [r.method, r.total]));
  return {
    totals: { amountCents: t.total, donations: t.n, donors: t.donors, averageCents: average(t.total, t.n) },
    years,
    availableYears: years.map((y) => y.year).reverse(),
    selectedYear,
    months,
    paymentMethods: PAYMENT_METHODS.map((method) => ({ method, totalCents: methodTotals.get(method) ?? 0 })),
    latest: repo.latest().map((r) => ({
      date: r.date, donorName: r.donorName, nifMasked: maskNif(r.nif), amountCents: r.amountCents, paymentMethod: r.paymentMethod,
    })),
  };
}