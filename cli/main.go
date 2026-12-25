package main

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

const version = "Brakvo 0.2.0-dev.2 (motor Blood 0.0.22)"
const help = `Brakvo | Programa en español

  brakvo ejecutar archivo.brakvo [-- argumentos]
  brakvo compilar archivo.brakvo -o programa
  brakvo compilar archivo.brakvo --wasm [--export nombre] -o programa.wasm
  brakvo verificar archivo.brakvo
  brakvo probar archivo.brakvo [--baterias ruta-al-kit]
  brakvo traducir archivo.brakvo
  brakvo --version
  brakvo --lang=en --help

Activa el español con // brakvo:es en la primera línea.
Configura BRAKVO_BLOOD con la ruta al compilador Blood 0.0.22.

Prototipo privado: un archivo, Linux x86-64. Sin actualizaciones automáticas.
`

const helpEN = `Brakvo | Code in English or Spanish

  brakvo run file.brakvo [-- arguments]
  brakvo build file.brakvo -o executable
  brakvo build file.brakvo --wasm [--export name] -o module.wasm
  brakvo check file.brakvo
  brakvo test file.brakvo [--batteries path-to-kit]
  brakvo translate file.brakvo
  brakvo --version
  brakvo --lang=es --help

English code needs no header. Use // brakvo:es on line one to enable Spanish keywords.
Set BRAKVO_BLOOD to the local Blood 0.0.22 compiler.
Private preview: single-file programs, Linux x86-64. No automatic updates.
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

func toolEnv(cache string) []string {
	env := make([]string, 0, len(os.Environ())+6)
	for _, e := range os.Environ() {
		k, _, _ := strings.Cut(e, "=")
		if strings.HasPrefix(k, "BLOOD_") || k == "XDG_CACHE_HOME" {
			continue
		}
		env = append(env, e)
	}
	env = append(env, "BLOOD_TOOLCHAIN=local", "BLOOD_TOOLCHAIN_AUTO=0", "BLOOD_OFFLINE=1",
		"BLOOD_OBJ_CACHE="+filepath.Join(cache, "objetos"), "XDG_CACHE_HOME="+cache, "BLOOD_PKG_CACHE="+filepath.Join(cache, "paquetes"))
	if cc := os.Getenv("BRAKVO_CC"); cc != "" {
		env = append(env, "BLOOD_CC="+cc)
	}
	if ld := os.Getenv("BRAKVO_WASM_LD"); ld != "" {
		env = append(env, "BLOOD_WASM_LD="+ld)
	}
	return env
}

func cacheDir() (string, error) {
	c, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	c = filepath.Join(c, "brakvo")
	if err = os.MkdirAll(c, 0700); err != nil {
		return "", err
	}
	return c, nil
}

func seed(dir string, env []string) (string, error) {
	exe := os.Getenv("BRAKVO_BLOOD")
	if exe == "" {
		return "", errors.New(lang("configura BRAKVO_BLOOD con la ruta a Blood 0.0.22", "set BRAKVO_BLOOD to the path of Blood 0.0.22"))
	}
	exe, err := filepath.Abs(exe)
	if err != nil {
		return "", err
	}
	v := exec.Command(exe, "-V")
	v.Env = env
	v.Dir = dir
	out, err := v.Output()
	if err != nil {
		return "", errors.New(lang("no se pudo abrir el compilador indicado en BRAKVO_BLOOD", "could not start the compiler selected by BRAKVO_BLOOD"))
	}
	if !strings.HasPrefix(string(out), "blood 0.0.22 ") {
		return "", errors.New(lang("esta versión requiere Blood 0.0.22; no se descargó ni cambió el compilador", "this version requires Blood 0.0.22; no compiler was downloaded or changed"))
	}
	return exe, nil
}

func run(args []string) int {
	english = false
	if len(args) > 0 && (args[0] == "--lang=en" || args[0] == "--lang=es") {
		english = args[0] == "--lang=en"
		args = args[1:]
	}

	if len(args) == 0 || args[0] == "--help" || args[0] == "-h" || args[0] == "ayuda" {
		fmt.Print(lang(help, helpEN))
		return 0
	}
	if args[0] == "--version" || args[0] == "-V" {
		fmt.Println(version)
		return 0
	}
	op := args[0]
	if translated, ok := map[string]string{"run": "ejecutar", "build": "compilar", "check": "verificar", "test": "probar", "translate": "traducir"}[op]; ok {
		op = translated
	}
	switch op {
	case "ejecutar", "compilar", "verificar", "probar", "traducir":
	default:
		return fail(lang("comando desconocido %q; usa --help", "unknown command %q; see --help"), op)
	}
	if len(args) < 2 {
		return fail(lang("falta indicar el archivo fuente", "missing source file"))
	}
	src := args[1]
	var output string
	var extra []string
	var wasm bool
	var wasmExport string
	var kit string
	switch op {
	case "compilar":
		opts := args[2:]
		if len(opts) > 0 && opts[0] == "--wasm" {
			wasm = true
			opts = opts[1:]
		}
		if wasm && len(opts) >= 2 && opts[0] == "--export" {
			wasmExport = opts[1]
			if !safeExport(wasmExport) {
				return fail(lang("la exportación debe ser un nombre ASCII válido", "the export must be a valid ASCII identifier"))
			}
			opts = opts[2:]
		}
		if len(opts) != 2 || opts[0] != "-o" || opts[1] == "" {
			return fail(lang("usa: brakvo compilar archivo.brakvo [--wasm [--export nombre]] -o programa", "use: brakvo build file.brakvo [--wasm [--export name]] -o output"))
		}
		output = opts[1]
	case "ejecutar":
		if len(args) > 2 {
			if args[2] != "--" {
				return fail(lang("separa los argumentos del programa con --", "put -- before program arguments"))
			}
			extra = args[3:]
		}
	case "probar":
		if len(args) == 4 && (args[2] == "--baterias" || args[2] == "--batteries") && args[3] != "" {
			kit = args[3]
		} else if len(args) != 2 {
			return fail(lang("usa: brakvo probar archivo.brakvo [--baterias ruta-al-kit]", "use: brakvo test file.brakvo [--batteries path-to-kit]"))
		}
	default:
		if len(args) != 2 {
			return fail(lang("el comando recibe un solo archivo fuente", "this command takes one source file"))
		}
	}
	f, err := os.Open(src)
	if err != nil {
		return fail(lang("no pude abrir %q: %v", "could not open %q: %v"), src, err)
	}
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() {
		f.Close()
		return fail(lang("la entrada debe ser un archivo regular", "input must be a regular file"))
	}
	raw, err := io.ReadAll(io.LimitReader(f, (8<<20)+1))
	f.Close()
	if err != nil {
		return fail(lang("no pude leer %q: %v", "could not read %q: %v"), src, err)
	}
	if len(raw) > 8<<20 {
		return fail(lang("el archivo supera el límite de 8 MiB", "the file exceeds the 8 MiB limit"))
	}
	code, err := toBlood(raw)
	if err != nil {
		return fail("%q: %v", src, err)
	}
	if op == "traducir" {
		if _, err = os.Stdout.Write(code); err != nil {
			return fail(lang("no pude escribir el resultado: %v", "could not write the result: %v"), err)
		}
		return 0
	}
	c, err := cacheDir()
	if err != nil {
		return fail(lang("no pude crear la caché separada de Brakvo: %v", "could not create the separate Brakvo cache: %v"), err)
	}
	tmp, err := os.MkdirTemp("", "brakvo-")
	if err != nil {
		return fail(lang("no pude crear el directorio temporal: %v", "could not create the temporary directory: %v"), err)
	}
	defer os.RemoveAll(tmp)
	env := toolEnv(c)
	exe, err := seed(tmp, env)
	if err != nil {
		return fail("%v", err)
	}
	file := "entrada.blood"
	if kit != "" {
		if err := stageBatteries(tmp, kit); err != nil {
			return fail(lang("no pude preparar las baterías: %v", "could not stage the batteries kit: %v"), err)
		}
		file = filepath.Join("app", "entrada_tests.blood")
		env = append(env, "BLOOD_TEST_CC=clang", "BLOOD_JOBS=1")
		if cc := os.Getenv("BRAKVO_CC"); cc != "" {
			env = append(env, "CC="+cc)
		}
	} else {
		// The preview is an isolated single-file package. It never opens the user's project manifest.
		pkg := `Package { name: "brakvo_app", entry: "main" }`
		if wasmExport != "" {
			pkg = `Package { name: "brakvo_app", entry: "main", ffi: .Some { value: Ffi { symbols: ["` + wasmExport + `"] } } }`
		}
		if err = os.WriteFile(filepath.Join(tmp, "package.blood"), []byte(pkg), 0600); err != nil {
			return fail(lang("no pude preparar el paquete temporal: %v", "could not prepare the temporary package: %v"), err)
		}
	}
	if err = os.WriteFile(filepath.Join(tmp, file), code, 0600); err != nil {
		return fail(lang("no pude preparar el archivo temporal: %v", "could not prepare the temporary file: %v"), err)
	}
	bin := filepath.Join(tmp, "programa")
	params := []string{"--no-color", "build", "--opt", "0", "-o", bin}
	if wasm {
		bin += ".wasm"
		params = []string{"--no-color", "build", "--target", "wasm32-unknown", "--opt", "0", "-o", bin}
		if wasmExport != "" {
			params = append(params, "--emit", "cdylib")
		}
	}
	if op == "verificar" {
		params = []string{"--no-color", "check", "."}
	} else if op == "probar" {
		params = []string{"--no-color", "test", "--engine", "vm"}
		if kit != "" {
			params = []string{"--no-color", "test", "app", "--engine", "native"}
		}
	}
	cmd := exec.Command(exe, params...)
	cmd.Env = env
	cmd.Dir = tmp
	var log bytes.Buffer
	cmd.Stdout = &log
	cmd.Stderr = &log
	if err := cmd.Run(); err != nil {
		out := strings.NewReplacer(filepath.Join(tmp, file), src, file, src).Replace(log.String())
		if strings.Contains(out, "could not start clang") {
			return fail(lang("falta Clang 16 o posterior; instálalo o indica su ruta en BRAKVO_CC", "Clang 16 or newer is required; install it or set BRAKVO_CC to its path"))
		}
		verb := map[string]string{"ejecutar": lang("compilar", "build"), "compilar": lang("compilar", "build"), "verificar": lang("verificar", "check"), "probar": lang("probar", "test")}[op]
		fmt.Fprintf(os.Stderr, lang("Brakvo: no se pudo %s %q.\n", "Brakvo: could not %s %q.\n"), verb, src)
		if hint := diagnosticHint(out); hint != "" {
			fmt.Fprintln(os.Stderr, hint)
		}
		if out != "" {
			fmt.Fprintf(os.Stderr, lang("Detalle del compilador Blood:\n%s", "Blood compiler detail:\n%s"), out)
		}
		return 1
	}
	if op == "verificar" {
		fmt.Printf(lang("Brakvo: %s pasó la verificación.\n", "Brakvo: %s passed verification.\n"), src)
		return 0
	}
	if op == "probar" {
		fmt.Printf(lang("Brakvo: resultado de las pruebas de %s.\n%s", "Brakvo: test results for %s.\n%s"), src, log.String())
		return 0
	}
	if op == "compilar" {
		perm := os.FileMode(0755)
		if wasm {
			perm = 0644
		}
		if err = saveArtifact(bin, output, perm); err != nil {
			return fail(lang("no pude guardar %q sin sobrescribir otro archivo: %v", "could not save %q without overwriting another file: %v"), output, err)
		}
		if wasm {
			fmt.Printf(lang("Brakvo: módulo WebAssembly creado en %s.\n", "Brakvo: WebAssembly module written to %s.\n"), output)
		} else {
			fmt.Printf(lang("Brakvo: ejecutable creado en %s.\n", "Brakvo: executable written to %s.\n"), output)
		}
		return 0
	}
	app := exec.Command(bin, extra...)
	app.Stdin = os.Stdin
	app.Stdout = os.Stdout
	app.Stderr = os.Stderr
	if err = app.Run(); err != nil {
		var exit *exec.ExitError
		if errors.As(err, &exit) && exit.ExitCode() >= 0 {
			return exit.ExitCode()
		}
		return fail(lang("no pude ejecutar el programa: %v", "could not run the program: %v"), err)
	}
	return 0
}

// Translate only known diagnostic IDs and keep the original technical evidence.
func diagnosticHint(log string) string {
	switch {
	case strings.Contains(log, "rejected type_mismatch:"):
		return lang("Los tipos no coinciden. Revisa el tipo que la función espera y el tipo del valor que recibe o devuelve.", "The types do not match. Check what type the function expects and what type you pass or return.")
	case strings.Contains(log, "rejected name_not_found:") || strings.Contains(log, "rejected unknown_name:") || strings.Contains(log, "rejected unknown_symbol:"):
		return lang("No se encontró un nombre. Comprueba la ortografía y dónde se declara.", "A name could not be resolved. Check its spelling and declaration.")
	case strings.Contains(log, "rejected unused_binding:"):
		return lang("Declaraste un nombre que no se usa. Elimínalo o úsalo en el programa.", "A declared name is unused. Remove it or use it in the program.")
	case strings.Contains(log, "rejected convention_mismatch:"):
		return lang("La llamada usa una forma de pasar el argumento distinta a la declarada por la función. Revisa mutable o mueve.", "The call uses an argument convention that differs from the function signature. Check mut or move.")
	case strings.Contains(log, "rejected capability_missing:") || strings.Contains(log, "rejected missing_capability:"):
		return lang("Falta declarar o dar permiso a un servicio requerido por la función.", "Declare or grant access to a service that this function needs.")
	case strings.Contains(log, "rejected syntax_error:"):
		return lang("Hay un error de sintaxis. Revisa la línea y la columna indicadas abajo.", "There is a syntax error. Check the line and column below.")
	case strings.Contains(log, "rejected unterminated_string:"):
		return lang("Falta cerrar una cadena de texto.", "A text string is missing its closing quote.")
	case strings.Contains(log, "expected exactly one build entry: main"):
		return lang("El archivo necesita una función de entrada main visible con pub. En esta prueba, usa un solo archivo sin namespace.", "The file needs a public main function. This preview supports one file without a namespace.")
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

func saveArtifact(path, target string, perm os.FileMode) error {
	in, err := os.Open(path)
	if err != nil {
		return err
	}
	defer in.Close()
	// Stage in the destination directory so a hard link can install without replacing an existing target.
	out, err := os.CreateTemp(filepath.Dir(target), ".brakvo-")
	if err != nil {
		return err
	}
	name := out.Name()
	defer os.Remove(name)
	defer out.Close()
	if _, err = io.Copy(out, in); err != nil {
		return err
	}
	if err = out.Chmod(perm); err != nil {
		return err
	}
	if err = out.Close(); err != nil {
		return err
	}
	return os.Link(name, target)
}

func main() { os.Exit(run(os.Args[1:])) }
