// Deducción del IRPF por donativos a entidades de la Ley 49/2002 (reglas vigentes desde 2024):
// 80 % de los primeros 250 EUR y 40 % del resto (45 % si el donante es recurrente).
// Fuente: Manual práctico de Renta de la AEAT, "Porcentajes de deducción". Cálculo orientativo.

/** Tramo con el 80 %, en céntimos (250 EUR). */
export const FIRST_TIER_CENTS = 25_000;

/** Porcentaje de un importe en céntimos, redondeado al céntimo (mitad hacia arriba) con enteros. */
const pct = (cents, percent) => Math.floor((cents * percent + 50) / 100);

/**
 * Calcula la deducción del IRPF a partir de lo donado en un ejercicio.
 * @param {number} baseCents Importe donado, en céntimos (entero >= 0).
 * @param {boolean} recurrent `true` si el donante es recurrente (3 ejercicios consecutivos, importe igual o creciente).
 * @returns {{baseCents: number, firstBaseCents: number, firstCents: number, restBaseCents: number,
 *   restPercent: 40 | 45, restCents: number, totalCents: number, effectivePercent: number}}
 */
export function calcDeduction(baseCents, recurrent) {
  const firstBaseCents = Math.min(baseCents, FIRST_TIER_CENTS);
  const restBaseCents = Math.max(baseCents - FIRST_TIER_CENTS, 0);
  const restPercent = recurrent ? 45 : 40;
  const firstCents = pct(firstBaseCents, 80);
  const restCents = pct(restBaseCents, restPercent);
  const totalCents = firstCents + restCents;
  return {
    baseCents, firstBaseCents, firstCents, restBaseCents, restPercent, restCents, totalCents,
    // Porcentaje efectivo con dos decimales (por ejemplo 62,5).
    effectivePercent: baseCents > 0 ? Math.round((totalCents / baseCents) * 10_000) / 100 : 0,
  };
}