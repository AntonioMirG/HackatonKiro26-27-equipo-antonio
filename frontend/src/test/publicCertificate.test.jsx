import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PublicCertificatePage from '../pages/PublicCertificatePage.jsx';

// Datos ficticios.
const issued = {
  status: 'issued', kind: 'individual', reference: 'CERT-2026-000001', issuedOnEs: '15/12/2026',
  entity: { name: 'Asociación Ejemplo', nif: 'G12345674', address: 'Calle 1' },
  donor: { name: 'Ana Pérez', nif: '12345678Z', address: 'Calle Falsa 123', postalCode: '28001', municipality: 'Madrid' },
  donations: [{ date: '2026-12-15', dateEs: '15/12/2026', amountCents: 2500, amountEs: '25,00 EUR' }],
  totalEs: '25,00 EUR', purpose: 'Ayuda a la infancia.',
  legal: { beneficiary: 'Mecenazgo, título III de la Ley 49/2002.', irrevocable: 'Donación irrevocable.', article: 'Artículo 24.' },
};

function renderWith(body) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => body })));
  render(
    <MemoryRouter initialEntries={['/certificado/' + 'a'.repeat(43)]}>
      <Routes><Route path="/certificado/:token" element={<PublicCertificatePage />} /></Routes>
    </MemoryRouter>,
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('certificado público', () => {
  it('muestra "DEMO - pago simulado" aunque la donación ya esté cobrada', async () => {
    renderWith(issued);
    expect(await screen.findByText(/DEMO - pago simulado/)).toBeInTheDocument();
    expect(screen.getByText('CERT-2026-000001')).toBeInTheDocument();
  });

  it('muestra el aviso de pendiente de cobro y no el certificado', async () => {
    renderWith({ status: 'pending', donations: [{ dateEs: '15/12/2026', amountEs: '25,00 EUR' }] });
    expect(await screen.findByText(/pendiente de cobro/)).toBeInTheDocument();
    expect(screen.queryByText(/Firma y sello/)).toBeNull();
  });
});