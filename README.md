# Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Propietario/Dueño: Israel Requena Arzuaga.
Copyright © 2026 Israel Requena Arzuaga. Licencia MIT (ver [LICENSE](LICENSE) y [NOTICE.md](NOTICE.md)).

**0.3.0-dev.1 — núcleo independiente.** Brakvo ya ejecuta programas `.brakvo`
con su propio lexer, parser e intérprete en Go (`cli/core.go`), **sin Blood y
sin `BRAKVO_BLOOD`**. Escribe en español (`funcion`, `sea`, `si`, `retorna`,
`para`, `mientras`…) con `// brakvo:es`, o en inglés (`fn`, `let`, `if`,
`return`, `for`, `while`…) sin encabezado.

## Úsalo ya

- **Playground:** https://shaseypr.github.io/Brakvo/
- **Descargas:** https://github.com/shaseypr/Brakvo/releases
- **Código:** este repositorio.

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo verificar hola.brakvo
./brakvo ejecutar hola.brakvo
./brakvo ejecutar ejemplo.brakvo
./brakvo probar ejemplo.brakvo
./brakvo --lang=en run hello.brakvo
```

Salida de `ejemplo.brakvo`:

```text
Hola desde Juncos, Puerto Rico
fib(10) = 55
1+2+3+4+5 = 15
Brakvo independiente: ok
```

## Qué soporta el núcleo hoy

Funciones y recursión, variables y constantes, `si/sino`, `mientras`, `bucle`,
`para x en 0..5` / `0..=5` / listas / textos / mapas, `romper`, `continua`,
enteros, decimales, textos con interpolación `${...}`, booleanos, `nulo`,
listas y mapas con indexación, operadores aritméticos/comparación/lógicos,
cierres (closures), `intenta/captura`, `falla`, `afirma`, pruebas
`prueba "nombre" { ... }`, y funciones nativas seguras: `imprimir/print`,
`escribir/write`, `largo/len`, `texto/str`, `entero/int`, `decimal/float`,
`tipo/type`, `agregar/push`, `claves/keys`, `absoluto/abs`, `minimo/min`,
`maximo/max`, `rango/range`. También acepta la forma de los ejemplos
anteriores: tipos anotados (`: u64`, `-> u64`), `needs { ... }`,
`fails { ... }`, `std.sys.Stdio.write_out(...)` y el marcador `?`.
Errores con línea y columna en español o inglés (`--lang=es|en`).

## Seguridad por diseño

Sandbox por defecto: un programa `.brakvo` **no** tiene acceso a shell ni
comandos, red, variables de entorno ni archivos, y no hay `eval`. La CLI solo
ejecuta el archivo que tú indicas explícitamente, valida que sea un archivo
regular de máximo 8 MiB, y el runtime aplica límites de pasos, recursión,
tamaño de listas/rangos/textos, con errores claros ante índice fuera de
rango y división por cero. Ver [SECURITY.md](SECURITY.md).

## Qué todavía no

Sin paridad total con la etapa anterior: **no** hay compilación nativa ni
WASM desde la CLI todavía (`compilar` lo dice claro), ni baterías
SQLite/HTTP/UI (`baterias.brakvo` queda como referencia opcional/roadmap),
ni `segun/match`, estructuras con campos tipados ni chequeo de tipos
estático. El playground web sigue siendo una demo WebAssembly equivalente a
`demo.brakvo`, no un compilador web. `traducir` y
`compiler/Brakvo-lexer.patch` son material legado/opcional de la etapa
derivada de Blood; **no se requieren** para usar Brakvo.

## Propiedad y licencias

El código original de Brakvo (núcleo, CLI, ejemplos y documentación de esta
etapa) es de su dueño, Israel Requena Arzuaga, bajo licencia MIT. El material
derivado/legado de Blood conserva sus avisos y licencias MIT de origen; ver
[NOTICE.md](NOTICE.md) y [licenses/](licenses/) para la separación exacta.

- [Documentación en español](cli/LEEME.md) · [English documentation](cli/README.md)
- [Seguridad](SECURITY.md) · [Hoja de ruta](docs/roadmap.md) · [Propiedad y avisos](NOTICE.md)
