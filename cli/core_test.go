// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"bytes"
	"strings"
	"testing"
)

func runOK(t *testing.T, src string) string {
	t.Helper()
	var out, errOut bytes.Buffer
	code, err := runSource(src, &out, &errOut, nil)
	if err != nil {
		t.Fatalf("run failed code=%d err=%v out=%q", code, err, out.String())
	}
	if code != 0 {
		t.Fatalf("exit code %d, out=%q", code, out.String())
	}
	return out.String()
}

func TestSpanishProgram(t *testing.T) {
	src := `// brakvo:es
privado funcion fib(n) {
    si n < 2 { retorna n }
    retorna fib(n - 1) + fib(n - 2)
}
publico funcion main() {
    sea total = 0
    para i en 0..5 { total = total + i }
    mientras total < 12 { total = total + 1 }
    sea datos = {"nombre": "Brakvo", "nums": [1, 2, 3]}
    imprimir("fib(10)=${fib(10)} total=${total} ${datos["nombre"]} largo=${largo(datos["nums"])}")
    si fib(10) == 55 && total == 12 { imprimir("ok") } sino { imprimir("mal") }
}`
	got := runOK(t, src)
	want := "fib(10)=55 total=12 Brakvo largo=3\nok\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestEnglishProgramAndExitCode(t *testing.T) {
	var out bytes.Buffer
	code, err := runSource("pub fn main() -> u8 { let ok = true\n if ok { return 0u8 }\n return 1u8 }", &out, &out, nil)
	if err != nil || code != 0 {
		t.Fatalf("code=%d err=%v", code, err)
	}
}

func TestHolaExampleShape(t *testing.T) {
	src := "// brakvo:es\nprivado funcion suma(hasta: u64) -> u64 {\n sea total = 0u64\n para numero en 0..hasta { total = total + numero }\n retorna total\n}\npublico funcion main() needs { std.sys.Stdio } fails { std.sys.IoError } {\n sea total = suma(5u64)\n std.sys.Stdio.write_out(\"Hola, Puerto Rico. Esto es Brakvo. 0 + 1 + 2 + 3 + 4 = ${total}\\n\")?\n}\nprueba \"suma\" { afirma suma(5u64) == 10u64 }"
	got := runOK(t, src)
	if got != "Hola, Puerto Rico. Esto es Brakvo. 0 + 1 + 2 + 3 + 4 = 10\n" {
		t.Fatalf("got %q", got)
	}
	var out bytes.Buffer
	failures, err := runTests(src, &out, &out)
	if err != nil || failures != 0 || !strings.Contains(out.String(), "1/1") {
		t.Fatalf("tests failures=%d err=%v out=%q", failures, err, out.String())
	}
}

func TestCheckAndErrorsHaveLineColumn(t *testing.T) {
	if err := checkSource("pub fn main() { let x = }"); err == nil || !strings.Contains(err.Error(), "línea 1") {
		t.Fatalf("expected line/col error, got %v", err)
	}
	english = true
	defer func() { english = false }()
	if err := checkSource("pub fn main() { let x = }"); err == nil || !strings.Contains(err.Error(), "line 1") {
		t.Fatalf("expected English line/col error, got %v", err)
	}
}

func TestSecuritySandboxNoHostAccess(t *testing.T) {
	// No shell, network, environment or filesystem builtins exist in the core.
	for _, src := range []string{
		`pub fn main() { imprimir(leer_archivo("/etc/passwd")) }`,
		`pub fn main() { imprimir(env("HOME")) }`,
		`pub fn main() { ejecutar_comando("id") }`,
		`pub fn main() { red("https://example.com") }`,
		`pub fn main() { eval("1+1") }`,
		`pub fn main() { os.exit(0) }`,
	} {
		var out bytes.Buffer
		if _, err := runSource(src, &out, &out, nil); err == nil {
			t.Errorf("host access unexpectedly succeeded: %s -> %q", src, out.String())
		}
	}
}

func TestSecurityLimits(t *testing.T) {
	cases := map[string]string{
		"recursion":  "pub fn f(n) { return f(n + 1) }\npub fn main() { imprimir(f(0)) }",
		"index":      "pub fn main() { sea a = [1,2]\n imprimir(a[5]) }",
		"divzero":    "pub fn main() { imprimir(1 / 0) }",
		"modzero":    "pub fn main() { imprimir(1 % 0) }",
		"huge range": "pub fn main() { para i en 0..99999999 { } }",
		"undeclared": "pub fn main() { x = 3 }",
		"const":      "pub fn main() { constante x = 1\n x = 2 }",
		"type error": "pub fn main() { imprimir([1] - 2) }",
		"arity":      "pub fn f(a) { return a }\npub fn main() { imprimir(f()) }",
	}
	for name, src := range cases {
		var out bytes.Buffer
		if _, err := runSource(src, &out, &out, nil); err == nil {
			t.Errorf("%s: expected error, got success out=%q", name, out.String())
		}
	}
}

func TestTryCatchAndFail(t *testing.T) {
	src := `// brakvo:es
publico funcion main() {
    intenta {
        falla "boom"
    } captura e {
        imprimir("capturado")
    }
    imprimir("sigue")
}`
	if got := runOK(t, src); got != "capturado\nsigue\n" {
		t.Fatalf("got %q", got)
	}
}

func TestClosuresArraysMaps(t *testing.T) {
	src := `pub fn main() {
    let base = 40
    let add = fn(x) { return base + x }
    let xs = agregar([1, 2], 3)
    xs[0] = 10
    let m = {"a": add(2)}
    m["b"] = xs[0] + xs[2]
    imprimir("${m["a"]} ${m["b"]} ${claves(m)}")
}`
	if got := runOK(t, src); got != "42 13 [a, b]\n" {
		t.Fatalf("got %q", got)
	}
}
