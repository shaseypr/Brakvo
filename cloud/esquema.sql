-- Brakvo Cloud — esquema D1 (claves solo como hash SHA-256, metering atómico).
-- Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
CREATE TABLE IF NOT EXISTS claves (
  hash TEXT PRIMARY KEY,
  restantes INTEGER NOT NULL,
  etiqueta TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL,
  ultimo_uso TEXT
);
CREATE TABLE IF NOT EXISTS demo (
  llave TEXT PRIMARY KEY,
  usadas INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS ritmo (
  llave TEXT PRIMARY KEY,
  conteo INTEGER NOT NULL DEFAULT 0
);
