import { Link } from 'react-router-dom';

/** Página 404 con el pie legal (lo aporta el Layout). */
export default function NotFoundPage() {
  return (
    <>
      <h1>Página no encontrada</h1>
      <p className="mb-4">La dirección no existe o ha cambiado.</p>
      <Link to="/" className="btn btn-primary">Ir al inicio</Link>
    </>
  );
}