// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

const huellaOrigen = "brakvo-38e0e7e31f90"

const version = "Brakvo 0.4.0-dev.7 (independiente, compila nativo/WASM, sin Blood)\n" +
	"Origen: Juncos, Puerto Rico · Huella: " + huellaOrigen + "\n" +
	"© 2026 Israel Requena Arzuaga. Todos los derechos reservados."

const help = `Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.

  brakvo consola                         (pantalla negra: CMD/PowerShell en Windows,
                                          Terminal en macOS/Linux, Termux en Android)
  brakvo sistema                         (tu sistema operativo y cómo usarlo)
  brakvo ejecutar archivo.brakvo [capacidades] [--cuadro N] [-- argumentos]
  brakvo verificar archivo.brakvo        (incluye chequeo de tipos gradual)
  brakvo probar archivo.brakvo [capacidades]
  brakvo compilar archivo.brakvo -o programa
  brakvo compilar archivo.brakvo --wasm -o programa.wasm      (WASI: Node/wasmtime)
  brakvo compilar archivo.brakvo --wasm-web -o programa.wasm  (navegador: +HTML)
  brakvo compilar archivo.brakvo --todo [-o carpeta]
    (un botón: Windows/Mac Intel+ARM/Linux/Android/WASM de una vez;
     iOS/TV van por PWA/WASM en el navegador, firma Apple no es gratis)
  brakvo compilar archivo.brakvo -o programa.exe --os=windows --arch=amd64
    (transpila Brakvo->Go cuando puede: tu propio código compilado, sin
     sandbox de pasos/capacidades; baterías/estructuras/clausuras van por
     la ruta embebida con sandbox. --sin-transpilar fuerza la embebida)
  brakvo formatear archivo.brakvo [--escribir]
  brakvo exportar archivo.brakvo --a=go|web [-o salida]  (domina Go y la web)

Paquetes de la comunidad (gratis: el almacén es GitHub):
  brakvo instalar usuario/paquete[@version]   (lo baja a ./brakvo_paquetes/ y lo anota)
  brakvo instalar                             (reinstala lo de brakvo-paquetes.json)
  brakvo quitar usuario/paquete               (lo borra del proyecto)
  brakvo listar                               (qué hay instalado aquí)
  brakvo buscar [texto]                       (busca en el índice central)
  brakvo publicar [carpeta] [--enviar]        (prepara tu paquete para el índice)
  Dentro del programa: usar "usuario/paquete" (paquete instalado)
  brakvo traducir archivo.brakvo   (legado: sintaxis tipo Blood, opcional)
  brakvo --version | --lang=en --help

Capacidades (apagadas por defecto; sin flag, archivos/http/bd/ui fallan):
  --permitir-archivos=RUTA_BASE   archivos.* y bd.* confinados a esa carpeta
  --permitir-red                  http.obtener/publicar (sin IPs privadas)
  --permitir-red-local            además localhost y http.servidor (127.0.0.1)
  --permitir-ui                   ui.servir página local segura
  --max-pasos N                   sube el tope de pasos del intérprete
                                  (10,000,000 por defecto; también BRAKVO_MAX_PASOS)

Módulos: usar "matematicas", "dinero" · usar "aleatorio" como azar ·
  usar "./mi_modulo.brakvo" (local, confinado a la carpeta del programa).
  13 librerías puras: matematicas texto listas mapas fechas json aleatorio
  estadistica dinero validacion colores utilidades creacion (use "math" en inglés).
Español con // brakvo:es en la primera línea; inglés sin encabezado.
Independiente: no necesita Blood ni BRAKVO_BLOOD. El ejecutable compilado
corre sin Brakvo, sin Blood y sin Go en la máquina destino.
Sandbox por defecto: sin shell, red, entorno ni archivos.
`

const helpEN = `Brakvo — a super-safe language created in Juncos, Puerto Rico.
Owner: Israel Requena Arzuaga, from Juncos, Puerto Rico.

  brakvo console                         (black screen: CMD/PowerShell on Windows,
                                          Terminal on macOS/Linux, Termux on Android)
  brakvo system                          (your operating system and how to use it)
  brakvo run file.brakvo [capabilities] [--frame N] [-- arguments]
  brakvo check file.brakvo            (includes gradual type checking)
  brakvo test file.brakvo [capabilities]
  brakvo build file.brakvo -o program
    (transpiles Brakvo->Go when it can: your own compiled code, no
     step/capability sandbox; batteries/structs/closures use the embedded
     sandboxed route. --no-transpile forces the embedded route)
  brakvo build file.brakvo --all [-o folder]
    (one button: Windows/Mac Intel+ARM/Linux/Android/WASM at once;
     iOS/TV use PWA/WASM in the browser, Apple signing is not free)
  brakvo build file.brakvo --wasm -o program.wasm      (WASI: Node/wasmtime)
  brakvo build file.brakvo --wasm-web -o program.wasm  (browser: +HTML)
  brakvo format file.brakvo [--write]
  brakvo translate file.brakvo   (legacy: Blood-like syntax, optional)

Community packages (free: the store is GitHub):
  brakvo install owner/package[@version]   (downloads into ./brakvo_paquetes/ and records it)
  brakvo install                           (reinstalls what brakvo-paquetes.json lists)
  brakvo remove owner/package              (deletes it from the project)
  brakvo list                              (what is installed here)
  brakvo search [text]                     (searches the central index)
  brakvo publish [folder] [--submit]       (prepares your package for the index)
  Inside a program: use "owner/package"    (installed package)
  brakvo --version | --lang=es --help

Capabilities (off by default; without a flag files/http/db/ui fail):
  --allow-files=BASE_PATH   files.* and db.* confined to that folder
  --allow-network           http.get/post (no private IPs)
  --allow-local-network     plus localhost and http.server (127.0.0.1)
  --allow-ui                ui.serve safe local page
  --max-steps N             raise the interpreter step limit
                            (10,000,000 by default; also BRAKVO_MAX_PASOS)

Modules: use "math", "money" · use "random" as rand ·
  use "./my_module.brakvo" (local, confined to the program folder).
  13 pure libraries: math text lists maps dates json random stats money
  validation colors utils creation (usar "matematicas" in Spanish).
Spanish with // brakvo:es on line one; English with no header.
Independent: no Blood and no BRAKVO_BLOOD required. Compiled executables
run without Brakvo, Blood or Go on the target machine.
Sandbox by default: no shell, network, environment or files.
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
	if payload := embeddedPayload(); payload != nil {
		caps, rest, err := parseCaps(args)
		if err != nil {
			return fail("%v", err)
		}
		if exe, err := os.Executable(); err == nil {
			// Módulos locales del programa autocontenido: junto al
			// ejecutable, confinados a esa carpeta.
			caps.baseDir = filepath.Dir(exe)
		}
		code, err := runSourceCaps(string(payload), os.Stdout, os.Stderr, rest, caps)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %v\n", err)
			return 1
		}
		return code
	}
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
	if args[0] == "consola" || args[0] == "console" || args[0] == "repl" || args[0] == "terminal" {
		return runConsola()
	}
	if args[0] == "sistema" || args[0] == "system" {
		imprimirSistema(os.Stdout)
		return 0
	}
	// Paquetes de la comunidad (GitHub es el almacén; costo $0).
	switch args[0] {
	case "instalar", "install":
		return runPaquetes("instalar", args[1:])
	case "quitar", "desinstalar", "remove", "uninstall":
		return runPaquetes("quitar", args[1:])
	case "listar", "list", "paquetes", "packages":
		return runPaquetes("listar", args[1:])
	case "buscar", "search":
		return runPaquetes("buscar", args[1:])
	case "publicar", "publish":
		return runPaquetes("publicar", args[1:])
	}
	op := args[0]
	if translated, ok := map[string]string{
		"run": "ejecutar", "check": "verificar", "test": "probar",
		"translate": "traducir", "build": "compilar", "compile": "compilar",
		"format": "formatear", "fmt": "formatear", "export": "exportar",
	}[op]; ok {
		op = translated
	}
	switch op {
	case "ejecutar", "verificar", "probar", "traducir", "compilar", "formatear", "exportar":
	default:
		return fail(lang("comando desconocido %q; usa --help", "unknown command %q; see --help"), args[0])
	}
	if len(args) < 2 {
		return fail("%s", lang("falta indicar el archivo fuente", "missing source file"))
	}
	src := args[1]
	rest := args[2:]
	if op == "compilar" {
		return runCompile(src, rest)
	}
	if op == "exportar" {
		return runExportar(src, rest)
	}
	if op == "formatear" {
		return runFormat(src, rest)
	}
	caps, extra, err := parseCaps(rest)
	if err != nil {
		return fail("%v", err)
	}
	if (op == "verificar" || op == "traducir") && len(extra) > 0 {
		return fail("%s", lang("el comando recibe un solo archivo fuente", "this command takes one source file"))
	}
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	if abs, err := filepath.Abs(src); err == nil {
		caps.baseDir = filepath.Dir(abs)
		caps.baseFile = abs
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
		fmt.Printf(lang("Brakvo: %s pasó la verificación (tipos graduales ok, sin Blood).\n",
			"Brakvo: %s passed verification (gradual types ok, no Blood).\n"), filepath.Base(src))
		return 0
	case "probar":
		failures, err := runTestsCaps(string(raw), os.Stdout, os.Stderr, caps)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
			return 1
		}
		if failures > 0 {
			return 1
		}
		return 0
	default:
		code, err := runSourceCaps(string(raw), os.Stdout, os.Stderr, extra, caps)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
			return 1
		}
		return code
	}
}

// runCompileTodo: `brakvo compilar archivo.brakvo --todo [-o carpeta]`
// compila el mismo programa para todas las plataformas de una vez.
// iOS/TV no entran: Apple exige firma de pago; ahí va PWA/WASM web.
func runCompileTodo(src, outDir string, noTranspile bool) int {
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	base := strings.TrimSuffix(filepath.Base(src), ".brakvo")
	if outDir == "" {
		outDir = base + "-todo"
	}
	baseDir, mainName := "", ""
	if abs, err := filepath.Abs(src); err == nil {
		baseDir, mainName = filepath.Dir(abs), filepath.Base(abs)
	}
	targets := []struct {
		label  string
		suffix string
		opts   compileOptions
	}{
		{"Windows (64-bit)", "-windows-amd64.exe", compileOptions{goos: "windows", goarch: "amd64"}},
		{"Windows ARM", "-windows-arm64.exe", compileOptions{goos: "windows", goarch: "arm64"}},
		{"macOS Intel", "-macos-intel", compileOptions{goos: "darwin", goarch: "amd64"}},
		{"macOS Apple Silicon", "-macos-arm64", compileOptions{goos: "darwin", goarch: "arm64"}},
		{"Linux (64-bit)", "-linux-amd64", compileOptions{goos: "linux", goarch: "amd64"}},
		{"Linux ARM64", "-linux-arm64", compileOptions{goos: "linux", goarch: "arm64"}},
		{"Android ARM64 (Termux/adb, no APK)", "-android-arm64", compileOptions{goos: "android", goarch: "arm64"}},
		{"WASM WASI", "-wasi.wasm", compileOptions{wasm: true}},
		{"WASM web (+HTML)", "-web.wasm", compileOptions{wasmWeb: true}},
	}
	failed := 0
	for _, t := range targets {
		t.opts.noTranspile = noTranspile
		out := filepath.Join(outDir, base+t.suffix)
		if _, err := compileProgramBase(raw, out, t.opts, baseDir, mainName); err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: ✗ %s: %v\n", t.label, err)
			failed++
			continue
		}
		fmt.Printf("Brakvo: ✓ %s -> %s\n", t.label, out)
	}
	if failed > 0 {
		return fail(lang("%d de %d plataformas fallaron (¿falta el toolchain de Go?)",
			"%d of %d platforms failed (is the Go toolchain missing?)"), failed, len(targets))
	}
	fmt.Printf(lang("Brakvo: %s compilado para %d plataformas en %s. iOS/TV: usa el WASM web como PWA.\n",
		"Brakvo: %s built for %d platforms in %s. iOS/TV: use the web WASM as a PWA.\n"),
		filepath.Base(src), len(targets), outDir)
	return 0
}

func runCompile(src string, rest []string) int {
	// Acepta también `brakvo compilar --todo archivo.brakvo`.
	if src == "--todo" || src == "--all" {
		if len(rest) == 0 {
			return fail("%s", lang("falta indicar el archivo fuente", "missing source file"))
		}
		src, rest = rest[0], append([]string{"--todo"}, rest[1:]...)
	}
	var opts compileOptions
	todo := false
	out := ""
	for i := 0; i < len(rest); i++ {
		a := rest[i]
		switch {
		case a == "-o" || a == "--salida" || a == "--output":
			if i+1 >= len(rest) {
				return fail("%s", lang("falta la ruta tras -o", "missing path after -o"))
			}
			i++
			out = rest[i]
		case strings.HasPrefix(a, "-o="):
			out = strings.TrimPrefix(a, "-o=")
		case a == "--wasm":
			opts.wasm = true
		case a == "--wasm-web":
			opts.wasmWeb = true
		case strings.HasPrefix(a, "--os="):
			opts.goos = strings.TrimPrefix(a, "--os=")
		case strings.HasPrefix(a, "--arch="):
			opts.goarch = strings.TrimPrefix(a, "--arch=")
		case a == "--sin-transpilar" || a == "--no-transpile":
			opts.noTranspile = true
		case a == "--todo" || a == "--all":
			todo = true
		default:
			return fail(lang("opción de compilar desconocida %q; usa --help", "unknown build option %q; see --help"), a)
		}
	}
	if todo {
		return runCompileTodo(src, out, opts.noTranspile)
	}
	if out == "" {
		base := strings.TrimSuffix(filepath.Base(src), ".brakvo")
		out = base
		if opts.wasm || opts.wasmWeb {
			out = base + ".wasm"
		} else if opts.goos == "windows" {
			out = base + ".exe"
		}
	}
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	baseDir, mainName := "", ""
	if abs, err := filepath.Abs(src); err == nil {
		baseDir, mainName = filepath.Dir(abs), filepath.Base(abs)
	}
	method, err := compileProgramBase(raw, out, opts, baseDir, mainName)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
		return 1
	}
	fmt.Printf(lang("Brakvo: compilado %s -> %s (%s).\n", "Brakvo: built %s -> %s (%s).\n"), filepath.Base(src), out, method)
	return 0
}

func runFormat(src string, rest []string) int {
	write := false
	for _, a := range rest {
		if a == "--escribir" || a == "--write" || a == "-w" {
			write = true
		} else {
			return fail(lang("opción de formatear desconocida %q; usa --escribir", "unknown format option %q; use --write"), a)
		}
	}
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	if _, err := parseProgram(string(raw)); err != nil {
		fmt.Fprintf(os.Stderr, "Brakvo: %s: %v\n", filepath.Base(src), err)
		return 1
	}
	formatted := formatSource(string(raw))
	if write {
		if err := os.WriteFile(src, []byte(formatted), 0o644); err != nil {
			return fail("%s", lang("no pude escribir el archivo formateado", "could not write the formatted file"))
		}
		fmt.Printf(lang("Brakvo: %s formateado.\n", "Brakvo: %s formatted.\n"), filepath.Base(src))
		return 0
	}
	fmt.Print(formatted)
	return 0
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
