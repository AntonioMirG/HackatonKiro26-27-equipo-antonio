import { validate } from './nif.js';

export const EMPTY_DONOR = { nif: '', firstName: '', lastName: '', companyName: '', address: '', postalCode: '', municipality: '', policyAck: false };

/**
 * Valida el formulario de donante antes de enviarlo (la API vuelve a validar).
 * @returns {{errors: {field: string, message: string}[], nature: 'física'|'jurídica'|null}}
 */
export function validateDonorForm(v, { requireAck }) {
  const errors = [];
  const nif = validate(v.nif);
  if (!nif.valid) errors.push({ field: 'nif', message: nif.message });
  const need = (field, text, label) => { if (!text.trim()) errors.push({ field, message: `${label} es obligatorio.` }); };
  if (nif.valid && nif.nature === 'física') {
    need('firstName', v.firstName, 'El nombre');
    need('lastName', v.lastName, 'Los apellidos');
  } else if (nif.valid) {
    need('companyName', v.companyName, 'La razón social');
  }
  need('address', v.address, 'La dirección');
  if (!/^\d{5}$/.test(v.postalCode.trim())) errors.push({ field: 'postalCode', message: 'El código postal debe tener 5 dígitos (por ejemplo 28001).' });
  need('municipality', v.municipality, 'El municipio');
  if (requireAck && !v.policyAck) errors.push({ field: 'policyAck', message: 'Marca que has leído la política de privacidad para continuar.' });
  return { errors, nature: nif.valid ? nif.nature : null };
}

/** Cuerpo que espera la API a partir de los valores del formulario. */
export function donorBody(v, nature) {
  const physical = nature === 'física';
  return {
    nif: v.nif.trim(), address: v.address.trim(), postalCode: v.postalCode.trim(), municipality: v.municipality.trim(),
    firstName: physical ? v.firstName.trim() : undefined, lastName: physical ? v.lastName.trim() : undefined,
    companyName: physical ? undefined : v.companyName.trim(), policyAck: v.policyAck,
  };
}