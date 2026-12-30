# Librerías Brakvo — estado real

**75 módulos implementados hoy**: 25 del editor (tanda-01) + 50 escritos
en Brakvo puro (tanda-02 prioridad 26–50 y tanda-03 prioridad 51–75). La meta anunciada
es **1,506**; el registro (`registro/catalogo.json`) tiene 1,514 entradas
porque la tanda-01 añadió los 8 módulos reales que faltaban en el
catálogo. **1,439 entradas están pendientes**: nada pendiente se presenta
aquí como implementado.

## Archivos

| Archivo | Qué es |
|---|---|
| `LISTA-1506.md` / `LISTA-1506.json` | Lista priorizada ES/EN con estado real. 1–25 tanda-01, 26–50 tanda-02, 51–75 tanda-03 implementadas; resto pendiente en tandas de 25. |
| `tanda-01/manifiesto.json` | Los 25 módulos del editor con funciones y ejemplo ES/EN. |
| `tanda-02/*.brakvo` | Las 25 librerías tanda-02 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-02/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-02/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda2_test.go`. |
| `tanda-03/*.brakvo` | Las 25 librerías tanda-03 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-03/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-03/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda3_test.go`. |
| `generar-lista.mjs` | Regenera lista desde catálogo + página + fuentes tanda-02/03. |

## Cómo se verifica

```bash
node librerias/tanda-02/generar-embebido.mjs   # tras editar un .brakvo
node librerias/generar-lista.mjs
node librerias/tanda-01/pruebas-referencia.mjs # 25/25 ES+EN
node librerias/tanda-02/pruebas.mjs            # 25/25 ES+EN web
node librerias/tanda-03/pruebas.mjs            # 25/25 ES+EN web
brakvo probar librerias/tanda-02/conjuntos.brakvo
node pruebas-librerias.mjs                     # catálogo 75 + motor
```

## Regla de estado

- Implementada = se importa con `usar "x"` / `use "x"` en web, CLI y
  compilado, ES y EN, con prueba que corre. Hoy son exactamente 75.
- `pendiente`: en el catálogo pero no en el lenguaje; `estado: "listo"`
  en `catalogo.json` no basta.
- Al completar una tanda: prueba corriendo, regenerar lista/embebido y
  actualizar el conteo real en portada/README/docs.
