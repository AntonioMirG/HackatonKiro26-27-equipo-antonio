import { describe, it, expect } from 'vitest';
import { parseEurToCents, formatCents } from '../lib/money.js';
import { isoToEs, esToIso } from '../lib/dates.js';
import { validate } from '../lib/nif.js';

describe('lib del frontend', () => {
  it('convierte importes es-ES a céntimos y de vuelta', () => {
    expect(parseEurToCents('1.234,56')).toBe(123456);
    expect(parseEurToCents('19,99')).toBe(1999);
    expect(parseEurToCents('1,234')).toBeNull();
    expect(formatCents(123456)).toBe('1.234,56 EUR');
    expect(parseEurToCents(formatCents(100_000_000))).toBe(100_000_000);
  });
  it('convierte fechas', () => {
    expect(isoToEs('2025-03-05')).toBe('05/03/2025');
    expect(esToIso('05/03/2025')).toBe('2025-03-05');
  });
  it('valida NIF y deduce la naturaleza', () => {
    expect(validate('12345678Z')).toMatchObject({ valid: true, nature: 'física' });
    expect(validate('B12345674')).toMatchObject({ valid: true, nature: 'jurídica' });
    expect(validate('12345678A').valid).toBe(false);
  });
});