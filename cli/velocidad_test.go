// © 2026 Israel Requena Arzuaga. Licencia MIT (ver ../LICENSE).
package main

import (
	"bytes"
	"os"
	"testing"
)

// Etapa 5 velocidad (2026-12-29): benchmarks de los programas benchdata.
// Correr: go test -bench . -benchmem -run XXX
// Candado: antes/después con las mismas pruebas; si baja, no entra.
func benchArchivo(b *testing.B, nombre string) {
	src, err := os.ReadFile("benchdata/" + nombre)
	if err != nil {
		b.Fatal(err)
	}
	var out bytes.Buffer
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		out.Reset()
		if _, err := runSource(string(src), &out, &out, nil); err != nil {
			b.Fatal(err)
		}
	}
}

func BenchmarkBucle(b *testing.B)         { benchArchivo(b, "bucle.brakvo") }
func BenchmarkFib25(b *testing.B)         { benchArchivo(b, "fib25.brakvo") }
func BenchmarkPrimos(b *testing.B)        { benchArchivo(b, "primos.brakvo") }
func BenchmarkListasStrings(b *testing.B) { benchArchivo(b, "listas-strings.brakvo") }

func TestEtapa5Velocidad(t *testing.T) {
	src := "// brakvo:es\n" +
		"imprimir(entero8(127) + entero16(1000) + entero32(100000) + entero64(5))\n" +
		"imprimir(decimal32(1.5) + decimal64(2.5))\n" +
		"sea a = arreglo([3, 1, 4, 1, 5])\n" +
		"imprimir(a)\n" +
		"imprimir(largo(a))\n" +
		"imprimir(a[0] + a[-1])\n" +
		"imprimir(suma(a))\n" +
		"sea t = 0\n" +
		"para x en a { t = t + x }\n" +
		"imprimir(t)\n" +
		"imprimir(tipo(a))\n" +
		"sea d = arreglo([1.5, 2])\n" +
		"imprimir(suma(d))\n"
	got := runOK(t, src)
	want := "101132\n4.0\n[3, 1, 4, 1, 5]\n5\n8\n14\n14\narreglo\n3.5\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
	for _, c := range []struct{ src, patron string }{
		{"// brakvo:es\nimprimir(entero8(128))\n", "no cabe en entero8"},
		{"// brakvo:es\nimprimir(entero8(1.5))\n", "no cabe en entero8"},
		{"// brakvo:es\nsea a = arreglo([1, \"x\"])\n", "solo guarda números"},
		{"// brakvo:es\nsea a = arreglo([1])\nimprimir(a[5])\n", "fuera de rango"},
	} {
		var out bytes.Buffer
		_, err := runSource(c.src, &out, &out, nil)
		if err == nil || !contains(err.Error(), c.patron) {
			t.Fatalf("src %q: esperaba %q, err=%v", c.src, c.patron, err)
		}
	}
}

func contains(s, sub string) bool {
	return len(s) >= len(sub) && (func() bool {
		for i := 0; i+len(sub) <= len(s); i++ {
			if s[i:i+len(sub)] == sub {
				return true
			}
		}
		return false
	})()
}

// Suma de 1M: arreglo contiguo vs lista []any (mismo resultado).
func BenchmarkSumaArreglo1M(b *testing.B) {
	enteros := make([]int64, 1_000_000)
	for i := range enteros {
		enteros[i] = int64(i)
	}
	a := &arregloVal{enteros: enteros}
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		v, err := a.suma(pos{})
		if err != nil || v.(int64) != 499999500000 {
			b.Fatal(v, err)
		}
	}
}

func BenchmarkSumaLista1M(b *testing.B) {
	lista := make([]any, 1_000_000)
	for i := range lista {
		lista[i] = int64(i)
	}
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		v, err := sumaBuiltin(nil, []any{lista}, pos{})
		if err != nil || v.(int64) != 499999500000 {
			b.Fatal(v, err)
		}
	}
}
