/** Error de la API con el formato común { error: { code, message, fields? } }. */
export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const TIMEOUT_MS = 10_000;

/**
 * Llama a la API (JSON) con un tiempo máximo de 10 s.
 * @param {string} path Ruta bajo /api, por ejemplo "/donors".
 * @param {{method?: string, body?: object}} [opts]
 * @returns {Promise<any>} Cuerpo JSON, o null si la respuesta es 204.
 * @throws {ApiError} Con code NETWORK si el servidor no responde.
 */
export async function api(path, { method = 'GET', body } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    if (res.status === 204) return null;
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiError(res.status, json?.error?.code ?? 'ERROR', json?.error?.message ?? 'No se pudo completar la operación.', json?.error?.fields);
    }
    return json;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const message = err.name === 'AbortError'
      ? 'El servidor no responde. Inténtalo de nuevo en unos segundos.'
      : 'No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.';
    throw new ApiError(0, 'NETWORK', message);
  } finally {
    clearTimeout(timer);
  }
}