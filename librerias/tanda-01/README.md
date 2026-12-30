# Tanda-01 — los 25 módulos reales del editor

Única tanda implementada hoy. `manifiesto.json` trae los 25 en orden del
editor (nombre ES/EN, categoría si está en el catálogo, para qué,
funciones y ejemplo ES/EN); `pruebas-referencia.mjs` verifica que el
manifiesto coincide con el catálogo vivo del motor
(`docs/brakvo-engine.js`) y que cada ejemplo corre en español e inglés.

```bash
node librerias/tanda-01/pruebas-referencia.mjs
```

17 de los 25 también están en `registro/catalogo.json`; 8 no
(`creacion`, `assets`, `juegos3d`, `apps`, `nube`, `comunidad`,
`patrones`, `datos`) — hueco del registro a corregir ahí, no aquí.
Ojo: en el catálogo `hash` aparece con nombre EN `hashes`; en el editor
es `hash`/`hash`.
