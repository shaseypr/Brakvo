<p align="center"><a href="https://brakvo.pages.dev/"><img src="https://brakvo.pages.dev/logo.png" alt="Brakvo" width="220"></a></p>

# Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Propietario/Dueño: Israel Requena Arzuaga.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia propietaria Brakvo desde v0.4 (ver [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) y [TRADEMARK.md](TRADEMARK.md)).

**0.4.0-dev.1 — compila nativo/WASM, baterías seguras, segun y estructuras.**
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

## Benchmark honesto (esta VM, 2026-12-25)

`ejemplos/benchmark.brakvo`: fib(25) recursivo + bucle de 1,000,000
(`fib(25)=75025 suma=2999997`), 5 corridas, AMD EPYC, Linux x86-64:

| Modo | Mediana |
|---|---|
| Intérprete (`brakvo ejecutar`) | 0.715 s |
| Nativo compilado (`./benchmark-nativo`) | 0.675 s |

Claro: el nativo hoy embebe el mismo runtime intérprete, así que la ganancia
es **distribución sin dependencias**, no velocidad. Sin comparaciones contra
otros lenguajes porque no se midieron en igualdad aquí.

## Seguridad por diseño

Sandbox por defecto: un programa `.brakvo` **no** tiene acceso a shell ni
comandos, red, variables de entorno ni archivos, y no hay `eval`. Las
baterías se encienden solo con tu flag explícito y quedan confinadas:
`--permitir-archivos=RUTA` (sin `../` ni symlinks que escapen, máx 4 MiB),
`--permitir-red` (HTTP con timeout 10 s, máx 1 MiB y bloqueo anti-SSRF de
IPs privadas/locales), `--permitir-red-local` (localhost y servidores solo
en `127.0.0.1`) y `--permitir-ui` (página local con HTML escapado y CSP).
Los programas compilados piden las mismas capacidades al correr; no quedan
horneadas. Límites de pasos, recursión y tamaños siempre activos.
Ver [SECURITY.md](SECURITY.md).

## Qué todavía no (honesto)

- Compilar embebe el runtime intérprete: binario ~8 MB (WASM ~14 MB) y
  velocidad parecida al intérprete. Transpilador AST→Go/máquina propio y
  binarios livianos: roadmap.
- `bd.*` es almacén clave-valor propio, **no SQLite** ni SQL. Adaptador
  SQLite real: roadmap.
- Sin gestor de paquetes, sin imports entre archivos, sin enumeraciones con
  semántica completa, sin servidor HTTP público (solo `127.0.0.1`).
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
sigue bajo licencia propietaria de su dueño (ver abajo).

## Propiedad y licencias

El código original de Brakvo es de su dueño, **Israel Requena Arzuaga, de
Juncos, Puerto Rico**, bajo la **Licencia Propietaria Brakvo** desde
v0.4.0-dev.1: gratis usar binarios oficiales/playground y escribir, ejecutar
y vender programas propios escritos EN Brakvo (incluidos compilados con el
runtime embebido); prohibido sin permiso escrito copiar, modificar,
redistribuir o bifurcar el código fuente, o crear un lenguaje derivado de él.
Las versiones v0.2/v0.3 publicadas bajo MIT siguen bajo MIT para esas
versiones. El material legado de Blood conserva sus avisos MIT de terceros.
Ver [LICENSE](LICENSE), [NOTICE.md](NOTICE.md), [TRADEMARK.md](TRADEMARK.md)
y [licenses/](licenses/).

- [Guía rápida](docs/guia.md) · [Guía técnica](docs/ia.md) · [Gramática EBNF](docs/gramatica.md) · [llms.txt](llms.txt) · [Documentación en español](cli/LEEME.md) · [English documentation](cli/README.md) · [Extensión VS Code](vscode-brakvo/README.md)
- [Seguridad](SECURITY.md) · [Hoja de ruta](docs/roadmap.md) · [Propiedad y avisos](NOTICE.md)
