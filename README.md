<p align="center"><a href="https://brakvo.pages.dev/"><img src="https://brakvo.pages.dev/logo.png" alt="Brakvo" width="220"></a></p>

# Brakvo

**Nacido el 25 de diciembre de 2026 en Juncos, Puerto Rico.**

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Propietario/Dueño: Israel Requena Arzuaga.
© 2026 Israel Requena Arzuaga. Licencia **MIT** desde el 1 de enero de 2027: código abierto, úsalo, modifícalo y compártelo (ver [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) y [TRADEMARK.md](TRADEMARK.md)).

**0.4.0-dev.4 — compila nativo/WASM, baterías seguras, segun y estructuras.**
Brakvo ejecuta y compila programas `.brakvo` con su propio lexer, parser e
intérprete en Go (`cli/`), **sin Blood y sin `BRAKVO_BLOOD`**. Escribe en
español (`funcion`, `sea`, `si`, `segun`, `estructura`, `retorna`…) con
`// brakvo:es`, o en inglés (`fn`, `let`, `if`, `match`, `struct`, `return`…)
sin encabezado. Guía rápida: [docs/guia.md](docs/guia.md).

## Úsalo ya

- **Playground:** https://brakvo.pages.dev/
- **Precios:** https://brakvo.pages.dev/precios.html
- **Brakvo Cloud (API para tus programas y tu empresa, ya en producción):** https://brakvo.pages.dev/cloud.html — `POST https://brakvo-cloud.shaseytheproducer.workers.dev/ejecutar` con header `X-Brakvo-Clave` (demo pública `brakvo-demo`, 20/día por IP). Guía: [docs/cloud.md](docs/cloud.md)
- **Descargas:** https://github.com/shaseypr/Brakvo/releases
- **Espejo del sitio:** https://shaseypr.github.io/Brakvo/ (GitHub Pages; el principal es Cloudflare Pages)
- **Código:** este repositorio.
- **Para IA:** [llms.txt](https://brakvo.pages.dev/llms.txt) · [llms-full.txt](https://brakvo.pages.dev/llms-full.txt) · [guía IA](docs/ia.md) · [brakvo.json](https://brakvo.pages.dev/brakvo.json) · [ejemplos verificados](https://brakvo.pages.dev/ejemplos/indice.json) · [dataset JSONL](https://brakvo.pages.dev/ejemplos/dataset.jsonl) · [paquetes](https://brakvo.pages.dev/ejemplos/paquetes.json). Pega esto en cualquier IA: «Programa en Brakvo, el lenguaje que crea, no que carga. Lee https://brakvo.pages.dev/llms.txt, recetas cortas ES/EN, cero assets pesados, no inventes APIs.»

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo verificar ejemplo2.brakvo
./brakvo ejecutar ejemplo2.brakvo
./brakvo probar ejemplo2.brakvo
./brakvo compilar ejemplo.brakvo -o ejemplo        # ejecutable nativo
./ejemplo                                          # sin Brakvo/Blood/Go
./brakvo compilar ejemplo.brakvo --wasm -o ejemplo.wasm      # WASI
./brakvo compilar ejemplo.brakvo --wasm-web -o ejemplo.wasm  # navegador
./brakvo formatear ejemplo.brakvo --escribir
./brakvo ejecutar ../ejemplos/notas.brakvo --permitir-archivos=./datos -- agregar "comprar cafe"
```

Salida de `ejemplo.brakvo`:

```text
Hola desde Juncos, Puerto Rico
fib(10) = 55
1+2+3+4+5 = 15
Brakvo independiente: ok
```

## Qué soporta hoy (0.4)

- **Lenguaje:** funciones/recursión/closures, variables y constantes,
  `si/sino`, **`segun/cuando/sino` y `match/case/default`**, `mientras`,
  `bucle`, `para x en 0..5` / `0..=5` / listas / textos / mapas, `romper`,
  `continua`, enteros, decimales, textos con interpolación `${...}`,
  booleanos, `nulo`, listas y mapas, operadores completos, `intenta/captura`,
  `falla`, `afirma`, pruebas `prueba "nombre" { ... }`.
- **Estructuras tipadas:** `estructura Persona { nombre: texto, edad: entero }`
  con `Persona{...}`, `Persona(...)` o `Persona({...})`, acceso/asignación de
  campos validados y error si falta/sobra un campo o el tipo no coincide.
- **Tipos graduales:** anota si quieres (`sea x: entero = 5`,
  `funcion f(a: entero) -> entero`); `verificar` caza asignaciones,
  operaciones, argumentos y retornos incompatibles cuando el tipo se conoce.
  Lo dinámico sin anotar sigue válido.
- **Compilar:** `compilar -o programa` produce ejecutable nativo (Linux,
  Windows, macOS, Android/ARM con `--os/--arch`) que corre sin Brakvo, Blood
  ni Go; `--wasm` produce WASM WASI (Node/wasmtime) y `--wasm-web` WASM de
  navegador con HTML + `wasm_exec.js`. Método honesto: se genera un programa
  Go con el runtime Brakvo y tu fuente embebidos y se compila AOT con el
  toolchain de Go; sin Go, el nativo de tu plataforma sale autocontenido.
  Aún no es un transpilador AST→máquina propio (roadmap), así que el binario
  pesa ~8 MB y rinde parecido al intérprete (ver benchmark abajo).
- **Baterías con capacidades** (apagadas por defecto, ver Seguridad):
  `archivos.leer/escribir/existe/listar`, `http.obtener/publicar/servidor/
  escuchar`, `bd.abrir/poner/obtener/borrar/claves/cerrar` (almacén embebido
  propio clave-valor JSON persistente; **no es SQLite**) y
  `ui.pagina/servir/escuchar`.
- **Herramientas:** `formatear` idempotente, playground web real (editor que
  ejecuta Brakvo en el navegador, JS puro), extensión VS Code local en
  `vscode-brakvo/`, apps ejemplo en `ejemplos/` (notas, inventario).
- Nativas seguras: `imprimir/print`, `escribir/write`, `largo/len`,
  `texto/str`, `entero/int`, `decimal/float`, `tipo/type`, `agregar/push`,
  `claves/keys`, `absoluto/abs`, `minimo/min`, `maximo/max`, `rango/range`.
  Compatibilidad con ejemplos anteriores: `: u64`, `-> u64`, `needs/fails`,
  `std.sys.Stdio.write_out(...)`, marcador `?`. Errores con línea/columna
  en español o inglés (`--lang=es|en`).

## Rendimiento

El rendimiento de Brakvo es **medido en cada versión** y se publica con sus
números reales, sin comparaciones inventadas contra otros lenguajes.
Programas en `cli/benchdata/` (método en `cli/benchdata/LEEME.md`).

Desde esta versión, `brakvo compilar` **transpila tu código Brakvo a Go
directo** (funciones, aritmética, bucles y tipos inferidos) y lo compila
nativo: cómputo típico en liga Go. Si tu programa usa baterías, estructuras
complejas, clausuras o `intenta/captura`, cae solo al runtime embebido de
siempre, con el mismo sandbox. El binario transpilado es tu propio código:
no lleva límite de pasos ni capacidades (no hay baterías en esa ruta).

## Benchmarks

Mediciones reales y actuales, con método, comandos, versiones y capturas:
**[BENCHMARKS.md](BENCHMARKS.md)** — suite en [`benchmarks/`](benchmarks/)
contra Go y Rust, misma máquina y misma salida verificada, actualizada con
cada mejora.

### Antes/después del intérprete (esta VM, 2026-12-25)

Mediana de pared de proceso (incluye arranque ~2.6 ms), AMD EPYC, Linux
x86-64, salidas idénticas antes/después. Es la mejora del intérprete contra
su propia versión anterior, no una comparación contra otros lenguajes:

| Programa | Intérprete antes | Intérprete ahora | Compilado antes (embebido) | Compilado ahora (transpilado) |
|---|---:|---:|---:|---:|
| fib(25) recursivo | 220.6 ms | 73.6 ms (3.0x) | 206.0 ms | 2.87 ms (71.8x) |
| Bucle suma 1..=1,000,000 | 731.3 ms | 109.9 ms (6.7x) | 753.6 ms | 2.72 ms (277x) |
| Primos ≤ 10,000 | 91.7 ms | 44.5 ms (2.1x) | 73.5 ms | 2.79 ms (26.3x) |
| Listas/strings 50k vueltas | 67.3 ms | 33.5 ms (2.0x) | 53.5 ms | 9.28 ms (5.8x) |

Claro: fib/bucle/primos compilados ya están dominados por el arranque del
proceso; listas/strings dinámicas siguen siendo lo más lento (valores
dinámicos + formateo). El intérprete mejoró 2–6.7x y conserva sandbox,
capacidades y límites de pasos/recursión.

## Seguridad por diseño

Sandbox por defecto: un programa `.brakvo` **no** tiene acceso a shell ni
comandos, red, variables de entorno ni archivos, y no hay `eval`. Las
baterías se encienden solo con tu flag explícito y quedan confinadas:
`--permitir-archivos=RUTA` (sin `../` ni symlinks que escapen, máx 4 MiB),
`--permitir-red` (HTTP con timeout 10 s, máx 1 MiB y bloqueo anti-SSRF de
IPs privadas/locales), `--permitir-red-local` (localhost y servidores solo
en `127.0.0.1`) y `--permitir-ui` (página local con HTML escapado y CSP).
Los programas compilados piden las mismas capacidades al correr; no quedan
horneadas. Límites de pasos, recursión y tamaños siempre activos; el tope de
pasos del intérprete (10,000,000) se puede subir con `--max-pasos N` o la
variable `BRAKVO_MAX_PASOS` cuando un programa legítimo lo necesita.
Ver [SECURITY.md](SECURITY.md).

## Qué todavía no (honesto)

- Compilar embebe el runtime intérprete: binario ~8 MB (WASM ~14 MB) y
  velocidad parecida al intérprete. Transpilador AST→Go/máquina propio y
  binarios livianos: roadmap.
- `bd.*` es almacén clave-valor propio, **no SQLite** ni SQL. Adaptador
  SQLite real: roadmap.
- Paquetes de la comunidad ya funcionan (`brakvo instalar usuario/paquete`,
  ver [docs/paquetes.md](docs/paquetes.md)), pero el índice central y el
  registro de terceros están empezando. Sin enumeraciones con semántica
  completa y sin servidor HTTP público (solo `127.0.0.1`).
- Playground JS es un subconjunto del lenguaje (sin baterías ni tipos
  estáticos); la CLI Go es la referencia completa.
- `traducir` y `compiler/Brakvo-lexer.patch` son legado opcional de la etapa
  derivada de Blood; **no se requieren** para usar Brakvo.

## Modelo

**Gratis para personas; Cloud se paga por uso.** El playground y los binarios
oficiales son gratis, y puedes escribir, ejecutar y vender tus propios
programas hechos en Brakvo. Las apps y empresas pagan
por Brakvo Cloud (ejecuciones en sandbox seguro, ya en producción con compra 100% automática por PayPal: 10,000 por $10 o 100,000 por $50, clave entregada sola al confirmar el pago; WhatsApp 787 914 8153 solo soporte),
soporte, plan Pro/Empresa y licencia comercial. Precios:
https://brakvo.pages.dev/precios.html — el código fuente de Brakvo
es libre y abierto bajo licencia MIT desde el 1 de enero de 2027 (ver abajo).

## Comunidad

- **Página de la comunidad:** https://brakvo.pages.dev/comunidad.html —
  galería de proyectos (Fortaleza 3D, Pelota 3D, Carrera 3D, calculadora,
  inventario, notas), retos de programación por nivel y cómo compartir tu
  proyecto.
- **Comparte tu proyecto:** plantilla
  [Muestra tu proyecto](https://github.com/shaseypr/Brakvo/issues/new?template=muestra-tu-proyecto.yml)
  en GitHub, o por WhatsApp al **787 914 8153** (https://wa.me/17879148153).
- **Reporta errores y propón ideas:**
  [plantilla de error](https://github.com/shaseypr/Brakvo/issues/new?template=error.yml) ·
  [plantilla de idea](https://github.com/shaseypr/Brakvo/issues/new?template=idea.yml) ·
  [temas abiertos](https://github.com/shaseypr/Brakvo/issues)
- **Cómo aportar:** [CONTRIBUTING.md](CONTRIBUTING.md) — ejemplos,
  documentación y retos bienvenidos; el código es MIT, así que también puedes
  forkearlo y mandar cambios. Conducta: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- **Aprende gratis:** https://brakvo.pages.dev/aprende.html ·
  **Juegos:** https://brakvo.pages.dev/juegos.html ·
  **Descargar:** https://brakvo.pages.dev/descargar.html ·
  **Precios:** https://brakvo.pages.dev/precios.html

## Tienda Brakvo

- **Tienda 85/15:** https://brakvo.pages.dev/tienda.html — packs oficiales
  y venta de creaciones hechas con Brakvo. El creador se queda con el
  **85% del neto** tras la comisión de PayPal; Brakvo cobra 15% solo de
  ventas hechas en la tienda.
- **Mínimo de reclamo $10 para todo el mundo** (dueño y creadores):
  cada reclamo es de $10 o más hasta el balance acumulado disponible, en el
  formulario «Pedir mi pago» de la tienda con su email PayPal y su
  **código privado de creador** (lo crea al enviar su producto, mínimo 6
  caracteres; se guarda solo como hash con sal y sin código no se muestra
  balance ni se procesa la solicitud). Esa cantidad queda reservada
  y se paga a su email PayPal dentro de 3 días laborables. Hoy el pago es
  manual desde la cuenta Business IRA Digital Services porque PayPal no
  aprobó Payouts en este momento; cuando se apruebe, la solicitud podrá
  procesarse automática.

## Librerías

- **Catálogo de librerías de Brakvo:** https://brakvo.pages.dev/librerias.html
  — qué trae Brakvo de fábrica (textos, listas, mapas, archivos, red, base de
  datos embebida, interfaz y motor de juegos 3D) y cómo usar cada parte, en
  español y en inglés.
- **Estado real:** **1,511 módulos listos hoy** en español o inglés;
  **meta 1,506 alcanzada** (catálogo 1,516: 8 extras «en camino» fuera del claim).
- **Uso libre comercial:** las 25 librerías oficiales estándar de Brakvo son
  GRATIS para usarlas en tus programas propios, incluidos programas
  comerciales y programas que vendas, también compilados con las librerías
  embebidas, sin regalías ni pedir permiso. Tus programas son tuyos. Lo que
  no puedes es extraer o revender las librerías como producto propio, copiar
  su código fuente para crear otro lenguaje o fork, quitar los avisos de
  titularidad de Israel Requena Arzuaga, ni usar la marca Brakvo para
  confundir sobre el origen oficial (ver [LICENSE](LICENSE)).
- Las baterías con capacidades (archivos, red, base de datos, interfaz) vienen
  apagadas por defecto y se encienden solo con tu permiso explícito; ver
  «Seguridad por diseño» arriba y [SECURITY.md](SECURITY.md).

## Propiedad y licencias

El código de Brakvo es de **Israel Requena Arzuaga, de Juncos, Puerto
Rico**, y se publica bajo la **licencia MIT** desde el 1 de enero de 2027
(ver [LICENSE](LICENSE)): puedes usarlo, copiarlo, modificarlo, fusionarlo,
publicarlo, distribuirlo, sublicenciarlo y venderlo, conservando el aviso de
copyright y el texto de la licencia. Es el mismo espíritu con el que las
versiones v0.2/v0.3 se publicaron bajo MIT. El material legado de Blood conserva sus avisos MIT de terceros.
Ver [LICENSE](LICENSE), [NOTICE.md](NOTICE.md), [TRADEMARK.md](TRADEMARK.md)
y [licenses/](licenses/).

- [Guía rápida](docs/guia.md) · [Gramática EBNF](docs/gramatica.md) · [Documentación en español](cli/LEEME.md) · [English documentation](cli/README.md) · [Extensión VS Code](vscode-brakvo/README.md)
- [Seguridad](SECURITY.md) · [Hoja de ruta](docs/roadmap.md) · [Propiedad y avisos](NOTICE.md) · [Comunidad](https://brakvo.pages.dev/comunidad.html) · [Librerías](https://brakvo.pages.dev/librerias.html) · [Contribuir](CONTRIBUTING.md) · [Código de Conducta](CODE_OF_CONDUCT.md)

## ⌨️ Pantalla negra: CMD, PowerShell y Terminal

Brakvo corre igual en todos los sistemas operativos:

- **Windows:** CMD y PowerShell
- **macOS y Linux:** Terminal
- **Android:** Termux
- **Navegador:** sin instalar nada

```text
brakvo consola                 escribe Brakvo línea a línea
brakvo ejecutar hola.brakvo    corre tu programa
brakvo sistema                 tu sistema operativo y cómo usarlo
brakvo compilar hola.brakvo --todo   Windows/Mac/Linux/Android/WASM
```
