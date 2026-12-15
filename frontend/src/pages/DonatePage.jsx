import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import DonorFields, { PrivacyLayer } from '../components/DonorFields.jsx';
import ErrorSummary from '../components/ErrorSummary.jsx';
import Field from '../components/Field.jsx';
import { useFormErrors } from '../hooks/useFormErrors.js';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { donorBody, EMPTY_DONOR, validateDonorForm } from '../lib/donorForm.js';
import { apiErrorsToList } from '../lib/formErrors.js';
import { formatCents, parseEurToCents, validateAmount } from '../lib/money.js';
import { validate } from '../lib/nif.js';
import { PAYMENT_LABELS } from '../lib/payment.js';

/** Donación pública con pago SIMULADO: no hay pasarela ni cargo real. */
export default function DonatePage() {
  const form = useFormErrors();
  const { announce } = useStatus();
  const entity = useLoad(() => api('/public/entity'));
  const [v, setV] = useState({ ...EMPTY_DONOR, amount: '', paymentMethod: 'tarjeta' });
  const [nature, setNature] = useState(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);
  const heading = useRef(null);
  useEffect(() => { if (done) heading.current?.focus(); }, [done]);

  const set = (name, value) => setV((s) => ({ ...s, [name]: value }));
  const onNifBlur = () => { const r = validate(v.nif); setNature(r.valid ? r.nature : null); };

  async function submit(e) {
    e.preventDefault();
    const check = validateDonorForm(v, { requireAck: true });
    setNature(check.nature);
    const cents = parseEurToCents(v.amount);
    const errors = [...check.errors];
    if (cents === null || !validateAmount(cents)) errors.push({ field: 'amount', message: 'El importe debe estar entre 0,01 y 1.000.000,00 EUR (por ejemplo 25,50).' });
    if (errors.length) return form.fail(errors);
    setSaving(true);
    try {
      const res = await api('/public/donations', { method: 'POST', body: { ...donorBody(v, check.nature), amountCents: cents, paymentMethod: v.paymentMethod } });
      setDone({ ...res, amountEs: formatCents(cents) });
      announce('Donación registrada. Gracias.');
    } catch (err) {
      set('policyAck', false);
      form.fail(apiErrorsToList(err));
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <>
        <h1 ref={heading} tabIndex={-1}>¡Gracias por tu donación!</h1>
        <p className="notice" role="note">Pago simulado: no se ha realizado ningún cargo real.</p>
        <p className="mb-4">Hemos registrado tu donación de <strong>{done.amountEs}</strong>.
          {done.status === 'pending' ? ' Está pendiente de cobro: el certificado se emitirá cuando la entidad confirme el cobro.' : ' Ya puedes ver y descargar tu certificado.'}</p>
        <Link to={`/certificado/${done.token}`} className="btn btn-primary">Ver mi certificado</Link>
        <p className="mt-2 text-[#5a6362]">Guarda este enlace: es la única forma de acceder a tu certificado.</p>
      </>
    );
  }
  const bind = (name) => ({ value: v[name], onChange: (e) => set(name, e.target.value), error: form.errMap[name] });
  return (
    <>
      <h1>Donar</h1>
      <form onSubmit={submit} noValidate>
        <ErrorSummary errors={form.errors} focusKey={form.focusKey} />
        <Field id="amount" label="Importe en EUR" required hint="Por ejemplo 25,50" inputMode="decimal" autoComplete="off" {...bind('amount')} />
        <Field id="paymentMethod" label="Forma de pago" required as="select" {...bind('paymentMethod')}>
          {Object.entries(PAYMENT_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Field>
        <h2>Tus datos fiscales</h2>
        <DonorFields v={v} set={set} errMap={form.errMap} nature={nature} onNifBlur={onNifBlur} showAck />
        <PrivacyLayer entityName={entity.data?.name} />
        <p className="notice" role="note"><strong>Pago simulado:</strong> no se realizará ningún cargo real.</p>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Enviando…' : 'Donar'}</button>
      </form>
    </>
  );
}