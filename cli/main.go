// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// Copyright © 2026 Israel Requena Arzuaga. Licencia MIT (ver ../LICENSE y ../NOTICE.md).
package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

const version = "Brakvo 0.3.0-dev.1 (núcleo independiente, sin Blood)"

const help = `Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.

  brakvo ejecutar archivo.brakvo [-- argumentos]
  brakvo verificar archivo.brakvo
  brakvo probar archivo.brakvo
  brakvo traducir archivo.brakvo   (legado: sintaxis tipo Blood, opcional)
  brakvo --version
  brakvo --lang=en --help

Español con // brakvo:es en la primera línea; inglés sin encabezado.
Núcleo propio independiente: no necesita Blood ni BRAKVO_BLOOD.
Sandbox por defecto: los programas .brakvo no tienen acceso a shell,
red, variables de entorno ni archivos. Solo corren cuando tú lo pides.
`

const helpEN = `Brakvo — a super-safe language created in Juncos, Puerto Rico.
Owner: Israel Requena Arzuaga, from Juncos, Puerto Rico.

  brakvo run file.brakvo [-- arguments]
  brakvo check file.brakvo
  brakvo test file.brakvo
  brakvo translate file.brakvo   (legacy: Blood-like syntax, optional)
  brakvo --version
  brakvo --lang=es --help

Spanish with // brakvo:es on line one; English with no header.
Independent core: no Blood and no BRAKVO_BLOOD required.
Sandbox by default: .brakvo programs have no shell, network,
environment-variable or filesystem access. They run only when you ask.
`

var english bool

func lang(es, en string) string {
	if english {
		return en
	}
	return es
}

func fail(msg string, args ...any) int {
	fmt.Fprintln(os.Stderr, "Brakvo: "+fmt.Sprintf(msg, args...))
	return 2
}

// readSource validates the input path: regular file only, 8 MiB cap, and a
// symlink must resolve to a regular file. Error messages do not leak
// internal absolute paths. Nothing executes here.
func readSource(path string) ([]byte, error) {
	if path == "" || strings.ContainsRune(path, 0) {
		return nil, fmt.Errorf("%s", lang("ruta de archivo inválida", "invalid file path"))
	}
	info, err := os.Lstat(path)
	if err != nil {
		return nil, fmt.Errorf("%s", lang("no pude abrir el archivo indicado", "could not open the given file"))
	}
	if info.Mode()&os.ModeSymlink != 0 {
		target, err := filepath.EvalSymlinks(path)
		if err != nil {
			return nil, fmt.Errorf("%s", lang("enlace simbólico inválido", "invalid symlink"))
		}
		info, err = os.Stat(target)
		if err != nil || !info.Mode().IsRegular() {
			return nil, fmt.Errorf("%s", lang("el enlace no apunta a un archivo regular", "symlink does not point to a regular file"))
		}
		path = target
	}
	if !info.Mode().IsRegular() {
		return nil, fmt.Errorf("%s", lang("la entrada debe ser un archivo regular", "input must be a regular file"))
	}
	const maxSource = 8 << 20
	if info.Size() > maxSource {
		return nil, fmt.Errorf("%s", lang("el archivo supera el límite de 8 MiB", "the file exceeds the 8 MiB limit"))
	}
	f, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("%s", lang("no pude abrir el archivo indicado", "could not open the given file"))
	}
	defer f.Close()
	raw, err := io.ReadAll(io.LimitReader(f, maxSource+1))
	if err != nil {
		return nil, fmt.Errorf("%s", lang("no pude leer el archivo", "could not read the file"))
	}
	if len(raw) > maxSource {
		return nil, fmt.Errorf("%s", lang("el archivo supera el límite de 8 MiB", "the file exceeds the 8 MiB limit"))
	}
	return raw, nil
}

func run(args []string) int {
	english = false
	for len(args) > 0 && (args[0] == "--lang=en" || args[0] == "--lang=es") {
		english = args[0] == "--lang=en"
		args = args[1:]
	}
	if len(args) == 0 || args[0] == "--help" || args[0] == "-h" || args[0] == "ayuda" || args[0] == "help" {
		fmt.Print(lang(help, helpEN))
		return 0
	}
	if args[0] == "--version" || args[0] == "-V" || args[0] == "version" {
		fmt.Println(version)
		return 0
	}
	op := args[0]
	if translated, ok := map[string]string{
		"run": "ejecutar", "check": "verificar", "test": "probar",
		"translate": "traducir", "build": "compilar",
	}[op]; ok {
		op = translated
	}
	switch op {
	case "ejecutar", "verificar", "probar", "traducir":
	case "compilar":
		return fail("%s", lang(
			"la compilación nativa/WASM todavía no está en el núcleo independiente; usa: brakvo ejecutar archivo.brakvo",
			"native/WASM compilation is not in the independent core yet; use: brakvo run file.brakvo"))
	default:
		return fail(lang("comando desconocido %q; usa --help", "unknown command %q; see --help"), args[0])
	}
	if len(args) < 2 {
		return fail("%s", lang("falta indicar el archivo fuente", "missing source file"))
	}
	src := args[1]
	var extra []string
	if op == "ejecutar" && len(args) > 2 {
		if args[2] != "--" {
			return fail("%s", lang("separa los argumentos del programa con --", "put -- before program arguments"))
		}
		extra = args[3:]
	} else if op != "ejecutar" && len(args) != 2 {
		if op == "probar" && len(args) >= 3 && (args[2] == "--baterias" || args[2] == "--batteries") {
			return fail("%s", lang(
				"las baterías SQLite/HTTP/UI son opcionales y todavía no están en el núcleo independiente; prueba sin --baterias",
				"SQLite/HTTP/UI batteries are optional and not in the independent core yet; test without --batteries"))
		}
		return fail("%s", lang("el comando recibe un solo archivo fuente", "this command takes one source file"))
	}
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	switch op {
	case "traducir":
		code, err := toBlood(raw)
		if err != nil {
			return fail("%v", err)
		}
		if _, err := os.Stdout.Write(code); err != nil {
			return fail("%s", lang("no pude escribir el resultado", "could not write the result"))
		}
		return 0
	case "verificar":
		if err := checkSource(string(raw)); err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
			return 1
		}
		fmt.Printf(lang("Brakvo: %s pasó la verificación (núcleo independiente, sin Blood).\n",
			"Brakvo: %s passed verification (independent core, no Blood).\n"), filepath.Base(src))
		return 0
	case "probar":
		failures, err := runTests(string(raw), os.Stdout, os.Stderr)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
			return 1
		}
		if failures > 0 {
			return 1
		}
		return 0
	default:
		code, err := runSource(string(raw), os.Stdout, os.Stderr, extra)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
			return 1
		}
		return code
	}
}

// diagnosticHint is kept for the legacy translate path and old tests.
func diagnosticHint(log string) string {
	switch {
	case strings.Contains(log, "rejected type_mismatch:"):
		return lang("Los tipos no coinciden. Revisa el tipo que la función espera y el tipo del valor que recibe o devuelve.", "The types do not match. Check what type the function expects and what type you pass or return.")
	case strings.Contains(log, "rejected name_not_found:") || strings.Contains(log, "rejected unknown_name:") || strings.Contains(log, "rejected unknown_symbol:"):
		return lang("No se encontró un nombre. Comprueba la ortografía y dónde se declara.", "A name could not be resolved. Check its spelling and declaration.")
	case strings.Contains(log, "rejected syntax_error:"):
		return lang("Hay un error de sintaxis. Revisa la línea y la columna indicadas.", "There is a syntax error. Check the line and column shown.")
	default:
		return ""
	}
}

func safeExport(s string) bool {
	if len(s) == 0 || len(s) > 64 || !wordStart(s[0]) {
		return false
	}
	for i := 1; i < len(s); i++ {
		if !word(s[i]) {
			return false
		}
	}
	return true
}

func main() { os.Exit(run(os.Args[1:])) }
