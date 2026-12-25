# Brakvo Cloud — venta y operación 100% automáticas

Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.

API en producción: `https://brakvo-cloud.shaseytheproducer.workers.dev`
Comprar: https://shaseypr.github.io/Brakvo/precios.html#comprar ·
Guía clientes/IA: [`../docs/cloud.md`](../docs/cloud.md) ·
Página pública: https://shaseypr.github.io/Brakvo/cloud.html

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
