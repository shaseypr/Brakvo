#!/usr/bin/env bash
# Despliegue repetible de Brakvo Cloud ($0): esquema D1 + Worker + chequeo.
# Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
set -euo pipefail
cd "$(dirname "$0")"

echo "== Generar contenido Tienda (packs desde archivos reales) =="
node generar-tienda.mjs

echo "== Tests locales =="
node test.mjs >/dev/null && node test-tienda.mjs >/dev/null && node test-stats.mjs >/dev/null && echo "tests OK (cloud + tienda/payouts + estadísticas)"

echo "== Esquema D1 (idempotente, no borra datos) =="
npx -y wrangler d1 execute brakvo-cloud --remote --file=esquema.sql

echo "== Desplegar Worker =="
npx -y wrangler deploy

echo "== Chequeo en vivo =="
curl -fsS https://brakvo-cloud.shaseytheproducer.workers.dev/salud
echo
echo "Brakvo Cloud desplegado y respondiendo."
