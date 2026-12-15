import { isoToEs } from './dates.js';
import { formatCents } from './money.js';

/** Textos legales del artículo 24 de la Ley 49/2002, compartidos por la pantalla y el PDF. */
export const LEGAL_TEXTS = {
  beneficiary:
    'La entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el título III de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.',
  irrevocable: 'La donación tiene carácter irrevocable, sin perjuicio de lo establecido en el Código Civil.',
  article: 'Certificado emitido conforme al artículo 24 de la Ley 49/2002, de 23 de diciembre.',
};

const donorName = (d) => (d.nature === 'física' ? `${d.firstName} ${d.lastName}` : d.companyName);

/**
 * Construye el modelo de vista del certificado individual (lo usan la Interfaz y el PDF).
 * Incluye valores en bruto (céntimos, ISO) y ya formateados (es-ES, dd/mm/aaaa).
 * @param {{entity: object, donor: object, donation: object, reference: string, issuedOn: string}} input
 */
export function buildIndividualCertificate({ entity, donor, donation, reference, issuedOn }) {
  return {
    kind: 'individual',
    reference,
    issuedOn,
    issuedOnEs: isoToEs(issuedOn),
    entity: { name: entity.name, nif: entity.nif, address: entity.address },
    donor: {
      name: donorName(donor), nif: donor.nif, nature: donor.nature,
      address: donor.address, postalCode: donor.postalCode, municipality: donor.municipality,
    },
    donations: [{
      date: donation.date, dateEs: isoToEs(donation.date),
      amountCents: donation.amountCents, amountEs: formatCents(donation.amountCents),
    }],
    totalCents: donation.amountCents,
    totalEs: formatCents(donation.amountCents),
    // El destino se copia tal cual de la ficha de la entidad (req. 9.6).
    purpose: entity.purpose,
    legal: LEGAL_TEXTS,
  };
}