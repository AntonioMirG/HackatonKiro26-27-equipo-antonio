import { useParams } from 'react-router-dom';
import CertificateScreen from '../components/CertificateScreen.jsx';

/** Certificado anual de un donante: agrupa sus donaciones cobradas de un ejercicio. */
export default function AnnualCertificatePage() {
  const { donorId, year } = useParams();
  return (
    <CertificateScreen
      title="Certificado anual de donaciones"
      path={`/donors/${donorId}/annual-certificate?year=${year}`}
      backTo={`/donantes/${donorId}`}
      backLabel="Volver a la ficha del donante"
    />
  );
}