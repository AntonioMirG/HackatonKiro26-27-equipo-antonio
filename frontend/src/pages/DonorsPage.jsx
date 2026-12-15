import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';

// Compara sin tildes ni mayúsculas.
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Listado de donantes con búsqueda. El NIF se muestra parcialmente oculto. */
export default function DonorsPage() {
  const { data, loading, error, reload } = useLoad(() => api('/donors'));
  const [q, setQ] = useState('');
  const { announce } = useStatus();
  const rows = useMemo(
    () => (data ?? []).filter((d) => !q.trim() || norm(`${d.displayName} ${d.nifMasked}`).includes(norm(q.trim()))),
    [data, q],
  );
  useEffect(() => { if (data && q.trim()) announce(`${rows.length} coincidencias.`); }, [rows.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = [
    { key: 'displayName', header: 'Nombre o razón social', render: (d) => <Link to={`/donantes/${d.id}`}>{d.displayName}</Link> },
    { key: 'nifMasked', header: 'NIF' },
    { key: 'donationCount', header: 'Donaciones', align: 'right' },
  ];
  return (
    <>
      <h1>Donantes</h1>
      <p className="mb-4"><Link to="/donantes/nuevo" className="btn btn-primary">Añadir donante</Link></p>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {data?.length === 0 ? (
          <p>Todavía no hay donantes. <Link to="/donantes/nuevo">Añade el primero</Link>.</p>
        ) : (
          <>
            <Field id="q" label="Buscar por nombre o NIF" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
            {rows.length === 0 ? <p>No hay donantes que coincidan con la búsqueda.</p>
              : <DataTable caption="Listado de donantes" columns={columns} rows={rows} rowKey={(d) => d.id} />}
          </>
        )}
      </LoadState>
    </>
  );
}