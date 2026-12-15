import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import CertificateView from '../components/CertificateView.jsx';

// Datos ficticios.
const annual = {
  kind: 'annual', year: 2025, reference: 'CERT-2025-000007', issuedOnEs: '15/12/2026',
  entity: { name: 'Asociación Ejemplo', nif: 'G12345674', address: 'Calle 1' },
  donor: { name: 'Ana Pérez', nif: '12345678Z', address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid' },
  donations: [
    { date: '2025-01-10', dateEs: '10/01/2025', amountCents: 12345, amountEs: '123,45 EUR' },
    { date: '2025-01-10', dateEs: '10/01/2025', amountCents: 12345, amountEs: '123,45 EUR' },
  ],
  totalCents: 24690, totalEs: '246,90 EUR', purpose: 'Ayuda a la infancia.',
  legal: { beneficiary: 'Mecenazgo, título III de la Ley 49/2002.', irrevocable: 'Las donaciones tienen carácter irrevocable.', article: 'Artículo 24.' },
};
afterEach(cleanup);

describe('certificado anual', () => {
  it('reutiliza la plantilla: ejercicio, todas las donaciones y el total', async () => {
    const { container } = render(<CertificateView cert={annual} />);
    expect(screen.getByRole('heading', { name: 'Donaciones del ejercicio 2025' })).toBeInTheDocument();
    expect(screen.getAllByText('10/01/2025')).toHaveLength(2);
    expect(screen.getByRole('row', { name: /Total.*246,90 EUR/ })).toBeInTheDocument();
    expect(container).toHaveTextContent('CERT-2025-000007');
    expect(container).toHaveTextContent('Las donaciones tienen carácter irrevocable');
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it('muestra el total aunque solo haya una donación en el ejercicio', () => {
    render(<CertificateView cert={{ ...annual, donations: [annual.donations[0]], totalEs: '123,45 EUR' }} />);
    expect(screen.getByRole('row', { name: /Total.*123,45 EUR/ })).toBeInTheDocument();
  });
});