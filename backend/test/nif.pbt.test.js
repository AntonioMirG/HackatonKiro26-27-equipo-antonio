import { describe, it } from 'vitest';
import fc from 'fast-check';
import { validate, normalize } from '../src/services/nif.js';

const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const ENTITY = 'ABCDEFGHJNPQRSUVW';
const dniNum = fc.integer({ min: 0, max: 99_999_999 });
const pad8 = (n) => String(n).padStart(8, '0');
const cifDigits = fc.stringMatching(/^[0-9]{7}$/);

function cifControlChars(letter, digits) {
  const d = digits.split('').map(Number);
  const odd = [d[0], d[2], d[4], d[6]].reduce((s, x) => s + Math.floor((x * 2) / 10) + ((x * 2) % 10), 0);
  const c = (10 - ((d[1] + d[3] + d[5] + odd) % 10)) % 10;
  const ch = String(c);
  const lt = 'JABCDEFGHI'[c];
  if ('NPQRSW'.includes(letter)) return [lt];
  if ('ABEH'.includes(letter)) return [ch];
  return [ch, lt];
}

describe('propiedades del validador de NIF', () => {
  // Propiedad 1: NIF válido aceptado y normalización estable.
  it('acepta DNI, NIE y CIF correctos con cualquier mayúscula, espacio o guion', () => {
    const noise = fc.constantFrom('', ' ', '-', '  ');
    fc.assert(
      fc.property(dniNum, fc.constantFrom('X', 'Y', 'Z'), fc.constantFrom(...ENTITY), cifDigits, noise, (n, nieL, ent, dig, sep) => {
        const dni = pad8(n) + LETTERS[n % 23];
        const nieNum = Number(`${'XYZ'.indexOf(nieL)}${pad8(n).slice(1)}`);
        const nie = nieL + pad8(n).slice(1) + LETTERS[nieNum % 23];
        const cif = ent + dig + cifControlChars(ent, dig)[0];
        for (const [nif, type] of [[dni, 'DNI'], [nie, 'NIE'], [cif, 'CIF']]) {
          const messy = `${sep}${nif.slice(0, 4).toLowerCase()}${sep}${nif.slice(4)}${sep}`;
          const r = validate(messy);
          if (!r.valid || r.normalized !== nif || r.type !== type) return false;
          if (normalize(normalize(messy)) !== normalize(messy)) return false;
        }
        return true;
      }),
      { numRuns: 200 },
    );
  });

  // Propiedad 2: control alterado rechazado y sin excepciones.
  it('rechaza un DNI con letra de control distinta de la correcta', () => {
    fc.assert(
      fc.property(dniNum, fc.integer({ min: 1, max: 22 }), (n, shift) => {
        const wrong = LETTERS[(n % 23 + shift) % 23];
        const r = validate(pad8(n) + wrong);
        return r.valid === false && r.reason === 'CONTROL';
      }),
      { numRuns: 200 },
    );
  });

  it('no lanza excepciones con cualquier entrada ni incluye el NIF en el motivo', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        const r = validate(v);
        if (r.valid) return true;
        return typeof v !== 'string' || v.length < 5 || !r.message.includes(v);
      }),
      { numRuns: 300 },
    );
  });
});