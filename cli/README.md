# Brakvo 0.3.0-dev.1 — independent CLI

**Brakvo — a super-safe language created in Juncos, Puerto Rico. Owner: Israel Requena Arzuaga, from Juncos, Puerto Rico.**
Copyright © 2026 Israel Requena Arzuaga. MIT license.

The core is original (lexer, parser and interpreter in `core.go`): **no
Blood and no `BRAKVO_BLOOD` required**, no network or shell, and programs run
in a sandbox with no filesystem, environment or command access.

## Use

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo --lang=en --help
./brakvo --lang=en check hello.brakvo
./brakvo --lang=en run hello.brakvo
./brakvo ejecutar ejemplo.brakvo
./brakvo probar ejemplo.brakvo
./brakvo run program.brakvo -- arg1 arg2
```

Spanish with `// brakvo:es` on line one (26 keywords in `palabras.json`);
English with no header. Both keyword sets and native functions
(`imprimir/print`, `largo/len`, …) are accepted.

## Example

```brakvo
pub fn fib(n) {
    if n < 2 { return n }
    return fib(n - 1) + fib(n - 2)
}
pub fn main() {
    println("fib(10) = ${fib(10)}")
}
```

## Honest limits

No native/WASM compilation yet (`build` says so), no SQLite/HTTP/UI
batteries, no `match`, no static type checking. `translate` is optional
legacy output toward Blood-like syntax. See `../README.md`, `../SECURITY.md`
and `../docs/roadmap.md`.
