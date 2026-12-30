# Tanda-02 — 25 librerías en Brakvo puro (prioridad 26–50)

Nuestras, con nuestro lenguaje: cada librería es un `.brakvo` de esta
carpeta (fuente única, funciones ES + alias EN, bloque `prueba` adentro).
`generar-embebido.mjs` embebe esa misma fuente en el CLI, el compilado y
el motor web — sin puentes a otros lenguajes. Se cargan solo al
importarlas (`usar "conjuntos"` / `use "sets"`); nombres con guión se
usan con guión bajo en código (`graficas_matematicas`).

Verificar: `node librerias/tanda-02/pruebas.mjs` (web ES+EN),
`brakvo probar librerias/tanda-02/<nombre>.brakvo` (cada una) y
`go test -run TestLibreriasTanda2Paridad ./...` en `cli/` (paridad CLI).
