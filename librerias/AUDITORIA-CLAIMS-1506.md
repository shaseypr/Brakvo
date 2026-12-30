# Auditoría de claims «1,506» — corregir a 25 reales

**Hecho verificado:** el editor/motor expone **25 módulos**
(`docs/brakvo-engine.js`, `BrakvoPlayground.modules`; `pruebas-librerias.mjs`
y `librerias/tanda-01/pruebas-referencia.mjs` en verde). El catálogo
`registro/catalogo.json` tiene 1,506 entradas todas con `estado:"listo"`,
pero solo 17 de ellas son módulos del editor y 8 módulos reales del editor
no están en el catálogo. Por tanto «1,506 librerías listas» es falso hoy;
lo correcto es **«25 módulos listos hoy»** (y, si se quiere mencionar el
catálogo: «1,506 entradas en el registro, 1,489 pendientes»).

Esta auditoría **lista** los archivos a corregir; no los edita (fuera de
`librerias/` no se tocó nada, y CLI/engine quedan intactos). Líneas al
2026-12-30.

## 1. Portada y docs públicos (corregir el número a 25)

| Archivo | Líneas | Claim actual |
|---|---|---|
| `docs/index.html` (portada) | 11, 69 | og:description y chip «1,506 librerías» |
| `docs/registro.html` | 46–47 | «La meta histórica: ¡1,506 librerías propias!» / «1,506 librerías propias listas hoy» (+ comentario 159) |
| `docs/editor.html` | 74, 155 | «1,506 paquetes en el Registro, ahora todos listos» y pista «mira el Registro pa' las 1,506» (además lista solo 14 nombres; comentario 197 dice «los 13 módulos») |
| `docs/que-es-brakvo.html` | 2, 3, 5, 6 | «Tiene 1,506 librerías» en meta/og/JSON-LD y «Incluye 1,506 librerías de fórmulas listas» |
| `docs/prensa.html` | 6 | «1,506 librerías de fórmulas ES/EN» en datos verificables |
| `docs/spanish-programming-language.html` | 6 | «1,506 formula libraries» |
| `docs/copiar-ia.html` | 42 (×2, prompt ES/EN) | «las 1,506 librerías del registro» |
| `docs/plataformas-vivas.js` | 199 | contador `[1506,'librerías vivas']` |
| `docs/feed.xml` | 15 | «1,506 librerías, cero assets pesados» |
| `docs/ejemplos/index.html` | 12 | enlace «1,506 paquetes» |
| `docs/ejemplos/README.md` | 13 | «registro de 1506 librerías» |
| `ejemplos/ia/README.md` | 13 | «registro de 1506 librerías» |

## 2. README y guías IA (corregir a 25; ojo con 12/13/20)

| Archivo | Líneas | Claim actual |
|---|---|---|
| `README.md` | 200 | No dice 1,506; dice «las **12** librerías oficiales estándar» → 25 |
| `docs/librerias.html` | 7, 92, 123 | Título/lema «**20** módulos listos» (EN: «13 ready modules») y «Las **13** librerías oficiales» → 25. La página ya lista los 25 reales |
| `docs/licencia.html` | 39 | «Las **12** librerías oficiales estándar» → 25 |
| `docs/ia.md` | 44, 79, 82, 280 | «registro de 1,506 librerías» y «**20** módulos» → 25 |
| `llms.txt` y `docs/llms.txt` | 25, 43, 49, 53, 55, 58, 93 | «**1,506 librerías listas**», «Total: 1,506 listas, 0 en camino», «los **20** módulos» → 25 listas / 1,489 pendientes |
| `docs/llms-full.txt` | 25, 49, 53, 55, 93, 165, 203, 401, 514 | Igual que arriba (generado: corregir la fuente y regenerar) |

## 3. Datos máquina (campos `listas`/`listos` → 25; `total` = catálogo)

| Archivo | Líneas | Claim actual |
|---|---|---|
| `docs/brakvo.json` | 165–166 | `"total": 1506, "listas": 1506` → listas 25 |
| `docs/ejemplos/paquetes.json` | 3–4 | `"total": 1506, "listas": 1506` → listas 25 |
| `docs/registro/indice.json` | 6–7 | `"total": 1506, "listos": 1506` → listos 25 |
| `docs/registro/{nucleo,graficas,juegos,web,negocios,datos,educacion,nube}.json` | todo el shard | Cada paquete con `"estado":"listo"` → `pendiente` salvo los 17 que solapan con el editor |
| `registro/catalogo.json` | `nota` + 1,506 paquetes | Nota dice «'listo' = existe y se puede usar hoy» y todo está `listo` → pasar a `pendiente`/`en-camino` el resto y añadir los 8 del editor que faltan (`creacion`, `assets`, `juegos3d`, `apps`, `nube`, `comunidad`, `patrones`, `datos`) |

## 4. Generadores y pruebas (si no, el claim vuelve)

| Archivo | Líneas | Qué hace |
|---|---|---|
| `generar-llms.mjs` | 31–33, 98–99 | Genera `docs/llms-full.txt`, `llms.txt` y `docs/brakvo.json` desde `docs/llms.txt` + `docs/ia.md` + índice del registro |
| `generar-ejemplos-ia.mjs` | 872, 940 | Escribe «1,506 paquetes» y el índice de paquetes |
| `paginar-ejemplos.mjs` | 61, 78 | Escribe «1,506 paquetes» y el resumen «1,506 librerías» del feed |
| `registro/generar.mjs` | 34, 65–66, 87 | Parte el catálogo en shards contando `listo` → `docs/registro/*` |
| `pruebas-ejemplos-ia.mjs` | 3, 28–29 | Afirma `paquetes.total === 1506` como listas |
| `pruebas-editor-comunidad.mjs` | 53 | Exige el texto `1,506` en la página |

## 5. Falsos positivos (NO corregir)

- `docs/ejemplos/indice.json` y `docs/registro/negocios.json`: el «1506»
  aparece dentro de hashes `sha256`, no es un claim.
- `docs/inicio.html`: no afirma número de librerías.
- `cli/` y `docs/brakvo-engine.js`: no se tocaron; el motor ya expone los
  25 reales y es la fuente de verdad de esta auditoría.

## Texto sugerido (mismo claim en todos lados)

> **25 módulos listos hoy** en español o inglés (`usar "x"` / `use "x"`).
> Registro en crecimiento: 1,506 entradas catalogadas, 1,489 pendientes.
