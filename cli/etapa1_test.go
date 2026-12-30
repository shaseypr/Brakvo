// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"bytes"
	"strings"
	"testing"
)

// Etapa 1 seguridad (2026-12-29): nulo seguro, ?., ?:, resultado entero! con ?,
// inmutable/mutable, errores con sugerencia. Misma salida que el playground.
func TestEtapa1Seguridad(t *testing.T) {
	src := "// brakvo:es\n" +
		"estructura Persona { nombre: texto, apodo: texto? }\n" +
		"funcion dividir(a, b) -> entero! {\n" +
		"    si b == 0 { falla \"no se puede dividir por cero\" }\n" +
		"    retorna a / b\n" +
		"}\n" +
		"funcion dobleSeguro(a, b) -> entero! {\n" +
		"    sea r = dividir(a, b)?\n" +
		"    retorna r * 2\n" +
		"}\n" +
		"sea apodo: texto? = nulo\n" +
		"imprimir(apodo ?: \"sin apodo\")\n" +
		"sea p = Persona{nombre: \"Israel\", apodo: nulo}\n" +
		"imprimir(p?.nombre ?: \"nadie\")\n" +
		"sea nadie: Persona? = nulo\n" +
		"imprimir(nadie?.nombre?.largo ?: 0)\n" +
		"imprimir(dividir(10, 2)?)\n" +
		"imprimir(dobleSeguro(10, 2)?)\n" +
		"imprimir(dividir(1, 0))\n" +
		"mutable contador = 0\n" +
		"contador += 1\n" +
		"inmutable fijo = 7\n" +
		"imprimir(\"${contador} ${fijo}\")\n"
	got := runOK(t, src)
	want := "sin apodo\nIsrael\n0\n5\n10\nfallo(no se puede dividir por cero)\n1 7\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestEtapa1Errores(t *testing.T) {
	casos := []struct{ src, patron string }{
		{"// brakvo:es\nsea nombre: texto = nulo\n", "declara texto?"},
		{"// brakvo:es\nfuncion dividir(a, b) -> entero! { si b == 0 { falla \"cero\" } retorna a / b }\nimprimir(dividir(1, 0)?)\n", "cero"},
		{"// brakvo:es\nsea nombre = \"Israel\"\nimprimir(nombree)\n", "¿quisiste decir nombre?"},
		{"// brakvo:es\ninmutable fijo = 7\nfijo = 8\n", "constante"},
		{"// brakvo:es\nsea apodo: texto? = nulo\nimprimir(apodo.largo)\n", "usa ?."},
	}
	for _, c := range casos {
		var out bytes.Buffer
		_, err := runSource(c.src, &out, &out, nil)
		if err == nil || !strings.Contains(err.Error(), c.patron) {
			t.Fatalf("src %q: esperaba error con %q, err=%v", c.src, c.patron, err)
		}
	}
	// verificar: opcional en operación sin ?: es error de tipos
	prog, err := parseProgram("// brakvo:es\nsea apodo: texto? = nulo\nsea n = apodo + \"x\"\n")
	if err != nil {
		t.Fatal(err)
	}
	if err := staticCheck(prog); err == nil || !strings.Contains(err.Error(), "?:") {
		t.Fatalf("verificar esperaba error ?:, err=%v", err)
	}
}
