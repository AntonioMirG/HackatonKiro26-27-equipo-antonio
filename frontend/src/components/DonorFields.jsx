import { Link } from 'react-router-dom';
import Field from './Field.jsx';

/** Capa informativa básica de protección de datos, justo antes del botón de envío (req. 5.1). */
export function PrivacyLayer({ entityName }) {
  return (
    <div className="notice" aria-label="Información básica de protección de datos">
      <p><strong>Responsable:</strong> {entityName || 'la entidad'}. <strong>Finalidad:</strong> registrar donaciones, emitir certificados
        y declarar los donativos (modelo 182). <strong>Base jurídica:</strong> obligación legal (art. 6.1.c RGPD, Ley 49/2002).
        <strong> Derechos:</strong> acceso, rectificación, supresión, oposición, limitación y portabilidad.{' '}
        <Link to="/privacidad">Leer la política de privacidad completa</Link>.</p>
    </div>
  );
}

/**
 * Campos del donante. Muestra nombre y apellidos o razón social según la naturaleza del NIF.
 * @param {{v: object, set: (name: string, value: any) => void, errMap: Record<string,string>,
 *   nature: string | null, onNifBlur: () => void, showAck?: boolean}} props
 */
export default function DonorFields({ v, set, errMap, nature, onNifBlur, showAck }) {
  const bind = (name) => ({ value: v[name], onChange: (e) => set(name, e.target.value), error: errMap[name] });
  return (
    <>
      <Field id="nif" label="NIF" required autoComplete="off" onBlur={onNifBlur} hint="DNI, NIE o CIF. Ejemplo ficticio: 12345678Z" {...bind('nif')} />
      {nature === 'física' && (
        <>
          <Field id="firstName" label="Nombre" required autoComplete="given-name" {...bind('firstName')} />
          <Field id="lastName" label="Apellidos" required autoComplete="family-name" {...bind('lastName')} />
        </>
      )}
      {nature === 'jurídica' && <Field id="companyName" label="Razón social" required autoComplete="organization" {...bind('companyName')} />}
      {!nature && <p className="mb-4 text-[#5a6362]">Escribe el NIF y pulsa Tab: te pediremos nombre y apellidos o razón social según corresponda.</p>}
      <Field id="address" label="Dirección" required autoComplete="address-line1" {...bind('address')} />
      <Field id="postalCode" label="Código postal" required autoComplete="postal-code" inputMode="numeric" maxLength={5} {...bind('postalCode')} />
      <Field id="municipality" label="Municipio" required autoComplete="address-level2" {...bind('municipality')} />
      {showAck && (
        <div className="mb-4">
          <label className="flex min-h-11 items-center gap-2 font-semibold">
            <input id="policyAck" name="policyAck" type="checkbox" className="h-6 w-6" checked={v.policyAck}
              onChange={(e) => set('policyAck', e.target.checked)} aria-invalid={errMap.policyAck ? 'true' : undefined}
              aria-describedby={errMap.policyAck ? 'policyAck-error' : undefined} />
            <span>He leído la política de privacidad <span className="font-normal text-[#5a6362]">(obligatorio)</span></span>
          </label>
          {errMap.policyAck && <p id="policyAck-error" className="mt-1 font-semibold text-[#b00020]">Error: {errMap.policyAck}</p>}
        </div>
      )}
    </>
  );
}