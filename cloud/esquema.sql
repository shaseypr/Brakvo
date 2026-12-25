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

-- Tienda Brakvo 85/15: catálogo en servidor (precio nunca viene del cliente),
-- órdenes con token solo como hash, ledger de ventas con reparto del NETO
-- tras comisión PayPal, y solicitudes de creadores pendientes de revisión.
CREATE TABLE IF NOT EXISTS tienda_productos (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  precio_centavos INTEGER NOT NULL,
  creador_nombre TEXT NOT NULL,
  creador_email TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1,
  creado TEXT NOT NULL
);
INSERT OR IGNORE INTO tienda_productos (id, nombre, descripcion, precio_centavos, creador_nombre, creador_email, activo, creado) VALUES
  ('pack-juegos-3d', 'Pack Plantillas Juegos 3D', 'Fortaleza, Carrera y Pelota 3D con código Brakvo editable, motor de juegos y guía corta en español.', 1500, 'Israel Requena Arzuaga (Brakvo oficial)', 'isrrrawebsymuchomas@gmail.com', 1, '2026-12-25T00:00:00.000Z'),
  ('pack-ejemplos-librerias', 'Pack Ejemplos y Librerías', 'Ejemplos listos de tienda/dinero, estadística, colores y mini-juego, más la guía para usar las 12 librerías.', 1000, 'Israel Requena Arzuaga (Brakvo oficial)', 'isrrrawebsymuchomas@gmail.com', 1, '2026-12-25T00:00:00.000Z'),
  ('todo-creador-brakvo', 'Todo Creador Brakvo', 'Ambos packs completos (Juegos 3D + Ejemplos y Librerías) más el manual PDF completo de Brakvo.', 2500, 'Israel Requena Arzuaga (Brakvo oficial)', 'isrrrawebsymuchomas@gmail.com', 1, '2026-12-25T00:00:00.000Z');
-- 2026-12-25: la Tienda cobra en la cuenta Business IRA Digital Services;
-- actualiza las filas oficiales ya sembradas en D1 (Cloud no se toca).
UPDATE tienda_productos SET creador_email = 'isrrrawebsymuchomas@gmail.com'
WHERE id IN ('pack-juegos-3d', 'pack-ejemplos-librerias', 'todo-creador-brakvo')
  AND creador_email = 'shaseytheproducer@gmail.com';
CREATE TABLE IF NOT EXISTS tienda_ordenes (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  producto_id TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  monto_centavos INTEGER NOT NULL,
  moneda TEXT NOT NULL DEFAULT 'USD',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  txn_id TEXT UNIQUE,
  pagador_email TEXT,
  descargas INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL,
  pagado_en TEXT
);
CREATE INDEX IF NOT EXISTS idx_tienda_ordenes_estado ON tienda_ordenes (estado, creado);
-- Ledger: una venta por orden. Reparto 85/15 sobre el neto (bruto - fee PayPal).
-- estado_pago_creador: pendiente | en_cola | pagando | pagado | fallido | revertido | revertido_tras_pago | propio
-- (propio = producto oficial de Brakvo, todo queda en casa).
CREATE TABLE IF NOT EXISTS tienda_ventas (
  id TEXT PRIMARY KEY,
  orden_id TEXT NOT NULL UNIQUE,
  producto_id TEXT NOT NULL,
  bruto_centavos INTEGER NOT NULL,
  fee_centavos INTEGER NOT NULL,
  fee_estimado INTEGER NOT NULL DEFAULT 0,
  neto_centavos INTEGER NOT NULL,
  creador_centavos INTEGER NOT NULL,
  brakvo_centavos INTEGER NOT NULL,
  creador_nombre TEXT NOT NULL DEFAULT '',
  creador_email TEXT NOT NULL DEFAULT '',
  estado_pago_creador TEXT NOT NULL DEFAULT 'pendiente',
  payout_id TEXT,
  creado TEXT NOT NULL,
  pagado_creador_en TEXT,
  nota TEXT NOT NULL DEFAULT ''
);
-- Payouts automáticos a creadores al llegar a $20 (PayPal Payouts).
-- id = sender_batch_id idempotente (único por creador + conjunto de ventas):
-- reintentar nunca crea un segundo pago. Sin credenciales/aprobación el
-- payout queda en_cola con alerta en admin, nunca marcado pagado.
-- estado: en_cola | reintentable | procesando | completado | fallido
CREATE TABLE IF NOT EXISTS tienda_payouts (
  id TEXT PRIMARY KEY,
  creador_email TEXT NOT NULL,
  creador_nombre TEXT NOT NULL DEFAULT '',
  monto_centavos INTEGER NOT NULL,
  ventas_ids TEXT NOT NULL DEFAULT '[]',
  estado TEXT NOT NULL DEFAULT 'en_cola',
  paypal_batch_id TEXT,
  intentos INTEGER NOT NULL DEFAULT 0,
  ultimo_error TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL,
  actualizado TEXT NOT NULL,
  completado_en TEXT
);
CREATE INDEX IF NOT EXISTS idx_tienda_payouts_estado ON tienda_payouts (estado, creado);
CREATE TABLE IF NOT EXISTS tienda_solicitudes (
  id TEXT PRIMARY KEY,
  producto_nombre TEXT NOT NULL,
  creador_nombre TEXT NOT NULL,
  email_paypal TEXT NOT NULL,
  precio_centavos INTEGER NOT NULL,
  descripcion TEXT NOT NULL,
  enlace TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  creado TEXT NOT NULL
);
