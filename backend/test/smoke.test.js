import { describe, it, expect } from 'vitest';

// Prueba de humo: confirma que el runner de pruebas del backend arranca.
describe('backend', () => {
  it('ejecuta vitest', () => {
    expect(1 + 1).toBe(2);
  });
});