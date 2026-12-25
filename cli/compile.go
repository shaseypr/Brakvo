// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Compilación Brakvo 0.4:
//   brakvo compilar programa.brakvo -o programa            ejecutable nativo
//   brakvo compilar programa.brakvo --wasm -o programa.wasm   WASI (Node/wasmtime)
//   brakvo compilar programa.brakvo --wasm-web -o programa.wasm  navegador (+.html y wasm_exec.js)
//
// Método honesto, dos rutas:
//  1. Transpilador AST Brakvo -> Go directo (transpile.go, solo stdlib):
//     funciones/bucles nativos con tipos inferidos, >=10x en fib/bucle.
//     Es el propio código del usuario compilado: sin límite de pasos ni
//     sandbox de capacidades (no hay baterías en esta ruta).
//  2. Fallback seguro detectado antes de compilar: si el programa usa
//     baterías/estructuras/clausuras/intenta-captura u otra feature no
//     soportada, se genera un programa Go que embebe el runtime Brakvo y
//     el fuente .brakvo, con sandbox/capacidades/límites intactos.
// Ambas se compilan con el toolchain de Go (AOT a nativo/WASM) y corren
// sin Brakvo, sin Blood y sin Go en destino. Si el build transpilado
// fallara, se cae a la ruta embebida. Sin Go y destino = esta plataforma,
// el nativo se produce autocontenido (copia de brakvo + programa embebido).
// --sin-transpilar fuerza la ruta embebida.

import (
	_ "embed"
	"encoding/binary"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
)

//go:embed core.go
var runtimeCore []byte

//go:embed types.go
var runtimeTypes []byte

//go:embed batteries.go
var runtimeBatteries []byte

//go:embed dialect.go
var runtimeDialect []byte

//go:embed compile.go
var runtimeCompile []byte

//go:embed format.go
var runtimeFormat []byte

//go:embed transpile.go
var runtimeTranspile []byte

//go:embed modulos.go
var runtimeModulos []byte

const payloadMagic = "BRAKVO-PAYLOAD-v1\n"

// embeddedPayload detecta un programa .brakvo anexado a este ejecutable
// (modo autocontenido sin Go). Devuelve nil si no hay payload.
func embeddedPayload() []byte {
	exe, err := os.Executable()
	if err != nil {
		return nil
	}
	raw, err := os.ReadFile(exe)
	if err != nil || len(raw) < len(payloadMagic)+8 {
		return nil
	}
	tail := raw[len(raw)-len(payloadMagic)-8:]
	if string(tail[8:]) != payloadMagic {
		return nil
	}
	n := binary.LittleEndian.Uint64(tail[:8])
	if n == 0 || n > 8<<20 || int(n) > len(raw)-len(payloadMagic)-8 {
		return nil
	}
	start := len(raw) - len(payloadMagic) - 8 - int(n)
	return raw[start : start+int(n)]
}

func findGo() string {
	if v := os.Getenv("BRAKVO_GO"); v != "" {
		if _, err := os.Stat(v); err == nil {
			return v
		}
	}
	if path, err := exec.LookPath("go"); err == nil {
		return path
	}
	home, _ := os.UserHomeDir()
	for _, cand := range []string{
		filepath.Join(home, "workspace", "tools", "go", "bin", "go"),
		"/usr/local/go/bin/go", "/usr/lib/go/bin/go",
	} {
		if _, err := os.Stat(cand); err == nil {
			return cand
		}
	}
	return ""
}

type compileOptions struct {
	wasm        bool // wasip1
	wasmWeb     bool // js/wasm + html
	goos        string
	goarch      string
	noTranspile bool // fuerza la ruta embebida con sandbox
}

// generatedMain genera el main del programa compilado por la ruta
// embebida. bundle trae los módulos locales (usar "./x.brakvo")
// empaquetados: el binario no lee .brakvo del disco. mainName es el
// nombre del archivo principal, para detectar que se importa a sí mismo.
func generatedMain(src string, bundle map[string]string, mainName string) string {
	keys := make([]string, 0, len(bundle))
	for k := range bundle {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	var bundleLit strings.Builder
	bundleLit.WriteString("map[string]string{")
	for _, k := range keys {
		bundleLit.WriteString(strconv.Quote(k) + ": " + strconv.Quote(bundle[k]) + ", ")
	}
	bundleLit.WriteString("}")
	return `// Generado por brakvo compilar. Brakvo — lenguaje súper seguro creado en
// Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// Runtime Brakvo embebido: © 2026 Israel Requena Arzuaga, todos los derechos
// reservados (Licencia Propietaria Brakvo). Tu programa .brakvo es tuyo y
// puedes distribuirlo/venderlo compilado con el runtime sin modificar.
package main

import (
	"fmt"
	"os"
)

var english bool

func lang(es, en string) string {
	if english {
		return en
	}
	return es
}

const embeddedSource = ` + strconv.Quote(src) + `

var embeddedBundle = ` + bundleLit.String() + `

func main() {
	caps, rest, err := parseCaps(os.Args[1:])
	caps.bundle = embeddedBundle
	caps.baseFile = ` + strconv.Quote(mainName) + `
	if err != nil {
		fmt.Fprintln(os.Stderr, "Brakvo:", err)
		os.Exit(2)
	}
	code, err := runSourceCaps(embeddedSource, os.Stdout, os.Stderr, rest, caps)
	if err != nil {
		fmt.Fprintln(os.Stderr, "Brakvo:", err)
		os.Exit(1)
	}
	os.Exit(code)
}
`
}

// compileProgram compila src a outPath. Devuelve descripción del método usado.
func compileProgram(src []byte, outPath string, opts compileOptions) (string, error) {
	return compileProgramBase(src, outPath, opts, "", "")
}

// compileProgramBase además conoce la carpeta del programa (baseDir) y
// su nombre (mainName) para empaquetar los módulos locales que importa
// con usar "./x.brakvo" dentro del binario (ruta embebida: usar/use no
// transpila, cae al fallback que sí soporta módulos).
func compileProgramBase(src []byte, outPath string, opts compileOptions, baseDir, mainName string) (string, error) {
	if err := checkSource(string(src)); err != nil {
		return "", err
	}
	goos, goarch := opts.goos, opts.goarch
	if opts.wasm {
		goos, goarch = "wasip1", "wasm"
	}
	if opts.wasmWeb {
		goos, goarch = "js", "wasm"
	}
	if goos == "" {
		goos = runtime.GOOS
	}
	if goarch == "" {
		goarch = runtime.GOARCH
	}
	goBin := findGo()
	if goBin == "" {
		if opts.wasm || opts.wasmWeb {
			return "", fmt.Errorf("%s", lang(
				"para compilar a WASM se necesita el toolchain de Go instalado (o BRAKVO_GO=/ruta/a/go); el programa compilado no lo necesitará",
				"compiling to WASM needs the Go toolchain installed (or BRAKVO_GO=/path/to/go); the compiled program will not need it"))
		}
		if goos != runtime.GOOS || goarch != runtime.GOARCH {
			return "", fmt.Errorf("%s", lang(
				"para compilar a otra plataforma se necesita el toolchain de Go instalado (o BRAKVO_GO=/ruta/a/go)",
				"cross-compiling needs the Go toolchain installed (or BRAKVO_GO=/path/to/go)"))
		}
		return compileSelfContained(src, outPath)
	}
	absOut, err := filepath.Abs(outPath)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(absOut), 0o755); err != nil {
		return "", err
	}
	// Ruta rápida: transpilador AST -> Go directo. Si el programa usa
	// features no soportadas, transpileProgram lo dice antes de compilar
	// y se usa la ruta embebida; si el build transpilado fallara, también.
	if !opts.noTranspile {
		if goSrc, reason := transpileProgram(string(src)); reason == "" {
			files := map[string][]byte{
				"main.go": []byte(goSrc),
				"go.mod":  []byte("module brakvo-programa\n\ngo 1.21\n"),
			}
			if err := buildGoProgram(goBin, files, absOut, goos, goarch); err == nil {
				if opts.wasmWeb {
					if err := writeWasmWebAssets(goBin, absOut); err != nil {
						return "", err
					}
					return lang("WASM para navegador (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades) + HTML + wasm_exec.js", "browser WASM (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox) + HTML + wasm_exec.js"), nil
				}
				if opts.wasm {
					return lang("WASM WASI (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades); córrelo con Node WASI o wasmtime", "WASI WASM (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox); run it with Node WASI or wasmtime"), nil
				}
				return fmt.Sprintf(lang("ejecutable nativo %s/%s (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades); corre sin Brakvo/Blood/Go", "native %s/%s executable (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox); runs without Brakvo/Blood/Go"), goos, goarch), nil
			}
			// Build transpilado falló: fallback embebido, sin romper compilar.
		}
	}
	bundle := map[string]string{}
	if baseDir != "" {
		bundle = collectLocalBundle(string(src), baseDir)
	}
	files := map[string][]byte{
		"core.go": runtimeCore, "types.go": runtimeTypes,
		"batteries.go": runtimeBatteries, "dialect.go": runtimeDialect,
		"compile.go": runtimeCompile, "format.go": runtimeFormat,
		"transpile.go": runtimeTranspile, "modulos.go": runtimeModulos,
		"main.go": []byte(generatedMain(string(src), bundle, mainName)),
		"go.mod":  []byte("module brakvo-programa\n\ngo 1.21\n"),
	}
	if err := buildGoProgram(goBin, files, absOut, goos, goarch); err != nil {
		return "", err
	}
	if opts.wasmWeb {
		if err := writeWasmWebAssets(goBin, absOut); err != nil {
			return "", err
		}
		return lang("WASM para navegador (runtime Brakvo embebido) + HTML + wasm_exec.js", "browser WASM (embedded Brakvo runtime) + HTML + wasm_exec.js"), nil
	}
	if opts.wasm {
		return lang("WASM WASI (runtime Brakvo embebido); córrelo con Node WASI o wasmtime", "WASI WASM (embedded Brakvo runtime); run it with Node WASI or wasmtime"), nil
	}
	return fmt.Sprintf(lang("ejecutable nativo %s/%s (runtime Brakvo embebido); corre sin Brakvo/Blood/Go", "native %s/%s executable (embedded Brakvo runtime); runs without Brakvo/Blood/Go"), goos, goarch), nil
}

// buildGoProgram escribe files en un temporal y compila con Go a absOut
// para goos/goarch (cross-compile y WASM incluidos, CGO apagado).
func buildGoProgram(goBin string, files map[string][]byte, absOut, goos, goarch string) error {
	tmp, err := os.MkdirTemp("", "brakvo-build-*")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)
	for name, content := range files {
		if err := os.WriteFile(filepath.Join(tmp, name), content, 0o644); err != nil {
			return err
		}
	}
	cmd := exec.Command(goBin, "build", "-trimpath", "-ldflags", "-s -w", "-o", absOut, ".")
	cmd.Dir = tmp
	cmd.Env = append(os.Environ(),
		"GOOS="+goos, "GOARCH="+goarch, "CGO_ENABLED=0",
		"GOPROXY=off", "GOFLAGS=-mod=mod", "GOTOOLCHAIN=local",
	)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("%s: %s", lang("la compilación falló", "build failed"), strings.TrimSpace(string(out)))
	}
	return nil
}

// compileSelfContained (sin Go en la máquina que compila): anexa solo el
// programa principal. Los módulos puros (usar "matematicas") viajan en el
// runtime; los locales (usar "./x.brakvo") se buscan junto al ejecutable
// al correr, confinados a esa carpeta (ver main.go, modo payload).
func compileSelfContained(src []byte, outPath string) (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	raw, err := os.ReadFile(exe)
	if err != nil {
		return "", err
	}
	// Si este ejecutable ya trae payload, quítalo antes de anexar el nuevo.
	if payload := embeddedPayload(); payload != nil {
		raw = raw[:len(raw)-len(payload)-len(payloadMagic)-8]
	}
	var footer [8]byte
	binary.LittleEndian.PutUint64(footer[:], uint64(len(src)))
	out := append(append(append([]byte{}, raw...), src...), footer[:]...)
	out = append(out, payloadMagic...)
	absOut, err := filepath.Abs(outPath)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(absOut), 0o755); err != nil {
		return "", err
	}
	if err := os.WriteFile(absOut, out, 0o755); err != nil {
		return "", err
	}
	return lang("ejecutable nativo autocontenido (runtime Brakvo + programa embebidos; sin Go en destino)", "self-contained native executable (embedded Brakvo runtime + program; no Go needed on target)"), nil
}

func writeWasmWebAssets(goBin, wasmPath string) error {
	gorootOut, err := exec.Command(goBin, "env", "GOROOT").Output()
	if err != nil {
		return err
	}
	goroot := strings.TrimSpace(string(gorootOut))
	var execJS []byte
	for _, cand := range []string{
		filepath.Join(goroot, "lib", "wasm", "wasm_exec.js"),
		filepath.Join(goroot, "misc", "wasm", "wasm_exec.js"),
	} {
		if raw, err := os.ReadFile(cand); err == nil {
			execJS = raw
			break
		}
	}
	if execJS == nil {
		return fmt.Errorf("wasm_exec.js no encontrado en GOROOT")
	}
	dir := filepath.Dir(wasmPath)
	base := strings.TrimSuffix(filepath.Base(wasmPath), ".wasm")
	if err := os.WriteFile(filepath.Join(dir, "wasm_exec.js"), execJS, 0o644); err != nil {
		return err
	}
	html := `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>` + base + ` — Brakvo</title></head>
<body><main>
<h1>` + base + `</h1>
<p>Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.</p>
<pre id="salida">Cargando…</pre>
</main>
<script src="wasm_exec.js"></script>
<script>
const salida = document.getElementById('salida');
salida.textContent = '';
const origLog = console.log.bind(console);
console.log = (...a) => { salida.textContent += a.join(' ') + '\n'; origLog(...a); };
const go = new Go();
WebAssembly.instantiateStreaming(fetch('` + base + `.wasm'), go.importObject)
  .then(r => go.run(r.instance))
  .catch(e => { salida.textContent += 'Error: ' + e; });
</script></body></html>
`
	return os.WriteFile(filepath.Join(dir, base+".html"), []byte(html), 0o644)
}
