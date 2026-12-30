# Tanda-03 — 25 librerías en Brakvo puro (prioridad 51–75)

Nuestras, con nuestro lenguaje: cada librería es un `.brakvo` de esta
carpeta (fuente única, funciones ES + alias EN, bloque `prueba` adentro).
`generar-embebido.mjs` embebe esa misma fuente en el CLI, el compilado y
el motor web — sin puentes a otros lenguajes. Se cargan solo al
importarlas (`usar "expresiones"` / `use "regex"`); nombres con guión se
usan con guión bajo en código (`rutas_web`).

Las 25: expresiones, xml, codificacion, compresion, cache, indices,
limpieza, series, consultas, urls, html, markdown, rutas-web,
estado-web, tablas, notificaciones, accesibilidad, seo,
almacenamiento, facturas, clientes, ventas, impuestos, nomina,
prestamos. 116 funciones ES/EN.

Verificar: `node librerias/tanda-03/pruebas.mjs` (web ES+EN),
`brakvo probar librerias/tanda-03/<nombre>.brakvo` (cada una) y
`go test -run TestLibreriasTanda3Paridad ./...` en `cli/` (paridad CLI).
