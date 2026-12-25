# Brakvo 0.3.0-dev.1 — CLI independiente

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**
Copyright © 2026 Israel Requena Arzuaga. Licencia MIT.

El núcleo es propio (lexer, parser e intérprete en `core.go`): **no necesita
Blood ni `BRAKVO_BLOOD`**, no usa red ni shell, y los programas corren en
sandbox sin acceso a archivos, entorno ni comandos.

## Uso

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
./brakvo --help
./brakvo verificar hola.brakvo
./brakvo ejecutar hola.brakvo
./brakvo ejecutar ejemplo.brakvo
./brakvo probar ejemplo.brakvo
./brakvo --lang=en run hello.brakvo
./brakvo ejecutar programa.brakvo -- argumento1 argumento2
```

Español con `// brakvo:es` en la primera línea (26 palabras en
`palabras.json`); inglés sin encabezado. Ambos conjuntos de palabras clave y
de funciones nativas (`imprimir/print`, `largo/len`, …) se aceptan.

## Ejemplo

```brakvo
// brakvo:es
privado funcion fib(n) {
    si n < 2 { retorna n }
    retorna fib(n - 1) + fib(n - 2)
}
publico funcion main() {
    imprimir("fib(10) = ${fib(10)}")
}
```

## Límites honestos

Todavía no hay compilación nativa/WASM (`compilar` lo indica), baterías
SQLite/HTTP/UI, `segun/match` ni chequeo de tipos estático. `traducir` es
legado opcional hacia sintaxis tipo Blood. Ver `../README.md`,
`../SECURITY.md` y `../docs/roadmap.md`.
