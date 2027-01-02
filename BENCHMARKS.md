# Benchmarks de Brakvo contra Go y Rust

Cómputo clásico, mismo trabajo, misma máquina, misma salida verificada.
Esta es la **Fase 1**: medir honesto. Donde Brakvo pierde, aquí se dice.

| | |
|---|---|
| Fecha de la corrida | 2027-01-01, 23:22 (America/Puerto_Rico) |
| Commit medido | `9e42d73` (rama `main`) |
| Brakvo | 0.4.0-dev.7 (binario compilado desde `cli/`) |
| Go | go1.26.6 linux/amd64 |
| Rust | rustc 1.101.0 (2026-12-22), `-O` |
| Máquina | Intel Xeon, 2 núcleos, 2.1 GB RAM, Linux 6.1.190, x86_64 |
| Suite | [`benchmarks/`](benchmarks/) · resultados crudos en [`benchmarks/resultados.json`](benchmarks/resultados.json) |

## Resumen, sin adornos

- **El intérprete de Brakvo no le gana a Go hoy.** Va de **1.1x a 36x más
  lento** según la prueba. La única donde empata es concatenación de texto
  (1.1x), y es porque Go también es cuadrático ahí.
- **El Brakvo compilado empata con Go en aritmética pura** (fib 1.04x, bucle
  1.10x). No es magia: `brakvo compilar` transpila a Go y compila con el
  toolchain de Go, así que en esos dos casos el binario es Go.
- **Donde el compilado sigue dinámico, pierde:** listas 6.3x, mapas 2.3x,
  parseo 1.5x (mediana total contra Go). Con el arranque descontado: listas
  **9.8x**, mapas **2.5x**, parseo **1.5x**.
- **Rust gana casi todo.** La excepción es mapas: Go 15.5 ms contra Rust
  25.6 ms (el hasher por defecto de Rust es más caro que el mapa de Go).
- **El arranque del intérprete cuesta 20.3 ms**, contra 2.4 ms de Go y 1.6 ms
  de Rust. Es el 14–100 % del tiempo total en las pruebas cortas.

En una línea: **Brakvo no le gana a Go ni a Rust en cómputo clásico todavía.**
La brecha real está en el intérprete (13x–36x) y en cómo el código compilado
maneja listas y mapas (2.5x–9.8x). Ahí es donde ataca la Fase 2.

## Metodología

- **Mismo trabajo en los tres lenguajes**: cada prueba está escrita tres veces
  (`.brakvo`, `.go`, `.rs`) con el mismo algoritmo y los mismos tipos (enteros
  de 64 bits). `benchmarks/build.sh` verifica que las **cuatro** salidas
  (intérprete Brakvo, Brakvo compilado, Go, Rust) sean idénticas y aborta si
  alguna difiere.
- **Un proceso por corrida**, tiempo de pared completo con
  `time.perf_counter()` alrededor del proceso (incluye arranque; el arranque se
  mide aparte y se descuenta en la tabla de cómputo neto).
- **1 corrida de calentamiento** que no se cuenta + **15 corridas medidas**.
  Se publica la **mediana**; el mínimo y todas las corridas quedan en
  `resultados.json`.
- **Misma máquina y mismo momento** para los cuatro motores, máquina ociosa.
  Es un Xeon de 2 núcleos compartido: el ruido entre corridas ronda el 5–15 %.
  Por eso la mediana y no el promedio.
- **Sin flags de rendimiento especiales**: `go build` por defecto (con
  optimizaciones), `rustc -O`, `CGO_ENABLED=0` para el CLI de Brakvo.
- **Tope del intérprete**: el intérprete de Brakvo corta a los 10 millones de
  pasos. El tamaño de cada prueba está elegido para que las cuatro versiones
  corran el mismo trabajo dentro de ese tope. Consecuencia honesta: el
  intérprete **no puede correr `fib(28)`** ("límite de pasos alcanzado"), así
  que la prueba es `fib(27)`. Es un límite real del lenguaje, no de la medición.

## Resultados (mediana de 15 corridas, ms por proceso completo)

| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | intérp. / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib — fibonacci recursivo `fib(27)` | 139.7 | 4.0 | 3.8 | 2.5 | 36.5x |
| 02-loop — bucle aritmético 1..=1,000,000 | 121.4 | 3.7 | 3.4 | 2.3 | 35.7x |
| 03-strings — 20,000 concatenaciones | 345.0 | 299.5 | 321.0 | 2.2 | 1.1x |
| 04-arrays — 600,000 celdas: llenar y sumar | 153.0 | 36.1 | 5.7 | 3.5 | 26.6x |
| 05-allocs — 400,000 mapas de 2 claves | 213.0 | 35.7 | 15.5 | 25.6 | 13.7x |
| 06-parse — 600,000 enteros texto⇄número | 294.0 | 33.4 | 22.8 | 14.1 | 12.9x |

Arranque del proceso (mediana): **intérprete 20.29 ms** · Brakvo compilado
2.67 ms · Go 2.39 ms · Rust 1.61 ms.

![benchmarks/run.py: tabla de la corrida publicada, mediana de 15 corridas por prueba](benchmarks/capturas/terminal-resultados.png)

_Captura de la corrida real (no es un dibujo): el texto de la imagen es la salida
de `python3 benchmarks/run.py` en la máquina de la tabla. Crudo completo en
[`benchmarks/resultados.json`](benchmarks/resultados.json)._

## Cómputo neto (mediana menos el arranque del mismo motor, ms)

Lo que de verdad cuesta el trabajo, sin el costo de iniciar el proceso:

| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | compilado / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib | 119.4 | 1.3 | 1.4 | 0.9 | 1.04x |
| 02-loop | 101.1 | 1.1 | 1.0 | 0.7 | 1.10x |
| 03-strings | 324.7 | 296.8 | 318.6 | 0.6 | 0.93x |
| 04-arrays | 132.7 | 33.4 | 3.4 | 1.8 | 9.8x |
| 05-allocs | 192.7 | 33.0 | 13.1 | 24.0 | 2.5x |
| 06-parse | 273.7 | 30.7 | 20.4 | 12.5 | 1.5x |

## Qué dicen los números, prueba por prueba

**fib (36.5x intérprete).** Cada llamada de función en el intérprete cuesta
~85x lo que cuesta compilada. `fib(27)` son 393,000 llamadas: ahí se va el
tiempo. El compilado empata con Go porque es Go.

**loop (35.7x intérprete).** Un millón de vueltas de aritmética simple. El
intérprete gasta ~100 ns por vuelta; Go y Rust, ~1 ns. Toda la diferencia es
despacho dinámico de operadores y cajas de `any`.

**strings (1.1x intérprete).** La única donde el intérprete casi empata. En
Brakvo y en Go `s = s + trozo` copia la cadena entera cada vuelta (cuadrático
en los dos). Rust no: `String + &str` reutiliza el buffer, y por eso hace la
misma prueba en **0.6 ms de cómputo neto** contra 318 ms de Go. No es que Rust
sea 500 veces más rápido concatenando: es que Rust no recorre el mismo camino
cuadrático. Es un objetivo claro para Brakvo (buffer mutable de texto).

**arrays (26.6x intérprete, 9.8x compilado).** La peor del compilado. Llenar y
sumar 600,000 celdas cuesta 33.4 ms compilado contra 3.4 ms de Go: la lista
sigue siendo dinámica (cada celda pasa por `any`), así que cada acceso paga
caja y desempate de tipo. Con listas de enteros especializadas esto se cierra
casi entero.

**allocs (13.7x intérprete, 2.5x compilado).** 400,000 mapas de dos claves.
Brakvo compilado paga 33 ms contra 13.1 ms de Go por el mismo motivo. Dato
curioso y honesto: **Go le gana a Rust** aquí (15.5 contra 25.6 ms totales);
el hasher por defecto de Rust es más caro que el mapa de Go.

**parse (12.9x intérprete, 1.5x compilado).** Convertir 600,000 números a texto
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

## Fase 2: a qué atacar, en orden de retorno

Objetivos medibles, todos con esta misma suite como juez:

1. **Listas de enteros especializadas** en el transpilador (hoy cada celda es
   dinámica). Brecha a cerrar: 9.8x contra Go en `arrays`.
2. **Arranque del intérprete: 20.3 ms.** Inicialización perezosa de módulos y
   tablas de baterías. Brecha: 8.5x contra Go en programas cortos.
3. **Buffer mutable de texto** para concatenación e interpolación. Brecha
   contra Rust: 500x en `strings`.
4. **Despacho de operadores y cajas de `any`** en el intérprete (fib, loop):
   es el 13x–36x. Sin tocar el diseño seguro, se puede memorizar el tipo por
   sitio de bytecode.
5. **Mapas**: 2.5x contra Go en el compilado.

Cada tanda se publica aquí con antes/después, misma máquina y misma salida.
