/** Aviso visible de que los textos legales son un borrador orientativo (req. 14.2). */
export default function LegalNotice() {
  return (
    <p className="notice" role="note">
      <strong>Borrador orientativo generado con Kiro.</strong> Este texto no sustituye el asesoramiento jurídico.
      Los datos de la entidad son ficticios (demostración).
    </p>
  );
}