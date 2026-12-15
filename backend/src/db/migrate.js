import { readFileSync } from 'node:fs';

const schemaUrl = new URL('./schema.sql', import.meta.url);

/** Columnas añadidas después de la primera versión del esquema (bases creadas antes las necesitan). */
const LATER_COLUMNS = [
  ['status', "TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid'))"],
  ['public_token', 'TEXT'],
];

/**
 * Crea las tablas si no existen y añade las columnas nuevas, sin tocar los datos (req. 11.7).
 * @param {import('better-sqlite3').Database} db
 */
export function migrate(db) {
  db.exec(readFileSync(schemaUrl, 'utf8'));
  const have = new Set(db.prepare('PRAGMA table_info(donations)').all().map((c) => c.name));
  for (const [name, ddl] of LATER_COLUMNS) {
    if (!have.has(name)) db.exec(`ALTER TABLE donations ADD COLUMN ${name} ${ddl}`);
  }
  // Índice único tras asegurar la columna (SQLite no permite UNIQUE en ALTER ADD COLUMN).
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS ux_donations_token ON donations(public_token) WHERE public_token IS NOT NULL');
}