import { describe, it, expect } from 'vitest';
import { parseEurToCents, formatCents, validateAmount } from '../src/services/money.js';
import { isValidIsoDate, validateDonationDate, isoToEs, esToIso, todayMadrid } from '../src/services/dates.js';

describe('importes', () => {
  it('convierte importes con coma decimal a céntimos exactos', () => {
    expect(parseEurToCents('1.234,56')).toBe(123456);
    expect(parseEurToCents('1234,5')).toBe(123450);
    expect(parseEurToCents('1234')).toBe(123400);
    expect(parseEurToCents('19,99')).toBe(1999);
    expect(parseEurToCents('0,01')).toBe(1);
    expect(parseEurToCents('1.000.000,00')).toBe(100_000_000);
    expect(parseEurToCents('1.234,56 EUR')).toBe(123456);
  });

  it('rechaza formatos no válidos', () => {
    for (const t of ['', 'abc', '1,234,56', '12.34', '1234.56', '1,234', '1,', ',5', '-5', '1e3', '0,001']) {
      expect(parseEurToCents(t)).toBeNull();
    }
    expect(parseEurToCents(null)).toBeNull();
    expect(parseEurToCents('9'.repeat(40))).toBeNull();
  });

  it('formatea con puntos de millares y dos decimales', () => {
    expect(formatCents(123456)).toBe('1.234,56 EUR');
    expect(formatCents(500)).toBe('5,00 EUR');
    expect(formatCents(0)).toBe('0,00 EUR');
    expect(formatCents(1)).toBe('0,01 EUR');
    expect(formatCents(100_000_000)).toBe('1.000.000,00 EUR');
  });

  it('valida el rango 0,01 a 1.000.000,00 EUR', () => {
    expect(validateAmount(1)).toBe(true);
    expect(validateAmount(100_000_000)).toBe(true);
    for (const v of [0, -1, 100_000_001, 1.5, '100', null, NaN]) expect(validateAmount(v)).toBe(false);
  });
});

describe('fechas', () => {
  it('valida fechas de calendario', () => {
    expect(isValidIsoDate('2025-02-28')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    for (const v of ['2025-02-30', '2025-13-01', '2025-00-10', '2025-1-1', '25-01-01', '', null, '2100-02-29']) {
      expect(isValidIsoDate(v)).toBe(false);
    }
  });

  it('rechaza fechas futuras y acepta la de hoy', () => {
    expect(validateDonationDate('2026-12-15', '2026-12-15')).toBe(true);
    expect(validateDonationDate('2026-12-14', '2026-12-15')).toBe(true);
    expect(validateDonationDate('2026-12-16', '2026-12-15')).toBe(false);
    expect(validateDonationDate('2025-02-30', '2026-12-15')).toBe(false);
  });

  it('calcula el día de hoy en Madrid', () => {
    // A las 23:30 UTC de diciembre ya es el día siguiente en Madrid.
    expect(todayMadrid(new Date('2026-12-15T23:30:00Z'))).toBe('2026-12-16');
    expect(todayMadrid(new Date('2026-12-15T10:00:00Z'))).toBe('2026-12-15');
  });

  it('convierte entre aaaa-mm-dd y dd/mm/aaaa', () => {
    expect(isoToEs('2025-03-05')).toBe('05/03/2025');
    expect(esToIso('05/03/2025')).toBe('2025-03-05');
    expect(esToIso('31/02/2025')).toBe('');
    expect(isoToEs('basura')).toBe('');
  });
});