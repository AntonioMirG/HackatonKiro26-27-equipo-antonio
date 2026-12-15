/**
 * Muestra "Cargando…", el error con "Reintentar" o los hijos cuando hay datos.
 * @param {{loading: boolean, error: Error | null, onRetry: () => void, children: any}} props
 */
export default function LoadState({ loading, error, onRetry, children }) {
  if (loading) return <p role="status">Cargando…</p>;
  if (error) {
    return (
      <div role="alert" className="rounded-md border-2 border-[#b00020] p-4">
        <p className="mb-2 font-semibold">{error.message}</p>
        <button type="button" className="btn btn-primary" onClick={onRetry}>Reintentar</button>
      </div>
    );
  }
  return children;
}