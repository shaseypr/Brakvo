// Brakvo — pruebas de paquetes de la comunidad.
package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// tarGz arma un .tar.gz como los de GitHub: todo bajo una carpeta raíz.
func tarGz(t *testing.T, raiz string, archivos map[string]string) []byte {
	t.Helper()
	var buf bytes.Buffer
	gz := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gz)
	escribir := func(nombre string, cuerpo []byte, modo byte) {
		if err := tw.WriteHeader(&tar.Header{Name: nombre, Mode: 0o644, Size: int64(len(cuerpo)), Typeflag: modo}); err != nil {
			t.Fatalf("header %s: %v", nombre, err)
		}
		if modo == tar.TypeReg {
			if _, err := tw.Write(cuerpo); err != nil {
				t.Fatalf("write %s: %v", nombre, err)
			}
		}
	}
	escribir(raiz+"/", nil, tar.TypeDir)
	nombres := make([]string, 0, len(archivos))
	for n := range archivos {
		nombres = append(nombres, n)
	}
	for _, n := range nombres {
		escribir(raiz+"/"+n, []byte(archivos[n]), tar.TypeReg)
	}
	if err := tw.Close(); err != nil {
		t.Fatalf("tar: %v", err)
	}
	if err := gz.Close(); err != nil {
		t.Fatalf("gzip: %v", err)
	}
	return buf.Bytes()
}

func manifiestoPrueba(nombre, version, principal string) string {
	m := map[string]any{
		"nombre":      nombre,
		"usuario":     "prueba",
		"version":     version,
		"descripcion": "Paquete de prueba para las pruebas del gestor.",
		"principal":   principal,
		"licencia":    "MIT",
		"autor":       "Israel Requena Arzuaga",
	}
	datos, _ := json.MarshalIndent(m, "", "  ")
	return string(datos) + "\n"
}

// servidorPaquetes imita a GitHub: índice + tarballs por rama y por etiqueta.
type servidorPaquetes struct {
	*httptest.Server
	tarballs map[string][]byte
	indice   []byte
}

func nuevoServidorPaquetes(t *testing.T) *servidorPaquetes {
	t.Helper()
	sp := &servidorPaquetes{tarballs: map[string][]byte{}}
	mux := http.NewServeMux()
	mux.HandleFunc("/indice.json", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if sp.indice == nil {
			http.Error(w, "sin índice", http.StatusNotFound)
			return
		}
		w.Write(sp.indice)
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if datos, ok := sp.tarballs[r.URL.Path]; ok {
			w.Header().Set("Content-Type", "application/x-gzip")
			w.Write(datos)
			return
		}
		http.Error(w, "no está", http.StatusNotFound)
	})
	sp.Server = httptest.NewServer(mux)
	t.Cleanup(sp.Close)
	return sp
}

func (sp *servidorPaquetes) publicarIndice(t *testing.T, entradas ...entradaIndice) {
	t.Helper()
	ix := indice{Registro: "Brakvo", VersionFormato: 1, Actualizado: "2027-01-02", Paquetes: entradas}
	datos, err := json.Marshal(ix)
	if err != nil {
		t.Fatalf("índice: %v", err)
	}
	sp.indice = datos
}

// proyectoDePrueba prepara un proyecto limpio y apunta el CLI a este servidor.
func proyectoDePrueba(t *testing.T, sp *servidorPaquetes) string {
	t.Helper()
	dir := t.TempDir()
	t.Setenv("BRAKVO_INDICE", sp.URL+"/indice.json")
	t.Setenv("BRAKVO_PAQUETES_DESCARGA", sp.URL)
	t.Setenv("GITHUB_TOKEN", "")
	english = false
	return dir
}

func TestPartirEspecificacion(t *testing.T) {
	casos := []struct {
		entrada, usuario, paquete, version string
		falla                              bool
	}{
		{"shaseypr/juego", "shaseypr", "juego", "", false},
		{"ShaseyPR/Juego", "shaseypr", "juego", "", false},
		{"shaseypr/juego@0.1.0", "shaseypr", "juego", "0.1.0", false},
		{"https://github.com/shaseypr/juego", "shaseypr", "juego", "", false},
		{"https://github.com/shaseypr/juego.git", "shaseypr", "juego", "", false},
		{"github.com/shaseypr/juego@1.2.3-beta", "shaseypr", "juego", "1.2.3-beta", false},
		{"shaseypr", "", "", "", true},
		{"shaseypr/juego/extra", "", "", "", true},
		{"../juego", "", "", "", true},
		{"shaseypr/juego@nada", "", "", "", true},
	}
	for _, c := range casos {
		u, p, v, err := partirEspecificacion(c.entrada)
		if c.falla {
			if err == nil {
				t.Errorf("%q: esperaba error", c.entrada)
			}
			continue
		}
		if err != nil {
			t.Errorf("%q: %v", c.entrada, err)
			continue
		}
		if u != c.usuario || p != c.paquete || v != c.version {
			t.Errorf("%q => %q/%q@%q", c.entrada, u, p, v)
		}
	}
}

func TestPartirSpecPaquete(t *testing.T) {
	si := []string{"usuario/paquete", "shaseypr/juego-espacial", "a/b"}
	no := []string{"./x.brakvo", "x.brakvo", "sub/x.brakvo", "../x", "a/b/c", "usuario/paquete@1.0.0", "matematicas", "sub\\x.brakvo"}
	for _, s := range si {
		if _, _, ok := partirSpecPaquete(s); !ok {
			t.Errorf("%q debería ser paquete", s)
		}
	}
	for _, s := range no {
		if _, _, ok := partirSpecPaquete(s); ok {
			t.Errorf("%q no debería ser paquete", s)
		}
	}
}

func TestExtraerTarGzRechazaRutasInseguras(t *testing.T) {
	destino := t.TempDir()
	if _, err := extraerTarGz(tarGz(t, "repo-sha", map[string]string{"../malo.brakvo": "x"}), destino); err == nil {
		t.Error("salida con ..: esperaba rechazo")
	}
	// Ruta absoluta de verdad (sin la carpeta raíz que mete GitHub).
	var absBuf bytes.Buffer
	absGz := gzip.NewWriter(&absBuf)
	absTw := tar.NewWriter(absGz)
	cuerpo := []byte("x")
	absTw.WriteHeader(&tar.Header{Name: "/etc/malo.brakvo", Typeflag: tar.TypeReg, Mode: 0o644, Size: int64(len(cuerpo))})
	absTw.Write(cuerpo)
	absTw.Close()
	absGz.Close()
	if _, err := extraerTarGz(absBuf.Bytes(), destino); err == nil {
		t.Error("absoluta: esperaba rechazo")
	}
	// Symlink: se arma a mano porque el ayudante solo escribe archivos.
	var buf bytes.Buffer
	gz := gzip.NewWriter(&buf)
	tw := tar.NewWriter(gz)
	tw.WriteHeader(&tar.Header{Name: "repo-sha/", Typeflag: tar.TypeDir, Mode: 0o755})
	tw.WriteHeader(&tar.Header{Name: "repo-sha/enlace", Typeflag: tar.TypeSymlink, Linkname: "/etc/passwd", Mode: 0o777})
	tw.Close()
	gz.Close()
	if _, err := extraerTarGz(buf.Bytes(), destino); err == nil {
		t.Error("symlink: esperaba rechazo")
	}
	if _, err := extraerTarGz([]byte("no es gzip"), destino); err == nil {
		t.Error("basura: esperaba rechazo")
	}
}

func TestExtraerTarGzQuitaCarpetaRaiz(t *testing.T) {
	destino := t.TempDir()
	datos := tarGz(t, "repo-abc123", map[string]string{"principal.brakvo": "imprimir(1)", "sub/x.brakvo": "imprimir(2)"})
	archivos, err := extraerTarGz(datos, destino)
	if err != nil {
		t.Fatalf("extraer: %v", err)
	}
	if len(archivos) != 2 || archivos[0] != "principal.brakvo" || archivos[1] != "sub/x.brakvo" {
		t.Fatalf("archivos=%v", archivos)
	}
	if _, err := os.Stat(filepath.Join(destino, "principal.brakvo")); err != nil {
		t.Fatalf("no quedó el archivo: %v", err)
	}
}

// TestInstalarUsarQuitar es el camino completo: instalar desde un "GitHub"
// real por HTTP, importar el paquete con usar "usuario/paquete", ejecutarlo,
// listarlo y quitarlo.
func TestInstalarUsarQuitar(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)

	manifiesto := manifiestoPrueba("juego", "0.1.0", "principal.brakvo")
	principal := "// brakvo:es\nfuncion saludar(nombre) { retorna \"hola \" + nombre }\n"
	paquete := tarGz(t, "juego-abc", map[string]string{
		manifiestoPaquete:  manifiesto,
		"principal.brakvo": principal,
	})
	sp.tarballs["/prueba/juego/tar.gz/HEAD"] = paquete
	sp.tarballs["/prueba/juego/tar.gz/refs/tags/v0.1.0"] = paquete
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "juego", Version: "0.1.0", Licencia: "MIT"})

	o := opcionesInstalar{carpeta: proy}
	if err := instalarPaquete("prueba/juego", o); err != nil {
		t.Fatalf("instalar: %v", err)
	}
	if _, err := os.Stat(filepath.Join(proy, carpetaPaquetes, "prueba", "juego", "principal.brakvo")); err != nil {
		t.Fatalf("no se instaló el principal: %v", err)
	}
	bl, err := leerBloqueo(proy)
	if err != nil {
		t.Fatalf("bloqueo: %v", err)
	}
	e, ok := bl.Paquetes["prueba/juego"]
	if !ok || e.Version != "0.1.0" || e.Principal != "principal.brakvo" {
		t.Fatalf("bloqueo inesperado: %+v", bl.Paquetes)
	}
	sha, err := sha256Canonico([]byte(manifiesto))
	if err != nil || e.Sha256 != sha {
		t.Fatalf("sha del bloqueo %q, esperaba %q (%v)", e.Sha256, sha, err)
	}

	// El programa usa el paquete como módulo: usar "prueba/juego".
	prog := "// brakvo:es\nusar \"prueba/juego\"\nimprimir(juego.saludar(\"mundo\"))\n"
	var out bytes.Buffer
	if _, err := runSourceCaps(prog, &out, &out, nil, capabilities{baseDir: proy}); err != nil {
		t.Fatalf("usar el paquete: %v\nsalida: %s", err, out.String())
	}
	if !strings.Contains(out.String(), "hola mundo") {
		t.Fatalf("salida inesperada: %q", out.String())
	}

	// listar
	if code := paqueteListar([]string{"--carpeta", proy}); code != 0 {
		t.Fatalf("listar devolvió %d", code)
	}

	// quitar
	if code := paqueteQuitar([]string{"prueba/juego", "--carpeta", proy}); code != 0 {
		t.Fatalf("quitar devolvió %d", code)
	}
	if _, err := os.Stat(filepath.Join(proy, carpetaPaquetes, "prueba", "juego")); !os.IsNotExist(err) {
		t.Fatalf("el paquete sigue en disco: %v", err)
	}
	bl, _ = leerBloqueo(proy)
	if len(bl.Paquetes) != 0 {
		t.Fatalf("el bloqueo conserva entradas: %+v", bl.Paquetes)
	}
	// Y ahora usar el paquete da el error claro.
	_, err = runSourceCaps(prog, &out, &out, nil, capabilities{baseDir: proy})
	if err == nil || !strings.Contains(err.Error(), "no está instalado") {
		t.Fatalf("esperaba error de paquete no instalado, dieron %v", err)
	}
}

func TestInstalarPorVersionYRechazoDeHuella(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	manifiesto := manifiestoPrueba("juego", "0.2.0", "principal.brakvo")
	sp.tarballs["/prueba/juego/tar.gz/refs/tags/v0.2.0"] = tarGz(t, "juego-def", map[string]string{
		manifiestoPaquete:  manifiesto,
		"principal.brakvo": "// brakvo:es\nfuncion hola() { retorna 1 }\n",
	})
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "juego", Version: "0.2.0", Sha256: strings.Repeat("0", 64)})

	// El índice dice otra huella: no se instala sin --forzar.
	if err := instalarPaquete("prueba/juego", opcionesInstalar{carpeta: proy}); err == nil {
		t.Fatal("esperaba rechazo por huella distinta")
	}
	if _, err := os.Stat(filepath.Join(proy, carpetaPaquetes, "prueba", "juego")); !os.IsNotExist(err) {
		t.Fatal("se instaló a pesar de la huella")
	}

	// Con --forzar sí, y queda anotada la versión pedida.
	if err := instalarPaquete("prueba/juego@0.2.0", opcionesInstalar{carpeta: proy, forzar: true}); err != nil {
		t.Fatalf("instalar con --forzar: %v", err)
	}
	bl, _ := leerBloqueo(proy)
	if bl.Paquetes["prueba/juego"].Version != "0.2.0" {
		t.Fatalf("versión inesperada: %+v", bl.Paquetes)
	}

	// Versión pedida distinta a la del manifiesto: error.
	if err := instalarPaquete("prueba/juego@9.9.9", opcionesInstalar{carpeta: proy, forzar: true}); err == nil {
		t.Fatal("esperaba error por versión que no existe")
	}
}

func TestInstalarSinManifiesto(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	sp.tarballs["/prueba/suelto/tar.gz/HEAD"] = tarGz(t, "suelto-abc", map[string]string{
		"principal.brakvo": "// brakvo:es\nimprimir(1)\n",
	})
	err := instalarPaquete("prueba/suelto", opcionesInstalar{carpeta: proy})
	if err == nil || !strings.Contains(err.Error(), manifiestoPaquete) {
		t.Fatalf("esperaba error pidiendo el manifiesto, dieron %v", err)
	}
}

func TestInstalarRepoInexistente(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	err := instalarPaquete("prueba/nada", opcionesInstalar{carpeta: proy})
	if err == nil || !strings.Contains(err.Error(), "no pude bajar el paquete") {
		t.Fatalf("esperaba error de descarga, dieron %v", err)
	}
}

func TestInstalarDesdeBloqueo(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	manifiesto := manifiestoPrueba("juego", "0.1.0", "principal.brakvo")
	sp.tarballs["/prueba/juego/tar.gz/refs/tags/v0.1.0"] = tarGz(t, "juego-abc", map[string]string{
		manifiestoPaquete:  manifiesto,
		"principal.brakvo": "// brakvo:es\nfuncion hola() { retorna 1 }\n",
	})
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "juego", Version: "0.1.0"})
	// Proyecto recién bajado: solo el registro, sin la carpeta de paquetes.
	if err := anotarEnBloqueo(proy, "prueba/juego", entradaBloqueo{Version: "0.1.0", Principal: "principal.brakvo"}); err != nil {
		t.Fatalf("anotar: %v", err)
	}
	if code := paqueteInstalar([]string{"--carpeta", proy}); code != 0 {
		t.Fatalf("instalar desde el registro devolvió %d", code)
	}
	if _, err := os.Stat(filepath.Join(proy, carpetaPaquetes, "prueba", "juego", "principal.brakvo")); err != nil {
		t.Fatalf("no se instaló: %v", err)
	}
}

func TestBuscarEnIndice(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	_ = proy
	sp.publicarIndice(t,
		entradaIndice{Usuario: "prueba", Nombre: "juego-espacial", Version: "0.1.0", Descripcion: "Juego de naves", Licencia: "MIT"},
		entradaIndice{Usuario: "prueba", Nombre: "graficas", Version: "0.2.0", Descripcion: "Gráficas 3D", Licencia: "MIT"},
	)
	if code := paqueteBuscar([]string{"juego"}); code != 0 {
		t.Fatalf("buscar devolvió %d", code)
	}
	if code := paqueteBuscar([]string{"no-existe-nada"}); code != 0 {
		t.Fatalf("buscar sin resultados devolvió %d", code)
	}
}

func TestPublicarValidaYEscribeEntrada(t *testing.T) {
	dir := t.TempDir()
	english = false
	manifiesto := manifiestoPrueba("juego", "0.1.0", "principal.brakvo")
	if err := os.WriteFile(filepath.Join(dir, manifiestoPaquete), []byte(manifiesto), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, "principal.brakvo"), []byte("// brakvo:es\nfuncion hola() { retorna 1 }\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if code := paquetePublicar([]string{dir}); code != 0 {
		t.Fatalf("publicar devolvió %d", code)
	}
	raw, err := os.ReadFile(filepath.Join(dir, "publicacion.json"))
	if err != nil {
		t.Fatalf("no escribió publicacion.json: %v", err)
	}
	var e entradaIndice
	if err := json.Unmarshal(raw, &e); err != nil {
		t.Fatalf("publicacion.json inválido: %v", err)
	}
	if e.Usuario != "prueba" || e.Nombre != "juego" || e.Version != "0.1.0" || e.Sha256 == "" {
		t.Fatalf("entrada inesperada: %+v", e)
	}

	// Sin principal en el disco: falla con mensaje claro.
	dir2 := t.TempDir()
	os.WriteFile(filepath.Join(dir2, manifiestoPaquete), []byte(manifiesto), 0o644)
	if code := paquetePublicar([]string{dir2}); code == 0 {
		t.Fatal("publicar sin principal debería fallar")
	}

	// Manifiesto sin licencia: falla.
	dir3 := t.TempDir()
	sinLic := strings.Replace(manifiesto, "\"licencia\": \"MIT\"", "\"licencia\": \"\"", 1)
	os.WriteFile(filepath.Join(dir3, manifiestoPaquete), []byte(sinLic), 0o644)
	os.WriteFile(filepath.Join(dir3, "principal.brakvo"), []byte("// brakvo:es\n"), 0o644)
	if code := paquetePublicar([]string{dir3}); code == 0 {
		t.Fatal("publicar sin licencia debería fallar")
	}
}

func TestSha256CanonicoEstable(t *testing.T) {
	a := []byte("{\"nombre\":\"x\",\"version\":\"1.0.0\"}")
	b := []byte("{\n  \"version\": \"1.0.0\",\n  \"nombre\": \"x\"\n}\n")
	sa, err1 := sha256Canonico(a)
	sb, err2 := sha256Canonico(b)
	if err1 != nil || err2 != nil {
		t.Fatal(err1, err2)
	}
	if sa != sb {
		t.Fatalf("la huella cambia con el formato: %s != %s", sa, sb)
	}
	suma := sha256.Sum256([]byte("{\"nombre\":\"x\",\"version\":\"1.0.0\"}"))
	if sa != hex.EncodeToString(suma[:]) {
		t.Fatalf("huella inesperada: %s", sa)
	}
}

func TestBrakvoSuficiente(t *testing.T) {
	casos := []struct {
		minimo string
		ok     bool
		falla  bool
	}{
		{"0.4.0", true, false},
		{"0.3.0", true, false},
		{"0.5.0", false, false},
		{">=0.4.0", true, false},
		{"basura", false, true},
	}
	for _, c := range casos {
		ok, err := brakvoSuficiente(c.minimo)
		if c.falla {
			if err == nil {
				t.Errorf("%q: esperaba error", c.minimo)
			}
			continue
		}
		if err != nil {
			t.Errorf("%q: %v", c.minimo, err)
			continue
		}
		if ok != c.ok {
			t.Errorf("%q => %v, esperaba %v", c.minimo, ok, c.ok)
		}
	}
}

func TestHostsPermitidosYRechazo(t *testing.T) {
	hosts := hostsPermitidos()
	if !hosts["codeload.github.com"] || hosts["malo.example"] {
		t.Fatalf("lista de hosts inesperada: %v", hosts)
	}
	if _, err := descargar("http://malo.example/x", "", hosts); err == nil {
		t.Fatal("esperaba rechazo de host no permitido")
	}
	if _, err := descargar("ftp://codeload.github.com/x", "", hosts); err == nil {
		t.Fatal("esperaba rechazo de esquema")
	}
}

var _ = fmt.Sprintf

// TestPaqueteEnBinarioCompilado: un programa que usa un paquete instalado
// compila y corre lejos, sin Brakvo ni la carpeta de paquetes al lado.
func TestPaqueteEnBinarioCompilado(t *testing.T) {
	if findGo() == "" {
		t.Skip("Go toolchain not available for compile test")
	}
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	manifiesto := manifiestoPrueba("dados", "0.1.0", "principal.brakvo")
	paquete := tarGz(t, "dados-abc", map[string]string{
		manifiestoPaquete:  manifiesto,
		"principal.brakvo": "// brakvo:es\nfuncion tirar() { retorna 6 }\n",
	})
	sp.tarballs["/prueba/dados/tar.gz/refs/tags/v0.1.0"] = paquete
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "dados", Version: "0.1.0"})
	if err := instalarPaquete("prueba/dados", opcionesInstalar{carpeta: proy}); err != nil {
		t.Fatalf("instalar: %v", err)
	}
	src := "// brakvo:es\nusar \"prueba/dados\"\nimprimir(\"salió \" + texto(dados.tirar()))\n"
	main := filepath.Join(proy, "juego.brakvo")
	if err := os.WriteFile(main, []byte(src), 0o644); err != nil {
		t.Fatal(err)
	}
	bin := filepath.Join(t.TempDir(), "juego")
	method, err := compileProgramBase([]byte(src), bin, compileOptions{}, proy, filepath.Base(main))
	if err != nil {
		t.Fatalf("compilar: %v", err)
	}
	if !strings.Contains(method, "embebido") {
		t.Fatalf("método=%q, esperaba la ruta embebida", method)
	}
	// El binario corre en una carpeta vacía: el paquete viaja dentro.
	cmd := exec.Command(bin)
	cmd.Dir = t.TempDir()
	raw, err := cmd.CombinedOutput()
	if err != nil || string(raw) != "salió 6\n" {
		t.Fatalf("binario con paquete: out=%q err=%v", raw, err)
	}
}

// TestPaqueteDesdeSubcarpeta: un módulo dentro de una subcarpeta importa el
// paquete con la forma corta; la ruta relativa tiene que resolverse bien.
func TestPaqueteDesdeSubcarpeta(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	paquete := tarGz(t, "dados-abc", map[string]string{
		manifiestoPaquete:  manifiestoPrueba("dados", "0.1.0", "principal.brakvo"),
		"principal.brakvo": "// brakvo:es\nfuncion tirar() { retorna 6 }\n",
	})
	sp.tarballs["/prueba/dados/tar.gz/refs/tags/v0.1.0"] = paquete
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "dados", Version: "0.1.0"})
	if err := instalarPaquete("prueba/dados", opcionesInstalar{carpeta: proy}); err != nil {
		t.Fatalf("instalar: %v", err)
	}
	sub := filepath.Join(proy, "sub")
	if err := os.MkdirAll(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	modulo := "// brakvo:es\nusar \"prueba/dados\"\nfuncion jugar() { retorna dados.tirar() }\n"
	if err := os.WriteFile(filepath.Join(sub, "modulo.brakvo"), []byte(modulo), 0o644); err != nil {
		t.Fatal(err)
	}
	prog := "// brakvo:es\nusar \"./sub/modulo.brakvo\"\nimprimir(\"salió \" + texto(modulo.jugar()))\n"
	var out bytes.Buffer
	if _, err := runSourceCaps(prog, &out, &out, nil, capabilities{baseDir: proy}); err != nil {
		t.Fatalf("subcarpeta: %v\nsalida: %s", err, out.String())
	}
	if !strings.Contains(out.String(), "salió 6") {
		t.Fatalf("salida inesperada: %q", out.String())
	}
}

// TestInstalarSinTag: el índice dice 0.1.0 pero el autor no etiquetó; la rama
// sirve mientras el manifiesto diga 0.1.0, y se rechaza si dice otra versión.
func TestInstalarSinTag(t *testing.T) {
	sp := nuevoServidorPaquetes(t)
	proy := proyectoDePrueba(t, sp)
	sp.tarballs["/prueba/sintag/tar.gz/HEAD"] = tarGz(t, "sintag-abc", map[string]string{
		manifiestoPaquete:  manifiestoPrueba("sintag", "0.1.0", "principal.brakvo"),
		"principal.brakvo": "// brakvo:es\nfuncion hola() { retorna 1 }\n",
	})
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "sintag", Version: "0.1.0"})
	if err := instalarPaquete("prueba/sintag", opcionesInstalar{carpeta: proy}); err != nil {
		t.Fatalf("instalar sin tag: %v", err)
	}
	bl, _ := leerBloqueo(proy)
	if bl.Paquetes["prueba/sintag"].Version != "0.1.0" {
		t.Fatalf("versión inesperada: %+v", bl.Paquetes)
	}

	// La rama ya va por 0.2.0: no se cuela como 0.1.0.
	proy2 := proyectoDePrueba(t, sp)
	sp.tarballs["/prueba/otro/tar.gz/HEAD"] = tarGz(t, "otro-abc", map[string]string{
		manifiestoPaquete:  manifiestoPrueba("otro", "0.2.0", "principal.brakvo"),
		"principal.brakvo": "// brakvo:es\nfuncion hola() { retorna 1 }\n",
	})
	sp.publicarIndice(t, entradaIndice{Usuario: "prueba", Nombre: "otro", Version: "0.1.0"})
	err := instalarPaquete("prueba/otro", opcionesInstalar{carpeta: proy2})
	if err == nil || !strings.Contains(err.Error(), "0.2.0") {
		t.Fatalf("esperaba error de versión, dieron %v", err)
	}
}
