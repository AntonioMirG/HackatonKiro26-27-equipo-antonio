/**
 * Campo de formulario accesible: etiqueta visible, "obligatorio" en texto, error asociado.
 * @param {{id: string, label: string, required?: boolean, error?: string, hint?: string,
 *   as?: 'input'|'select'|'textarea', children?: any}} props El resto de props va al control.
 */
export default function Field({ id, label, required, error, hint, as: Tag = 'input', children, ...rest }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
        {required && <span className="font-normal text-[#5a6362]"> (obligatorio)</span>}
      </label>
      {hint && <p id={hintId} className="mb-1 text-sm text-[#5a6362]">{hint}</p>}
      <Tag
        id={id}
        name={id}
        className="input"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        {...rest}
      >
        {children}
      </Tag>
      {error && <p id={errorId} className="mt-1 font-semibold text-[#b00020]">Error: {error}</p>}
    </div>
  );
}