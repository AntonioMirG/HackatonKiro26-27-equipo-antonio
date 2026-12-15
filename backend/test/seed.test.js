import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { makeTestApp } from './helpers.js';
import { seedDatabase } from '../src/db/seed.js';
import { validate } from '../src/services/nif.js';
import { isValidIsoDate } from '../src/services/dates.js';

const TODAY = '2026-12-15';
const snapshot = (db) =>
  JSON.stringify(['entity', 'donors', 'donations', 'certificates'].map((t) => db.prepare(`SELECT * FROM ${t} ORDER BY 1`).all()));

describe('seed de datos ficticios', () => {
  it('crea entidad, donantes y donaciones dentro de los rangos esperados', () => {
    const { db } = makeTestApp();
    const r = seedDatabase(db, { today: TODAY });
    expect(r.entityCreated).toBe(true);
    expect(r.donors).toBeGreaterThanOrEqual(8);
    expect(r.donors).toBeLessThanOrEqual(15);
    expect(r.donations).toBeGreaterThanOrEqual(30);
    expect(r.donations).toBeLessThanOrEqual(100);
    expect(db.prepare('SELECT regime_49_2002 r FROM entity').get().r).toBe(1);
  });

  it('usa NIF válidos de los tres tipos, fechas no futuras e importes en rango', () => {
    const { db } = makeTestApp();
    seedDatabase(db, { today: TODAY });
    const types = new Set(db.prepare('SELECT nif FROM donors').all().map((d) => validate(d.nif)).map((v) => (v.valid ? v.type : 'INVALID')));
    expect([...types].sort()).toEqual(['CIF', 'DNI', 'NIE']);
    for (const d of db.prepare('SELECT donated_on, amount_cents FROM donations').all()) {
      expect(isValidIsoDate(d.donated_on) && d.donated_on <= TODAY).toBe(true);
      expect(d.amount_cents).toBeGreaterThanOrEqual(1);
    }
  });

  it('cubre tres ejercicios consecutivos y un donante con totales crecientes', () => {
    const { db } = makeTestApp();
    seedDatabase(db, { today: TODAY });
    const years = db.prepare("SELECT DISTINCT substr(donated_on,1,4) y FROM donations ORDER BY y").all().map((r) => r.y);
    expect(years).toEqual(['2024', '2025', '2026']);
    const ana = db.prepare("SELECT substr(donated_on,1,4) y, SUM(amount_cents) t FROM donations WHERE donor_id = (SELECT id FROM donors WHERE nif = '12345678Z') GROUP BY y ORDER BY y").all();
    expect(ana.map((r) => r.t)).toEqual([30000, 35000, 42000]);
    const multi = db.prepare('SELECT MAX(c) m FROM (SELECT COUNT(*) c FROM donations GROUP BY donor_id, substr(donated_on,1,4))').get().m;
    expect(multi).toBeGreaterThanOrEqual(2);
  });

  it('registra la política de cada donante', () => {
    const { db } = makeTestApp();
    seedDatabase(db, { today: TODAY, policyVersion: 'v-test' });
    const rows = db.prepare('SELECT policy_ack, policy_ack_at, policy_version FROM donors').all();
    for (const r of rows) {
      expect(r.policy_ack).toBe(1);
      expect(r.policy_version).toBe('v-test');
      expect(r.policy_ack_at.slice(0, 10) <= TODAY).toBe(true);
    }
  });

  it('es idempotente: una segunda ejecución no cambia nada', () => {
    const { db } = makeTestApp();
    seedDatabase(db, { today: TODAY });
    const before = snapshot(db);
    const again = seedDatabase(db, { today: TODAY });
    expect(again).toMatchObject({ entityCreated: false, donors: 0, donations: 0 });
    expect(snapshot(db)).toBe(before);
  });

  it('no deja registros parciales si falla', () => {
    const { db } = makeTestApp();
    db.exec('DROP TABLE donations');
    expect(() => seedDatabase(db, { today: TODAY })).toThrow();
    expect(db.prepare('SELECT COUNT(*) c FROM donors').get().c).toBe(0);
    expect(db.prepare("SELECT name FROM entity").get()).toBeUndefined();
  });

  it('declara que los datos son ficticios en las primeras 10 líneas y no imprime NIF completos', () => {
    const src = readFileSync(new URL('../src/db/seed.js', import.meta.url), 'utf8').split('\n').slice(0, 10).join('\n');
    expect(src).toMatch(/FICTICIOS/);
    const { db } = makeTestApp();
    const r = seedDatabase(db, { today: TODAY });
    expect(r.maskedNifs.every((n) => /^.{5}\*\*\*.$/.test(n))).toBe(true);
  });
});