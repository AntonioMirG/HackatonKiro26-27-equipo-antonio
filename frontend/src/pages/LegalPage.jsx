import { useLoad } from '../hooks/useLoad.js';
import { api } from '../api/client.js';
import LegalNotice from '../components/LegalNotice.jsx';
import LoadState from '../components/LoadState.jsx';

function Owner({ e }) {
  return (
    <p>
      {e.name || '(entidad sin configurar)'}{e.nif && `, NIF ${e.nif}`}{e.address && `, ${e.address}`}
      {e.contactEmail && `, correo ${e.contactEmail}`}. <em>Datos ficticios de la demostración.</em>
    </p>
  );
}

/** Aviso legal: titular del sitio y objeto de la web (req. 14.9). */
export function AvisoLegalPage() {
  const { data, loading, error, reload } = useLoad(() => api('/public/entity'));
  return (
    <>
      <h1>Aviso legal</h1>
      <LegalNotice />
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <h2>Titular del sitio</h2>
            <Owner e={data} />
            <h2>Objeto de la web</h2>
            <p>Registro de donaciones y emisión de certificados fiscales de la entidad conforme al artículo 24 de la Ley 49/2002.</p>
            <h2>Responsabilidad</h2>
            <p>Esta aplicación es un prototipo de demostración. El simulador de pagos no realiza ningún cargo real.</p>
          </>
        )}
      </LoadState>
    </>
  );
}

/** Política de privacidad con base jurídica de obligación legal, art. 6.1.c RGPD (req. 14). */
export function PrivacidadPage() {
  const { data, loading, error, reload } = useLoad(() => api('/public/entity'));
  return (
    <>
      <h1>Política de privacidad</h1>
      <LegalNotice />
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <p><strong>Versión de la política:</strong> {data.policyVersion}</p>
            <h2>Responsable del tratamiento</h2>
            <Owner e={data} />
            <h2>Finalidad y base jurídica</h2>
            <p>Gestionar donaciones, emitir certificados de donación y declarar los donativos (modelo 182).
              La base jurídica es el cumplimiento de una obligación legal (artículo 6.1.c del RGPD) derivada de la Ley 49/2002.
              No se basa en el consentimiento.</p>
            <h2>Datos que se recogen</h2>
            <p>Nombre y apellidos o razón social, NIF y domicilio fiscal. Ningún dato más.</p>
            <h2>Conservación y destinatarios</h2>
            <p>Se conservan 6 años desde la emisión del certificado. Destinatarios: la Agencia Tributaria y,
              si se usa la descarga en PDF, Amazon S3 (región us-east-1).</p>
            <h2>Derechos</h2>
            <p>Acceso, rectificación, supresión, oposición, limitación y portabilidad, escribiendo a {data.contactEmail || 'la entidad'}.
              Respondemos en un mes. Mientras dure la obligación legal de conservar, la supresión y la oposición pueden limitarse.
              Puedes reclamar ante la Agencia Española de Protección de Datos.</p>
            <h2>Cookies</h2>
            <p>Esta aplicación no usa cookies ni analítica de terceros.</p>
          </>
        )}
      </LoadState>
    </>
  );
}