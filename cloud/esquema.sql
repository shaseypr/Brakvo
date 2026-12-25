-- Brakvo Cloud — esquema D1 (claves solo como hash SHA-256, metering atómico).
-- Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
-- Idempotente: se puede correr de nuevo sin perder datos.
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
-- Órdenes automáticas: token solo como hash; clave cifrada AES-GCM solo
-- hasta su única entrega (después clave_cifrada pasa a NULL).
CREATE TABLE IF NOT EXISTS ordenes (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  email TEXT NOT NULL,
  paquete TEXT NOT NULL,
  ejecuciones INTEGER NOT NULL,
  monto_centavos INTEGER NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'USD',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  txn_id TEXT UNIQUE,
  pagador_email TEXT,
  clave_hash TEXT,
  clave_cifrada TEXT,
  clave_entregada INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL,
  pagado_en TEXT,
  entregada_en TEXT
);
CREATE INDEX IF NOT EXISTS idx_ordenes_estado ON ordenes (estado, creado);
-- Registro de IPN recibidos: un txn_id solo paga una orden (idempotencia).
CREATE TABLE IF NOT EXISTS pagos (
  txn_id TEXT PRIMARY KEY,
  orden_id TEXT,
  estado_pago TEXT,
  monto_centavos INTEGER,
  moneda TEXT,
  resultado TEXT,
  recibido TEXT NOT NULL
);
