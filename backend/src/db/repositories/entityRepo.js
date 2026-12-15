/**
 * Repositorio de la ficha de la entidad (fila única, id = 1).
 * @param {import('better-sqlite3').Database} db
 */
export function entityRepo(db) {
  const selectOne = db.prepare('SELECT * FROM entity WHERE id = 1');
  const upsert = db.prepare(`
    INSERT INTO entity (id, name, nif, address, purpose, regime_49_2002, mission, contact_email, contact_phone, updated_at)
    VALUES (1, @name, @nif, @address, @purpose, @regime, @mission, @email, @phone, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ON CONFLICT(id) DO UPDATE SET name = @name, nif = @nif, address = @address, purpose = @purpose,
      regime_49_2002 = @regime, mission = @mission, contact_email = @email, contact_phone = @phone,
      updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `);

  const toModel = (r) => ({
    name: r?.name ?? '', nif: r?.nif ?? '', address: r?.address ?? '', purpose: r?.purpose ?? '',
    regime49: r ? r.regime_49_2002 === 1 : false,
    mission: r?.mission ?? '', contactEmail: r?.contact_email ?? '', contactPhone: r?.contact_phone ?? '',
    updatedAt: r?.updated_at ?? null,
  });

  return {
    /** Devuelve la ficha, o una ficha vacía si aún no se ha guardado. */
    get: () => toModel(selectOne.get()),
    /** Guarda la ficha completa y la devuelve. */
    save(e) {
      upsert.run({
        name: e.name, nif: e.nif, address: e.address, purpose: e.purpose, regime: e.regime49 ? 1 : 0,
        mission: e.mission, email: e.contactEmail, phone: e.contactPhone,
      });
      return toModel(selectOne.get());
    },
  };
}