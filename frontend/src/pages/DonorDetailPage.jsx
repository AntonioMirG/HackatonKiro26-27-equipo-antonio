import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { isoToEs } from '../lib/dates.js';

const name = (d) => (d.nature === 'física' ? `${d.firstName} ${d.lastName}` : d.companyName);

/** Ficha del donante con el NIF completo, edición y baja con confirmación. */
export default function DonorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { announce } = useStatus();
  const { data: d, loading, error, reload } = useLoad(() => api(`/donors/${id}`), [id]);
  const donations = useLoad(() => api('/donations'), [id]);
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState('');
  const count = donations.data ? donations.data.filter((x) => x.donorId === Number(id)).length : 0;
  const opener = useRef(null);
  // Ejercicios con donaciones cobradas: de cada uno se puede emitir el certificado anual.
  const years = [...new Set((donations.data ?? []).filter((x) => x.donorId === Number(id) && x.status === 'paid').map((x) => x.date.slice(0, 4)))].sort().reverse();

  async function remove() {
    try {
      await api(`/donors/${id}`, { method: 'DELETE' });
      announce('Donante eliminado.');
      navigate('/donantes');
    } catch (err) {
      setFailure(err.message);
      announce(err.message);
      setConfirming(false);
    }
  }

  return (
    <LoadState loading={loading} error={error} onRetry={reload}>
      {d && (
        <>
          <h1>{name(d)}</h1>
          {failure && <p role="alert" className="notice">{failure}</p>}
          <dl className="card mb-4 grid gap-1 sm:grid-cols-[12rem_1fr]">
            <dt className="font-bold">NIF</dt><dd>{d.nif}</dd>
            <dt className="font-bold">Domicilio fiscal</dt><dd>{d.address}, {d.postalCode} {d.municipality}</dd>
            <dt className="font-bold">Política de privacidad leída el</dt><dd>{isoToEs(d.policyAckAt.slice(0, 10))}</dd>
            <dt className="font-bold">Versión de la política</dt><dd>{d.policyVersion}</dd>
            <dt className="font-bold">Donaciones registradas</dt><dd>{count}</dd>
          </dl>
          {years.length > 0 && (
            <section aria-labelledby="anuales" className="mb-4">
              <h2 id="anuales">Certificados anuales</h2>
              <ul className="flex flex-wrap gap-2">
                {years.map((y) => (
                  <li key={y}><Link to={`/certificados/anual/${d.id}/${y}`} className="btn btn-secondary">Certificado anual {y} de {name(d)}</Link></li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex flex-wrap gap-2">
            <Link to={`/donaciones/nueva?donor=${d.id}`} className="btn btn-primary">Registrar donación de {name(d)}</Link>
            <Link to={`/donantes/${d.id}/editar`} className="btn btn-secondary">Editar {name(d)}</Link>
            <button ref={opener} type="button" className="btn btn-secondary" onClick={() => setConfirming(true)}>Eliminar {name(d)}</button>
          </div>
          {confirming && (
            <Modal title="¿Eliminar donante?" confirmLabel="Eliminar donante" onConfirm={remove} onCancel={() => setConfirming(false)}>
              <p>Se eliminará a <strong>{name(d)}</strong> y sus <strong>{count}</strong> donaciones. Esta acción no se puede deshacer.</p>
            </Modal>
          )}
        </>
      )}
    </LoadState>
  );
}