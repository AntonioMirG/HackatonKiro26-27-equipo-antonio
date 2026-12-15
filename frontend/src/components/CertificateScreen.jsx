import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useLoad } from '../hooks/useLoad.js';
import CertificateView from './CertificateView.jsx';
import LoadState from './LoadState.jsx';

const BLOCKING = ['ENTITY_NOT_ELIGIBLE', 'ENTITY_INCOMPLETE', 'DONATION_NOT_FOUND', 'CERTIFICATE_NOT_FOUND', 'DONOR_NOT_FOUND', 'NO_DONATIONS_IN_YEAR', 'VALIDATION_ERROR'];

/**
 * Carga un certificado y ofrece imprimirlo. Si no se puede emitir, explica el motivo y no muestra controles.
 * @param {{path: string, demo?: boolean, backTo: string, backLabel: string, title?: string}} props
 */
export default function CertificateScreen({ path, demo, backTo, backLabel, title = 'Certificado de donación' }) {
  const { data: cert, loading, error, reload } = useLoad(() => api(path), [path]);
  const blocked = error && BLOCKING.includes(error.code);
  return (
    <>
      <h1>{title}</h1>
      {blocked ? (
        <div role="alert" className="notice">
          <p className="mb-2 font-semibold">{error.message}</p>
          {error.code.startsWith('ENTITY') && <p><Link to="/entidad">Completar la ficha de la entidad</Link></p>}
          <p><Link to={backTo}>{backLabel}</Link></p>
        </div>
      ) : (
        <LoadState loading={loading} error={error} onRetry={reload}>
          {cert?.status === 'pending' && (
            <p role="status" className="notice font-semibold">Tu donación está pendiente de cobro. El certificado se emitirá cuando la entidad confirme el cobro.</p>
          )}
          {cert && cert.status !== 'pending' && (
            <>
              <p className="no-print mb-4">
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  Imprimir certificado de {cert.donor.name}
                </button>
              </p>
              <CertificateView cert={cert} demo={demo} />
            </>
          )}
        </LoadState>
      )}
    </>
  );
}