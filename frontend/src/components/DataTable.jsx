/**
 * Tabla accesible con caption y th scope. En pantallas estrechas se desplaza solo dentro de su
 * contenedor, que se puede enfocar y tiene nombre (req. 17.6 opción b).
 * @param {{caption: string, columns: {key: string, header: string, render?: (row: any) => any, align?: 'right'}[],
 *   rows: any[], rowKey: (row: any) => string | number}} props
 */
export default function DataTable({ caption, columns, rows, rowKey }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-md border border-[#1a1a1a]">
      <table className="w-full border-collapse text-left">
        <caption className="p-3 text-left font-bold">{caption}</caption>
        <thead className="bg-[#1a1a1a] text-white">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-3 py-2 ${c.align === 'right' ? 'text-right' : ''}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-t border-[#a9b2b1]">
              {columns.map((c) => (
                <td key={c.key} className={`px-3 py-2 align-top ${c.align === 'right' ? 'text-right' : ''}`}>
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