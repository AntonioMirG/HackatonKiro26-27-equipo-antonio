import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import Logo from '../components/Logo.jsx';
import LoadState from '../components/LoadState.jsx';
import { useLoad } from '../hooks/useLoad.js';

const FEATURES = [
  ['Certificado válido', 'Con todo el contenido del artículo 24 de la Ley 49/2002.'],
  ['Deducción en el IRPF', 'Hasta el 80 % de los primeros 250 € que donas.'],
  ['Datos protegidos', 'Solo pedimos lo imprescindible para el certificado.'],
];

/** Página pública de la entidad: logo, misión, contacto y acceso a donar. */
export default function HomePage() {
  const { data: e, loading, error, reload } = useLoad(() => api('/public/entity'));
  return (
    <>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {e && (
          <>
            <section className="hero mb-8" aria-labelledby="mision">
              <div className="mb-4 flex items-center gap-4">
                <Logo name={e.name} />
                <h1 className="!mb-0">{e.name || 'Donaciones'}</h1>
              </div>
              <h2 id="mision" className="!mt-4">Nuestra misión</h2>
              {e.mission ? <p className="lead">{e.mission}</p> : <p className="notice">La entidad aún no ha escrito su misión.</p>}
            </section>
            <section aria-labelledby="ventajas">
              <h2 id="ventajas">Por qué donar con nosotros</h2>
              <ul className="grid gap-4 md:grid-cols-3">
                {FEATURES.map(([t, d]) => (
                  <li key={t} className="card"><p className="font-bold">{t}</p><p className="text-[#4b5563]">{d}</p></li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="contacto">
              <h2 id="contacto">Contacto</h2>
              {e.contactEmail || e.contactPhone ? (
                <ul className="card space-y-1">
                  {e.contactEmail && <li>Correo: <a href={`mailto:${e.contactEmail}`}>{e.contactEmail}</a></li>}
                  {e.contactPhone && <li>Teléfono: {e.contactPhone}</li>}
                </ul>
              ) : <p className="notice">La entidad aún no ha indicado un contacto.</p>}
            </section>
          </>
        )}
      </LoadState>
      <div className="card mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[#374151]">Con tu donación recibirás un certificado válido para la deducción en el IRPF (Ley 49/2002).</p>
        <Link to="/donar" className="btn btn-primary btn-lg shrink-0">Donar</Link>
      </div>
    </>
  );
}
