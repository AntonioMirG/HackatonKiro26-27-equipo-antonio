import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import Logo from '../components/Logo.jsx';
import LoadState from '../components/LoadState.jsx';
import { useLoad } from '../hooks/useLoad.js';

/** Página pública de la entidad: logo, misión, contacto y acceso a donar. */
export default function HomePage() {
  const { data: e, loading, error, reload } = useLoad(() => api('/public/entity'));
  return (
    <>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {e && (
          <>
            <div className="mb-4 flex items-center gap-4">
              <Logo name={e.name} />
              <h1 className="!mb-0">{e.name || 'Donaciones'}</h1>
            </div>
            <section aria-labelledby="mision">
              <h2 id="mision">Nuestra misión</h2>
              {e.mission ? <p>{e.mission}</p> : <p className="notice">La entidad aún no ha escrito su misión.</p>}
            </section>
            <section aria-labelledby="contacto">
              <h2 id="contacto">Contacto</h2>
              {e.contactEmail || e.contactPhone ? (
                <ul>
                  {e.contactEmail && <li>Correo: <a href={`mailto:${e.contactEmail}`}>{e.contactEmail}</a></li>}
                  {e.contactPhone && <li>Teléfono: {e.contactPhone}</li>}
                </ul>
              ) : <p className="notice">La entidad aún no ha indicado un contacto.</p>}
            </section>
          </>
        )}
      </LoadState>
      <p className="mt-6"><Link to="/donar" className="btn btn-primary">Donar</Link></p>
      <p className="mt-2 text-[#5a6362]">Con tu donación recibirás un certificado válido para la deducción en el IRPF (Ley 49/2002).</p>
    </>
  );
}