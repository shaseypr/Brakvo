# Brakvo 0.4.0-dev.1 — CLI independiente

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**
© 2026 Israel Requena Arzuaga. Todos los derechos reservados.

Lexer, parser, intérprete, tipos graduales, baterías seguras y compilador
propios en Go: **no necesita Blood ni `BRAKVO_BLOOD`**. Guía completa:
[../docs/guia.md](../docs/guia.md).

## Uso

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo --help
./brakvo verificar ejemplo2.brakvo
./brakvo ejecutar ejemplo2.brakvo
./brakvo probar ejemplo2.brakvo
./brakvo compilar ejemplo.brakvo -o ejemplo && ./ejemplo
./brakvo compilar ejemplo.brakvo --wasm -o ejemplo.wasm
./brakvo compilar ejemplo.brakvo --wasm-web -o ejemplo.wasm
./brakvo formatear ejemplo.brakvo --escribir
./brakvo ejecutar ../ejemplos/notas.brakvo --permitir-archivos=./datos -- agregar "comprar cafe"
./brakvo --lang=en run hello.brakvo
```

Capacidades (apagadas por defecto): `--permitir-archivos=RUTA_BASE`,
`--permitir-red`, `--permitir-red-local`, `--permitir-ui`. Sin flag,
`archivos/http/bd/ui` fallan con error claro. `bd.*` es almacén embebido
propio persistente, no SQLite. Compilar usa el toolchain de Go si está; el
ejecutable resultante corre sin Brakvo, Blood ni Go. Sin Go, el nativo de tu
plataforma sale autocontenido. `traducir` es legado opcional tipo Blood.
