// DATOS FICTICIOS. Todos los nombres, domicilios y NIF de este fichero son inventados.
// Los NIF tienen formato y control válidos pero no corresponden a ninguna persona real.

const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';

/** DNI ficticio a partir de un número de 8 cifras. */
export const dni = (n) => String(n).padStart(8, '0') + LETTERS[n % 23];

/** NIE ficticio: letra X/Y/Z y 7 cifras. */
export function nie(prefix, n) {
  const digits = String(n).padStart(7, '0');
  return prefix + digits + LETTERS[Number(`${'XYZ'.indexOf(prefix)}${digits}`) % 23];
}

/** CIF ficticio con dígito de control (letras N, P, Q, R, S, W llevarían letra; aquí se usan A, B y G). */
export function cif(letter, digits) {
  const d = digits.split('').map(Number);
  const odd = [d[0], d[2], d[4], d[6]].reduce((s, x) => s + Math.floor((x * 2) / 10) + ((x * 2) % 10), 0);
  return letter + digits + String((10 - ((d[1] + d[3] + d[5] + odd) % 10)) % 10);
}

export const ENTITY = {
  name: 'Asociación Horizonte Solidario', nif: cif('G', '1234567'),
  address: 'Calle Imaginaria 10, 28000 Madrid',
  purpose: 'Programas de apoyo escolar y alimentación para familias en situación vulnerable.',
  regime49: true,
  mission: 'Acompañamos a niños y niñas en su camino escolar con apoyo educativo y una comida al día.',
  contactEmail: 'contacto@horizonte-ejemplo.org', contactPhone: '+34 900 000 000',
};

const person = (key, firstName, lastName, nif, address, postalCode, municipality) =>
  ({ key, firstName, lastName, nif, address, postalCode, municipality, nature: 'física', companyName: null });
const company = (key, companyName, nif, address, postalCode, municipality) =>
  ({ key, companyName, nif, address, postalCode, municipality, nature: 'jurídica', firstName: null, lastName: null });

export const DONORS = [
  person('ana', 'Ana', 'Pérez Inventada', dni(12345678), 'Calle Falsa 123', '28001', 'Madrid'),
  person('luis', 'Luis', 'Álvarez Ficticio', dni(23456789), 'Avenida Imaginaria 8', '41001', 'Sevilla'),
  person('marta', 'Marta', 'Soler Imaginaria', dni(34567890), 'Plaza Supuesta 2', '46001', 'Valencia'),
  person('carlos', 'Carlos', 'Ruiz Supuesto', nie('X', 1234567), 'Calle Irreal 14', '08001', 'Barcelona'),
  person('elena', 'Elena', 'Gómez Falsa', nie('Y', 2345678), 'Paseo Inventado 3', '48001', 'Bilbao'),
  person('pablo', 'Pablo', 'Navarro Ejemplo', dni(45678901), 'Camino Ficticio 9', '50001', 'Zaragoza'),
  person('lucia', 'Lucía', 'Vidal Inexistente', dni(56789012), 'Ronda Soñada 21', '29001', 'Málaga'),
  company('taller', 'Taller Ejemplo S.L.', cif('B', '1234567'), 'Polígono Ficticio 5', '08002', 'Barcelona'),
  company('panaderia', 'Panadería Ficticia S.A.', cif('A', '2345678'), 'Calle del Pan Imaginario 4', '15001', 'A Coruña'),
  company('fundacion', 'Fundación Imaginaria', cif('G', '3456789'), 'Avenida de la Nada 1', '33001', 'Oviedo'),
];

const monthly = (yi, months, euros) => months.map((m) => [yi, m, 5, euros, 'domiciliacion']);

// [índice de ejercicio (0 = hace dos años), mes, día, euros, forma de pago]
export const PLANS = {
  ana: [[0, 2, 10, 300, 'transferencia'], [1, 2, 12, 350, 'transferencia'], [2, 2, 9, 420, 'transferencia']], // recurrente
  luis: [[1, 1, 15, 50, 'bizum'], [1, 5, 20, 75, 'tarjeta'], [1, 9, 10, 100, 'tarjeta'], [2, 3, 3, 60, 'bizum']],
  marta: [[0, 3, 8, 120, 'tarjeta'], [2, 4, 4, 80, 'bizum']], // sin donación en el ejercicio central: no recurrente
  carlos: [[0, 6, 1, 25, 'efectivo'], [1, 6, 1, 25, 'efectivo'], [2, 6, 1, 25, 'efectivo']],
  elena: [[1, 12, 20, 500, 'transferencia'], [2, 1, 5, 200, 'tarjeta']],
  pablo: [[0, 5, 5, 200, 'transferencia'], [1, 5, 6, 150, 'transferencia'], [2, 5, 7, 100, 'transferencia']], // decrece: no recurrente
  lucia: [...monthly(1, [1, 2, 3, 4, 5, 6], 15), ...monthly(2, [1, 2, 3, 4, 5, 6], 15)],
  taller: [[0, 10, 1, 1500, 'transferencia'], [1, 10, 1, 1800, 'transferencia'], [2, 10, 1, 2000, 'transferencia'], [2, 11, 15, 500, 'tarjeta']],
  panaderia: [[1, 3, 1, 300, 'transferencia'], [2, 3, 1, 300, 'transferencia']],
  fundacion: [[0, 12, 1, 5000, 'transferencia'], [2, 12, 1, 7500, 'transferencia']],
};