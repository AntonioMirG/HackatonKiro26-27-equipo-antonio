import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import CertificatePage from './pages/CertificatePage.jsx';
import DonationFormPage from './pages/DonationFormPage.jsx';
import DonationsPage from './pages/DonationsPage.jsx';
import DonorDetailPage from './pages/DonorDetailPage.jsx';
import DonorFormPage from './pages/DonorFormPage.jsx';
import DonorsPage from './pages/DonorsPage.jsx';
import EntityPage from './pages/EntityPage.jsx';
import { AvisoLegalPage, PrivacidadPage } from './pages/LegalPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/** Router de la aplicación. Las páginas se registran aquí a medida que se construyen. */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="entidad" element={<EntityPage />} />
        <Route path="donantes" element={<DonorsPage />} />
        <Route path="donantes/nuevo" element={<DonorFormPage />} />
        <Route path="donantes/:id" element={<DonorDetailPage />} />
        <Route path="donantes/:id/editar" element={<DonorFormPage />} />
        <Route path="donaciones" element={<DonationsPage />} />
        <Route path="donaciones/nueva" element={<DonationFormPage />} />
        <Route path="donaciones/:id/editar" element={<DonationFormPage />} />
        <Route path="certificados/:donationId" element={<CertificatePage />} />
        <Route path="aviso-legal" element={<AvisoLegalPage />} />
        <Route path="privacidad" element={<PrivacidadPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}