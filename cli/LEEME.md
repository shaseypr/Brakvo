# Brakvo 0.2.0-dev.2

**Vista previa pública para Linux x86-64.** Brakvo permite escribir y compilar programas de un solo archivo en inglés o en español. El prototipo usa el compilador Blood 0.0.22 como motor local. No es un compilador autoalojado ni una versión de producción.

## Prueba primero en el navegador

Abre el playground en vivo: https://shaseypr.github.io/Brakvo/ (o `../docs/index.html` en este repo). No requiere conexión ni instalación. Cambia los dos números y pulsa **Ejecutar**. La página corre un módulo WebAssembly ya compilado a partir de `playground/demo.brakvo`; no compila código que edites en el navegador.

## Ejecuta desde Linux

1. Obtén Blood 0.0.22 para Linux x86-64 desde el [release oficial](https://github.com/anomalyco/blood/releases/tag/v0.0.22), comprueba el SHA-256 con `SHA256SUMS.txt` y extrae el release completo. Deja el ejecutable junto a su biblioteca estándar. Usar Brakvo no descarga ni actualiza Blood.
2. Los binarios nativos requieren Clang 16 o posterior; WebAssembly requiere también `wasm-ld`. La vista previa se probó con Clang y LLD 19. Si no se detectan, indica sus rutas con `BRAKVO_CC` y `BRAKVO_WASM_LD`.
3. Desde el directorio de Brakvo extraído, ejecuta:

```sh
export BRAKVO_BLOOD=/ruta/a/blood-0.0.22/blood
./brakvo verificar hola.brakvo
./brakvo probar hola.brakvo
./brakvo ejecutar hola.brakvo
./brakvo compilar hola.brakvo -o hola
./hola
./brakvo compilar playground/demo.brakvo --wasm --export calcular -o calcular.wasm
```

`hola` y `calcular.wasm` no deben existir de antemano: Brakvo no sobrescribe archivos. `ejecutar` corre el programa con los permisos de tu usuario, sin aislamiento; usa solo código de confianza.

## Idioma del código e idioma de la CLI

`// brakvo:es` en la primera línea activa 26 palabras de programación en español. Ejemplos: `funcion`, `sea`, `retorna`, `para`, `segun`, `verdadero`. La tabla completa está en `palabras.json`. Sin esa línea, usa la sintaxis inglesa. Los tipos, APIs y nombres del sistema siguen siendo los de Blood. Dentro de la interpolación `${...}`, usa palabras clave en inglés. Algunos errores tienen sugerencias en español; el diagnóstico original de Blood se conserva.

```sh
./brakvo --lang=en check hello.brakvo
./brakvo --lang=es --help
```

## Baterías en pruebas locales

El ZIP de distribución incluye `kit-baterias/` con las fuentes de HTTP, SQLite/SQL y UI web; este directorio no forma parte de esta copia de código. Puedes llamar a esas bibliotecas desde una prueba de un solo archivo en español. Ejecuta desde la carpeta extraída:

```sh
./brakvo probar baterias.brakvo --baterias kit-baterias
```

El ejemplo guarda y lee un saludo en SQLite en memoria, pide un saludo a un HTTP simulado y abre una superficie de UI sin pantalla. Se ejecuta como prueba nativa mediante Blood y Clang, con un workspace temporal; no modifica el kit ni necesita red. La primera ejecución puede tardar alrededor de un minuto en una máquina similar a la usada para comprobar esta versión, o más en otra máquina. Usa solo kits y pruebas de confianza: el programa nativo corre con tus permisos.

`kit-baterias/LEEME.md` explica las pruebas de origen. La opción está disponible solo en `probar`, no en `ejecutar` ni `compilar`. Aún no lee manifiestos de usuario ni brinda UI nativa, servidores de producción o compilación de texto en el navegador. El compilador no es autoalojado. El TLS de origen es pre-alfa y no está auditado; no lo uses en producción.

El código de origen y los avisos incluidos conservan las licencias de Blood y Go. El patch del lexer en `../compiler/Brakvo-lexer.patch` no es necesario para ejecutar la CLI.
