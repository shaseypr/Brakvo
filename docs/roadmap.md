# Hoja de ruta de Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

## Entregado

- `0.4.0-dev.1`: **compila nativo y WASM** (`compilar`, `--wasm` WASI,
  `--wasm-web` navegador, cross-compile `--os/--arch`), **baterías con
  capacidades explícitas** (`archivos.*`, `http.*` anti-SSRF, `bd.*` almacén
  embebido propio persistente —no SQLite—, `ui.*` local escapada),
  **`segun/cuando/sino` + `match/case/default`**, **estructuras tipadas**,
  **chequeo de tipos gradual** en `verificar`, **formateador** idempotente,
  **playground web real** (editor JS puro que ejecuta Brakvo), **extensión
  VS Code** local, guía rápida y apps ejemplo (notas, inventario).
- `0.3.0-dev.1`: **núcleo independiente de Blood** — lexer, parser e
  intérprete propios en Go, sandbox por defecto (sin shell/red/archivos/
  entorno), español e inglés, funciones/recursión, condicionales, bucles,
  listas/mapas, interpolación, `intenta/captura`, pruebas `prueba/test`,
  errores con línea/columna bilingües y límites de seguridad. Corre
  `hola.brakvo`, `hello.brakvo` y `ejemplo.brakvo` sin `BRAKVO_BLOOD`.
- `0.2.0-dev.2`: etapa anterior derivada de Blood 0.0.22 (CLI traductora,
  playground WebAssembly de demostración). Queda como legado.

## Pendiente

- Transpilador AST→Go/máquina propio: binarios livianos y velocidad real
  (hoy el nativo embebe el runtime intérprete, ~8 MB, rinde parecido).
- Adaptador SQLite real además del almacén `bd.*` propio.
- Índice central de paquetes y altas de terceros (el gestor ya existe:
  `brakvo instalar`, `brakvo publicar`; ver [paquetes.md](paquetes.md)).
- Enumeraciones con semántica completa; tipos más estrictos opcionales.
- Publicar la extensión VS Code al marketplace y binarios firmados.

## Backlog, sin iniciar

- Puente Brakvo↔Python al estilo PyCall, solo si se prioriza y con el mismo
  modelo de capacidades explícitas.
