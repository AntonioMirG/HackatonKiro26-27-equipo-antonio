// Fechas ISO 8601 (aaaa-mm-dd) y formato dd/mm/aaaa. Sin Date para el parseo: solo texto y enteros.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const ES = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function daysInMonth(year, month) {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * Comprueba que es una fecha de calendario real en formato aaaa-mm-dd.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const m = ISO.exec(value);
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/**
 * Fecha de hoy en la zona horaria de Madrid (la que vale para decidir si una fecha es futura).
 * @param {Date} [now]
 * @returns {string} aaaa-mm-dd
 */
export function todayMadrid(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);
}

/**
 * Una fecha de donación es válida si existe en el calendario y no es posterior a hoy.
 * @param {unknown} value
 * @param {string} [today] aaaa-mm-dd, inyectable para pruebas.
 * @returns {boolean}
 */
export function validateDonationDate(value, today = todayMadrid()) {
  return isValidIsoDate(value) && value <= today;
}

/** @param {string} iso aaaa-mm-dd @returns {string} dd/mm/aaaa */
export function isoToEs(iso) {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** @param {string} es dd/mm/aaaa @returns {string} aaaa-mm-dd, o '' si no es válida */
export function esToIso(es) {
  const m = ES.exec(es);
  if (!m) return '';
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return isValidIsoDate(iso) ? iso : '';
}