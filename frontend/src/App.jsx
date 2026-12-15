import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { AvisoLegalPage, PrivacidadPage } from './pages/LegalPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/** Router de la aplicación. Las páginas se registran aquí a medida que se construyen. */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="aviso-legal" element={<AvisoLegalPage />} />
        <Route path="privacidad" element={<PrivacidadPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}