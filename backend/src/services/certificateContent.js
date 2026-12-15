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
 * Modelo de vista común al certificado individual y al anual: los dos comparten plantilla.
 * Incluye valores en bruto (céntimos, ISO) y ya formateados (es-ES, dd/mm/aaaa).
 */
function buildCertificate({ kind, year, entity, donor, donations, reference, issuedOn, legal }) {
  const total = donations.reduce((sum, d) => sum + d.amountCents, 0);
  return {
    kind,
    year,
    reference,
    issuedOn,
    issuedOnEs: isoToEs(issuedOn),
    entity: { name: entity.name, nif: entity.nif, address: entity.address },
    donor: {
      name: donorName(donor), nif: donor.nif, nature: donor.nature,
      address: donor.address, postalCode: donor.postalCode, municipality: donor.municipality,
    },
    donations: donations.map((d) => ({
      date: d.date, dateEs: isoToEs(d.date), amountCents: d.amountCents, amountEs: formatCents(d.amountCents),
    })),
    // El total es la suma exacta en céntimos de las donaciones listadas (req. 18.4).
    totalCents: total,
    totalEs: formatCents(total),
    // El destino se copia tal cual de la ficha de la entidad (req. 9.6).
    purpose: entity.purpose,
    legal,
  };
}

/**
 * Certificado individual de una donación.
 * @param {{entity: object, donor: object, donation: object, reference: string, issuedOn: string}} input
 */
export function buildIndividualCertificate({ entity, donor, donation, reference, issuedOn }) {
  return buildCertificate({
    kind: 'individual', year: Number(donation.date.slice(0, 4)), entity, donor, donations: [donation], reference, issuedOn, legal: LEGAL_TEXTS,
  });
}

/**
 * Certificado anual: agrupa las donaciones cobradas de un donante en un ejercicio.
 * @param {{entity: object, donor: object, donations: object[], year: number, reference: string, issuedOn: string}} input
 */
export function buildAnnualCertificate({ entity, donor, donations, year, reference, issuedOn }) {
  const legal = { ...LEGAL_TEXTS, irrevocable: 'Las donaciones tienen carácter irrevocable, sin perjuicio de lo establecido en el Código Civil.' };
  return buildCertificate({ kind: 'annual', year, entity, donor, donations, reference, issuedOn, legal });
}