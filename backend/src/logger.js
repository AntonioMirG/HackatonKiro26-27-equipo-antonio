/**
 * Registro de peticiones mínimo: solo método, ruta con plantilla y estado.
 * No escribe parámetros, cuerpo, IP, NIF, nombres, URL prefirmadas ni credenciales (req. 13.7).
 * @param {(line: string) => void} [write] Destino del registro.
 */
export function requestLogger(write = console.log) {
  return (req, res, next) => {
    res.on('finish', () => {
      // route.path es la plantilla (/donors/:id), no el valor real de la URL.
      const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : '(sin ruta)';
      write(`${req.method} ${route} ${res.statusCode}`);
    });
    next();
  };
}

/**
 * Registra un error interno sin mensaje ni traza (podrían contener datos personales).
 * @param {unknown} err
 * @param {(line: string) => void} [write]
 */
export function logInternalError(err, write = console.error) {
  write(`ERROR interno: ${err?.name ?? 'Error'}`);
}