import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { migrate } from './migrate.js';

/**
 * Abre la base SQLite con las claves foráneas activas y el esquema creado.
 * @param {string} dbPath Ruta del fichero o ':memory:' (pruebas).
 * @returns {import('better-sqlite3').Database}
 */
export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  migrate(db);
  return db;
}