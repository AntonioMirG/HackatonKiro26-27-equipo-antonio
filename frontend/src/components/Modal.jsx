import { useEffect, useRef } from 'react';

/**
 * Diálogo modal con <dialog> nativo: atrapa el foco, se cierra con Escape y devuelve el foco
 * al botón que lo abrió. El foco inicial va a "Cancelar" (acción segura).
 * @param {{title: string, children: any, confirmLabel: string, onConfirm: () => void, onCancel: () => void, busy?: boolean}} props
 */
export default function Modal({ title, children, confirmLabel, onConfirm, onCancel, busy }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.open && dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={(e) => { e.preventDefault(); onCancel(); }} className="modal">
      <h2 id="modal-title" className="mb-2 text-xl font-bold">{title}</h2>
      <div className="mb-4">{children}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-secondary" onClick={onCancel} autoFocus>Cancelar</button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}