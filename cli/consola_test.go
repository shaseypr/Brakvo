package main

import (
	"bytes"
	"strings"
	"testing"
)

func TestConsolaVariablesYExpresiones(t *testing.T) {
	var out bytes.Buffer
	in := strings.NewReader("sea x = 40\nx + 2\nimprimir(\"hola\")\nsalir\n")
	if code := correrConsola(in, &out); code != 0 {
		t.Fatalf("código %d", code)
	}
	s := out.String()
	if !strings.Contains(s, "42") || !strings.Contains(s, "hola") {
		t.Fatalf("salida inesperada: %q", s)
	}
	if strings.Count(s, "hola") != 1 {
		t.Fatalf("la salida se repitió: %q", s)
	}
}

func TestConsolaMultilineaYSistema(t *testing.T) {
	var out bytes.Buffer
	in := strings.NewReader("sistema\nsi verdadero {\n imprimir(\"vivo\")\n}\nsalir\n")
	if code := correrConsola(in, &out); code != 0 {
		t.Fatalf("código %d", code)
	}
	s := out.String()
	for _, want := range []string{"CMD", "PowerShell", "Terminal", "vivo"} {
		if !strings.Contains(s, want) {
			t.Fatalf("falta %q en %q", want, s)
		}
	}
}

func TestConsolaErrorNoMataSesion(t *testing.T) {
	var out bytes.Buffer
	in := strings.NewReader("1 / 0\n7 * 6\nsalir\n")
	if code := correrConsola(in, &out); code != 0 {
		t.Fatalf("código %d", code)
	}
	if !strings.Contains(out.String(), "42") {
		t.Fatalf("la sesión murió tras el error: %q", out.String())
	}
}
