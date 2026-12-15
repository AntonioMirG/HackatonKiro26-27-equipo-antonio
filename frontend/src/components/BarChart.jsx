/**
 * Gráfico de barras accesible: es una tabla (con caption) donde cada fila lleva su valor en texto
 * y una barra decorativa. No depende del color y se adapta a 320 px.
 * @param {{title: string, items: {label: string, cents: number}[], format: (c: number) => string}} props
 */
export default function BarChart({ title, items, format }) {
  const max = Math.max(1, ...items.map((i) => i.cents));
  return (
    <div className="card mb-4">
      <table className="w-full text-left">
        <caption className="mb-2 text-left text-lg font-bold">{title}</caption>
        <thead>
          <tr><th scope="col" className="py-1 pr-2">Concepto</th><th scope="col" className="py-1 pr-2 text-right">Importe</th><th scope="col" className="sr-only">Barra</th></tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.label} className="border-t border-[#e5e7eb]">
              <th scope="row" className="py-1 pr-2 font-normal">{i.label}</th>
              <td className="py-1 pr-2 text-right whitespace-nowrap">{format(i.cents)}</td>
              <td className="w-1/3 py-1" aria-hidden="true">
                <div className="h-3 rounded-full bg-[#c62828]" style={{ width: `${Math.max(2, (i.cents / max) * 100)}%`, opacity: i.cents ? 1 : 0.15 }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}