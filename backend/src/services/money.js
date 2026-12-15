// Importes en céntimos (enteros). Evita coma flotante: todo el parseo es con enteros.

export const MIN_CENTS = 1;
export const MAX_CENTS = 100_000_000; // 1.000.000,00 EUR

// Con puntos de millares correctos, o sin puntos; coma decimal con 1 o 2 decimales.
const EUR_PATTERN = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/;

/**
 * Convierte texto es-ES ("1.234,56", "1234,5", "1234" o "1.234,56 EUR") a céntimos.
 * @param {unknown} text
 * @returns {number | null} `null` si el formato no es válido o el número es demasiado grande.
 */
export function parseEurToCents(text) {
  if (typeof text !== 'string') return null;
  const clean = text.trim().replace(/\s*EUR$/i, '');
  if (!EUR_PATTERN.test(clean)) return null;
  const [intPart, decPart = ''] = clean.replace(/\./g, '').split(',');
  if (intPart.length > 12) return null;
  const cents = Number(intPart) * 100 + Number(decPart.padEnd(2, '0'));
  return Number.isSafeInteger(cents) ? cents : null;
}

/**
 * Formatea céntimos como importe es-ES con dos decimales ("1.234,56 EUR").
 * @param {number} cents Entero no negativo.
 * @returns {string}
 */
export function formatCents(cents) {
  const euros = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, '0');
  const grouped = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${grouped},${rest} EUR`;
}

/**
 * Comprueba que el importe es un entero de céntimos entre 0,01 y 1.000.000,00 EUR.
 * @param {unknown} cents
 * @returns {boolean}
 */
export function validateAmount(cents) {
  return Number.isInteger(cents) && cents >= MIN_CENTS && cents <= MAX_CENTS;
}