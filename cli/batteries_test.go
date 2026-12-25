// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"bytes"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

func runCaps(t *testing.T, src string, caps capabilities, args []string) (string, error) {
	t.Helper()
	var out, errOut bytes.Buffer
	code, err := runSourceCaps(src, &out, &errOut, args, caps)
	if err == nil && code != 0 {
		err = &brakvoError{pos{1, 1}, "exit code " + strconv.Itoa(code)}
	}
	return out.String(), err
}

func TestBatteriesDeniedByDefault(t *testing.T) {
	for _, src := range []string{
		`pub fn main() { imprimir(archivos.leer("x.txt")) }`,
		`pub fn main() { archivos.escribir("x.txt", "hola") }`,
		`pub fn main() { imprimir(http.obtener("https://example.com")) }`,
		`pub fn main() { http.servidor(0, fn(r) { retorna "ok" }) }`,
		`pub fn main() { bd.abrir("datos") }`,
		`pub fn main() { ui.servir(0, "T", "texto") }`,
		`pub fn main() { sql.exec("SELECT 1") }`,
	} {
		if _, err := runCaps(t, src, capabilities{}, nil); err == nil {
			t.Errorf("battery access without capability unexpectedly succeeded: %s", src)
		}
	}
}

func TestFilesConfinedToBase(t *testing.T) {
	base := t.TempDir()
	src := `// brakvo:es
publico funcion main() {
    archivos.escribir("notas/hola.txt", "Hola, Juncos")
    imprimir(archivos.leer("notas/hola.txt"))
    imprimir(archivos.existe("notas/hola.txt"))
    imprimir(archivos.listar("notas"))
}`
	out, err := runCaps(t, src, capabilities{filesBase: base}, nil)
	if err != nil || out != "Hola, Juncos\nverdadero\n[hola.txt]\n" {
		t.Fatalf("out=%q err=%v", out, err)
	}
	for _, evil := range []string{"../fuera.txt", "/etc/passwd", "notas/../../fuera.txt"} {
		src := `pub fn main() { imprimir(archivos.leer("` + evil + `")) }`
		if _, err := runCaps(t, src, capabilities{filesBase: base}, nil); err == nil {
			t.Errorf("path escape unexpectedly succeeded: %s", evil)
		}
	}
	// Symlink que escapa de la base.
	outside := t.TempDir()
	if err := os.WriteFile(filepath.Join(outside, "secreto.txt"), []byte("secreto"), 0o644); err == nil {
		_ = os.Symlink(outside, filepath.Join(base, "escape"))
		src := `pub fn main() { imprimir(archivos.leer("escape/secreto.txt")) }`
		if _, err := runCaps(t, src, capabilities{filesBase: base}, nil); err == nil {
			t.Errorf("symlink escape unexpectedly succeeded")
		}
	}
}

func TestDBPersistsBetweenRuns(t *testing.T) {
	base := t.TempDir()
	caps := capabilities{filesBase: base}
	write := `// brakvo:es
publico funcion main() {
    bd.abrir("notas")
    bd.poner("saludo", "Hola, Puerto Rico")
    bd.poner("numero", 42)
    bd.poner("lista", [1, 2, 3])
    imprimir("guardado")
}`
	if out, err := runCaps(t, write, caps, nil); err != nil || out != "guardado\n" {
		t.Fatalf("write out=%q err=%v", out, err)
	}
	read := `// brakvo:es
publico funcion main() {
    bd.abrir("notas")
    imprimir("${bd.obtener("saludo")} ${bd.obtener("numero")} ${bd.obtener("lista")} ${bd.claves()}")
    bd.borrar("numero")
    imprimir(bd.obtener("numero"))
}`
	out, err := runCaps(t, read, caps, nil)
	if err != nil || out != "Hola, Puerto Rico 42 [1, 2, 3] [lista, numero, saludo]\nnulo\n" {
		t.Fatalf("read out=%q err=%v", out, err)
	}
	if _, err := os.Stat(filepath.Join(base, "notas.brakvodb.json")); err != nil {
		t.Fatalf("db file missing: %v", err)
	}
}

func TestHTTPClientLocalAndSSRFBlock(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		_, _ = w.Write([]byte("eco:" + r.Method + ":" + string(body)))
	}))
	defer srv.Close()
	src := `pub fn main() {
    sea r = http.publicar("` + srv.URL + `/saludo", "hola")
    imprimir("${r.estado} ${r.cuerpo}")
}`
	// Sin red local: bloqueado aunque haya --permitir-red (SSRF).
	if _, err := runCaps(t, src, capabilities{allowNetwork: true}, nil); err == nil {
		t.Fatalf("private/local destination was not blocked")
	}
	out, err := runCaps(t, src, capabilities{allowNetwork: true, allowLocal: true}, nil)
	if err != nil || out != "200 eco:POST:hola\n" {
		t.Fatalf("out=%q err=%v", out, err)
	}
}

func TestHTTPServerAndUI(t *testing.T) {
	// Servidor Brakvo: escucha 1 petición y retorna.
	src := `// brakvo:es
publico funcion main() {
    sea n = http.escuchar(18765, fn(peticion) {
        retorna {estado: 201, cuerpo: "ruta=" + peticion.ruta}
    }, 1)
    imprimir("atendidas=${n}")
}`
	done := make(chan string, 1)
	go func() {
		out, err := runCaps(t, src, capabilities{allowLocal: true}, nil)
		if err != nil {
			done <- "ERR " + err.Error()
			return
		}
		done <- out
	}()
	var resp *http.Response
	for i := 0; i < 50; i++ {
		r, err := http.Get("http://127.0.0.1:18765/hola")
		if err == nil {
			resp = r
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	if resp == nil {
		t.Fatal("brakvo http server did not answer")
	}
	body, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != 201 || string(body) != "ruta=/hola" {
		t.Fatalf("status=%d body=%q", resp.StatusCode, body)
	}
	select {
	case out := <-done:
		if out != "atendidas=1\n" {
			t.Fatalf("server out=%q", out)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("brakvo http server did not return after 1 request")
	}

	// UI: página escapada y servidor local de 1 petición.
	page, err := runCaps(t, `pub fn main() { imprimir(ui.pagina("<b>T</b>", "texto <script>", "Ir")) }`, capabilities{}, nil)
	if err != nil || !strings.Contains(page, "&lt;b&gt;T&lt;/b&gt;") || strings.Contains(page, "<script>") {
		t.Fatalf("ui page not escaped: %q err=%v", page, err)
	}
	uiSrc := `pub fn main() { imprimir(ui.escuchar(18766, "Hola <PR>", "Bienvenido", 1)) }`
	done2 := make(chan string, 1)
	go func() {
		out, err := runCaps(t, uiSrc, capabilities{allowUI: true}, nil)
		if err != nil {
			done2 <- "ERR " + err.Error()
			return
		}
		done2 <- out
	}()
	var uiBody string
	for i := 0; i < 50; i++ {
		r, err := http.Get("http://127.0.0.1:18766/?entrada=%3Cb%3Ex")
		if err == nil {
			raw, _ := io.ReadAll(r.Body)
			r.Body.Close()
			uiBody = string(raw)
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	if !strings.Contains(uiBody, "Hola &lt;PR&gt;") || !strings.Contains(uiBody, "Recibido: &lt;b&gt;x") {
		t.Fatalf("ui server body unexpected: %q", uiBody)
	}
	select {
	case out := <-done2:
		if out != "1\n" {
			t.Fatalf("ui out=%q", out)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("ui server did not return")
	}
}
