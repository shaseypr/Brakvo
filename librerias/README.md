# Librerías Brakvo — estado real

**25 módulos implementados hoy** (los del editor, tanda-01). El registro
(`registro/catalogo.json`) tiene **1,506 entradas**, pero eso es el
catálogo/meta, no librerías listas: **1,489 de esas entradas están
pendientes** y 8 módulos reales del editor ni siquiera están en el
catálogo. Nada pendiente se presenta aquí como implementado.

## Archivos

| Archivo | Qué es |
|---|---|
| `LISTA-1506.md` / `LISTA-1506.json` | Lista priorizada: nombre ES/EN, categoría, para qué y estado real. Primeras 25 = tanda-01 implementada; resto pendiente, en tandas de 25. Son 1,514 filas únicas (25 + 1,489) porque 8 módulos del editor no están en el catálogo de 1,506. |
| `tanda-01/manifiesto.json` | Los 25 módulos del editor con funciones y ejemplo ES/EN. |
| `tanda-01/pruebas-referencia.mjs` | Prueba que el manifiesto = catálogo vivo del motor y que cada ejemplo corre en ES y EN. |
| `AUDITORIA-CLAIMS-1506.md` | Dónde se afirma «1,506 listas» (portada/docs/README y generadores) y qué corregir a **25**. |
| `generar-lista.mjs` | Regenera lista y manifiesto desde `registro/catalogo.json` + `docs/librerias.html`. |

## Cómo se verifica

```bash
node librerias/generar-lista.mjs
node librerias/tanda-01/pruebas-referencia.mjs   # 25/25 ES+EN
node pruebas-librerias.mjs                       # pruebas del motor
```

## Regla de estado

- `implementada-editor`: existe en `docs/brakvo-engine.js`
  (`BrakvoPlayground.modules`), se importa con `usar "x"` / `use "x"` en el
  editor y tiene prueba que corre. Hoy son exactamente 25.
- `pendiente`: está en el catálogo, pero no en el editor. El campo
  `estado: "listo"` de `catalogo.json` **no** basta para subirla: hace
  falta implementación + prueba de referencia en su tanda.
- Al completar una tanda: mover sus módulos a implementados solo con
  prueba corriendo, regenerar la lista y actualizar los claims (ver
  auditoría). No se tocó CLI ni engine en esta carpeta.
