/**
 * Error de aplicación con código estable, estado HTTP y mensaje en español.
 * El manejador de errores lo serializa como { error: { code, message, fields? } }.
 */
export class AppError extends Error {
  /**
   * @param {string} code Código en mayúsculas y guiones bajos (máx. 50).
   * @param {number} status Código HTTP.
   * @param {string} message Mensaje comprensible en español.
   * @param {{field: string, message: string}[]} [fields] Errores por campo.
   */
  constructor(code, status, message, fields) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}