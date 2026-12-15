/** Logotipo ficticio en SVG en línea (la aplicación funciona sin internet). */
export default function Logo({ name }) {
  return (
    <svg role="img" aria-label={`Logotipo de ${name || 'la entidad'}`} width="72" height="72" viewBox="0 0 72 72" className="shrink-0">
      <circle cx="36" cy="36" r="34" fill="#1a1a1a" />
      <path d="M36 54 C14 38 20 20 31 20 C34 20 36 23 36 25 C36 23 38 20 41 20 C52 20 58 38 36 54 Z" fill="#d82c2c" />
    </svg>
  );
}