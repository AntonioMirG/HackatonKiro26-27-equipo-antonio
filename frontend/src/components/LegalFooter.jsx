import { Link } from 'react-router-dom';

/** Pie con aviso legal y política de privacidad: aparece en todas las páginas (req. 14.1). */
export default function LegalFooter() {
  return (
    <footer className="app-footer print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-[#4b5563]">Prototipo de demostración con datos ficticios.</p>
        <div className="flex flex-wrap gap-x-6">
          <Link to="/aviso-legal" className="footer-link">Aviso legal</Link>
          <Link to="/privacidad" className="footer-link">Política de privacidad</Link>
        </div>
      </div>
    </footer>
  );
}
