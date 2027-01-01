// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func TestMatchSegun(t *testing.T) {
	src := `// brakvo:es
publico funcion main() {
    sea pueblo = "Juncos"
    segun pueblo {
        cuando "Juncos" { imprimir("casa") }
        cuando "Humacao", "Las Piedras" { imprimir("este") }
        sino { imprimir("otro") }
    }
    sea n = 7
    segun n {
        cuando 1, 2, 3 { imprimir("bajo") }
        cuando 7 { imprimir("siete") }
        defecto { imprimir("defecto") }
    }
}`
	if got := runOK(t, src); got != "casa\nsiete\n" {
		t.Fatalf("got %q", got)
	}
	en := `pub fn main() {
    match 2 {
        case 1 { print("one") }
        case 2 { print("two") }
        default { print("other") }
    }
}`
	if got := runOK(t, en); got != "two\n" {
		t.Fatalf("got %q", got)
	}
}

func TestStructsTyped(t *testing.T) {
	src := `// brakvo:es
estructura Persona {
    nombre: texto,
    pueblo: texto,
    edad: entero
}
publico funcion main() {
    sea p = Persona{nombre: "Israel", pueblo: "Juncos", edad: 42}
    p.edad = 43
    sea q = Persona("Ana", "Humacao", 30)
    sea r = Persona({nombre: "Luis", pueblo: "Caguas", edad: 25})
    imprimir("${p} ${q.nombre} ${r["pueblo"]} ${tipo(p)} ${claves(p)}")
}`
	want := "Persona{nombre: Israel, pueblo: Juncos, edad: 43} Ana Caguas Persona [nombre, pueblo, edad]\n"
	if got := runOK(t, src); got != want {
		t.Fatalf("got %q want %q", got, want)
	}
	for _, bad := range []string{
		"estructura P { nombre: texto, edad: entero }\npub fn main() { sea p = P{nombre: \"x\", edad: \"viejo\"} }",
		"estructura P { nombre: texto }\npub fn main() { sea p = P{nombre: \"x\", extra: 1} }",
		"estructura P { nombre: texto, edad: entero }\npub fn main() { sea p = P{nombre: \"x\"} }",
		"estructura P { nombre: texto }\npub fn main() { sea p = P{nombre: \"x\"}\n imprimir(p.apellido) }",
		"estructura P { edad: entero }\npub fn main() { sea p = P{edad: 1}\n p.edad = \"x\" }",
	} {
		var out strings.Builder
		if _, err := runSource(bad, &out, &out, nil); err == nil {
			t.Errorf("struct misuse unexpectedly succeeded: %s", bad)
		}
	}
}

func TestStaticTypeCheckGradual(t *testing.T) {
	good := []string{
		"pub fn main() { sea x: entero = 5\n imprimir(x + 1) }",
		"pub fn suma(a: entero, b: entero) -> entero { retorna a + b }\npub fn main() { imprimir(suma(2, 3)) }",
		"pub fn main() { sea x = 5\n x = \"dinamico tambien vale si no se anoto? no: x nacio entero\" }",
		"pub fn main() { sea datos = [1, \"dos\"]\n imprimir(datos[0]) }",
		"pub fn main() { sea x: decimal = 5\n imprimir(x) }",
	}
	// La tercera es error a propósito: se quita de good y se prueba abajo.
	good = append(good[:2], good[3:]...)
	for _, src := range good {
		if err := checkSource(src); err != nil {
			t.Errorf("valid program rejected: %s -> %v", src, err)
		}
	}
	bad := []string{
		"pub fn main() { sea x: entero = \"texto\" }",
		"pub fn f() -> entero { retorna \"texto\" }\npub fn main() { imprimir(f()) }",
		"pub fn f(a: entero) { retorna a }\npub fn main() { imprimir(f(\"x\")) }",
		"pub fn main() { sea x = 5\n x = \"texto\" }",
		"pub fn main() { imprimir(\"a\" - 1) }",
		"pub fn main() { imprimir(1 < \"a\") }",
		"estructura P { edad: entero }\npub fn main() { sea p = P{edad: \"x\"} }",
		"estructura P { edad: entero }\npub fn main() { sea p: P = P{edad: 1}\n imprimir(p.nombre) }",
	}
	for _, src := range bad {
		if err := checkSource(src); err == nil {
			t.Errorf("type error not caught: %s", src)
		}
	}
}

func TestFormatIdempotent(t *testing.T) {
	src := "// brakvo:es\npublico funcion main(){\nsea x=1+2\nsi x==3{imprimir(\"tres ${x}\")}sino{imprimir(\"no\")}\nsea m={\"a\":1,\"b\":2}\nimprimir(m)\n}\n"
	once := formatSource(src)
	twice := formatSource(once)
	if once != twice {
		t.Fatalf("not idempotent:\n--- once ---\n%s\n--- twice ---\n%s", once, twice)
	}
	if _, err := parseProgram(once); err != nil {
		t.Fatalf("formatted source does not parse: %v\n%s", err, once)
	}
	if got := runOK(t, once); got != "tres 3\n{a: 1, b: 2}\n" {
		t.Fatalf("formatted program output %q", got)
	}
}

func TestCompileNativeAndWasm(t *testing.T) {
	if findGo() == "" {
		t.Skip("Go toolchain not available for compile test")
	}
	src := []byte("// brakvo:es\nfuncion fib(n) { si n < 2 { retorna n }\n retorna fib(n - 1) + fib(n - 2) }\npublico funcion main() { imprimir(\"fib(10)=${fib(10)}\") }\n")
	dir := t.TempDir()
	bin := filepath.Join(dir, "programa")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	method, err := compileProgram(src, bin, compileOptions{})
	if err != nil {
		t.Fatalf("native compile: %v", err)
	}
	if method == "" {
		t.Fatal("empty method description")
	}
	// Corre en directorio limpio, sin BRAKVO_BLOOD ni brakvo en PATH.
	cmd := exec.Command(bin)
	cmd.Dir = dir
	cmd.Env = []string{"PATH=/usr/bin:/bin", "HOME=" + dir}
	out, err := cmd.CombinedOutput()
	if err != nil || string(out) != "fib(10)=55\n" {
		t.Fatalf("native run out=%q err=%v", out, err)
	}
	wasm := filepath.Join(dir, "programa.wasm")
	if _, err := compileProgram(src, wasm, compileOptions{wasm: true}); err != nil {
		t.Fatalf("wasm compile: %v", err)
	}
	raw, err := os.ReadFile(wasm)
	if err != nil || len(raw) < 4 || string(raw[:4]) != "\x00asm" {
		t.Fatalf("invalid wasm magic: err=%v len=%d", err, len(raw))
	}
}

func TestWasmWebHtmlDibuja(t *testing.T) {
	goBin := findGo()
	if goBin == "" {
		t.Skip("Go toolchain not available")
	}
	dir := t.TempDir()
	wasm := filepath.Join(dir, "programa.wasm")
	if err := os.WriteFile(wasm, []byte("\x00asm\x01\x00\x00\x00"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := writeWasmWebAssets(goBin, wasm); err != nil {
		t.Fatalf("writeWasmWebAssets: %v", err)
	}
	raw, err := os.ReadFile(filepath.Join(dir, "programa.html"))
	if err != nil {
		t.Fatal(err)
	}
	html := string(raw)
	for _, want := range []string{"<canvas", "getContext('2d')", "@DIBUJO|", "case 'R':", "case 'S':"} {
		if !strings.Contains(html, want) {
			t.Fatalf("HTML sin %q", want)
		}
	}
}
