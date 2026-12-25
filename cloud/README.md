# Brakvo Cloud

Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.

API en producción: `https://brakvo-cloud.shaseytheproducer.workers.dev`
Guía para clientes/IA: [`../docs/cloud.md`](../docs/cloud.md) ·
Página pública: https://shaseypr.github.io/Brakvo/cloud.html

## Arquitectura ($0)

- **Cloudflare Worker** (`worker.mjs`): endpoints `/salud`, `/ejecutar`,
  `/admin/claves`, `/admin/recargar`.
- **Engine compartido** (`../docs/brakvo-engine.js`): el mismo intérprete
  sandbox del playground. Sin archivos, red, shell, entorno ni eval.
- **D1** (`esquema.sql`): claves solo como hash SHA-256, descuento atómico
  de ejecuciones, contador demo y límite de ritmo.
- Secreto admin en el entorno del Worker (`BRAKVO_ADMIN_SECRETO`), nunca en el repo.

## Desplegar

```bash
cd cloud
npx wrangler d1 execute brakvo-cloud --remote --file=esquema.sql   # una vez
npx wrangler secret put BRAKVO_ADMIN_SECRETO                       # una vez
npx wrangler deploy
```

## Tests

```bash
node cloud/test.mjs   # desde la raíz del repo
```

## Emitir una clave tras un pago

```bash
curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/admin/claves \
  -H 'content-type: application/json' \
  -H 'X-Brakvo-Admin: TU_SECRETO' \
  -d '{"ejecuciones":10000,"etiqueta":"cliente - paquete $10"}'
```

La clave `brk_live_...` se muestra una sola vez: se la envías al cliente por
WhatsApp. Recargas con `/admin/recargar` (ver `docs/cloud.md`).

## Límites honestos

- Plan gratis de Cloudflare: ~100,000 peticiones/día al Worker y cuotas D1
  generosas; si el volumen crece, toca plan pago o subir precios.
- El engine Cloud es el subconjunto del playground (sin baterías
  archivos/http/bd/ui: eso es del CLI con capacidades explícitas).
- La demo es por IP (20/día) con tope global 2,000/día; IPs rotativas
  pueden saltarse el límite por IP, pero no el global.
