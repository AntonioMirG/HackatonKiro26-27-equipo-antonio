import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import Modal from '../components/Modal.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { isoToEs } from '../lib/dates.js';
import { formatCents } from '../lib/money.js';
import { PAYMENT_LABELS } from '../lib/payment.js';

/** Listado de donaciones con filtro por ejercicio y baja con confirmación. */
export default function DonationsPage() {
  const { data, loading, error, reload } = useLoad(() => api('/donations'));
  const [year, setYear] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const { announce } = useStatus();
  const years = [...new Set((data ?? []).map((d) => d.date.slice(0, 4)))].sort().reverse();
  const rows = (data ?? []).filter((d) => !year || d.date.startsWith(year));
  useEffect(() => { if (data) announce(rows.length ? `${rows.length} donaciones.` : 'No hay donaciones para el filtro elegido.'); }, [year]); // eslint-disable-line react-hooks/exhaustive-deps

  async function remove() {
    try {
      await api(`/donations/${toDelete.id}`, { method: 'DELETE' });
      announce('Donación eliminada.');
      setToDelete(null);
      reload();
    } catch (err) {
      announce(err.message);
      setToDelete(null);
    }
  }

  async function collect(d) {
    try {
      await api(`/donations/${d.id}/collect`, { method: 'POST' });
      announce(`Donación de ${d.donorName} marcada como cobrada. Ya se puede emitir su certificado.`);
      reload();
    } catch (err) {
      announce(err.message);
    }
  }

  const columns = [
    { key: 'date', header: 'Fecha', render: (d) => isoToEs(d.date) },
    { key: 'donorName', header: 'Donante' },
    { key: 'amountCents', header: 'Importe', align: 'right', render: (d) => formatCents(d.amountCents) },
    { key: 'paymentMethod', header: 'Forma de pago', render: (d) => PAYMENT_LABELS[d.paymentMethod] },
    { key: 'status', header: 'Estado', render: (d) => (d.status === 'pending' ? 'Pendiente de cobro' : 'Cobrada') },
    { key: 'actions', header: 'Acciones', render: (d) => (
      <span className="flex flex-wrap gap-2">
        {d.status === 'pending'
          ? <button type="button" className="btn btn-primary" onClick={() => collect(d)}>Marcar como cobrada la donación de {d.donorName}</button>
          : <Link to={`/certificados/${d.id}`}>Ver certificado de {d.donorName} ({isoToEs(d.date)})</Link>}
        <Link to={`/donaciones/${d.id}/editar`}>Editar donación de {d.donorName}</Link>
        <button type="button" className="btn btn-secondary" onClick={() => setToDelete(d)}>Eliminar donación de {d.donorName}</button>
      </span>
    ) },
  ];
  return (
    <>
      <h1>Donaciones</h1>
      <p className="mb-4"><Link to="/donaciones/nueva" className="btn btn-primary">Registrar donación</Link></p>
      <LoadState loading={loading} error={error} onRetry={reload}>
        <Field id="year" label="Ejercicio" as="select" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">Todos los ejercicios</option>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Field>
        {rows.length === 0
          ? <p>{year ? `No hay donaciones en el ejercicio ${year}.` : 'Todavía no hay donaciones registradas.'}</p>
          : <DataTable caption="Listado de donaciones" columns={columns} rows={rows} rowKey={(d) => d.id} />}
      </LoadState>
      {toDelete && (
        <Modal title="¿Eliminar donación?" confirmLabel="Eliminar donación" onConfirm={remove} onCancel={() => setToDelete(null)}>
          <p>Se eliminará la donación del {isoToEs(toDelete.date)} de <strong>{formatCents(toDelete.amountCents)}</strong> de {toDelete.donorName}.</p>
        </Modal>
      )}
    </>
  );
}