// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"bytes"
	"strings"
	"testing"
	"time"
)

// Etapa 3: asincrono/esperar/lanzar/canal (ES y EN), mismos resultados
// que el playground cooperativo.
func TestConcurrenciaES(t *testing.T) {
	src := "// brakvo:es\n" +
		"sea c = canal()\n" +
		"lanzar { enviar(c, 42) }\n" +
		"imprimir(recibir(c))\n" +
		"asincrono funcion doble(n) { retorna n * 2 }\n" +
		"imprimir(esperar doble(10) + esperar doble(20))\n" +
		"sea b = canal(2)\n" +
		"enviar(b, 1) enviar(b, 2) cerrar(b)\n" +
		"imprimir(recibir(b)) imprimir(recibir(b)) imprimir(recibir(b))\n" +
		"imprimir(esperar 7)\n"
	got := runOK(t, src)
	want := "42\n60\n1\n2\nnulo\n7\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestConcurrenciaEN(t *testing.T) {
	src := "// brakvo:en\n" +
		"async fn work(n) { return n + 1 }\n" +
		"print(await work(4))\n" +
		"let ch = channel()\n" +
		"spawn { send(ch, \"hi\") }\n" +
		"print(receive(ch))\n"
	got := runOK(t, src)
	want := "5\nhi\n"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

// Paralelismo de verdad en la CLI: dos dormir(120) a la vez no suman 240.
func TestConcurrenciaParalela(t *testing.T) {
	src := "// brakvo:es\n" +
		"asincrono funcion lenta(n) { dormir(120) retorna n }\n" +
		"sea a = lenta(1)\n" +
		"sea b = lenta(2)\n" +
		"imprimir(esperar a + esperar b)\n"
	inicio := time.Now()
	got := runOK(t, src)
	if got != "3\n" {
		t.Fatalf("got %q", got)
	}
	if d := time.Since(inicio); d > 220*time.Millisecond {
		t.Fatalf("no corrió en paralelo: %v", d)
	}
}

func TestConcurrenciaErrores(t *testing.T) {
	var out bytes.Buffer
	_, err := runSource("// brakvo:es\nasincrono funcion explota() { falla \"boom\" }\nimprimir(esperar explota())\n", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "boom") {
		t.Fatalf("esperaba boom, err=%v", err)
	}
	out.Reset()
	_, err = runSource("// brakvo:es\nlanzar { falla \"sin esperar\" }\nimprimir(\"main\")\n", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "sin esperar") {
		t.Fatalf("error de tarea lanzada debe reportarse al final, err=%v out=%q", err, out.String())
	}
	out.Reset()
	_, err = runSource("// brakvo:es\nsea c = canal(1)\ncerrar(c)\nenviar(c, 1)\n", &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), "canal cerrado") {
		t.Fatalf("esperaba canal cerrado, err=%v", err)
	}
}
