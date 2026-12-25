// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

import (
	"bytes"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

const fibSrc = "// brakvo:es\nfuncion fib(n) { si n < 2 { retorna n }\n retorna fib(n - 1) + fib(n - 2) }\npublico funcion main() { imprimir(\"fib(15)=${fib(15)}\") }\n"

func TestTranspileFibTyped(t *testing.T) {
	goSrc, reason := transpileProgram(fibSrc)
	if reason != "" {
		t.Fatalf("fib debio transpilar, fallback por: %s", reason)
	}
	if !strings.Contains(goSrc, "int64") || !strings.Contains(goSrc, "bkFn_fib_") {
		t.Fatalf("codigo generado sin funcion tipada:\n%s", goSrc[:400])
	}
}

func TestTranspileFallbackReasons(t *testing.T) {
	cases := map[string]string{
		"intenta":    "// brakvo:es\npublico funcion main() { intenta { falla \"x\" } captura e { imprimir(e) } }",
		"estructura": "// brakvo:es\nestructura P { nombre: texto }\npublico funcion main() { sea p = P{nombre: \"x\"}\n imprimir(p.nombre) }",
		"clausura":   "// brakvo:es\npublico funcion main() { sea f = funcion(x) { retorna x + 1 }\n imprimir(f(1)) }",
		"bateria":    "// brakvo:es\npublico funcion main() { imprimir(archivos.leer(\"x.txt\")) }",
		"noDecl":     "// brakvo:es\npublico funcion main() { imprimir(noExiste) }",
	}
	for name, src := range cases {
		if _, reason := transpileProgram(src); reason == "" {
			t.Errorf("%s: debio caer a fallback embebido y transpilo", name)
		}
	}
}

func compileAndRun(t *testing.T, src string, opts compileOptions) (method, out string) {
	t.Helper()
	if findGo() == "" {
		t.Skip("Go toolchain not available for compile test")
	}
	bin := filepath.Join(t.TempDir(), "programa")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	method, err := compileProgram([]byte(src), bin, opts)
	if err != nil {
		t.Fatalf("compile: %v", err)
	}
	raw, err := exec.Command(bin).CombinedOutput()
	if err != nil {
		t.Fatalf("run compiled: %v out=%q", err, raw)
	}
	return method, string(raw)
}

func TestCompileTranspiledRunsSame(t *testing.T) {
	method, out := compileAndRun(t, fibSrc, compileOptions{})
	if !strings.Contains(method, "transpilado") {
		t.Fatalf("metodo no transpilado: %s", method)
	}
	if out != "fib(15)=610\n" {
		t.Fatalf("salida compilada %q", out)
	}
}

func TestCompileFallbackUnsupportedRunsSame(t *testing.T) {
	src := "// brakvo:es\npublico funcion main() { intenta { falla \"boom\" } captura e { imprimir(\"capturado\") } }"
	method, out := compileAndRun(t, src, compileOptions{})
	if !strings.Contains(method, "embebido") {
		t.Fatalf("intenta/captura debio ir embebido: %s", method)
	}
	if out != "capturado\n" {
		t.Fatalf("salida fallback %q", out)
	}
	// --sin-transpilar fuerza la ruta embebida incluso en programas simples.
	method, out = compileAndRun(t, fibSrc, compileOptions{noTranspile: true})
	if !strings.Contains(method, "embebido") || out != "fib(15)=610\n" {
		t.Fatalf("sin-transpilar: metodo=%s out=%q", method, out)
	}
}

// Regresiones del intérprete optimizado: retorna dentro de bucles/si,
// romper/continua, clausura que captura la variable del para (el entorno
// hijo NO se reusa si hay clausuras) y folding que no tapa el error 1/0.
func TestInterpOptimizedSemantics(t *testing.T) {
	src := `// brakvo:es
funcion busca(hasta) {
    para i en 0..100 {
        si i == hasta { retorna i * 10 }
    }
    retorna -1
}
publico funcion main() {
    sea fns = []
    para i en 0..3 {
        sea captura = funcion() { retorna i }
        fns = agregar(fns, captura)
    }
    imprimir(busca(7), fns[0](), fns[1](), fns[2]())
    sea suma = 0
    para i en 1..=10 {
        si i % 2 == 0 { continua }
        si i > 7 { romper }
        suma = suma + i
    }
    imprimir(suma, 2 + 3 * 4, "a" + "b", -5 + 5)
}`
	if got, want := runOK(t, src), "70 0 1 2\n16 14 ab 0\n"; got != want {
		t.Fatalf("got %q want %q", got, want)
	}
	var out bytes.Buffer
	_, err := runSource("// brakvo:es\npublico funcion main() { sea x = 1 / 0\n imprimir(x) }", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "división por cero") {
		t.Fatalf("1/0 debio seguir siendo error en runtime, err=%v", err)
	}
	// Límite de pasos intacto: bucle infinito sigue cortando.
	_, err = runSource("// brakvo:es\npublico funcion main() { mientras verdadero { } }", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "límite de pasos") {
		t.Fatalf("limite de pasos debio cortar, err=%v", err)
	}
}
