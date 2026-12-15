import { Link, NavLink, Outlet } from 'react-router-dom';
import { useFocusHeading } from '../hooks/useFocusHeading.js';
import { StatusProvider } from '../hooks/useStatus.jsx';
import LegalFooter from './LegalFooter.jsx';

const LINKS = [
  ['/', 'Inicio'], ['/donar', 'Donar'], ['/entidad', 'Entidad'],
  ['/donantes', 'Donantes'], ['/donaciones', 'Donaciones'], ['/panel', 'Panel'], ['/simulador', 'Simulador'],
];

/** Estructura común de todas las páginas: salto, cabecera, navegación, contenido y pie legal. */
export default function Layout() {
  useFocusHeading();
  return (
    <StatusProvider>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <header className="app-header print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-2 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="brand">
            {/* Marca decorativa: el texto del enlace ya da el nombre. */}
            <svg aria-hidden="true" width="32" height="32" viewBox="0 0 72 72">
              <rect width="72" height="72" rx="18" fill="#c62828" />
              <path d="M36 54 C14 38 20 20 31 20 C34 20 36 23 36 25 C36 23 38 20 41 20 C52 20 58 38 36 54 Z" fill="#fff" />
            </svg>
            <span>Donaciones <span className="font-normal text-[#4b5563]">· certificado fiscal</span></span>
          </Link>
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
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 md:py-10">
        <Outlet />
      </main>
      <LegalFooter />
    </StatusProvider>
  );
}
