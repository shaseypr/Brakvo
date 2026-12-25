# Brakvo 0.2.0-dev.2

**Public preview for Linux x86-64.** Write and compile single-file programs in English or Spanish. This prototype uses a local copy of Blood 0.0.22 as its compiler backend. It is neither self-hosted nor production-ready.

## Try it in a browser

Open the live playground at https://shaseypr.github.io/Brakvo/ or `docs/index.html` from this repository. It works offline, with no install. Change the two numbers and click **Ejecutar**. The page executes a WebAssembly module already built from `playground/demo.brakvo`. It does not compile edited source in the browser.

## Run on Linux

1. Get the Linux x86-64 archive from the [official Blood 0.0.22 release](https://github.com/anomalyco/blood/releases/tag/v0.0.22), verify its SHA-256 against `SHA256SUMS.txt`, and extract the entire release. Keep the compiler next to its standard library. Brakvo does not download or update Blood.
2. Native builds need Clang 16 or later. WebAssembly also needs `wasm-ld`. This preview was tested with Clang and LLD 19. Set `BRAKVO_CC` and `BRAKVO_WASM_LD` to their paths if needed.
3. From the extracted Brakvo directory:

```sh
export BRAKVO_BLOOD=/path/to/blood-0.0.22/blood
./brakvo --lang=en check hello.brakvo
./brakvo --lang=en test hola.brakvo
./brakvo --lang=en run hola.brakvo
./brakvo --lang=en build hola.brakvo -o hello
./hello
./brakvo --lang=en build playground/demo.brakvo --wasm --export calcular -o calculate.wasm
```

Use output paths that do not already exist. Brakvo will not replace another file. The `run` command runs programs with your user permissions and without isolation. Run only trusted source.

## Source language and CLI language

Start a file with `// brakvo:es` to enable 26 Spanish keywords. `palabras.json` lists all 26. Unmarked files use English syntax. Types, APIs and system names are still those of Blood. Use English keywords inside `${...}` interpolation. `--lang=en` and `--lang=es` switch the CLI language independently, including some compiler hints. The original compiler diagnostic is preserved.

## Batteries in local tests

The distribution archive, not this source tree, includes `kit-baterias/`, a workspace containing upstream HTTP, SQLite/SQL and web UI sources. A single-file test can import these libraries with Spanish keywords:

```sh
./brakvo --lang=en test baterias.brakvo --batteries kit-baterias
```

The example saves and reads a greeting in SQLite memory, requests a greeting from a simulated HTTP service, and opens a headless UI surface. Blood and Clang run it as a native test in a temporary workspace. It does not change the kit or need a network connection. A first run can take about a minute on typical test hardware, or longer. Run only trusted kit and test source; native tests run under your user account.

See `kit-baterias/README.md` for the upstream smoke tests. The option is available for `test` only, not `run` or `build`. Custom project manifests, native UI, production servers, in-browser source compilation, and a self-hosted compiler are not included. Upstream TLS is unaudited and pre-alpha. Do not use it in production.

The original Blood and Go license notices are included. The lexer patch in `../compiler/Brakvo-lexer.patch` is not required to run the CLI.
