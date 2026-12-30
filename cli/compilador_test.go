// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// El Go generado solo lleva los helpers bk* que el programa usa: fib no
// indexa listas ni usa mapas, así que esos helpers no viajan.
func TestHelpersRecortados(t *testing.T) {
	goSrc, reason := transpileProgram(fibSrc)
	if reason != "" {
		t.Fatalf("fib debio transpilar: %s", reason)
	}
	for _, want := range []string{"func bkPrint", "func bkFormat", "func bkParseArgs"} {
		if !strings.Contains(goSrc, want) {
			t.Errorf("falta helper usado %q", want)
		}
	}
	for _, unwanted := range []string{"func bkIndex", "func bkKeys", "func bkRangeList", "func bkSetMember"} {
		if strings.Contains(goSrc, unwanted) {
			t.Errorf("helper sin usar %q viajo en el Go generado", unwanted)
		}
	}
	if len(goSrc) > 6000 {
		t.Errorf("Go generado de fib = %d bytes; con recorte debe ser < 6000 (antes ~14000)", len(goSrc))
	}
}

// Un programa que sí usa listas/mapas/largo/absoluto decimal/módulo
// decimal compila y corre igual con los helpers recortados, incluso con
// texto que parece código Go (no debe romper los imports).
func TestHelpersRecortadosCompilaYCorre(t *testing.T) {
	src := "// brakvo:es\n" +
		"publico funcion main() {\n" +
		"    sea nums = [3, 1, 4]\n" +
		"    sea isla = {\"pueblo\": \"Juncos\"}\n" +
		"    imprimir(\"sort. math. bkIndex\", nums[1] + largo(nums), isla[\"pueblo\"], absoluto(0.0 - 2.5), 7.5 % 2.0)\n" +
		"}\n"
	method, out := compileAndRun(t, src, compileOptions{})
	if !strings.Contains(method, "transpilado") {
		t.Fatalf("metodo no transpilado: %s", method)
	}
	if out != "sort. math. bkIndex 4 Juncos 2.5 1.5\n" {
		t.Fatalf("salida compilada %q", out)
	}
}

// Recompilar el mismo programa exacto usa la caché (sin go build) y el
// binario corre igual; cambiar la fuente o apagar la caché recompila.
func TestCacheCompilacion(t *testing.T) {
	if findGo() == "" {
		t.Skip("Go toolchain not available for compile test")
	}
	t.Setenv("BRAKVO_CACHE_DIR", t.TempDir())
	t.Setenv("BRAKVO_SIN_CACHE", "")
	dir := t.TempDir()
	bin := filepath.Join(dir, "programa")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	src := []byte("// brakvo:es\npublico funcion main() { imprimir(\"hola cache\") }\n")

	method1, err := compileProgram(src, bin, compileOptions{})
	if err != nil {
		t.Fatalf("primera compilacion: %v", err)
	}
	if strings.Contains(method1, "caché") {
		t.Fatalf("primera compilacion no debio salir de cache: %s", method1)
	}
	method2, err := compileProgram(src, bin, compileOptions{})
	if err != nil {
		t.Fatalf("segunda compilacion: %v", err)
	}
	if !strings.Contains(method2, "caché") || !strings.Contains(method2, "transpilado") {
		t.Fatalf("segunda compilacion debio salir de cache transpilada: %s", method2)
	}
	raw, err := exec.Command(bin).CombinedOutput()
	if err != nil || string(raw) != "hola cache\n" {
		t.Fatalf("binario de cache: out=%q err=%v", raw, err)
	}

	// Fuente distinta: clave distinta, compila de verdad.
	otro := []byte("// brakvo:es\npublico funcion main() { imprimir(\"otro\") }\n")
	method3, err := compileProgram(otro, bin, compileOptions{})
	if err != nil {
		t.Fatalf("compilacion distinta: %v", err)
	}
	if strings.Contains(method3, "caché") {
		t.Fatalf("fuente distinta no debio salir de cache: %s", method3)
	}

	// BRAKVO_SIN_CACHE=1 apaga la caché aunque el programa ya esté.
	t.Setenv("BRAKVO_SIN_CACHE", "1")
	method4, err := compileProgram(src, bin, compileOptions{})
	if err != nil {
		t.Fatalf("compilacion sin cache: %v", err)
	}
	if strings.Contains(method4, "caché") {
		t.Fatalf("BRAKVO_SIN_CACHE=1 debio recompilar: %s", method4)
	}
	if _, err := os.Stat(bin); err != nil {
		t.Fatalf("binario final no existe: %v", err)
	}
}
