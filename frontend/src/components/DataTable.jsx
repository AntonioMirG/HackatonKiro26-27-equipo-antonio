/**
 * Tabla accesible con caption y th scope. En pantallas estrechas se desplaza solo dentro de su
 * contenedor, que se puede enfocar y tiene nombre (req. 17.6 opción b).
 * @param {{caption: string, columns: {key: string, header: string, render?: (row: any) => any, align?: 'right'}[],
 *   rows: any[], rowKey: (row: any) => string | number}} props
 */
export default function DataTable({ caption, columns, rows, rowKey }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-2xl border border-[#e5e7eb] bg-white shadow-sm">
      <table className="w-full border-collapse text-left">
        <caption className="px-4 py-3 text-left text-lg font-bold">{caption}</caption>
        <thead className="bg-[#f3f4f6]">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-4 py-3 ${c.align === 'right' ? 'text-right' : ''}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-t border-[#e5e7eb] hover:bg-[#fafafa]">
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 align-top ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}