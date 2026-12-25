# Brakvo 0.4.0-dev.1 — independent CLI

**Brakvo — a super-safe language created in Juncos, Puerto Rico. Owner: Israel Requena Arzuaga, from Juncos, Puerto Rico.**
© 2026 Israel Requena Arzuaga. All rights reserved. Proprietary license (see ../LICENSE).

Own lexer, parser, interpreter, gradual types, capability batteries and
compiler in Go: **no Blood and no `BRAKVO_BLOOD` required**. Write Spanish
with `// brakvo:es` or English with no header; both keyword sets work.

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo --lang=en --help
./brakvo check ejemplo2.brakvo
./brakvo run hello.brakvo
./brakvo build ejemplo.brakvo -o ejemplo && ./ejemplo
./brakvo build ejemplo.brakvo --wasm -o ejemplo.wasm
./brakvo format ejemplo.brakvo --write
./brakvo run ../ejemplos/notas.brakvo --allow-files=./datos -- agregar "comprar cafe"
```

Language: functions/recursion/closures, `if/else`, `match/case/default`
(`segun/cuando/sino`), loops, typed structs (`struct Persona { nombre: texto }`
/ `estructura`), gradual type checking in `check`, lists/maps, string
interpolation, `try/catch`, tests. Capabilities are off by default:
`--allow-files=BASE`, `--allow-network` (SSRF-blocked), `--allow-local-network`,
`--allow-ui`; without a flag `files/http/db/ui` fail clearly. `db.*` is
Brakvo's own embedded persistent key-value store, not SQLite. Building uses
the Go toolchain when present; the resulting executable runs without Brakvo,
Blood or Go. See [../docs/guia.md](../docs/guia.md) (Spanish quick guide).
