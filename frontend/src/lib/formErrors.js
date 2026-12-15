const CODE_FIELD = { INVALID_NIF: 'nif', DUPLICATE_NIF: 'nif', POLICY_ACK_REQUIRED: 'policyAck', INVALID_DATE: 'date', INVALID_AMOUNT: 'amount', INVALID_PAYMENT_METHOD: 'paymentMethod' };

/**
 * Convierte un error de la API en la lista del resumen de errores.
 * @param {{code?: string, message: string, fields?: {field: string, message: string}[]}} err
 * @returns {{field: string, message: string}[]}
 */
export function apiErrorsToList(err) {
  if (err.fields?.length) return err.fields;
  return [{ field: CODE_FIELD[err.code] ?? '', message: err.message }];
}