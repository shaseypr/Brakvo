// © 2026 Israel Requena Arzuaga. Licencia MIT (ver ../LICENSE).
package main

import (
	"bytes"
	"strings"
	"testing"
)

// Paridad CLI/playground (bugs reportados 2026-12-29).
func TestParidadBugs20261229(t *testing.T) {
	src := "// brakvo:es\n" +
		"sea frutas = [\"china\", \"piña\"]\n" +
		"agregar(frutas, \"mango\")\n" +
		"sea a = 2\n" +
		"imprimir(\"Hay ${largo(frutas)} frutas\")\n" +
		"imprimir(7 / 2)\n" +
		"imprimir(6 / 2)\n" +
		"imprimir(\"Juncos\"[-1])\n" +
		"para i en 3..0 { imprimir(i) }\n" +
		"imprimir(rango(0, 3))\n" +
		"imprimir(0.1 + 0.2)\n" +
		"imprimir(\"$${a}\")\n" +
		"enumeracion Color { Rojo, Verde }\n" +
		"imprimir(Color.Rojo)\n"
	got := runOK(t, src)
	want := "Hay 3 frutas\n3.5\n3\ns\n3\n2\n1\n[0, 1, 2]\n0.3\n$2\nRojo\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestOverflowEntero(t *testing.T) {
	var out bytes.Buffer
	_, err := runSource("// brakvo:es\nimprimir(9223372036854775807 + 1)\n", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "desbordamiento") {
		t.Fatalf("esperaba error de desbordamiento, err=%v out=%q", err, out.String())
	}
}
