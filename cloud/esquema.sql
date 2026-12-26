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
-- Payouts de PayPal para solicitudes de pago de creadores. NO hay mínimo:
-- el creador pide la cantidad que desee hasta su balance disponible.
-- id = sender_batch_id idempotente por solicitud: reintentar nunca crea un
-- segundo pago. Sin credenciales/aprobación, la solicitud queda pendiente
-- para pago manual; nunca se marca pagada sin envío real.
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

-- Solicitudes de pago del creador: pide cuando quiera la cantidad que
-- desee hasta su balance acumulado disponible, sin mínimo. Una solicitud
-- pendiente/pagando RESERVA ese dinero; pagada lo consume; rechazada lo
-- libera. Así los pagos parciales cuadran sin tocar el 85% de cada venta.
-- estado: pendiente | pagando | pagada | rechazada | ajustada_reembolso |
--         cancelada_manual
CREATE TABLE IF NOT EXISTS tienda_pagos_solicitudes (
  id TEXT PRIMARY KEY,
  email_paypal TEXT NOT NULL,
  monto_centavos INTEGER NOT NULL,
  nota TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  payout_id TEXT,
  origen TEXT NOT NULL DEFAULT 'creador',
  nota_admin TEXT NOT NULL DEFAULT '',
  creado TEXT NOT NULL,
  actualizado TEXT NOT NULL,
  pagado_en TEXT
);
CREATE INDEX IF NOT EXISTS idx_tienda_pagos_solicitudes_email
  ON tienda_pagos_solicitudes (email_paypal, estado, creado);
-- Migración única de pagos manuales anteriores a esta política: ventas ya
-- marcadas pagadas sin payout se registran como obligación pagada para que
-- su dinero no vuelva a aparecer como balance disponible. El corte de fecha
-- evita duplicar pagos manuales nuevos, que ya crean su propia fila.
INSERT OR IGNORE INTO tienda_pagos_solicitudes
  (id, email_paypal, monto_centavos, nota, estado, origen, nota_admin, creado, actualizado, pagado_en)
SELECT
  'pag_legado_' || substr(hex(lower(creador_email)), 1, 24),
  lower(creador_email), SUM(creador_centavos), '', 'pagada', 'migracion',
  'Pago manual anterior a las solicitudes parciales',
  MIN(COALESCE(pagado_creador_en, creado)), MIN(COALESCE(pagado_creador_en, creado)),
  MIN(COALESCE(pagado_creador_en, creado))
FROM tienda_ventas
WHERE estado_pago_creador = 'pagado'
  AND (payout_id IS NULL OR payout_id IN
       (SELECT id FROM tienda_payouts WHERE estado = 'cancelado_manual'))
  AND COALESCE(pagado_creador_en, creado) < '2026-12-25T18:25:00.000Z'
GROUP BY lower(creador_email);

-- Código privado de creador: protege balance y solicitudes de pago.
-- Solo hash PBKDF2-SHA256 con sal aleatoria por creador; nunca texto plano.
-- debe_cambiar=1 marca un código temporal de reseteo admin: solo sirve
-- para cambiarlo por uno nuevo, no para pedir pago.
CREATE TABLE IF NOT EXISTS tienda_creadores (
  email_paypal TEXT PRIMARY KEY,
  codigo_hash TEXT NOT NULL,
  sal TEXT NOT NULL,
  iteraciones INTEGER NOT NULL DEFAULT 100000,
  debe_cambiar INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL,
  actualizado TEXT NOT NULL
);

-- Estadísticas transparentes: SOLO contadores agregados por
-- día/evento/página/origen (utm_source/ref). Sin IP, sin fingerprint,
-- sin ubicación, sin código de usuarios, sin datos personales.
CREATE TABLE IF NOT EXISTS stats_contadores (
  dia TEXT NOT NULL,
  evento TEXT NOT NULL,
  pagina TEXT NOT NULL,
  origen TEXT NOT NULL DEFAULT 'directo',
  conteo INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, evento, pagina, origen)
);

-- Visitas ÚNICAS por día: la misma persona/navegador cuenta 1 vez cada
-- 24 horas (día UTC), aunque entre muchas veces y a varias páginas; al
-- día siguiente vuelve a contar. Solo se guarda el hash SHA-256 del ID
-- anónimo del navegador + fecha: nunca el ID, IP, fingerprint ni datos
-- personales. Una fila por persona/día/página/origen; el total diario es
-- COUNT(DISTINCT huella) de ese día.
CREATE TABLE IF NOT EXISTS stats_unicos (
  dia TEXT NOT NULL,
  huella TEXT NOT NULL,
  pagina TEXT NOT NULL,
  origen TEXT NOT NULL DEFAULT 'directo',
  PRIMARY KEY (dia, huella, pagina, origen)
);
