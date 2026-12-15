import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import ErrorSummary from '../components/ErrorSummary.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import { useFormErrors } from '../hooks/useFormErrors.js';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { esToIso, isoToEs, todayMadrid, validateDonationDate } from '../lib/dates.js';
import { apiErrorsToList } from '../lib/formErrors.js';
import { formatCents, parseEurToCents, validateAmount } from '../lib/money.js';
import { PAYMENT_LABELS } from '../lib/payment.js';

/** Alta (/donaciones/nueva) y edición (/donaciones/:id/editar) de una donación. */
export default function DonationFormPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { announce } = useStatus();
  const form = useFormErrors();
  const donors = useLoad(() => api('/donors'));
  const current = useLoad(() => (editing ? api(`/donations/${id}`) : Promise.resolve(null)), [id]);
  const [v, setV] = useState({ donorId: search.get('donor') ?? '', date: isoToEs(todayMadrid()), amount: '', paymentMethod: 'transferencia' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const d = current.data;
    if (d) setV({ donorId: String(d.donorId), date: isoToEs(d.date), amount: formatCents(d.amountCents).replace(' EUR', ''), paymentMethod: d.paymentMethod });
  }, [current.data]);

  const set = (name) => (e) => setV((s) => ({ ...s, [name]: e.target.value }));
  const bind = (name) => ({ value: v[name], onChange: set(name), error: form.errMap[name] });

  async function submit(e) {
    e.preventDefault();
    const errs = [];
    const date = esToIso(v.date);
    const cents = parseEurToCents(v.amount);
    if (!v.donorId) errs.push({ field: 'donorId', message: 'Elige un donante.' });
    if (!date || !validateDonationDate(date)) errs.push({ field: 'date', message: 'La fecha debe existir y no ser posterior a hoy (formato dd/mm/aaaa).' });
    if (cents === null || !validateAmount(cents)) errs.push({ field: 'amount', message: 'El importe debe estar entre 0,01 y 1.000.000,00 EUR, con coma decimal y hasta 2 decimales (por ejemplo 1.234,56).' });
    if (errs.length) return form.fail(errs);
    setSaving(true);
    try {
      const body = { donorId: Number(v.donorId), date, amountCents: cents, paymentMethod: v.paymentMethod };
      await api(editing ? `/donations/${id}` : '/donations', { method: editing ? 'PUT' : 'POST', body });
      announce(`Donación guardada: ${formatCents(cents)} el ${v.date}.`);
      navigate('/donaciones');
    } catch (err) {
      form.fail(apiErrorsToList(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>{editing ? 'Editar donación' : 'Registrar donación'}</h1>
      <LoadState loading={donors.loading || current.loading} error={donors.error || current.error} onRetry={() => { donors.reload(); current.reload(); }}>
        {donors.data?.length === 0 ? (
          <p>Primero hay que dar de alta un donante. <Link to="/donantes/nuevo">Añadir donante</Link>.</p>
        ) : (
          <form onSubmit={submit} noValidate>
            <ErrorSummary errors={form.errors} focusKey={form.focusKey} />
            <Field id="donorId" label="Donante" required as="select" {...bind('donorId')}>
              <option value="">Elige un donante</option>
              {(donors.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.displayName} ({d.nifMasked})</option>)}
            </Field>
            <Field id="date" label="Fecha" required hint="Formato dd/mm/aaaa" autoComplete="off" {...bind('date')} />
            <Field id="amount" label="Importe en EUR" required hint="Por ejemplo 1.234,56" inputMode="decimal" autoComplete="off" {...bind('amount')} />
            <Field id="paymentMethod" label="Forma de pago" required as="select" {...bind('paymentMethod')}>
              {Object.entries(PAYMENT_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </Field>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar donación'}</button>
          </form>
        )}
      </LoadState>
    </>
  );
}