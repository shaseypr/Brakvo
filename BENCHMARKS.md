# Benchmarks de Brakvo contra Go, Rust y Python

Cómputo clásico, mismo trabajo, misma máquina, misma salida verificada.
Esta es la **Fase 1**: medir honesto. Donde Brakvo pierde, aquí se dice.

| | |
|---|---|
| Fecha de la corrida | 2027-01-02, 02:13 (America/Puerto_Rico) |
| Commit medido | `3e66ac3` (rama `main`) |
| Brakvo | 0.4.0-dev.7 (binario compilado desde `cli/`) |
| Go | go1.26.6 linux/amd64 |
| Rust | rustc 1.101.0 (2026-12-22), `-O` |
| Python | CPython 3.10.12 (sin `-O`, un proceso por corrida) |
| Máquina | Intel Xeon, 2 núcleos, 2.1 GB RAM, Linux 6.1.190, x86_64 |
| Suite | [`benchmarks/`](benchmarks/) · resultados crudos en [`benchmarks/resultados.json`](benchmarks/resultados.json) |

## Resumen, sin adornos

- **El intérprete de Brakvo no le gana a Go hoy.** Va de **1.2x a 68x más
  lento** según la prueba. La única donde empata es concatenación de texto
  (1.2x), y es porque Go también es cuadrático ahí.
- **Tampoco le gana a Python todavía**, y esto se mide desde hoy: Python está
  entre **1.2x y 3.0x más rápido** que el intérprete de Brakvo en las seis
  pruebas de cómputo. No hay ninguna victoria de cómputo contra Python que
  declarar. La única victoria real de Brakvo sobre Python es el **arranque**:
  2.24 ms contra 9.09 ms (4.1x más rápido arrancar), que importa para una
  herramienta de línea de comandos.
- **El Brakvo compilado empata con Go en aritmética pura** (fib 1.00x, bucle
  1.12x). No es magia: `brakvo compilar` transpila a Go y compila con el
  toolchain de Go, así que en esos dos casos el binario es Go.
- **Donde el compilado sigue dinámico, pierde:** listas 9.8x, mapas 2.5x,
  parseo 1.4x (mediana total contra Go; con el arranque descontado casi no
  cambia porque los dos arrancan en ~1 ms).
- **Rust gana casi todo.** La excepción es mapas: Go 13.6 ms contra Rust
  25.3 ms (el hasher por defecto de Rust es más caro que el mapa de Go).
- **El arranque del intérprete cuesta 2.12 ms**, contra 0.81 ms de Go y
  0.92 ms de Rust: 2.6x, no 8x. Con las pruebas ya en milisegundos, el
  arranque solo pesa en las más cortas.

En una línea: **Brakvo no le gana a Go, a Rust ni a Python en cómputo clásico
todavía.** La brecha real está en el intérprete (1.2x–68x) y en cómo el código
compilado maneja listas y mapas (2.5x–9.8x). Ahí es donde ataca la Fase 2.

## Metodología

- **Mismo trabajo en cada lenguaje**: cada prueba está escrita en cuatro
  archivos (`.brakvo`, `.go`, `.rs`, `.py`) con el mismo algoritmo y los mismos
  tipos (enteros de 64 bits). `benchmarks/build.sh` verifica que las salidas de
  intérprete Brakvo, Brakvo compilado, Go y Rust sean idénticas y aborta si
  alguna difiere; `run.py` verifica lo mismo para cada corrida de Python antes
  de aceptar el tiempo.
- **Un proceso por corrida**, tiempo de pared completo con
  `time.perf_counter()` alrededor del proceso (incluye arranque; el arranque se
  mide aparte y se descuenta en la tabla de cómputo neto).
- **1 corrida de calentamiento** que no se cuenta + **15 corridas medidas**.
  Se publica la **mediana**; el mínimo y todas las corridas quedan en
  `resultados.json`.
- **Misma máquina y mismo momento** para los cinco motores, máquina ociosa.
  Es un Xeon de 2 núcleos compartido: el ruido entre corridas ronda el 5–15 %.
  Por eso la mediana y no el promedio.
- **Sin flags de rendimiento especiales**: `go build` por defecto (con
  optimizaciones), `rustc -O`, `CGO_ENABLED=0` para el CLI de Brakvo.
- **Binarios en disco local**: los ejecutables se compilan fuera del repo, en
  `$TMPDIR/brakvo-bench-bin`. Este repo se trabaja en una carpeta montada por
  red (FUSE), y ejecutar ahí un binario de 18 MB le suma ~16 ms de arranque
  solo por paginar el ejecutable. La primera versión de esta página midió con
  los binarios dentro del repo y le puso al intérprete un arranque de 20 ms
  que era del sistema de archivos, no del lenguaje. Corregido: el arranque
  real es ~2.1 ms. `build.sh` y `run.py` ya usan disco local.
- **Tope del intérprete**: el intérprete de Brakvo corta a los 10 millones de
  pasos. El tamaño de cada prueba está elegido para que las cuatro versiones
  corran el mismo trabajo dentro de ese tope. Consecuencia honesta: el
  intérprete **no puede correr `fib(28)`** ("límite de pasos alcanzado"), así
  que la prueba es `fib(27)`. Es un límite real del lenguaje, no de la medición.

## Resultados (mediana de 15 corridas, ms por proceso completo)

| Prueba | Brakvo intérprete | Python | Brakvo compilado | Go | Rust | intérp. / Go | intérp. / Python |
|---|---:|---:|---:|---:|---:|---:|---:|
| 01-fib — fibonacci recursivo `fib(27)` | 116.1 | 38.2 | 1.8 | 1.7 | 1.4 | 67.9x | 3.04x |
| 02-loop — bucle aritmético 1..=1,000,000 | 99.4 | 68.2 | 1.6 | 1.5 | 1.6 | 66.3x | 1.46x |
| 03-strings — 20,000 concatenaciones | 371.4 | 234.9 | 300.2 | 313.7 | 1.4 | 1.2x | 1.58x |
| 04-arrays — 600,000 celdas: llenar y sumar | 125.6 | 104.9 | 18.8 | 3.2 | 2.7 | 38.9x | 1.20x |
| 05-allocs — 400,000 mapas de 2 claves | 189.4 | 66.8 | 33.4 | 13.4 | 25.3 | 14.1x | 2.83x |
| 06-parse — 600,000 enteros texto⇄número | 277.8 | 140.4 | 27.2 | 18.4 | 12.9 | 15.1x | 1.98x |

Arranque del proceso (mediana, ms): **Brakvo intérprete 2.24** · Brakvo
compilado 0.86 · Go 0.79 · Rust 0.89 · **Python 9.09**.

Arranque del proceso (mediana): **intérprete 2.43 ms** · Brakvo compilado
1.05 ms · Go 1.15 ms · Rust 0.99 ms.

![benchmarks/run.py: tabla de la corrida publicada, mediana de 15 corridas por prueba](benchmarks/capturas/terminal-resultados.png)

_Captura de la corrida real (no es un dibujo): el texto de la imagen es la salida
de `python3 benchmarks/run.py` en la máquina de la tabla. Crudo completo en
[`benchmarks/resultados.json`](benchmarks/resultados.json)._


## Python entra a la suite (rival interpretado directo)

Se agregó **CPython 3.10.12** porque es el rival interpretado más honesto que
existe: si el intérprete de Brakvo le gana en algo, eso sí es una victoria del
lenguaje y no del compilador de Go. Mismo método que los demás: un proceso por
corrida, una corrida de calentamiento, 15 medidas, mediana, salida verificada
antes de aceptar el tiempo.

**Resultado: hoy Python le gana a Brakvo en las seis pruebas de cómputo**, por
1.20x (arrays) a 3.04x (fib). No hay victoria de cómputo contra Python que
declarar, y así queda escrito.

La única victoria real de Brakvo sobre Python es el **arranque del proceso**:
2.24 ms contra 9.09 ms, **4.1x más rápido**. Para una herramienta de línea de
comandos eso cuenta: `brakvo ejecutar hola.brakvo` responde antes que
`python hola.py`.

Por qué gana Python, técnicamente:

- **CPython compila a bytecode una vez y despacha con una tabla**, no recorre
  el árbol de sintaxis. Brakvo interpreta el AST: en cada nodo vuelve a
  preguntar "¿qué tipo de nodo eres?" y después "¿qué tipo de valor eres?".
  Son dos despachos por operación contra uno.
- **CPython 3.10 especializa** las operaciones más usadas (BINARY_ADD sobre
  enteros, llamadas) y reutiliza marcos de pila; Brakvo crea un entorno nuevo
  por llamada.
- **Los enteros pequeños de Python están pre-empaquetados** (-5..256) igual que
  los nuestros, pero además su máquina virtual evita crear objetos temporales
  en las operaciones encadenadas.

Dónde Brakvo está más cerca de Python y por qué: **arrays (1.20x)** y **bucle
(1.46x)**. Ahí el intérprete tiene camino rápido: el bucle sobre un rango
literal itera en `int64` sin materializar la lista, y la aritmética entera va
por la vía directa sin pasar por conversiones. **Fib (3.04x)** es donde más
duele: cada llamada paga entorno nuevo, conteo de pasos y despacho de la
clausura, y `fib(27)` son ~635 mil llamadas.

## Java: no se pudo medir en este entorno

El entorno tiene **JRE 11 (`java` 11.0.30) pero no `javac`**, así que no hay
forma de compilar las pruebas Java de manera limpia y comparable. No se
incluye Java con números inventados ni medido con otro runtime: se dirá en
esta misma página el día que haya JDK. Lo que sí queda claro con Go y Rust es
la distancia contra la élite compilada: el intérprete está 15x–68x por detrás.

## Cómputo neto (mediana menos el arranque del mismo motor, ms)

Lo que de verdad cuesta el trabajo, sin el costo de iniciar el proceso:

| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | compilado / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib | 109.2 | 0.7 | 0.6 | 0.4 | 1.17x |
| 02-loop | 96.6 | 0.7 | 0.8 | 1.0 | 0.88x |
| 03-strings | 368.4 | 317.0 | 332.5 | 0.4 | 0.95x |
| 04-arrays | 119.4 | 17.6 | 2.1 | 1.7 | 8.4x |
| 05-allocs | 184.2 | 32.6 | 12.3 | 24.1 | 2.65x |
| 06-parse | 272.6 | 28.6 | 17.4 | 11.9 | 1.64x |

Ojo con los números de menos de ~2 ms: ahí el ruido de la máquina (5–15 %)
pesa más que la diferencia que se quiere ver.

## Qué dicen los números, prueba por prueba

**fib (64.7x intérprete).** Cada llamada de función en el intérprete cuesta
~135x lo que cuesta compilada (108.3 ms contra 0.8 ms de cómputo neto).
`fib(27)` son 393,000 llamadas: ahí se va el tiempo. El compilado empata con
Go porque es Go.

**loop (62.7x intérprete).** Un millón de vueltas de aritmética simple. El
intérprete gasta ~94 ns por vuelta; Go y Rust, menos de 1 ns. Toda la
diferencia es despacho dinámico de operadores y cajas de `any`.

**strings (1.1x intérprete).** La única donde el intérprete casi empata. En
Brakvo y en Go `s = s + trozo` copia la cadena entera cada vuelta (cuadrático
en los dos). Rust no: `String + &str` reutiliza el buffer, y por eso hace la
misma prueba en **0.6 ms de cómputo neto** contra 318 ms de Go. No es que Rust
sea 500 veces más rápido concatenando: es que Rust no recorre el mismo camino
cuadrático. Es un objetivo claro para Brakvo (buffer mutable de texto).

**arrays (38.1x intérprete, 5.8x compilado).** Era la peor del compilado y ya
no lo es: la tanda 1 de abajo le quitó el 40%. Sigue perdiendo contra Go
porque el acumulador y la lectura pasan por `any`; la lista en sí ya es de
enteros.

**allocs (14.0x intérprete, 2.5x compilado).** 400,000 mapas de dos claves.
Brakvo compilado paga 34.1 ms contra 13.6 ms de Go por el mismo motivo. Dato
curioso y honesto: **Go le gana a Rust** aquí (13.6 contra 25.3 ms totales);
el hasher por defecto de Rust es más caro que el mapa de Go.

**parse (13.2x intérprete, 1.4x compilado).** Convertir 600,000 números a texto
y de vuelta. El compilado ya está cerca de Go; el intérprete paga el costo de
`texto()` y `entero()` en cada vuelta.

## Lo que esta suite NO mide (para no vender de más)

- **Creación por fórmula** (`usar "creacion"`, personajes, mundos, páginas):
  es el terreno donde Brakvo sí gana, y necesita su propia suite con su propio
  método. Esta suite no lo toca.
- **Librerías**: no se comparó cantidad ni calidad de módulos contra la
  stdlib de Go o crates.io. Queda para otra fase, con datos verificables.
- **Memoria, tamaño de binario, arranque en frío del WASM, rendimiento en
  Android.** Nada de eso se midió aquí.
- **Mejores casos**: nada de esto es un techo. Son seis pruebas clásicas, y
  mañana con las mismas pruebas se puede volver a medir y comparar.

## La cifra de "14/14 contra Go" del 27-dic quedó retirada

Hasta hoy el README y `llms.txt` citaban una medición del 2026-12-27 donde
Brakvo ganaba 14 de 14 pruebas contra Go. **Esta suite no la reproduce**: en
cómputo clásico el intérprete pierde 13x–36x y el compilado empata o pierde.
Aquella medición pudo haber medido otra cosa (creación por fórmula, o pruebas
de una sola llamada donde domina el arranque), pero eso hay que demostrarlo,
no suponerlo.

Por eso la cifra se **quitó del README, de `llms.txt`, de `docs/ia.md` y del
manifiesto `docs/brakvo.json`** el 2027-01-01, y en su lugar esos archivos
apuntan aquí. Lo que se publica de ahora en adelante es lo que se pueda
reproducir con `benchmarks/run.py` en una máquina y con la salida verificada.

## Tope de pasos configurable

El intérprete corta a los 10,000,000 de pasos. Desde esta versión ese tope se
puede subir sin tocar el default:

```sh
brakvo ejecutar programa.brakvo --max-pasos 60000000
BRAKVO_MAX_PASOS=60000000 brakvo ejecutar programa.brakvo
```

Sirve para medir programas más grandes (aquí, `fib(28)` y arriba) sin quitarle
la protección al que corre código ajeno: sin variable ni flag, el tope sigue
siendo 10,000,000 y un valor inválido vuelve al default en vez de dejar el
intérprete sin límite.

## Reproducir

```sh
git clone https://github.com/shaseypr/Brakvo && cd Brakvo
sh benchmarks/build.sh                    # compila los 4 motores (necesita Go y rustc)
python3 benchmarks/run.py                 # 9 corridas por prueba
CORRIDAS=15 python3 benchmarks/run.py     # lo que se publicó aquí
```

Salida de esta corrida: la captura de arriba y
[`benchmarks/resultados.json`](benchmarks/resultados.json).

## Tanda 1 de rendimiento: listas de enteros tipadas en el transpilador

**Qué se cambió** (`cli/transpile.go`): `rango(n)` ahora devuelve una lista de
enteros tipada en vez de una lista de `any`, la asignación a un índice emite
`bkSetIndexInt64` cuando el índice y el valor son enteros (sin pasar por una
caja), y los ayudantes del runtime (`bkIndex`, `bkLen`, `bkFormat`, `bkIterable`,
`bkSlice`, `bkContains`, `bkEqual`, `truthy`, `bkTypeName`) entienden las dos
formas de lista.

**Antes/después, A/B intercalado con los dos binarios en disco local, 15 pares,
misma salida verificada:**

| Prueba (compilado) | Antes | Ahora | Cambio |
|---|---:|---:|---:|
| 04-arrays — 600,000 celdas | 31.68 ms | 19.00 ms | **-40.0%** |
| 01-fib | 1.72 ms | 1.72 ms | -0.3% |
| 02-loop | 1.62 ms | 1.68 ms | +3.9% (ruido) |
| 03-strings | 324.8 ms | 316.7 ms | -2.5% (ruido) |
| 05-allocs | 32.9 ms | 33.6 ms | +2.2% (ruido) |
| 06-parse | 27.6 ms | 27.4 ms | -0.7% (ruido) |

Solo cambia arrays, que es justo lo que la tanda ataca: crear la lista de
600,000 celdas y escribir en ella ya no asigna una caja por celda. La brecha
contra Go en esa prueba pasa de 9.8x a 5.8x. `go vet` limpio y
`go test ./...` en verde (11.3 s) antes de subirlo.

**Lo que NO arregla**: el acumulador (`total = total + a[i]`) y la lectura
siguen pasando por `any`, así que quedan ~600,000 cajas en la suma. Eso lo
cierra la tanda grande (representación de valores), no esta.

## Norte del roadmap: compilador 100% propio, sin emitir Go

Meta del dueño (2027-01-02): un backend nativo propio. Hoy `brakvo compilar`
**transpila a Go** y compila con el toolchain de Go; por eso empata con Go en
aritmética: en esa ruta el binario es Go. Un backend propio (IR propia,
selección de instrucciones, sin runtime de Go) es lo único que puede dar
binarios chicos, arranque por debajo del milisegundo y velocidad de lenguaje
compilado de verdad.

Etapas, en orden:

1. IR propia desde el AST (hoy se genera texto Go).
2. Backend nativo x86-64 y ARM64 (Linux/Android primero), sin Go en el medio.
3. Manejo de memoria propio para listas, mapas y texto (GC o conteo de
   referencias).
4. WASM propio (hoy también pasa por Go).

Mientras eso exista, la ruta compilada se queda como está y esta página sigue
diciendo la verdad de esa ruta. Cuando haya backend propio, se vuelve a medir
con esta misma suite y se compara contra estas cifras.

## Dónde Go y Rust son débiles (objetivos de ataque)

Esto es lo que se puede explotar sin trampa, con los números de esta corrida:

- **Mapas en Rust**: su hasher por defecto es más caro que el mapa de Go.
  Aquí: 25.3 ms contra 13.6 ms. Un mapa propio con hash rápido puede ganarle
  a los dos.
- **Mapas en Go con valores dinámicos**: `map[string]any` paga caja por
  valor. El compilado de Brakvo paga 34.1 ms por eso mismo. Un mapa con
  valores tipados cierra la brecha de 2.5x.
- **Texto cuadrático en Go y en Brakvo**: los dos copian la cadena entera en
  cada `s = s + trozo`. Rust no (reutiliza el buffer: 1.4 ms contra ~300 ms).
  Un buffer mutable de texto en Brakvo es la victoria más fácil y más
  honesta que hay sobre Go: no requiere backend propio, solo dejar de copiar.
- **Arranque**: los dos arrancan en ~0.8-0.9 ms con binarios chicos. Brakvo
  arrastra 18 MB de binario y arranca en 2.12 ms; un binario propio mucho más
  chico puede bajar de ahí.
- **Compilación lenta en Rust**: no entra en esta suite, pero es real y es
  donde un lenguaje con compilación rápida puede diferenciarse.

## Fase 2: a qué atacar, en orden de retorno

Objetivos medibles, todos con esta misma suite como juez:

1. ~~**Listas de enteros especializadas** en el transpilador.~~ HECHO en la
   tanda 1: -40% en `arrays`, brecha de 9.8x a 5.8x contra Go.
2. **Llamada de función en el intérprete**: 108 ms de cómputo para 393,000
   llamadas. El perfil de CPU da 31 % en asignaciones, 23 % en crear el
   entorno de cada llamada y 10 % en definir variables.
3. **Despacho de operadores y cajas de `any`** (fib, loop): es el 13x–65x.
4. **Buffer mutable de texto** para concatenación e interpolación. Brecha
   contra Rust: 300x en `strings` (Rust reutiliza el buffer, los otros dos
   copian la cadena entera cada vuelta).
5. **Mapas**: 2.5x contra Go en el compilado.

Cada tanda se publica aquí con antes/después, misma máquina y misma salida.
