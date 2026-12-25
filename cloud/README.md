# Brakvo Cloud — venta y operación 100% automáticas

Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.

API en producción: `https://brakvo-cloud.shaseytheproducer.workers.dev`
Comprar: https://brakvo.pages.dev/precios.html#comprar ·
Guía para clientes: [`../docs/cloud.md`](../docs/cloud.md) ·
Página pública: https://brakvo.pages.dev/cloud.html

## Cómo corre solo el negocio

1. Cliente pone email y paquete en Precios → `POST /ordenes` crea orden
   pendiente (token solo como hash) y devuelve URL de pago PayPal.
2. Paga en PayPal. PayPal avisa a `POST /paypal/ipn` (notify_url por
   transacción: **no hay que activar nada en la cuenta PayPal**).
3. El Worker verifica el IPN con postback oficial a PayPal y exige:
   receptor exacto, monto exacto del paquete, USD, `Completed` y
   `txn_id` único. Un pago = una clave; reintentos no duplican.
4. La clave `brk_live_...` se guarda cifrada AES-GCM y la página
   `gracias.html` la entrega **una sola vez**; luego se borra el cifrado
   y en D1 solo queda el hash SHA-256.
5. Reembolso/reversión verificados desactivan la clave solos. Cron
   horario expira órdenes pendientes >7 días y poda contadores.
6. WhatsApp 787 914 8153 queda solo para soporte. Pro/Empresa siguen
   por solicitud (suscripción automática requiere otra cuenta/producto
   PayPal; no se promete lo que no está montado).

El dinero nunca pasa por este Worker: PayPal lo deposita directo en la
cuenta receptora (`PAYPAL_RECEPTOR` en `wrangler.toml`, variable pública).

## Arquitectura ($0)

- **Cloudflare Worker** (`worker.mjs`): `/salud`, `/ejecutar`, `/ordenes`,
  `/ordenes/:id`, `/paypal/ipn`, `/admin/claves`, `/admin/recargar`,
  `/admin/stats`, `/admin/ordenes`, cron de limpieza.
- **Engine compartido** (`../docs/brakvo-engine.js`): intérprete sandbox
  del playground. Sin archivos, red, shell, entorno ni eval.
- **D1** (`esquema.sql`): claves como hash, metering atómico, órdenes,
  registro de pagos IPN (idempotencia), demo y ritmo.
- Secreto admin en el entorno del Worker (`BRAKVO_ADMIN_SECRETO`), nunca
  en el repo. De él se deriva también la llave que cifra la clave de
  orden hasta su entrega: si se rota el secreto, las claves de órdenes
  pagadas aún no entregadas no se podrán descifrar (entregar antes).

## Desplegar / operar

```bash
bash cloud/desplegar.sh          # tests + esquema + deploy + chequeo /salud
node cloud/test.mjs              # 18 grupos: órdenes, IPN, idempotencia, metering

# Mirar el negocio (secreto admin, nunca en el repo):
curl https://brakvo-cloud.shaseytheproducer.workers.dev/admin/stats \
  -H 'X-Brakvo-Admin: TU_SECRETO'
curl https://brakvo-cloud.shaseytheproducer.workers.dev/admin/ordenes \
  -H 'X-Brakvo-Admin: TU_SECRETO'

# Backup/export D1 a archivo local:
cd cloud && npx wrangler d1 export brakvo-cloud --remote --output=backup-brakvo-cloud.sql

# Logs en vivo sin secretos (eventos orden_creada/pagada/clave_entregada...):
cd cloud && npx wrangler tail
```

Monitor $0 incluido: `GET /salud` público para cualquier chequeo externo
gratis + cron horario interno de limpieza. Alertas por email/WhatsApp
requerirían un servicio extra; no se inventó ninguna cuenta nueva.

## Soporte manual (cuando haga falta)

Emitir clave de cortesía o recargar tras resolver un caso por WhatsApp:

```bash
curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/admin/claves \
  -H 'content-type: application/json' -H 'X-Brakvo-Admin: TU_SECRETO' \
  -d '{"ejecuciones":10000,"etiqueta":"soporte - orden ord_..."}'
curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/admin/recargar \
  -H 'content-type: application/json' -H 'X-Brakvo-Admin: TU_SECRETO' \
  -d '{"clave":"brk_live_...","ejecuciones":10000}'
```

## Límites honestos

- Plan gratis Cloudflare: ~100,000 peticiones/día; si el volumen crece,
  toca plan pago o subir precios.
- Engine Cloud = subconjunto playground (sin baterías archivos/http/bd/ui).
- La clave se entrega una vez en la página de confirmación; si el cliente
  la pierde, se resuelve por soporte con orden + recibo (clave nueva manual).
- Cobro automático probado con IPN simulado verificado en tests; la
  primera venta real es la prueba final de que PayPal acepta el flujo
  `_xclick` + IPN en esta cuenta. Si PayPal rechazara pagos web en la
  cuenta, el paso sería convertirla a cuenta Business (gratis) en PayPal.

## Tienda Brakvo 85/15 y pago a creadores

Página: https://brakvo.pages.dev/tienda.html · Código: `tienda.mjs`
(packs generados por `generar-tienda.mjs` desde archivos reales del repo;
la entrega ZIP solo sale con orden pagada + token, nunca pública).

- Catálogo en servidor (`tienda_productos`): Pack Plantillas Juegos 3D
  $15, Pack Ejemplos y Librerías $10, Todo Creador Brakvo $25. El precio
  nunca viene del cliente. Mismo flujo `_xclick` + IPN verificado que
  Cloud; el IPN distingue Cloud (`custom ord_...`) de Tienda (`tie_...`).
  Receptores separados: Cloud cobra en `PAYPAL_RECEPTOR`
  (shaseytheproducer@gmail.com) y la Tienda en `PAYPAL_RECEPTOR_TIENDA`
  (isrrrawebsymuchomas@gmail.com, cuenta Business IRA Digital Services,
  confirmado por Israel 2026-12-25). El IPN de tienda rechaza el
  receptor viejo de Cloud.
- Reparto **85% creador / 15% Brakvo del neto** tras comisión PayPal
  (`mc_fee` real del IPN; si no viene, estimación 3.49% + $0.49 marcada
  estimada). Ejemplo $10: fee $0.84, neto $9.16, creador $7.79, Brakvo
  $1.37. Ledger en `tienda_ventas`, solicitudes en `tienda_solicitudes`.
- **Cobro sin mínimo, a solicitud del creador**: no hay que llegar a
  ninguna cantidad. El creador pide su pago cuando quiera, por la
  cantidad que desee hasta su balance acumulado disponible, en el
  formulario «Pedir mi pago» (`POST /tienda/solicitudes-pago`
  `{ "email_paypal": "...", "codigo_privado": "...", "cantidad": 5.00, "nota": "opcional" }`).
  La solicitud pendiente **reserva** ese dinero (inserción atómica
  condicionada al balance: el mismo dinero no se puede pedir dos veces),
  pagada lo consume y rechazada lo libera. Balance disponible =
  85% de ventas no revertidas (reembolso tras pago resta como deuda)
  menos payouts en curso/completados y solicitudes
  pendientes/pagando/pagadas. Pagos parciales cuadran en
  `tienda_pagos_solicitudes` sin marcar ventas pagadas en bloque.
- **Código privado de creador**: al enviar su producto crea un código
  (mínimo 6 caracteres) que se guarda solo como hash PBKDF2-SHA256 con
  sal aleatoria en `tienda_creadores`, nunca en claro. Pedir pago exige
  email + código antes de calcular o mostrar balance; código malo o email
  sin código devuelve error genérico sin balance y suma al límite de 10
  fallos/hora por IP+email. Cambiar código:
  `POST /tienda/creadores/cambiar-codigo`. Olvido: reseteo por WhatsApp
  verificando identidad; admin `POST /admin/tienda/creadores/resetear-codigo`
  devuelve un código temporal una sola vez (invalida el anterior y solo
  sirve para cambiarlo). Admin nunca ve códigos ni hashes
  (`GET /admin/tienda/creadores` solo lista email/estado).
- **Hoy el pago es manual**: PayPal no aprobó Payouts en este momento
  para IRA Digital Services («We weren't able to approve your
  application at this time», verificado 2026-12-25). Israel paga desde
  esa cuenta Business al email PayPal del creador dentro de 3 días
  laborables y marca `POST /admin/tienda/solicitudes-pago/estado`
  `{ "id": "pag_...", "estado": "pagada" }` (o `"rechazada"` para
  liberar la reserva). Lista en `GET /admin/tienda/solicitudes-pago`.
  WhatsApp 787 914 8153 queda solo como ayuda.
- **Cuando Payouts se apruebe**: el cron horario (`procesarPayouts`)
  procesará las solicitudes pendientes por la cantidad exacta pedida,
  con `sender_batch_id` idempotente por solicitud; reintentar nunca
  paga doble y nada se marca pagado sin envío real. Sin
  credenciales/aprobación, las solicitudes quedan pendientes para pago
  manual con alerta en `GET /admin/tienda/payouts`.
- Admin: `GET /admin/tienda/ventas`, `GET /admin/tienda/solicitudes`,
  `GET /admin/tienda/solicitudes-pago`,
  `POST /admin/tienda/solicitudes-pago/estado`,
  `GET /admin/tienda/payouts`,
  `POST /admin/tienda/payouts/procesar` (corre el cron ahora mismo),
  `POST /admin/tienda/pagar-creador` (atajo legacy: pagar todo el
  balance no pagado; se detiene si ya hubo pagos parciales por
  solicitud), `POST /admin/tienda/solicitud-estado`.

### Activar Payouts automático (cuando PayPal lo apruebe)

La cuenta receptora de la tienda ya es **Business: IRA Digital
Services** (isrrrawebsymuchomas@gmail.com). PayPal no aprobó Payouts
en este momento (2026-12-25); toca apelar/reintentar la solicitud.
Cuando se apruebe:

1. Confirmar en el perfil Business IRA Digital Services que Payouts
   quedó habilitado.
2. En **developer.paypal.com** → Apps & Credentials → crear una app
   **Live** para la Tienda Brakvo y copiar su **Client ID** y **Secret**.
3. Solicitar/activar **Payouts** en esa cuenta/app (PayPal lo aprueba
   caso por caso; puede pedir datos del negocio). Sin esta aprobación
   la API responde sin permiso y los pagos quedan en cola con alerta.
4. Entregar Client ID y Secret **por vía segura** (nunca por chat ni en
   el repo): se guardan como secrets del Worker con
   `npx wrangler secret put PAYPAL_CLIENT_ID` y
   `npx wrangler secret put PAYPAL_SECRET` desde `cloud/`, con
   `PAYPAL_ENV = "live"` en `wrangler.toml` (usa `"sandbox"` para probar
   con credenciales sandbox primero).
5. Verificar con `GET /admin/tienda/payouts`: debe decir
   `credenciales_configuradas: true` y sin alerta. Desde ahí, cada
   solicitud «Pedir mi pago» pendiente se procesa sola en el cron
   horario por la cantidad exacta que pidió el creador, sin mínimo.

Tests: `node cloud/test.mjs` (Cloud 21 grupos) y
`node cloud/test-tienda.mjs` (Tienda + solicitudes de pago sin mínimo +
Payouts con mock PayPal: pedir sin balance rechazado, parcial reserva,
doble pedido del mismo dinero rechazado, marcar pagada consume,
rechazar libera, reembolso ajusta la reserva).
