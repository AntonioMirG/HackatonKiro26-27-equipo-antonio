/**
 * Pinta el modelo de vista del certificado con el contenido del artículo 24 de la Ley 49/2002.
 * @param {{cert: object, demo?: boolean}} props `demo` añade el aviso de pago simulado.
 */
export default function CertificateView({ cert, demo }) {
  const { entity, donor } = cert;
  const annual = cert.kind === 'annual';
  return (
    <article className="certificate card">
      {demo && (
        <p className="notice font-bold" role="note">DEMO - pago simulado: este certificado no tiene validez fiscal.</p>
      )}
      <p><strong>Referencia del certificado:</strong> {cert.reference}</p>
      {annual && <p><strong>Ejercicio:</strong> {cert.year}</p>}
      <h2>Entidad beneficiaria</h2>
      <p>{entity.name}, NIF {entity.nif}, con domicilio en {entity.address}.</p>
      <h2>Persona donante</h2>
      <p>{donor.name}, NIF {donor.nif}, con domicilio fiscal en {donor.address}, {donor.postalCode} {donor.municipality}.</p>
      <h2>{annual ? `Donaciones del ejercicio ${cert.year}` : 'Donación'}</h2>
      <table className="w-full text-left">
        <caption className="sr-only">Donaciones certificadas</caption>
        <thead><tr><th scope="col" className="py-1">Fecha</th><th scope="col" className="py-1 text-right">Importe</th></tr></thead>
        <tbody>
          {cert.donations.map((d, i) => (
            <tr key={`-${i}`}><td className="py-1">{d.dateEs}</td><td className="py-1 text-right">{d.amountEs}</td></tr>
          ))}
        </tbody>
        {(annual || cert.donations.length > 1) && (
          <tfoot><tr><th scope="row" className="py-1">Total</th><td className="py-1 text-right font-bold">{cert.totalEs}</td></tr></tfoot>
        )}
      </table>
      <p className="mt-2"><strong>{annual ? 'Destino de las donaciones:' : 'Destino de la donación:'}</strong> {cert.purpose}</p>
      <div className="legal-block mt-4">
        <h2>Menciones legales</h2>
        <p>{cert.legal.beneficiary}</p>
        <p className="mt-2">{cert.legal.irrevocable}</p>
        <p className="mt-2">{cert.legal.article}</p>
      </div>
      <p className="mt-4"><strong>Fecha de emisión:</strong> {cert.issuedOnEs}</p>
      <div className="signature mt-4 border-t-2 border-black pt-1">Firma y sello de la entidad</div>
    </article>
  );
}