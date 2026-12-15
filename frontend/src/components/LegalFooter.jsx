import { Link } from 'react-router-dom';

/** Pie con aviso legal y política de privacidad: aparece en todas las páginas (req. 14.1). */
export default function LegalFooter() {
  return (
    <footer className="mt-8 bg-[#1a1a1a] text-white print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4">
        <Link to="/aviso-legal" className="footer-link">Aviso legal</Link>
        <Link to="/privacidad" className="footer-link">Política de privacidad</Link>
        <p className="text-sm text-[#a9b2b1]">Prototipo de demostración con datos ficticios.</p>
      </div>
    </footer>
  );
}