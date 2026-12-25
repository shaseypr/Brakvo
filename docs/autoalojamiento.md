# Próximo hito: compilador autoalojado de Brakvo

Estado: plan preparado, no verificado de punta a punta. No hay binario Stage 1 ni resultado de autoalojamiento. Mantener en privado. No requiere publicar ni alquilar nada para preparar el intento.

## Insumos fijados

- Fuentes de base: Blood `v0.0.22`, commit `0d07ddcf89721ce27cff19f8a346029fc0f28937`.
- Cambios del lexer de Brakvo: `compiler/Brakvo-lexer.patch`. Aplicar desde la raíz de un checkout limpio de Blood con `git apply` y la ruta absoluta del patch.
- [Release oficial](https://github.com/anomalyco/blood/releases/tag/v0.0.22): verificar SHA-256 y extraer el release completo. El comando `blood-dev bootstrap --help` de ese release acepta `--seed`, `--src`, `--out-dir`, `--dev`, `--json`.
- Linux x86-64 con Clang/LLVM y disco local. En la máquina anterior había alrededor de 2 GiB y no había swap. Un build del compilador venció por tiempo; el build nativo de un puente grande murió con código 137. Eso no da un mínimo de RAM medido ni prueba que el compilador no se pueda construir. Elegir una máquina con más memoria y medir antes de fijar requisitos.

## Etapas de aceptación

1. Aplicar el patch en un checkout limpio del tag. Comprueba el patch primero con `git apply --check`. Confirmar binarios y commits antes de trabajar. El checkout del release incluye `tools/stage-bootstrap-ws.sh`.
2. Preparar el workspace mínimo en disco local y arrancar en un directorio de salida nuevo. Usar `BLOOD_OFFLINE=1`, `BLOOD_TOOLCHAIN=local`, `SOURCE_DATE_EPOCH=0` y un `BLOOD_JOBS` bajo al medir los primeros intentos. No renovar ni aprovisionar servicios.

```sh
export BLOOD_OFFLINE=1 BLOOD_TOOLCHAIN=local SOURCE_DATE_EPOCH=0 BLOOD_JOBS=1
scratch=$(mktemp -d)
sh tools/stage-bootstrap-ws.sh "$scratch/src" .
# Desde la carpeta extraída del release, B0 y BDEV son rutas absolutas.
/usr/bin/time -v "$BDEV" bootstrap --seed "$B0" --src "$scratch/src" \
  --out-dir "$scratch/bootstrap" --dev --json > "$scratch/receipt.json"
```

3. Guardar el recibo y los binarios. El flujo de `blood-dev` compila B1 con B0, B2 con B1 y B3 con B2, compara B2/B3 y ejecuta `--version` en B3. Si falla, guardar la fase, código de salida, RAM medida y diagnóstico. No confundir B1 con la prueba completa. Una vez pasado `--dev`, repetir en perfil habitual antes de etiquetar una distribución.
4. Después de pasar el punto fijo, abrir un workspace de prueba con sus propias rutas locales. Compilar y ejecutar de forma **directa con B3** un archivo con `// brakvo:es` y otro sin directiva en inglés. No usar `brakvo traducir` en esta comprobación: demostraría la transformación de la CLI, no el lexer de B3. Ejecutar pruebas de parser con B3 y verificar los códigos y la salida. Fijar ubicación de std-store y aislar la caché antes de reproducir.
5. Solo cuando pase todo, empacar el compilador de Brakvo con los avisos y checksums, volver a probar después de extraer el ZIP y actualizar docs sin sugerir que todo Blood se auditó. No publicar nada sin autorización.
