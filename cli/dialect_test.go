package main

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestDialect(t *testing.T) {
	cases := []struct{ in, want string }{
		{"// razelang:es\r\nfuncion sea si sino retorna verdadero falso prueba afirma", "// razelang:es\r\nfn      let if else return  true      false test   assert"},
		{"// raze:es\nsi sino silla afirma2 r#si", "// raze:es\nif else silla afirma2 r#si"},
		{"// razelang:esp\nsi\n// razelang:es\nsino", "// razelang:esp\nsi\n// razelang:es\nsino"},
		{"// razelang:es\n// funcion sea\r\nsi", "// razelang:es\n// funcion sea\r\nif"},
		{`// razelang:es
"sea si" b"afirma" c"sea" r##"sino # si"## 'x' si`, `// razelang:es
"sea si" b"afirma" c"sea" r##"sino # si"## 'x' if`},
		{`// razelang:es
"${if true { "si" } else { r#"sino"# }} afirma" si`, `// razelang:es
"${if true { "si" } else { r#"sino"# }} afirma" if`},
		{`// razelang:es
"""
    si ${if true { "sino" } else { "sea" }} $afirma
    """
sino`, `// razelang:es
"""
    si ${if true { "sino" } else { "sea" }} $afirma
    """
else`},
	}
	for _, tt := range cases {
		b, err := toBlood([]byte(tt.in))
		if err != nil || string(b) != tt.want || len(b) != len(tt.in) {
			t.Errorf("got %q (%v), want %q", b, err, tt.want)
		}
	}
}
func TestKnownSpanishErrors(t *testing.T) {
	for _, tt := range []struct{ src, want string }{
		{"\xff", "UTF-8"},
		{"// razelang:es\nsea año = 1", "línea 2, columna 6"},
		{"// razelang:es\n\"hi", "línea 2, columna 1"},
		{"// razelang:es\n\"${ foo", "falta cerrar la interpolación"},
	} {
		_, err := toBlood([]byte(tt.src))
		if err == nil || !strings.Contains(err.Error(), tt.want) {
			t.Errorf("got %v; want %q", err, tt.want)
		}
	}
	if !strings.Contains(diagnosticHint("[check] rejected type_mismatch: expected u8"), "tipos no coinciden") {
		t.Error("missing Spanish type hint")
	}
}

func TestAliasesReference(t *testing.T) {
	raw, err := os.ReadFile("palabras.json")
	if err != nil {
		t.Fatal(err)
	}
	var m map[string]string
	if err := json.Unmarshal(raw, &m); err != nil {
		t.Fatal(err)
	}
	// Cuenta desde los datos: crecer palabras.json no rompe la prueba,
	// pero los alias de concurrencia tienen que seguir presentes.
	if len(m) < 32 {
		t.Fatalf("want at least 32 aliases, got %d", len(m))
	}
	for _, requerido := range []string{"asincrono", "esperar", "lanzar"} {
		if _, ok := m[requerido]; !ok {
			t.Fatalf("missing required alias %s", requerido)
		}
	}
	for from, to := range m {
		if len(from) < len(to) {
			t.Errorf("source offsets cannot fit %s -> %s", from, to)
		}
		got, err := toBlood([]byte("// brakvo:es\n" + from))
		if err != nil || strings.TrimSpace(strings.TrimPrefix(string(got), "// brakvo:es\n")) != to {
			t.Errorf("%s did not translate to %s: %q (%v)", from, to, got, err)
		}
	}
}

func TestExportNames(t *testing.T) {
	for _, good := range []string{"calcular", "_x", "blend4"} {
		if !safeExport(good) {
			t.Errorf("refused %q", good)
		}
	}
	for _, bad := range []string{"", "9a", "calcular-bien", "calcular\"", "ñ", strings.Repeat("a", 65)} {
		if safeExport(bad) {
			t.Errorf("accepted %q", bad)
		}
	}
}
