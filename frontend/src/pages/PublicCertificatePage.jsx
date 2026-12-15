import { useParams } from 'react-router-dom';
import CertificateScreen from '../components/CertificateScreen.jsx';

/** Certificado al que se accede con el token opaco recibido tras donar. */
export default function PublicCertificatePage() {
  const { token } = useParams();
  return <CertificateScreen path={`/public/certificates/${token}`} demo backTo="/" backLabel="Volver al inicio" />;
}