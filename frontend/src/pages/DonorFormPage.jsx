import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import DonorFields, { PrivacyLayer } from '../components/DonorFields.jsx';
import ErrorSummary from '../components/ErrorSummary.jsx';
import LoadState from '../components/LoadState.jsx';
import { useFormErrors } from '../hooks/useFormErrors.js';
import { useLoad } from '../hooks/useLoad.js';
import { useStatus } from '../hooks/useStatus.jsx';
import { donorBody, EMPTY_DONOR, validateDonorForm } from '../lib/donorForm.js';
import { apiErrorsToList } from '../lib/formErrors.js';
import { validate } from '../lib/nif.js';

/** Alta (/donantes/nuevo) y edición (/donantes/:id/editar) de un donante. */
export default function DonorFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { announce } = useStatus();
  const form = useFormErrors();
  const [v, setV] = useState(EMPTY_DONOR);
  const [nature, setNature] = useState(null);
  const [saving, setSaving] = useState(false);
  const entity = useLoad(() => api('/public/entity'));
  const donor = useLoad(() => (editing ? api(`/donors/${id}`) : Promise.resolve(null)), [id]);

  useEffect(() => {
    if (!donor.data) return;
    const d = donor.data;
    setV({ ...EMPTY_DONOR, nif: d.nif, firstName: d.firstName ?? '', lastName: d.lastName ?? '', companyName: d.companyName ?? '',
      address: d.address, postalCode: d.postalCode, municipality: d.municipality });
    setNature(d.nature);
  }, [donor.data]);

  const set = (name, value) => setV((s) => ({ ...s, [name]: value }));
  const onNifBlur = () => { const r = validate(v.nif); setNature(r.valid ? r.nature : null); if (r.valid) announce(r.nature === 'física' ? 'Se piden nombre y apellidos.' : 'Se pide la razón social.'); };

  async function submit(e) {
    e.preventDefault();
    const check = validateDonorForm(v, { requireAck: !editing });
    setNature(check.nature);
    if (check.errors.length) return form.fail(check.errors);
    setSaving(true);
    try {
      const saved = await api(editing ? `/donors/${id}` : '/donors', { method: editing ? 'PUT' : 'POST', body: donorBody(v, check.nature) });
      announce('Donante guardado.');
      navigate(`/donantes/${saved.id}`);
    } catch (err) {
      // La casilla debe volver a marcarse si la petición no prosperó.
      set('policyAck', false);
      form.fail(apiErrorsToList(err));
      announce('El donante no se ha guardado.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1>{editing ? 'Editar donante' : 'Nuevo donante'}</h1>
      <LoadState loading={donor.loading} error={donor.error} onRetry={donor.reload}>
        <form onSubmit={submit} noValidate>
          <ErrorSummary errors={form.errors} focusKey={form.focusKey} />
          <DonorFields v={v} set={set} errMap={form.errMap} nature={nature} onNifBlur={onNifBlur} showAck={!editing} />
          {!editing && <PrivacyLayer entityName={entity.data?.name} />}
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar donante'}</button>
        </form>
      </LoadState>
    </>
  );
}