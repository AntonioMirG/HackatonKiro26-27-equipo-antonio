-- Esquema de la base local (data/app.db). Idempotente: se puede ejecutar en cada arranque.
-- Los importes se guardan en céntimos (entero) y las fechas en ISO 8601.

-- Ficha de la entidad: una sola fila (id = 1).
CREATE TABLE IF NOT EXISTS entity (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  nif TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL DEFAULT '',
  regime_49_2002 INTEGER NOT NULL DEFAULT 0 CHECK (regime_49_2002 IN (0, 1)),
  mission TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Donantes: solo los datos mínimos para el certificado (minimización RGPD).
CREATE TABLE IF NOT EXISTS donors (
  id INTEGER PRIMARY KEY,
  first_name TEXT,
  last_name TEXT,
  company_name TEXT,
  nif TEXT NOT NULL UNIQUE,
  nature TEXT NOT NULL CHECK (nature IN ('física', 'jurídica')),
  address TEXT NOT NULL,
  postal_code TEXT NOT NULL CHECK (length(postal_code) = 5 AND postal_code NOT GLOB '*[^0-9]*'),
  municipality TEXT NOT NULL,
  -- Reconocimiento de lectura de la política (no es el consentimiento: la base es la obligación legal).
  policy_ack INTEGER NOT NULL CHECK (policy_ack = 1),
  policy_ack_at TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (
    (nature = 'física' AND first_name IS NOT NULL AND last_name IS NOT NULL AND company_name IS NULL)
    OR (nature = 'jurídica' AND company_name IS NOT NULL AND first_name IS NULL AND last_name IS NULL)
  )
);

CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY,
  donor_id INTEGER NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  donated_on TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents BETWEEN 1 AND 100000000),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('transferencia', 'tarjeta', 'domiciliacion', 'efectivo', 'bizum')),
  -- Las donaciones públicas (pago simulado) nacen 'pending'; el certificado se emite al marcarlas 'paid'.
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid')),
  public_token TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS ix_donations_donor ON donations(donor_id);
CREATE INDEX IF NOT EXISTS ix_donations_date ON donations(donated_on);

-- Contador por ejercicio: solo crece, así un número consumido no se reutiliza.
CREATE TABLE IF NOT EXISTS certificate_counters (
  year INTEGER PRIMARY KEY,
  last_number INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('individual', 'annual')),
  year INTEGER NOT NULL,
  donation_id INTEGER REFERENCES donations(id) ON DELETE CASCADE,
  donor_id INTEGER REFERENCES donors(id) ON DELETE CASCADE,
  public_token TEXT UNIQUE,
  pdf_key TEXT,
  issued_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (
    (kind = 'individual' AND donation_id IS NOT NULL AND donor_id IS NULL)
    OR (kind = 'annual' AND donor_id IS NOT NULL AND donation_id IS NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_cert_individual ON certificates(donation_id) WHERE kind = 'individual';
CREATE UNIQUE INDEX IF NOT EXISTS ux_cert_annual ON certificates(donor_id, year) WHERE kind = 'annual';