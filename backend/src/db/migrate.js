import { readFileSync } from 'node:fs';

const schemaUrl = new URL('./schema.sql', import.meta.url);

/**
 * Crea las tablas si no existen, sin tocar los datos ya guardados (req. 11.7).
 * @param {import('better-sqlite3').Database} db
 */
export function migrate(db) {
  db.exec(readFileSync(schemaUrl, 'utf8'));
}