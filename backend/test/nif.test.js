import { describe, it, expect } from 'vitest';
import { normalize, validate, maskNif } from '../src/services/nif.js';

// NIF ficticios con formato y control válidos (no corresponden a personas reales).
describe('validate (NIF)', () => {
  it('acepta un DNI, un NIE y un CIF válidos', () => {
    expect(validate('12345678Z')).toMatchObject({ valid: true, type: 'DNI', nature: 'física' });
    expect(validate('X1234567L')).toMatchObject({ valid: true, type: 'NIE', nature: 'física' });
    expect(validate('B12345674')).toMatchObject({ valid: true, type: 'CIF', nature: 'jurídica' });
    expect(validate('Q1234567D')).toMatchObject({ valid: true, type: 'CIF', nature: 'jurídica' });
  });

  it('normaliza mayúsculas, espacios y guiones', () => {
    expect(validate(' 12345678-z ')).toMatchObject({ valid: true, normalized: '12345678Z' });
    expect(normalize('x-1234567 l')).toBe('X1234567L');
  });

  it('rechaza un DNI, un NIE y un CIF con control incorrecto', () => {
    expect(validate('12345678A')).toMatchObject({ valid: false, reason: 'CONTROL' });
    expect(validate('X1234567A')).toMatchObject({ valid: false, reason: 'CONTROL' });
    expect(validate('B12345675')).toMatchObject({ valid: false, reason: 'CONTROL' });
    // Q exige letra de control: el dígito 4 no vale.
    expect(validate('Q12345674')).toMatchObject({ valid: false, reason: 'CONTROL' });
  });

  it('distingue vacío, longitud o caracteres y formato', () => {
    expect(validate('')).toMatchObject({ valid: false, reason: 'EMPTY' });
    expect(validate('   ')).toMatchObject({ valid: false, reason: 'EMPTY' });
    expect(validate(null)).toMatchObject({ valid: false, reason: 'EMPTY' });
    expect(validate('1234')).toMatchObject({ valid: false, reason: 'CHARS' });
    expect(validate('1234567*Z')).toMatchObject({ valid: false, reason: 'CHARS' });
    expect(validate('A'.repeat(31))).toMatchObject({ valid: false, reason: 'CHARS' });
    expect(validate('K1234567L')).toMatchObject({ valid: false, reason: 'FORMAT' });
    expect(validate('ABCDEFGHI')).toMatchObject({ valid: false, reason: 'FORMAT' });
  });

  it('no incluye el NIF en el motivo y no lanza con entradas raras', () => {
    const res = validate('12345678A');
    expect(res.message).not.toContain('12345678A');
    for (const v of [undefined, 12345678, {}, [], NaN]) expect(() => validate(v)).not.toThrow();
  });
});

describe('maskNif', () => {
  it('muestra 5 caracteres, *** y el último', () => {
    expect(maskNif('12345678Z')).toBe('12345***Z');
    expect(maskNif('B12345674')).toBe('B1234***4');
  });
});