import { useEffect, useRef } from 'react';

/**
 * Resumen de errores enfocable con un enlace a cada campo (req. 16.5).
 * @param {{errors: {field: string, message: string}[], focusKey: number}} props
 *   `focusKey` cambia en cada envío para volver a mover el foco aquí.
 */
export default function ErrorSummary({ errors, focusKey }) {
  const ref = useRef(null);
  useEffect(() => {
    if (errors.length) ref.current?.focus();
    // Solo al enviar: no queremos robar el foco mientras la persona corrige un campo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);
  if (!errors.length) return null;
  const goTo = (e, field) => {
    const el = document.getElementById(field);
    if (!el) return;
    e.preventDefault();
    el.focus();
  };
  return (
    <div ref={ref} tabIndex={-1} className="mb-4 rounded-md border-2 border-[#b00020] bg-white p-4">
      <h2 className="mb-2 text-lg font-bold text-[#b00020]">
        {errors.length === 1 ? 'Hay 1 error en el formulario' : `Hay ${errors.length} errores en el formulario`}
      </h2>
      <ul className="list-disc pl-5">
        {errors.map((e, i) => (
          <li key={`${e.field}-${i}`}>
            {e.field ? <a href={`#${e.field}`} onClick={(ev) => goTo(ev, e.field)} className="underline">{e.message}</a> : e.message}
          </li>
        ))}
      </ul>
    </div>
  );
}