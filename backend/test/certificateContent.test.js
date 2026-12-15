import { describe, it, expect } from 'vitest';
import { buildIndividualCertificate, LEGAL_TEXTS } from '../src/services/certificateContent.js';
import { entityData, donorData } from './fixtures.js';

const donor = { ...donorData, id: 1 };
const donation = { id: 1, date: '2025-03-05', amountCents: 123456 };
const build = (over = {}) =>
  buildIndividualCertificate({ entity: entityData, donor, donation, reference: 'CERT-2025-000001', issuedOn: '2026-12-15', ...over });

describe('contenido del certificado individual', () => {
  it('incluye los datos del artículo 24', () => {
    const c = build();
    expect(c.reference).toMatch(/^CERT-\d{4}-\d{6}$/);
    expect(c.donor).toMatchObject({ name: 'Ana Pérez Inventada', nif: '12345678Z', address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid' });
    expect(c.entity).toMatchObject({ name: entityData.name, nif: entityData.nif, address: entityData.address });
    expect(c.donations[0]).toMatchObject({ dateEs: '05/03/2025', amountCents: 123456, amountEs: '1.234,56 EUR' });
    expect(c.issuedOnEs).toBe('15/12/2026');
    expect(c.legal.beneficiary).toContain('título III de la Ley 49/2002');
    expect(c.legal.irrevocable).toContain('irrevocable');
    expect(c.legal).toEqual(LEGAL_TEXTS);
  });

  it('copia el destino de las donaciones sin modificarlo', () => {
    const purpose = '  Texto   con  espacios y «comillas»  ';
    expect(build({ entity: { ...entityData, purpose } }).purpose).toBe(purpose);
  });

  it('usa la razón social si el donante es persona jurídica', () => {
    const company = { ...donor, nature: 'jurídica', firstName: null, lastName: null, companyName: 'Taller Ejemplo S.L.', nif: 'B12345674' };
    expect(build({ donor: company }).donor).toMatchObject({ name: 'Taller Ejemplo S.L.', nif: 'B12345674' });
  });
});