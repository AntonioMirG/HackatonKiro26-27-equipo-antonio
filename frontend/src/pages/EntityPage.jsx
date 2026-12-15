import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import ErrorSummary from '../components/ErrorSummary.jsx';
import Field from '../components/Field.jsx';
import LoadState from '../components/LoadState.jsx';
import { useFormErrors } from '../hooks/useFormErrors.js';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { apiErrorsToList } from '../lib/formErrors.js';
import { validate } from '../lib/nif.js';

const MISSING = { name: 'denominación', nif: 'NIF', address: 'domicilio', purpose: 'destino de las donaciones' };

/** Ficha de la entidad: datos que aparecen en los certificados y en la página pública. */
export default function EntityPage() {
  const { data, loading, error, reload } = useLoad(() => api('/entity'));
  const [v, setV] = useState(null);
  const [saving, setSaving] = useState(false);
  const form = useFormErrors();
  const { announce } = useStatus();
  useEffect(() => { if (data) setV(data); }, [data]);

  const set = (name, value) => setV((s) => ({ ...s, [name]: value }));
  const bind = (name) => ({ value: v[name], onChange: (e) => set(name, e.target.value), error: form.errMap[name] });
  const missing = data ? Object.keys(MISSING).filter((k) => !data[k]?.trim()).map((k) => MISSING[k]) : [];

  async function submit(e) {
    e.preventDefault();
    const errs = [];
    for (const k of Object.keys(MISSING)) if (!v[k].trim()) errs.push({ field: k, message: `Falta ${MISSING[k]}.` });
    if (v.nif.trim() && !validate(v.nif).valid) errs.push({ field: 'nif', message: validate(v.nif).message });
    if (errs.length) return form.fail(errs);
    setSaving(true);
    try {
      setV(await api('/entity', { method: 'PUT', body: v }));
      form.clear();
      announce('Ficha de la entidad guardada.');
    } catch (err) {
      form.fail(apiErrorsToList(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>Ficha de la entidad</h1>
      <LoadState loading={loading || !v} error={error} onRetry={reload}>
        {v && (
          <form onSubmit={submit} noValidate>
            {missing.length > 0 && (
              <p className="notice" role="note">Faltan datos para emitir certificados: {missing.join(', ')}.</p>
            )}
            <ErrorSummary errors={form.errors} focusKey={form.focusKey} />
            <Field id="name" label="Denominación" required autoComplete="organization" {...bind('name')} />
            <Field id="nif" label="NIF" required autoComplete="off" {...bind('nif')} />
            <Field id="address" label="Domicilio" required autoComplete="street-address" {...bind('address')} />
            <Field id="purpose" label="Destino de las donaciones" required as="textarea" rows={3}
              hint="Aparece en el certificado como finalidad específica de las donaciones." {...bind('purpose')} />
            <label className="mb-4 flex min-h-11 items-center gap-2 font-semibold">
              <input type="checkbox" className="h-6 w-6" checked={v.regime49} onChange={(e) => set('regime49', e.target.checked)} />
              <span>Acogida al régimen fiscal de la Ley 49/2002: <strong>{v.regime49 ? 'Acogida' : 'No acogida'}</strong></span>
            </label>
            <Field id="mission" label="Misión" as="textarea" rows={3} {...bind('mission')} />
            <Field id="contactEmail" label="Correo de contacto" autoComplete="email" {...bind('contactEmail')} />
            <Field id="contactPhone" label="Teléfono de contacto" autoComplete="tel" {...bind('contactPhone')} />
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar ficha'}</button>
          </form>
        )}
      </LoadState>
    </>
  );
}