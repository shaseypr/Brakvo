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
	"crypto/sha256"
	_ "embed"
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"io"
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

//go:embed paquetes_modulo.go
var runtimePaquetesModulo []byte

//go:embed modulos_web.go
var runtimeModulosWeb []byte

//go:embed concurrencia.go
var runtimeConcurrencia []byte

//go:embed comodidad.go
var runtimeComodidad []byte

//go:embed velocidad.go
var runtimeVelocidad []byte

//go:embed bibliotecas.go
var runtimeBibliotecas []byte

//go:embed librerias_fuente.go
var runtimeLibreriasFuente []byte

//go:embed librerias_tanda2.go
var runtimeLibreriasTanda2 []byte

//go:embed librerias_tanda3.go
var runtimeLibreriasTanda3 []byte

//go:embed librerias_tanda4.go
var runtimeLibreriasTanda4 []byte

//go:embed librerias_tanda5.go
var runtimeLibreriasTanda5 []byte

//go:embed librerias_tanda6.go
var runtimeLibreriasTanda6 []byte

//go:embed librerias_tanda7.go
var runtimeLibreriasTanda7 []byte

//go:embed librerias_tanda8.go
var runtimeLibreriasTanda8 []byte

//go:embed librerias_tanda9.go
var runtimeLibreriasTanda9 []byte

//go:embed librerias_tanda10.go
var runtimeLibreriasTanda10 []byte

//go:embed librerias_tanda11.go
var runtimeLibreriasTanda11 []byte

//go:embed librerias_tanda12.go
var runtimeLibreriasTanda12 []byte

//go:embed librerias_tanda13.go
var runtimeLibreriasTanda13 []byte

//go:embed librerias_tanda14.go
var runtimeLibreriasTanda14 []byte

//go:embed librerias_tanda15.go
var runtimeLibreriasTanda15 []byte

//go:embed librerias_tanda16.go
var runtimeLibreriasTanda16 []byte

//go:embed librerias_tanda17.go
var runtimeLibreriasTanda17 []byte

//go:embed librerias_tanda18.go
var runtimeLibreriasTanda18 []byte

//go:embed librerias_tanda19.go
var runtimeLibreriasTanda19 []byte

//go:embed librerias_lienzo.go
var runtimeLibreriasLienzo []byte

//go:embed librerias_tresd.go
var runtimeLibreriasTresd []byte

//go:embed librerias_tresd_figuras.go
var runtimeLibreriasTresdFiguras []byte

//go:embed sonido_juego.go
var runtimeSonidoJuego []byte

const payloadMagic = "BRAKVO-PAYLOAD-v1\n"

// embeddedPayload detecta un programa .brakvo anexado a este ejecutable
// (modo autocontenido sin Go). Devuelve nil si no hay payload.
func embeddedPayload() []byte {
	exe, err := os.Executable()
	if err != nil {
		return nil
	}
	// Solo la cola del ejecutable: antes se leía el binario entero
	// (~13 MB) en cada arranque buscando el payload.
	f, err := os.Open(exe)
	if err != nil {
		return nil
	}
	defer f.Close()
	st, err := f.Stat()
	if err != nil || st.Size() < int64(len(payloadMagic)+8) {
		return nil
	}
	tail := make([]byte, len(payloadMagic)+8)
	if _, err := f.ReadAt(tail, st.Size()-int64(len(tail))); err != nil {
		return nil
	}
	if string(tail[8:]) != payloadMagic {
		return nil
	}
	n := binary.LittleEndian.Uint64(tail[:8])
	if n == 0 || n > 8<<20 || int64(n) > st.Size()-int64(len(payloadMagic)+8) {
		return nil
	}
	payload := make([]byte, n)
	if _, err := f.ReadAt(payload, st.Size()-int64(len(payloadMagic)+8)-int64(n)); err != nil {
		return nil
	}
	return payload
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
// Runtime Brakvo embebido: © 2026 Israel Requena Arzuaga, licencia MIT.
// Tu programa .brakvo es tuyo y puedes distribuirlo/venderlo compilado con
// el runtime sin modificar.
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
	bundle := map[string]string{}
	if baseDir != "" {
		bundle = collectLocalBundle(string(src), baseDir)
	}
	// Caché de compilación: el mismo programa (fuente + módulos locales +
	// destino + runtime/transpilador embebidos + toolchain) ya compilado
	// se copia tal cual, sin invocar `go build` otra vez. Recompilar sin
	// cambios pasa de ~110 ms a unos pocos ms. BRAKVO_SIN_CACHE=1 la
	// apaga; BRAKVO_CACHE_DIR cambia la carpeta (defecto: caché del
	// usuario, subcarpeta brakvo/compilados).
	cacheBin, cacheRoute := compileCachePaths(src, bundle, mainName, opts, goos, goarch, goBin)
	if cacheBin != "" {
		if route, ok := compileCacheHit(cacheBin, cacheRoute, absOut); ok {
			if opts.wasmWeb {
				if err := writeWasmWebAssets(goBin, absOut); err != nil {
					return "", err
				}
			}
			return compileMethodText(route, opts, goos, goarch) +
				lang(" (caché: mismo programa ya compilado, sin recompilar)", " (cache: same program already compiled, no rebuild)"), nil
		}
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
				compileCacheStore(cacheBin, cacheRoute, absOut, "transpilado")
				if opts.wasmWeb {
					if err := writeWasmWebAssets(goBin, absOut); err != nil {
						return "", err
					}
				}
				return compileMethodText("transpilado", opts, goos, goarch), nil
			}
			// Build transpilado falló: fallback embebido, sin romper compilar.
		}
	}
	files := map[string][]byte{
		"core.go": runtimeCore, "types.go": runtimeTypes, "concurrencia.go": runtimeConcurrencia,
		"comodidad.go": runtimeComodidad, "velocidad.go": runtimeVelocidad, "bibliotecas.go": runtimeBibliotecas,
		"librerias_fuente.go": runtimeLibreriasFuente, "librerias_tanda2.go": runtimeLibreriasTanda2, "librerias_tanda3.go": runtimeLibreriasTanda3, "librerias_tanda4.go": runtimeLibreriasTanda4, "librerias_tanda5.go": runtimeLibreriasTanda5, "librerias_tanda6.go": runtimeLibreriasTanda6, "librerias_tanda7.go": runtimeLibreriasTanda7, "librerias_tanda8.go": runtimeLibreriasTanda8, "librerias_tanda9.go": runtimeLibreriasTanda9, "librerias_tanda10.go": runtimeLibreriasTanda10, "librerias_tanda11.go": runtimeLibreriasTanda11, "librerias_tanda12.go": runtimeLibreriasTanda12, "librerias_tanda13.go": runtimeLibreriasTanda13, "librerias_tanda14.go": runtimeLibreriasTanda14, "librerias_tanda15.go": runtimeLibreriasTanda15, "librerias_tanda16.go": runtimeLibreriasTanda16, "librerias_tanda17.go": runtimeLibreriasTanda17, "librerias_tanda18.go": runtimeLibreriasTanda18, "librerias_tanda19.go": runtimeLibreriasTanda19, "librerias_lienzo.go": runtimeLibreriasLienzo, "librerias_tresd.go": runtimeLibreriasTresd, "librerias_tresd_figuras.go": runtimeLibreriasTresdFiguras, "sonido_juego.go": runtimeSonidoJuego,
		"batteries.go": runtimeBatteries, "dialect.go": runtimeDialect,
		"compile.go": runtimeCompile, "format.go": runtimeFormat,
		"transpile.go": runtimeTranspile, "modulos.go": runtimeModulos, "paquetes_modulo.go": runtimePaquetesModulo,
		"modulos_web.go": runtimeModulosWeb,
		"main.go":        []byte(generatedMain(string(src), bundle, mainName)),
		"go.mod":         []byte("module brakvo-programa\n\ngo 1.21\n"),
	}
	if err := buildGoProgram(goBin, files, absOut, goos, goarch); err != nil {
		return "", err
	}
	compileCacheStore(cacheBin, cacheRoute, absOut, "embebido")
	if opts.wasmWeb {
		if err := writeWasmWebAssets(goBin, absOut); err != nil {
			return "", err
		}
	}
	return compileMethodText("embebido", opts, goos, goarch), nil
}

// compileMethodText describe la ruta usada ("transpilado" o "embebido").
func compileMethodText(route string, opts compileOptions, goos, goarch string) string {
	if route == "transpilado" {
		if opts.wasmWeb {
			return lang("WASM para navegador (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades) + HTML + wasm_exec.js", "browser WASM (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox) + HTML + wasm_exec.js")
		}
		if opts.wasm {
			return lang("WASM WASI (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades); córrelo con Node WASI o wasmtime", "WASI WASM (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox); run it with Node WASI or wasmtime")
		}
		return fmt.Sprintf(lang("ejecutable nativo %s/%s (transpilado Brakvo->Go, solo stdlib; tu propio código compilado, sin sandbox de pasos/capacidades); corre sin Brakvo/Blood/Go", "native %s/%s executable (transpiled Brakvo->Go, stdlib only; your own compiled code, no step/capability sandbox); runs without Brakvo/Blood/Go"), goos, goarch)
	}
	if opts.wasmWeb {
		return lang("WASM para navegador (runtime Brakvo embebido) + HTML + wasm_exec.js", "browser WASM (embedded Brakvo runtime) + HTML + wasm_exec.js")
	}
	if opts.wasm {
		return lang("WASM WASI (runtime Brakvo embebido); córrelo con Node WASI o wasmtime", "WASI WASM (embedded Brakvo runtime); run it with Node WASI or wasmtime")
	}
	return fmt.Sprintf(lang("ejecutable nativo %s/%s (runtime Brakvo embebido); corre sin Brakvo/Blood/Go", "native %s/%s executable (embedded Brakvo runtime); runs without Brakvo/Blood/Go"), goos, goarch)
}

// compileCachePaths devuelve las rutas del binario y la ruta guardados en
// caché para este programa exacto, o "" si la caché está apagada o no hay
// carpeta de caché disponible. La clave cubre todo lo que puede cambiar
// el binario: fuente, módulos locales empaquetados, nombre principal,
// destino/flags, las fuentes embebidas del runtime y el transpilador
// (si Brakvo se actualiza, la clave cambia sola) y el toolchain de Go
// (ruta, tamaño y fecha). Sin red, sin datos del programa fuera de su
// propia máquina.
func compileCachePaths(src []byte, bundle map[string]string, mainName string, opts compileOptions, goos, goarch, goBin string) (string, string) {
	if os.Getenv("BRAKVO_SIN_CACHE") == "1" {
		return "", ""
	}
	dir := os.Getenv("BRAKVO_CACHE_DIR")
	if dir == "" {
		base, err := os.UserCacheDir()
		if err != nil || base == "" {
			return "", ""
		}
		dir = filepath.Join(base, "brakvo", "compilados")
	}
	h := sha256.New()
	h.Write(src)
	h.Write([]byte{0})
	keys := make([]string, 0, len(bundle))
	for k := range bundle {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		h.Write([]byte(k))
		h.Write([]byte{0})
		h.Write([]byte(bundle[k]))
		h.Write([]byte{0})
	}
	fmt.Fprintf(h, "%s|%s|%s|wasm=%v|wasmWeb=%v|sinTranspilar=%v|", mainName, goos, goarch, opts.wasm, opts.wasmWeb, opts.noTranspile)
	for _, embedded := range [][]byte{runtimeCore, runtimeTypes, runtimeBatteries, runtimeDialect, runtimeCompile, runtimeFormat, runtimeTranspile, runtimeModulos, runtimeModulosWeb, runtimeConcurrencia, runtimeComodidad, runtimeVelocidad, runtimeBibliotecas, runtimeLibreriasFuente, runtimeLibreriasTanda2} {
		h.Write(embedded)
		h.Write([]byte{0})
	}
	if st, err := os.Stat(goBin); err == nil {
		fmt.Fprintf(h, "%s|%d|%d", goBin, st.Size(), st.ModTime().UnixNano())
	}
	key := hex.EncodeToString(h.Sum(nil))
	return filepath.Join(dir, key+".bin"), filepath.Join(dir, key+".ruta")
}

// compileCacheHit copia el binario guardado a absOut si existe y es
// válido; cualquier problema (no existe, vacío, ruta desconocida) es un
// fallo de caché y se compila normal.
func compileCacheHit(cacheBin, cacheRoute, absOut string) (string, bool) {
	routeRaw, err := os.ReadFile(cacheRoute)
	if err != nil {
		return "", false
	}
	route := strings.TrimSpace(string(routeRaw))
	if route != "transpilado" && route != "embebido" {
		return "", false
	}
	st, err := os.Stat(cacheBin)
	if err != nil || st.Size() == 0 {
		return "", false
	}
	if err := copyFile(cacheBin, absOut, st.Mode().Perm()); err != nil {
		return "", false
	}
	return route, true
}

// compileCacheStore guarda el binario recién compilado en la caché.
// Best-effort: si falla, compilar ya tuvo éxito y no se reporta error.
// Escritura a temporal + rename pa' no dejar binarios a medias.
func compileCacheStore(cacheBin, cacheRoute, absOut, route string) {
	if cacheBin == "" {
		return
	}
	dir := filepath.Dir(cacheBin)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return
	}
	st, err := os.Stat(absOut)
	if err != nil || st.Size() == 0 {
		return
	}
	tmp, err := os.CreateTemp(dir, "brakvo-cache-*")
	if err != nil {
		return
	}
	tmpName := tmp.Name()
	tmp.Close()
	if err := copyFile(absOut, tmpName, st.Mode().Perm()); err != nil {
		os.Remove(tmpName)
		return
	}
	if err := os.Rename(tmpName, cacheBin); err != nil {
		os.Remove(tmpName)
		return
	}
	_ = os.WriteFile(cacheRoute, []byte(route+"\n"), 0o644)
}

func copyFile(from, to string, perm os.FileMode) error {
	in, err := os.Open(from)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(to, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, perm)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		out.Close()
		return err
	}
	if err := out.Close(); err != nil {
		return err
	}
	return os.Chmod(to, perm)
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
	cmd := exec.Command(goBin, "build", "-trimpath", "-buildvcs=false", "-ldflags", "-s -w", "-o", absOut, ".")
	cmd.Dir = tmp
	cmd.Env = append(os.Environ(),
		"GOOS="+goos, "GOARCH="+goarch, "CGO_ENABLED=0",
		"GOPROXY=off", "GOFLAGS=-mod=mod", "GOTOOLCHAIN=local", "GOWORK=off",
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
<title>` + base + ` — Brakvo</title>
<style>
body{margin:0;background:#11151b;color:#f5f7fa;font:16px/1.5 system-ui,sans-serif}
main{max-width:820px;margin:0 auto;padding:20px}
h1{font-size:22px;margin:0 0 6px}
p{color:#b6c1cb;margin:0 0 14px}
canvas{display:block;max-width:100%;height:auto;background:#0b0f14;border:1px solid #35404c;border-radius:8px}
pre{white-space:pre-wrap;background:#191f27;border:1px solid #35404c;border-radius:8px;padding:10px;margin:12px 0 0}
pre:empty{display:none}
</style></head>
<body><main>
<h1>` + base + `</h1>
<p>Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.</p>
<canvas id="lienzo" width="320" height="240"></canvas>
<pre id="salida"></pre>
</main>
<script src="wasm_exec.js"></script>
<script>
(function () {
  var canvas = document.getElementById('lienzo');
  var salida = document.getElementById('salida');
  var ancho = 320, alto = 240;
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('ancho')) ancho = parseInt(q.get('ancho'), 10) || ancho;
    if (q.get('alto')) alto = parseInt(q.get('alto'), 10) || alto;
  } catch (e) {}
  canvas.width = ancho; canvas.height = alto;
  var g = canvas.getContext('2d');
  var sprites = {};
  var pendiente = '';
  function num(v) { return parseFloat(v); }
  function limpiar(color) { g.fillStyle = color || '#0b0f14'; g.fillRect(0, 0, ancho, alto); }
  function marcoRedondo(x, y, w, h, r) {
    var radio = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    g.beginPath();
    g.moveTo(x + radio, y);
    g.lineTo(x + w - radio, y); g.quadraticCurveTo(x + w, y, x + w, y + radio);
    g.lineTo(x + w, y + h - radio); g.quadraticCurveTo(x + w, y + h, x + w - radio, y + h);
    g.lineTo(x + radio, y + h); g.quadraticCurveTo(x, y + h, x, y + h - radio);
    g.lineTo(x, y + radio); g.quadraticCurveTo(x, y, x + radio, y);
    g.closePath();
  }
  function dibujar(linea) {
    if (linea.indexOf('@SPRITE|') === 0) {
      var d = linea.split('|');
      if (d.length >= 6) sprites[d[1]] = { colores: d[4].split(','), filas: d[5].split(',') };
      return true;
    }
    if (linea.indexOf('@DIBUJO|') !== 0) return false;
    var p = linea.split('|'), t = p[1];
    if (t === 'LIMPIAR' || t === 'FONDO') { limpiar(p[2]); return true; }
    if (t === 'D' && p.length >= 7) {
      sprites[p[2]] = { colores: p[5].split(','), filas: p[6].split(',') };
      return true;
    }
    switch (t) {
      case 'R': g.fillStyle = p[6]; g.fillRect(num(p[2]), num(p[3]), num(p[4]), num(p[5])); break;
      case 'p': g.fillStyle = p[4]; g.fillRect(num(p[2]), num(p[3]), 1, 1); break;
      case 'r': g.strokeStyle = p[6]; g.lineWidth = num(p[7]) || 1; g.strokeRect(num(p[2]), num(p[3]), num(p[4]), num(p[5])); break;
      case 'l': g.strokeStyle = p[6]; g.lineWidth = num(p[7]) || 1; g.lineCap = 'round';
        g.beginPath(); g.moveTo(num(p[2]), num(p[3])); g.lineTo(num(p[4]), num(p[5])); g.stroke(); break;
      case 'c': g.strokeStyle = p[5]; g.lineWidth = num(p[6]) || 1;
        g.beginPath(); g.arc(num(p[2]), num(p[3]), Math.max(0, num(p[4])), 0, Math.PI * 2); g.stroke(); break;
      case 'C': g.fillStyle = p[5];
        g.beginPath(); g.arc(num(p[2]), num(p[3]), Math.max(0, num(p[4])), 0, Math.PI * 2); g.fill(); break;
      case 'm': g.strokeStyle = p[7]; g.lineWidth = num(p[8]) || 1;
        marcoRedondo(num(p[2]), num(p[3]), num(p[4]), num(p[5]), num(p[6])); g.stroke(); break;
      case 'e': g.strokeStyle = p[6]; g.lineWidth = num(p[7]) || 1;
        g.beginPath(); g.ellipse(num(p[2]), num(p[3]), Math.max(0, num(p[4])), Math.max(0, num(p[5])), 0, 0, Math.PI * 2); g.stroke(); break;
      case 'E': g.fillStyle = p[6];
        g.beginPath(); g.ellipse(num(p[2]), num(p[3]), Math.max(0, num(p[4])), Math.max(0, num(p[5])), 0, 0, Math.PI * 2); g.fill(); break;
      case 'Q': g.fillStyle = p[7];
        marcoRedondo(num(p[2]), num(p[3]), num(p[4]), num(p[5]), num(p[6])); g.fill(); break;
      case 'S': {
        var sp = sprites[p[2]];
        if (!sp) break;
        var esc = num(p[5]) || 1, volt = num(p[6]) === 1;
        var x0 = num(p[3]), y0 = num(p[4]);
        for (var fy = 0; fy < sp.filas.length; fy++) {
          var fila = sp.filas[fy];
          for (var fx = 0; fx < fila.length; fx++) {
            var ch = fila.charAt(fx);
            if (ch === '.') continue;
            var idx = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch.toUpperCase());
            if (idx < 0 || idx >= sp.colores.length) continue;
            g.fillStyle = sp.colores[idx];
            var px = volt ? (fila.length - 1 - fx) : fx;
            g.fillRect(x0 + px * esc, y0 + fy * esc, esc, esc);
          }
        }
        break;
      }
      case 'P': {
        var pts = String(p[2] || '').split(';');
        if (!pts.length || !pts[0]) break;
        var xy = pts[0].split(',');
        g.fillStyle = p[3];
        g.beginPath(); g.moveTo(num(xy[0]), num(xy[1]));
        for (var k = 1; k < pts.length; k++) {
          var par = pts[k].split(',');
          g.lineTo(num(par[0]), num(par[1]));
        }
        g.closePath(); g.fill(); break;
      }
      case 't': {
        var col = p[p.length - 3], tam = num(p[p.length - 2]), ali = p[p.length - 1];
        var contenido = p.slice(4, p.length - 3).join('|');
        g.fillStyle = col;
        g.font = '600 ' + tam + 'px system-ui, -apple-system, Segoe UI, sans-serif';
        g.textAlign = ali === 'center' ? 'center' : (ali === 'right' ? 'right' : 'left');
        g.textBaseline = 'top';
        g.fillText(contenido, num(p[2]), num(p[3]));
        break;
      }
      default: break;
    }
    return true;
  }
  function procesar(texto) {
    var lineas = (pendiente + texto).split('\n');
    pendiente = lineas.pop();
    for (var i = 0; i < lineas.length; i++) {
      var l = lineas[i];
      if (dibujar(l)) continue;
      if (l) salida.textContent += l + '\n';
    }
  }
  limpiar('#0b0f14');
  var origLog = console.log.bind(console);
  console.log = function () {
    var partes = [];
    for (var i = 0; i < arguments.length; i++) partes.push(arguments[i]);
    procesar(partes.join(' ') + '\n');
    origLog.apply(console, arguments);
  };
  var go = new Go();
  WebAssembly.instantiateStreaming(fetch('` + base + `.wasm'), go.importObject)
    .then(function (r) { go.run(r.instance); })
    .catch(function (e) { salida.textContent += 'Error: ' + e; });
})();
</script></body></html>
`
	return os.WriteFile(filepath.Join(dir, base+".html"), []byte(html), 0o644)
}
