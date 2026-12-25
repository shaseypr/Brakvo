# Brakvo

**Vista previa pública, 0.2.0-dev.2.** Brakvo es un proyecto bilingüe derivado de Blood. Puedes escribir código con palabras clave en español (`funcion`, `sea`, `si`, `retorna`) o usar la sintaxis inglesa. La CLI actual está escrita en Go y usa el compilador local Blood 0.0.22. El compilador autoalojado todavía no está disponible.

## Úsalo ya

- **Playground en el navegador:** https://shaseypr.github.io/Brakvo/
- **Descarga / release:** https://github.com/shaseypr/Brakvo/releases/tag/v0.2.0-dev.2
- **Código fuente:** este repositorio. La CLI se compila con Go (ver abajo) y necesita Blood 0.0.22 local para verificar/ejecutar programas `.brakvo`.

- [Documentación en español](cli/LEEME.md) y [English documentation](cli/README.md).
- [Código de la CLI](cli/), [ejemplo en español](cli/hola.brakvo), [ejemplo en inglés](cli/hello.brakvo) y [pruebas de baterías](cli/baterias.brakvo).
- [Hoja de ruta](docs/roadmap.md) y [plan para verificar el autoalojamiento](docs/autoalojamiento.md).
- [Patch del lexer](compiler/Brakvo-lexer.patch), para aplicar sobre Blood `v0.0.22` (`0d07ddcf89721ce27cff19f8a346029fc0f28937`). Conserva el código y los avisos de origen por separado.

## Compila la CLI

```sh
cd cli
go test ./...
CGO_ENABLED=0 go build -trimpath -o brakvo .
export BRAKVO_BLOOD=/ruta/absoluta/a/blood-0.0.22/blood
./brakvo verificar hola.brakvo
./brakvo ejecutar hola.brakvo
```

Usa el [release original de Blood 0.0.22](https://github.com/anomalyco/blood/releases/tag/v0.0.22), verifica su suma SHA-256 y extrae la distribución completa. Para ejecutables nativos necesitas Clang 16+; también se requiere `wasm-ld` para WebAssembly. Para repetir las pruebas de las bibliotecas se necesita el kit de fuentes separado, que no se incluye aquí.

El código de Blood conserva su [licencia MIT](LICENSE), sus avisos de terceros y Unicode. Consulta [los avisos incluidos](licenses/) para las dependencias y Go. Repositorio: https://github.com/shaseypr/Brakvo · Playground: https://shaseypr.github.io/Brakvo/ · Releases: https://github.com/shaseypr/Brakvo/releases
