# Guía rápida de Brakvo (5 minutos)

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Brakvo se escribe en español o inglés, corre en sandbox (sin shell, red ni
archivos por defecto) y compila a ejecutable nativo y WebAssembly.

## 1. Hola, Puerto Rico

```brakvo
// brakvo:es
publico funcion main() {
    imprimir("Hola, Puerto Rico")
}
```

```sh
brakvo ejecutar hola.brakvo
brakvo verificar hola.brakvo     # sintaxis + tipos graduales
brakvo formatear hola.brakvo --escribir
```

Sin `// brakvo:es` escribes en inglés: `pub fn main() { print("Hello") }`.

## 2. Funciones, bucles y segun

```brakvo
// brakvo:es
funcion fib(n) {
    si n < 2 { retorna n }
    retorna fib(n - 1) + fib(n - 2)
}
publico funcion main() {
    para i en 1..=5 { imprimir(i) }
    segun fib(10) {
        cuando 55 { imprimir("fib(10)=55") }
        sino { imprimir("algo salio mal") }
    }
}
```

## 3. Estructuras tipadas y tipos graduales

```brakvo
// brakvo:es
estructura Persona {
    nombre: texto,
    pueblo: texto,
    edad: entero
}
publico funcion main() {
    sea p: Persona = Persona{nombre: "Israel", pueblo: "Juncos", edad: 42}
    imprimir("${p.nombre} de ${p.pueblo}, ${p.edad} años")
    sea nota: entero = 95   // si pones texto aquí, verificar lo caza
    imprimir(nota)
}
```

Tipos: `texto entero decimal booleano lista mapa cualquiera` o el nombre de
una estructura. Anotar es opcional; el chequeo es gradual.

## 4. Compilar nativo y WASM

```sh
brakvo compilar programa.brakvo -o programa            # ejecutable nativo
./programa                                             # sin Brakvo/Blood/Go
brakvo compilar programa.brakvo -o programa.exe --os=windows --arch=amd64
brakvo compilar programa.brakvo --wasm -o programa.wasm      # WASI (Node/wasmtime)
brakvo compilar programa.brakvo --wasm-web -o programa.wasm  # navegador (+HTML)
```

Compilar usa el toolchain de Go si está instalado (el binario resultante no
lo necesita). Sin Go, el nativo de tu misma plataforma sale autocontenido.

## 5. Capacidades seguras (apagadas por defecto)

Sin flag, `archivos/http/bd/ui` fallan con error claro. Tú decides:

```sh
brakvo ejecutar app.brakvo --permitir-archivos=./datos
brakvo ejecutar app.brakvo --permitir-red
brakvo ejecutar app.brakvo --permitir-red-local --permitir-ui
```

```brakvo
// brakvo:es
publico funcion main() {
    archivos.escribir("saludo.txt", "Hola, Juncos")   // confinado a ./datos
    imprimir(archivos.leer("saludo.txt"))
    bd.abrir("notas")                                  // almacén propio, no SQLite
    bd.poner("primera", "comprar cafe")
    imprimir(bd.obtener("primera"))
    sea r = http.obtener("https://example.com")        // necesita --permitir-red
    imprimir(r.estado)
    ui.servir(8765, "Mi app", "Hecha en Brakvo")       // necesita --permitir-ui
}
```

Seguridad: rutas confinadas sin `../` ni symlinks que escapen; HTTP bloquea
IPs privadas/locales salvo `--permitir-red-local` (anti-SSRF), con timeouts
y límite de 1 MiB; servidores solo en `127.0.0.1`; UI escapa HTML y manda CSP.

## 6. Pruebas

```brakvo
prueba "suma" {
    afirma 2 + 2 == 4
}
```

```sh
brakvo probar programa.brakvo
```

## 7. Ejemplos reales en este repo

- `cli/ejemplo.brakvo` y `cli/ejemplo2.brakvo` — fib, segun, estructuras.
- `ejemplos/notas.brakvo` — app de notas persistentes con `bd.*`.
- `ejemplos/inventario.brakvo` — inventario con `archivos.*` + página `ui.*`.
- `ejemplos/benchmark.brakvo` — fib(25) + bucle de un millón.
- Playground en el navegador: https://shaseypr.github.io/Brakvo/
- Extensión VS Code local: carpeta `vscode-brakvo/`.
