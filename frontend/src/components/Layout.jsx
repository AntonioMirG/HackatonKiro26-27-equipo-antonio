import { NavLink, Outlet } from 'react-router-dom';
import { useFocusHeading } from '../hooks/useFocusHeading.js';
import { StatusProvider } from '../hooks/useStatus.jsx';
import LegalFooter from './LegalFooter.jsx';

const LINKS = [
  ['/', 'Inicio'], ['/donar', 'Donar'], ['/entidad', 'Entidad'],
  ['/donantes', 'Donantes'], ['/donaciones', 'Donaciones'], ['/panel', 'Panel'],
];

/** Estructura común de todas las páginas: salto, cabecera, navegación, contenido y pie legal. */
export default function Layout() {
  useFocusHeading();
  return (
    <StatusProvider>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <header className="bg-[#1a1a1a] text-white print:hidden">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg font-bold">Donaciones con certificado fiscal</p>
          <nav aria-label="Principal">
            <ul className="flex flex-wrap gap-1">
              {LINKS.map(([to, label]) => (
                <li key={to}>
                  <NavLink to={to} end={to === '/'} className="nav-link">{label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 py-6">
        <Outlet />
      </main>
      <LegalFooter />
    </StatusProvider>
  );
}