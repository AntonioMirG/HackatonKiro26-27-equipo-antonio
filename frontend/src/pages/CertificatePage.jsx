import { useParams } from 'react-router-dom';
import CertificateScreen from '../components/CertificateScreen.jsx';

/** Certificado individual de una donación (área de gestión). */
export default function CertificatePage() {
  const { donationId } = useParams();
  return (
    <CertificateScreen path={`/donations/${donationId}/certificate`} backTo="/donaciones" backLabel="Volver al listado de donaciones" />
  );
}