import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import CertificateView from '../components/CertificateView.jsx';

// Datos ficticios.
const cert = {
  reference: 'CERT-2025-000001', issuedOnEs: '15/12/2026',
  entity: { name: 'Asociación Ejemplo Solidaria', nif: 'G12345674', address: 'Calle Inventada 1, Madrid' },
  donor: { name: 'Ana Pérez Inventada', nif: '12345678Z', address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid' },
  donations: [{ date: '2025-03-05', dateEs: '05/03/2025', amountCents: 123456, amountEs: '1.234,56 EUR' }],
  totalEs: '1.234,56 EUR', purpose: 'Programas de ayuda a la infancia.',
  legal: {
    beneficiary: 'La entidad está incluida entre las entidades beneficiarias del mecenazgo reguladas en el título III de la Ley 49/2002.',
    irrevocable: 'La donación tiene carácter irrevocable, sin perjuicio de lo establecido en el Código Civil.',
    article: 'Certificado emitido conforme al artículo 24 de la Ley 49/2002.',
  },
};

describe('CertificateView', () => {
  it('muestra los datos del artículo 24', async () => {
    const { container } = render(<CertificateView cert={cert} />);
    for (const text of ['CERT-2025-000001', '12345678Z', 'G12345674', '05/03/2025', '1.234,56 EUR', 'título III', 'irrevocable', 'Firma y sello de la entidad']) {
      expect(container).toHaveTextContent(text);
    }
    expect(screen.queryByText(/DEMO/)).toBeNull();
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it('muestra el aviso DEMO cuando el pago es simulado', () => {
    render(<CertificateView cert={cert} demo />);
    expect(screen.getByText(/DEMO - pago simulado/)).toBeInTheDocument();
  });
});