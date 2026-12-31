# Librerías Brakvo — estado real

**1,509 módulos implementados hoy**: 25 del editor (tanda-01) + 1,483 escritos
en Brakvo puro (tanda-02 26–50, tanda-03 51–75, tanda-04 76–175, tanda-05 176–275, tanda-06 276–375, tanda-07 376–475, tanda-08 476–575, tanda-09 576–675, tanda-10 676–775, tanda-11 776–875, tanda-12 876–975, tanda-13 976–1075, tanda-14 1076–1175, tanda-15 1176–1275, tanda-16 1276–1375, tanda-17 1376–1475, tanda-18 1476–1506, tanda-19 1507–1508 racional/graficas-svg). La meta anunciada
es **1,506 y está alcanzada exacta**; el registro (`registro/catalogo.json`)
tiene 1,516 entradas: **8 extras están pendientes** (prioridad 1507–1514),
fuera del claim. Nada pendiente se presenta aquí como implementado.

## Archivos

| Archivo | Qué es |
|---|---|
| `LISTA-1506.md` / `LISTA-1506.json` | Lista priorizada ES/EN con estado real. 1–25 tanda-01, 26–50 tanda-02, 51–75 tanda-03 y 76–175 tanda-04 y 176–275 tanda-05 y 276–375 tanda-06 y 376–475 tanda-07 y 476–575 tanda-08 y 576–675 tanda-09 implementadas; resto pendiente en tandas de 100. |
| `tanda-01/manifiesto.json` | Los 25 módulos del editor con funciones y ejemplo ES/EN. |
| `tanda-02/*.brakvo` | Las 25 librerías tanda-02 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-02/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-02/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda2_test.go`. |
| `tanda-03/*.brakvo` | Las 25 librerías tanda-03 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-03/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-03/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda3_test.go`. |
| `tanda-04/*.brakvo` | Las 100 librerías tanda-04 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-04/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-04/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda4_test.go`. |
| `tanda-05/*.brakvo` | Las 100 librerías tanda-05 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-05/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-05/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda5_test.go`. |
| `tanda-06/*.brakvo` | Las 100 librerías tanda-06 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-06/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-06/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda6_test.go`. |
| `tanda-07/*.brakvo` | Las 100 librerías tanda-07 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-07/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-07/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda7_test.go`. |
| `tanda-08/*.brakvo` | Las 100 librerías tanda-08 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-08/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-08/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda8_test.go`. |
| `tanda-09/*.brakvo` | Las 100 librerías tanda-09 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-09/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-09/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda9_test.go`. |
| `tanda-10/*.brakvo` | Las 100 librerías tanda-10 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-10/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-10/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda10_test.go`. |
| `tanda-11/*.brakvo` | Las 100 librerías tanda-11 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-11/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-11/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda11_test.go`. |
| `tanda-12/*.brakvo` | Las 100 librerías tanda-12 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. |
| `tanda-12/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-12/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda12_test.go`. |
| `tanda-18/*.brakvo` | Las 31 librerías tanda-18 **en nuestro lenguaje**: fuente única, con sus `prueba` adentro. Cierra 1,506 exactos. |
| `tanda-18/generar-embebido.mjs` | Embebe esas fuentes tal cual en CLI, compilado y web. Sin puentes. |
| `tanda-18/pruebas.mjs` | Sonda real por módulo ES+EN en web; misma sonda en CLI: `cli/librerias_tanda18_test.go`. |
| `generar-lista.mjs` | Regenera lista desde catálogo + página + fuentes tanda-02/03/04/05/06/07/08/09/10/11/12. |

## Cómo se verifica

```bash
node librerias/tanda-02/generar-embebido.mjs   # tras editar un .brakvo
node librerias/generar-lista.mjs
node librerias/tanda-01/pruebas-referencia.mjs # 25/25 ES+EN
node librerias/tanda-02/pruebas.mjs            # 25/25 ES+EN web
node librerias/tanda-03/pruebas.mjs            # 25/25 ES+EN web
node librerias/tanda-04/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-05/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-06/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-07/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-08/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-09/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-10/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-11/pruebas.mjs            # 100/100 ES+EN web
node librerias/tanda-12/pruebas.mjs            # 100/100 ES+EN web
brakvo probar librerias/tanda-02/conjuntos.brakvo
node librerias/tanda-18/pruebas.mjs            # 31/31 ES+EN web
node pruebas-librerias.mjs                     # catálogo 1508 + motor
```

## Regla de estado

- Implementada = se importa con `usar "x"` / `use "x"` en web, CLI y
  compilado, ES y EN, con prueba que corre. Hoy son exactamente 1506 (catálogo 1,516 = 1,506 + 8 extras pendientes).
- `pendiente`: en el catálogo pero no en el lenguaje; `estado: "listo"`
  en `catalogo.json` no basta.
- Al completar una tanda: prueba corriendo, regenerar lista/embebido y
  actualizar el conteo real en portada/README/docs.
