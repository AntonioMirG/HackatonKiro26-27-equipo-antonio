// Validador de NIF español (DNI, NIE y CIF). Funciones puras: nunca lanzan excepciones.

const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const CIF_LETTERS = 'JABCDEFGHI';
const CIF_LETTER_ONLY = 'NPQRSW';
const CIF_DIGIT_ONLY = 'ABEH';

const MESSAGES = {
  EMPTY: 'Introduce el NIF.',
  CHARS: 'El NIF debe tener 9 caracteres, solo letras y números (por ejemplo 12345678Z).',
  FORMAT: 'El formato del NIF no es válido. Usa un DNI, NIE o CIF (por ejemplo 12345678Z).',
  CONTROL: 'El dígito o la letra de control del NIF no es correcto. Revísalo.',
};

/**
 * Pasa a mayúsculas y quita espacios y guiones.
 * @param {unknown} raw
 * @returns {string | null} `null` si no es texto o supera los 30 caracteres.
 */
export function normalize(raw) {
  if (typeof raw !== 'string' || raw.length > 30) return null;
  return raw.toUpperCase().replace(/[\s-]/g, '');
}

function invalid(reason) {
  return { valid: false, reason, message: MESSAGES[reason] };
}

function cifControl(n) {
  const d = n.slice(1, 8).split('').map(Number);
  const even = d[1] + d[3] + d[5];
  const odd = [d[0], d[2], d[4], d[6]].reduce((s, x) => s + Math.floor((x * 2) / 10) + ((x * 2) % 10), 0);
  const digit = (10 - ((even + odd) % 10)) % 10;
  return { digit: String(digit), letter: CIF_LETTERS[digit] };
}

function cifControlOk(n) {
  const { digit, letter } = cifControl(n);
  const last = n[8];
  if (CIF_LETTER_ONLY.includes(n[0])) return last === letter;
  if (CIF_DIGIT_ONLY.includes(n[0])) return last === digit;
  return last === digit || last === letter;
}

/**
 * Valida un NIF y lo clasifica.
 * @param {unknown} raw
 * @returns {{valid: true, normalized: string, type: 'DNI'|'NIE'|'CIF', nature: 'física'|'jurídica'}
 *   | {valid: false, reason: 'EMPTY'|'CHARS'|'FORMAT'|'CONTROL', message: string}}
 */
export function validate(raw) {
  if (typeof raw !== 'string') return invalid('EMPTY');
  const n = normalize(raw);
  if (n === null) return invalid('CHARS');
  if (n === '') return invalid('EMPTY');
  if (!/^[A-Z0-9]+$/.test(n) || n.length !== 9) return invalid('CHARS');

  if (/^\d{8}[A-Z]$/.test(n)) {
    const ok = LETTERS[Number(n.slice(0, 8)) % 23] === n[8];
    return ok ? { valid: true, normalized: n, type: 'DNI', nature: 'física' } : invalid('CONTROL');
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(n)) {
    const num = Number(`${'XYZ'.indexOf(n[0])}${n.slice(1, 8)}`);
    return LETTERS[num % 23] === n[8]
      ? { valid: true, normalized: n, type: 'NIE', nature: 'física' }
      : invalid('CONTROL');
  }
  if (/^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(n)) {
    return cifControlOk(n)
      ? { valid: true, normalized: n, type: 'CIF', nature: 'jurídica' }
      : invalid('CONTROL');
  }
  return invalid('FORMAT');
}

/**
 * Oculta el NIF en listados: 5 primeros caracteres, `***` y el último (`12345***Z`).
 * @param {string} nif NIF normalizado.
 * @returns {string}
 */
export function maskNif(nif) {
  if (typeof nif !== 'string' || nif.length < 7) return '***';
  return `${nif.slice(0, 5)}***${nif.slice(-1)}`;
}