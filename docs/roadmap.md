# Hoja de ruta de Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

## Entregado

- `0.3.0-dev.1`: **núcleo independiente de Blood** — lexer, parser e
  intérprete propios en Go, sandbox por defecto (sin shell/red/archivos/
  entorno), español e inglés, funciones/recursión, condicionales, bucles,
  listas/mapas, interpolación, `intenta/captura`, pruebas `prueba/test`,
  errores con línea/columna bilingües y límites de seguridad. Corre
  `hola.brakvo`, `hello.brakvo` y `ejemplo.brakvo` sin `BRAKVO_BLOOD`.
- `0.2.0-dev.2`: etapa anterior derivada de Blood 0.0.22 (CLI traductora,
  playground WebAssembly de demostración). Queda como legado.

## Pendiente

- Compilación nativa y WebAssembly desde el núcleo propio.
- Baterías opcionales seguras (SQLite/HTTP/UI) con capacidades explícitas
  por flag del usuario, nunca por defecto.
- `segun/match`, estructuras/enumeraciones con semántica completa y chequeo
  de tipos estático opcional.
- Playground web que compile/ejecute código editable con el núcleo propio.
- Gestor de paquetes y biblioteca estándar más amplia, sin romper el sandbox.

## Backlog, sin iniciar

- Puente Brakvo↔Python al estilo PyCall, solo si se prioriza y con el mismo
  modelo de capacidades explícitas.
