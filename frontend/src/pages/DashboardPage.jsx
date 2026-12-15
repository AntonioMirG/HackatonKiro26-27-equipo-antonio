import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import BarChart from '../components/BarChart.jsx';
import DataTable from '../components/DataTable.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { isoToEs } from '../lib/dates.js';
import { formatCents } from '../lib/money.js';
import { PAYMENT_LABELS } from '../lib/payment.js';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** Panel de impacto: datos agregados de las donaciones, sin datos personales. */
export default function DashboardPage() {
  const [year, setYear] = useState('');
  const { announce } = useStatus();
  const { data: d, loading, error, reload } = useLoad(() => api(`/dashboard${year ? `?year=${year}` : ''}`), [year]);
  const stats = d && [
    ['Total recaudado', formatCents(d.totals.amountCents)], ['Donaciones', d.totals.donations],
    ['Donantes', d.totals.donors], ['Donación media', formatCents(d.totals.averageCents)],
  ];
  const latestCols = [
    { key: 'date', header: 'Fecha', render: (r) => isoToEs(r.date) },
    { key: 'donorName', header: 'Donante' }, { key: 'nifMasked', header: 'NIF' },
    { key: 'amountCents', header: 'Importe', align: 'right', render: (r) => formatCents(r.amountCents) },
  ];
  return (
    <>
      <h1>Panel de impacto</h1>
      <LoadState loading={loading} error={error} onRetry={reload}>
        {d && d.totals.donations === 0 && <p>Todavía no hay donaciones. <Link to="/donaciones/nueva">Registra la primera</Link>.</p>}
        {d && d.totals.donations > 0 && (
          <>
            <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map(([k, val]) => (
                <div key={k} className="card"><dt className="text-[#5a6362]">{k}</dt><dd className="text-xl font-bold">{val}</dd></div>
              ))}
            </dl>
            <Field id="year" label="Ejercicio" as="select" value={d.selectedYear ?? ''}
              onChange={(e) => { setYear(e.target.value); announce(`Mostrando el ejercicio ${e.target.value}.`); }}>
              {d.availableYears.map((y) => <option key={y} value={y}>{y}</option>)}
            </Field>
            <BarChart title={`Donaciones por mes en ${d.selectedYear}`} format={formatCents}
              items={d.months.map((m) => ({ label: MONTHS[m.month - 1], cents: m.totalCents }))} />
            <BarChart title="Total por ejercicio" format={formatCents} items={d.years.map((y) => ({ label: String(y.year), cents: y.totalCents }))} />
            <BarChart title="Total por forma de pago" format={formatCents}
              items={d.paymentMethods.map((p) => ({ label: PAYMENT_LABELS[p.method], cents: p.totalCents }))} />
            <h2>Últimas donaciones</h2>
            <DataTable caption="Últimas 5 donaciones" columns={latestCols} rows={d.latest} rowKey={(r) => `${r.date}-${r.nifMasked}-${r.amountCents}`} />
          </>
        )}
      </LoadState>
    </>
  );
}