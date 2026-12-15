import { useState } from 'react';
import { useStatus } from './useStatus.jsx';

/**
 * Estado de errores de un formulario: lista, mapa por campo y foco del resumen al enviar.
 * @returns {{errors: object[], errMap: Record<string, string>, focusKey: number,
 *   fail: (list: object[]) => void, clear: () => void}}
 */
export function useFormErrors() {
  const [errors, setErrors] = useState([]);
  const [focusKey, setFocusKey] = useState(0);
  const { announce } = useStatus();
  return {
    errors,
    focusKey,
    errMap: Object.fromEntries(errors.filter((e) => e.field).map((e) => [e.field, e.message])),
    fail(list) {
      setErrors(list);
      setFocusKey((k) => k + 1);
      announce(`Hay ${list.length} ${list.length === 1 ? 'error' : 'errores'} en el formulario.`);
    },
    clear: () => setErrors([]),
  };
}