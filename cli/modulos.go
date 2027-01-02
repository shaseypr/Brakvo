// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Módulos/librerías del CLI: misma semántica que el motor JS
// (docs/brakvo-engine.js, pruebas-librerias.mjs).
//
// Sintaxis (sentencia, en cualquier bloque):
//   usar "matematicas"            use "math"
//   usar "dinero", "texto"        use "money", "text"
//   usar "aleatorio" como azar    use "random" as rand
//   importar "texto" / import "text" / usar matematicas (sin comillas)
//   usar "./mi_modulo.brakvo"     módulo local confinado (ver abajo)
//
// Tras importar, el namespace vive en español Y en inglés a la vez
// (matematicas.raiz == math.sqrt), salvo que un alias manda solo.
// Sin importar, el nombre no existe y el error sugiere importarlo.
// Reimportar es idempotente: misma instancia por intérprete (la semilla
// de aleatorio no se reinicia). El namespace es inmutable: asignarle un
// campo es error. `usar`/`use` siguen siendo nombres libres cuando no es
// sentencia de importación: sea usar = 5, funcion usar(x){...}, usar(1),
// usar[0], usar = 5 y usar - 1 no se tocan; solo dispara la importación
// si tras usar/use/importar/import viene un texto, un nombre o un número
// (usar 123 da el error claro de nombre de módulo, como en el JS).
//
// Los 13 módulos puros no tocan red, archivos ni DOM. Fechas ISO UTC
// "AAAA-MM-DD"; aleatorio determinista con semilla fija por defecto
// (123456789, misma secuencia que el JS) y sembrar(n) para cambiarla;
// JSON sin eval: solo datos, con detección de ciclos.
//
// Módulos locales: usar "./mi_modulo.brakvo" (también "sub/x.brakvo" o
// "x.brakvo") carga un .brakvo relativo al archivo que importa,
// CONFINADO al directorio del programa principal: sin rutas absolutas,
// sin ../ que escape, sin symlinks que escapen, sin red, máx 1 MiB.
// Sus funciones/variables de nivel superior (menos las que empiezan con
// _) quedan bajo un namespace derivado del nombre de archivo
// (mi-modulo.brakvo -> mi_modulo) o el alias de como/as. Ciclos de
// importación dan error claro con la cadena. El módulo hereda las
// capacidades del programa (archivos/http siguen apagadas sin su flag).
// Al compilar, los módulos locales se empaquetan dentro del binario
// (ruta embebida); el binario compilado no lee .brakvo del disco.

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"os"
	"path"
	"path/filepath"
	"reflect"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// ---------- Sentencia de importación ----------

type useSpec struct {
	name  string
	alias string
	p     pos
}

type useStmt struct {
	base
	specs []useSpec
}

var useWords = map[string]bool{"usar": true, "use": true, "importar": true, "import": true}

// tryParseUseStmt reconoce la sentencia de importación sin robarle el
// nombre a variables/funciones llamadas usar/use/importar/import.
// isUseStmtStart: usar/use/importar/import seguido de texto, nombre o
// número. Con (, [, =, -, +, . etc. es un nombre libre (variable/función).
func isUseStmtStart(p *parser) bool {
	t := p.cur()
	if t.kind != "ident" || !useWords[normWord(t.lit)] || p.i+1 >= len(p.toks) {
		return false
	}
	next := p.toks[p.i+1]
	return next.kind == "string" || next.kind == "ident" || next.kind == "int" || next.kind == "float"
}

func filepathEvalSymlinks(path string) (string, error) { return filepath.EvalSymlinks(path) }
func filepathBase(path string) string                  { return filepath.Base(path) }

func (p *parser) tryParseUseStmt() (stmt, bool) {
	if !isUseStmtStart(p) {
		return nil, false
	}
	t := p.cur()
	p.next() // usar/use/importar/import
	st := &useStmt{base: base{t.p}}
	for {
		nameTok := p.cur()
		var name string
		switch nameTok.kind {
		case "string":
			if strings.Contains(nameTok.lit, "${") {
				panic(errAt(nameTok.p, "el nombre del módulo no puede llevar interpolación ${...}; escribe el nombre directo, ej. usar \"matematicas\"", "the module name cannot use ${...} interpolation; write the name directly, e.g. use \"math\""))
			}
			name = unescape(nameTok.lit)
			p.next()
		case "ident":
			name = nameTok.lit
			p.next()
		default:
			panic(errAt(nameTok.p, "Se esperaba el nombre del módulo entre comillas, ej. usar \"matematicas\"", "Expected the module name in quotes, e.g. use \"math\""))
		}
		spec := useSpec{name: name, p: nameTok.p}
		if p.cur().kind == "ident" && (normWord(p.cur().lit) == "como" || normWord(p.cur().lit) == "as") {
			p.next()
			aliasTok := p.cur()
			if aliasTok.kind != "ident" {
				panic(errAt(aliasTok.p, "tras como/as se esperaba el alias del módulo, ej. usar \"aleatorio\" como azar", "expected the module alias after como/as, e.g. use \"random\" as rand"))
			}
			spec.alias = aliasTok.lit
			p.next()
		}
		st.specs = append(st.specs, spec)
		if !p.eat(",") {
			break
		}
	}
	p.eat(";")
	return st, true
}

// ---------- Namespace de módulo ----------

// moduleNS es el valor de una librería importada. Inmutable desde
// Brakvo: member/index leen, asignar es error. Los módulos locales se
// respaldan en su entorno vivo (env+exported), así una variable del
// módulo que sus funciones cambian se ve actualizada en el namespace.
type moduleNS struct {
	es, en   string
	members  map[string]any // módulos puros: claves ES y EN
	order    []string       // orden de claves para claves()/para
	call     builtin        // texto(x) y aleatorio(a,b) se pueden llamar
	env      *env           // módulo local: entorno vivo (members == nil)
	exported map[string]bool
	local    bool
}

func (ns *moduleNS) display() string {
	if english {
		return "<library " + ns.en + ">"
	}
	return "<librería " + ns.es + ">"
}

func (ns *moduleNS) lookupRaw(name string) (any, bool) {
	if ns.env != nil {
		if !ns.exported[name] {
			return nil, false
		}
		return ns.env.lookupLocal(name)
	}
	v, ok := ns.members[name]
	return v, ok
}

// member lee un campo con la misma tolerancia del JS: mayúsculas y
// acentos no importan (matematicas.raíz == matematicas.RAIZ).
func (ns *moduleNS) member(name string, p pos) (any, error) {
	if v, ok := ns.lookupRaw(name); ok {
		return v, nil
	}
	norm := normWord(name)
	for _, k := range ns.order {
		if normWord(k) == norm {
			if v, ok := ns.lookupRaw(k); ok {
				return v, nil
			}
		}
	}
	if ns.local {
		return nil, errfAt(p, "El módulo '%s' no tiene '%s'", "Module '%s' has no '%s'", ns.es, name)
	}
	return nil, errfAt(p, "La librería '%s' no tiene '%s'", "Library '%s' has no '%s'", lang(ns.es, ns.en), name)
}

func (ns *moduleNS) immutableErr(p pos) error {
	if ns.local {
		return errAt(p, "Los módulos no se pueden modificar desde fuera; cambia sus variables con sus propias funciones", "Modules cannot be modified from outside; change their variables through their own functions")
	}
	return errAt(p, "Las librerías no se pueden modificar", "Libraries cannot be modified")
}

type kvPair struct {
	k string
	v any
}

func (ns *moduleNS) entries() []kvPair {
	out := make([]kvPair, 0, len(ns.order))
	for _, k := range ns.order {
		if v, ok := ns.lookupRaw(k); ok {
			out = append(out, kvPair{k, v})
		}
	}
	return out
}

// ---------- Registro de módulos puros ----------

type libFunc struct {
	es, en string
	fn     builtin
}

type libConst struct {
	es, en string
	v      any
}

type libDef struct {
	es, en  string
	aliases []string
	funcs   []libFunc
	consts  []libConst
	make    func() *moduleNS // aleatorio: estado propio por instancia
	call    builtin          // texto: llamable como la función texto(x)
	fuente  string           // librería escrita en Brakvo (librerias_fuente.go)
}

var libDefs []*libDef
var libByName map[string]*libDef

func registerLibs() {
	if libDefs != nil {
		return
	}
	libDefs = []*libDef{
		{es: "matematicas", en: "math", aliases: []string{"matematica", "maths"},
			funcs:  libMathFuncs,
			consts: []libConst{{"pi", "pi", math.Pi}, {"e", "e", math.E}, {"tau", "tau", math.Pi * 2}}},
		{es: "texto", en: "text", aliases: []string{"textos", "string", "strings"},
			funcs: libTextFuncs, call: textoCall},
		{es: "listas", en: "lists", aliases: []string{"lista", "list", "arreglos", "arrays"},
			funcs: libListFuncs},
		{es: "mapas", en: "maps", aliases: []string{"mapa", "map", "diccionarios", "dictionaries"},
			funcs: libMapFuncs},
		{es: "fechas", en: "dates", aliases: []string{"fecha", "date", "tiempo", "time"},
			funcs: append(libDateFuncs, libZonaFuncs...)},
		{es: "json", en: "json", funcs: libJSONFuncs},
		{es: "aleatorio", en: "random", aliases: []string{"azar", "aleatorios"},
			make: makeRandomModule},
		{es: "estadistica", en: "stats", aliases: []string{"estadisticas", "statistics"},
			funcs: libStatsFuncs},
		{es: "dinero", en: "money", aliases: []string{"finanzas", "finance"},
			funcs: libMoneyFuncs},
		{es: "validacion", en: "validation", aliases: []string{"validar", "validate"},
			funcs: libValidationFuncs},
		{es: "colores", en: "colors", aliases: []string{"color", "colours"},
			funcs: libColorFuncs, consts: libColorConsts},
		{es: "utilidades", en: "utils", aliases: []string{"utilidad", "utilities", "util"},
			funcs: libUtilsFuncs},
		{es: "creacion", en: "creation", aliases: []string{"crear", "create", "recetas", "recipes"},
			funcs: append(append([]libFunc{}, libCreacionFuncs...), libCreacionExtraFuncs...)},
		{es: "assets", en: "assets", aliases: []string{"sprites", "asset", "recursos"},
			funcs: libAssetsFuncs},
		{es: "juegos3d", en: "games3d", aliases: []string{"juegos", "games", "3d"},
			funcs: libJuegos3DFuncs},
		{es: "apps", en: "apps", aliases: []string{"aplicaciones", "app"},
			funcs: libAppsFuncs},
		{es: "voz", en: "voice", aliases: []string{"audio"},
			funcs: libVozFuncs},
		{es: "pagos", en: "payments", aliases: []string{"pago", "payment", "cobros"},
			funcs: libPagosFuncs},
		{es: "nube", en: "cloud", aliases: []string{"cloud", "servidor", "server"},
			funcs: libNubeFuncs},
		{es: "comunidad", en: "community", aliases: []string{"social", "perfiles"},
			funcs: libComunidadFuncs},
		{es: "patrones", en: "patterns", aliases: []string{"patron", "pattern"},
			funcs: libPatronesFuncs},
		{es: "datos", en: "data", aliases: []string{},
			funcs: libDatosFuncs},
		{es: "vectores", en: "vectors", aliases: []string{"vector"},
			funcs: libVectoresFuncs},
		{es: "csv", en: "csv", funcs: libCSVFuncs},
		{es: "hash", en: "hash", aliases: []string{"cripto", "crypto"},
			funcs: libHashFuncs},
	}
	libDefs = append(libDefs, tanda2LibDefs...)
	libDefs = append(libDefs, tanda3LibDefs...)
	libDefs = append(libDefs, tanda4LibDefs...)
	libDefs = append(libDefs, tanda5LibDefs...)
	libDefs = append(libDefs, tanda6LibDefs...)
	libDefs = append(libDefs, tanda7LibDefs...)
	libDefs = append(libDefs, tanda8LibDefs...)
	libDefs = append(libDefs, tanda9LibDefs...)
	libDefs = append(libDefs, tanda10LibDefs...)
	libDefs = append(libDefs, tanda11LibDefs...)
	libDefs = append(libDefs, tanda12LibDefs...)
	libDefs = append(libDefs, tanda13LibDefs...)
	libDefs = append(libDefs, tanda14LibDefs...)
	libDefs = append(libDefs, tanda15LibDefs...)
	libDefs = append(libDefs, tanda16LibDefs...)
	libDefs = append(libDefs, tanda17LibDefs...)
	libDefs = append(libDefs, tanda18LibDefs...)
	libDefs = append(libDefs, tanda19LibDefs...)
	// El lienzo del binario (Etapa A del port del 3D): misma API que el
	// motor web, dibuja emitiendo líneas @DIBUJO|... para el host.
	libDefs = append(libDefs, &libDef{es: "lienzo", en: "canvas",
		aliases: []string{"pintar", "dibujo", "dibujar", "graficos", "draw"},
		make:    makeLienzoModule})
	// 3D por software en el binario (Etapa B): mismas cuentas que el motor
	// web, emitiendo polígonos para que el host los pinte.
	libDefs = append(libDefs, &libDef{es: "tresd", en: "threed",
		aliases: []string{"3d", "tridimensional", "solido", "solidos", "tres-de"},
		make:    makeTresdModule})
	// Sonido de juego en Go (sonido_juego.go): se suma al módulo sonido
	// que viene de librerias/tanda-02/sonido.brakvo, sin cambiar sus cinco
	// funciones puras.
	anexarSonidoJuego()
	libByName = map[string]*libDef{}
	for _, def := range libDefs {
		for _, name := range append([]string{def.es, def.en}, def.aliases...) {
			libByName[normWord(name)] = def
		}
	}
}

func moduleByName(name string) *libDef {
	registerLibs()
	return libByName[normWord(name)]
}

func libNames() string {
	registerLibs()
	names := make([]string, len(libDefs))
	for i, def := range libDefs {
		names[i] = lang(def.es, def.en)
	}
	return strings.Join(names, ", ")
}

// moduleNameHint: error claro cuando se usa un namespace sin importar.
func moduleNameHint(name string, p pos) error {
	def := moduleByName(name)
	if def == nil {
		return nil
	}
	return errfAt(p, "Nombre no definido: '%s'. Esa librería se importa primero: usar \"%s\"",
		"Undefined name: '%s'. Import that library first: use \"%s\"", name, lang(def.es, def.en))
}

// Mensajes claros en TODOS los módulos (30 dic 2026), paridad con el
// motor web: error interno del motor dentro de una función de librería
// se re-lanza con modulo.funcion, parámetros y tipos recibidos. Los
// mensajes propios del módulo pasan intactos.
var reErrorInterno = regexp.MustCompile(`El operador|Operator |No se puede comparar|no se puede comparar|Cannot compare|largo/len no aplica|largo no aplica|no se puede aplicar|cannot be applied|No se puede indexar|no se puede indexar|Cannot index|No se puede recorrer|no se puede recorrer|Cannot iterate|índice debe ser|index must be|no es una función|is not a function|espera un número|expects a number|espera un texto|expects a string|espera una lista|expects a list|espera un mapa|expects a map`)

func errorClaroModulo(nombre string, params []string, args []any, p pos, err error) error {
	if err == nil {
		return nil
	}
	msg := err.Error()
	if strings.HasPrefix(msg, nombre) || !reErrorInterno.MatchString(msg) {
		return err
	}
	partes := make([]string, 0, len(args))
	for i, a := range args {
		n := fmt.Sprintf("arg%d", i+1)
		if i < len(params) {
			n = params[i]
		}
		partes = append(partes, n+": "+typeName(a))
	}
	detalle := strings.Join(partes, ", ")
	limpio := regexp.MustCompile(`^Línea \d+: `).ReplaceAllString(msg, "")
	return errfAt(p, "%s: entrada no válida (%s). Revisa los tipos que le pasas. Detalle: %s",
		"%s: invalid input (%s). Check the types you pass. Detail: %s", nombre, detalle, limpio)
}

func envolverBuiltin(nombre string, fn builtin) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		v, err := fn(in, args, p)
		if err != nil {
			return nil, errorClaroModulo(nombre, nil, args, p, err)
		}
		return v, nil
	}
}

func (def *libDef) build() *moduleNS {
	if def.make != nil {
		return def.make()
	}
	ns := &moduleNS{es: def.es, en: def.en, members: map[string]any{}, call: def.call}
	add := func(es, en string, v any) {
		for _, k := range []string{es, en} {
			if _, ok := ns.members[k]; !ok {
				ns.order = append(ns.order, k)
			}
			ns.members[k] = v
		}
	}
	for _, c := range def.consts {
		add(c.es, c.en, c.v)
	}
	for _, f := range def.funcs {
		add(f.es, f.en, envolverBuiltin(def.es+"."+f.es, f.fn))
	}
	return ns
}

func textoCall(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "texto(x) recibe 1 argumento", "text(x) takes 1 argument")
	}
	return formatValue(args[0]), nil
}

// ---------- Importación ----------

func (in *interp) execUse(st *useStmt, e *env) error {
	for _, spec := range st.specs {
		if err := in.importOne(spec, e); err != nil {
			return err
		}
	}
	return nil
}

func isLocalSpec(name string) bool {
	lower := strings.ToLower(name)
	return strings.ContainsAny(name, "/\\") || strings.HasSuffix(lower, ".brakvo") || strings.HasPrefix(name, ".")
}

func (in *interp) importOne(spec useSpec, e *env) error {
	name := spec.name
	// usar "brakvo/matematicas" == usar "matematicas" (como el JS).
	if rest, ok := strings.CutPrefix(name, "brakvo/"); ok && !strings.ContainsAny(rest, "/\\") {
		name = rest
	}
	if isLocalSpec(name) {
		ns, derived, err := in.loadLocalModule(name, spec, e)
		if err != nil {
			return err
		}
		names := []string{derived}
		if spec.alias != "" {
			names = []string{spec.alias}
		}
		return in.defineModuleNames(ns, names, spec, e, false)
	}
	def := moduleByName(name)
	if def == nil {
		return errfAt(spec.p,
			"Módulo desconocido: %q. Módulos disponibles: %s. Ejemplo: usar \"matematicas\"; para un archivo local: usar \"./mi_modulo.brakvo\"",
			"Unknown module: %q. Available modules: %s. Example: use \"math\"; for a local file: use \"./my_module.brakvo\"",
			spec.name, libNames())
	}
	if in.modCache == nil {
		in.modCache = map[string]*moduleNS{}
	}
	key := "lib:" + def.es
	ns, ok := in.modCache[key]
	if !ok {
		if def.fuente != "" {
			var err error
			ns, err = in.buildFuente(def, spec.p)
			if err != nil {
				return err
			}
		} else {
			ns = def.build()
		}
		in.modCache[key] = ns
	}
	names := []string{nombreIdentificador(def.es)}
	if def.en != def.es {
		names = append(names, nombreIdentificador(def.en))
	}
	// Alias válidos como identificador también se enlazan (ej.
	// month_loan_12 para 12-month-loan, que empieza con dígito).
	for _, a := range def.aliases {
		if def.fuente == "" {
			break
		}
		if a == "" || strings.Contains(a, "-") || (a[0] >= '0' && a[0] <= '9') {
			continue
		}
		ya := false
		for _, n := range names {
			if n == a {
				ya = true
			}
		}
		if !ya {
			names = append(names, a)
		}
	}
	if spec.alias != "" {
		names = []string{spec.alias}
	}
	// texto/text ya existen como función incorporada: importar la
	// librería la sombrea y el namespace sigue llamable como texto(x).
	return in.defineModuleNames(ns, names, spec, e, def.es == "texto")
}

// defineModuleNames define los nombres en el ámbito actual (constantes).
// Choque con un nombre propio del mismo ámbito: error que sugiere alias,
// sin definir nada a medias. Un nombre de un ámbito exterior se sombrea,
// igual que con sea/let. Reimportar la misma instancia no hace nada.
func (in *interp) defineModuleNames(ns *moduleNS, names []string, spec useSpec, e *env, shadowBuiltin bool) error {
	for _, nombre := range names {
		if v, ok := e.get(nombre); ok && v == any(ns) {
			continue // ya importado y visible: idempotente
		}
		if v, ok := e.lookupLocal(nombre); ok {
			if shadowBuiltin && (nombre == "texto" || nombre == "text") {
				if _, isBuiltin := v.(builtin); isBuiltin {
					continue
				}
			}
			sugerido := nombre + "2"
			if spec.alias != "" {
				return errfAt(spec.p,
					"Ya existe el nombre %q; importa con otro alias: usar %q como %s",
					"The name %q already exists; import with another alias: use %q as %s",
					nombre, spec.name, sugerido)
			}
			return errfAt(spec.p,
				"Ya existe el nombre %q; importa con otro nombre: usar %q como %s",
				"The name %q already exists; import with another name: use %q as %s",
				nombre, spec.name, sugerido)
		}
	}
	for _, nombre := range names {
		if v, ok := e.get(nombre); ok && v == any(ns) {
			continue
		}
		e.define(nombre, ns, true)
	}
	return nil
}

// ---------- Módulos locales confinados ----------

const maxLocalModuleBytes = 1 << 20 // 1 MiB por módulo local
const maxBundleFiles = 256
const maxBundleBytes = 8 << 20

func derivedModuleName(spec string) string {
	base := path.Base(strings.ReplaceAll(spec, "\\", "/"))
	base = strings.TrimSuffix(base, path.Ext(base))
	var sb strings.Builder
	for _, r := range base {
		if r == '_' || unicode.IsLetter(r) || unicode.IsDigit(r) {
			sb.WriteRune(r)
		} else {
			sb.WriteByte('_')
		}
	}
	name := sb.String()
	if name == "" {
		name = "modulo"
	}
	if r := []rune(name)[0]; unicode.IsDigit(r) {
		name = "_" + name
	}
	return name
}

// resolveLocalFile resuelve spec relativo a fromDir confinado a root:
// rechaza absolutas, escapes con ../ y symlinks que salen de root.
// Devuelve la ruta real y la clave relativa (con /) dentro de root.
func resolveLocalFile(root, fromDir, spec string, p pos) (string, string, error) {
	if strings.Contains(spec, "://") {
		return "", "", errfAt(p, "no se importan módulos por red: %q; usa un archivo local, ej. usar \"./mi_modulo.brakvo\"", "modules are not imported over the network: %q; use a local file, e.g. use \"./my_module.brakvo\"", spec)
	}
	if filepath.IsAbs(spec) || filepath.VolumeName(spec) != "" {
		return "", "", errfAt(p, "la ruta del módulo debe ser relativa al programa, no absoluta: %q; ej. usar \"./mi_modulo.brakvo\"", "the module path must be relative to the program, not absolute: %q; e.g. use \"./my_module.brakvo\"", spec)
	}
	if !strings.HasSuffix(strings.ToLower(spec), ".brakvo") {
		return "", "", errfAt(p, "el módulo local debe ser un archivo .brakvo: %q", "the local module must be a .brakvo file: %q", spec)
	}
	rootAbs, err := filepath.Abs(root)
	if err != nil {
		return "", "", errAt(p, "carpeta del programa inválida", "invalid program folder")
	}
	if resolved, err := filepath.EvalSymlinks(rootAbs); err == nil {
		rootAbs = resolved
	}
	fromAbs, err := filepath.Abs(fromDir)
	if err != nil {
		return "", "", errAt(p, "carpeta del programa inválida", "invalid program folder")
	}
	if resolved, err := filepath.EvalSymlinks(fromAbs); err == nil {
		fromAbs = resolved
	}
	candidate := filepath.Join(fromAbs, filepath.FromSlash(strings.ReplaceAll(spec, "\\", "/")))
	rel, err := filepath.Rel(rootAbs, candidate)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", "", errfAt(p, "el módulo %q sale de la carpeta del programa; los módulos locales viven dentro de ella", "module %q escapes the program folder; local modules live inside it", spec)
	}
	resolved, err := filepath.EvalSymlinks(candidate)
	if err != nil {
		return "", "", errfAt(p, "no encontré el módulo local %q junto al programa", "local module %q not found next to the program", spec)
	}
	rel, err = filepath.Rel(rootAbs, resolved)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", "", errfAt(p, "el módulo %q es un enlace que sale de la carpeta del programa", "module %q is a link that escapes the program folder", spec)
	}
	info, err := os.Stat(resolved)
	if err != nil || !info.Mode().IsRegular() {
		return "", "", errfAt(p, "el módulo local %q no es un archivo regular", "local module %q is not a regular file", spec)
	}
	if info.Size() > maxLocalModuleBytes {
		return "", "", errfAt(p, "el módulo local %q supera el límite de 1 MiB", "local module %q exceeds the 1 MiB limit", spec)
	}
	return resolved, filepath.ToSlash(rel), nil
}

func (in *interp) loadLocalModule(spec string, use useSpec, e *env) (*moduleNS, string, error) {
	p := use.p
	derived := derivedModuleName(spec)
	var src, cacheKey, moduleDir, display string
	if in.bundle != nil {
		// Programa compilado: solo módulos empaquetados, nada del disco.
		if strings.Contains(spec, "://") || path.IsAbs(strings.ReplaceAll(spec, "\\", "/")) {
			return nil, "", errfAt(p, "el módulo %q no viene empaquetado en el programa compilado; usa una ruta local relativa, ej. usar \"./mi_modulo.brakvo\"", "module %q is not bundled in the compiled program; use a relative local path, e.g. use \"./my_module.brakvo\"", spec)
		}
		fromRel := e.dir
		if fromRel == "" {
			fromRel = "."
		}
		if usuario, paquete, esPaquete := partirSpecPaquete(spec); esPaquete {
			nueva, ok := specPaqueteEnBundle(spec, in.bundle, fromRel)
			if !ok {
				return nil, "", errfAt(p, "el paquete %q no viene empaquetado en el programa compilado; instálalo y compila otra vez", "package %q is not bundled in the compiled program; install it and build again", spec)
			}
			_ = usuario
			_ = paquete
			spec = nueva
		}
		if !strings.HasSuffix(strings.ToLower(spec), ".brakvo") {
			return nil, "", errfAt(p, "el módulo local debe ser un archivo .brakvo: %q", "the local module must be a .brakvo file: %q", spec)
		}
		key := path.Clean(path.Join(fromRel, strings.ReplaceAll(spec, "\\", "/")))
		if key == ".." || strings.HasPrefix(key, "../") {
			return nil, "", errfAt(p, "el módulo %q sale de la carpeta del programa; los módulos locales viven dentro de ella", "module %q escapes the program folder; local modules live inside it", spec)
		}
		bundled, ok := in.bundle[key]
		if !ok {
			return nil, "", errfAt(p, "no encontré el módulo local %q empaquetado en el programa compilado", "local module %q is not bundled in the compiled program", spec)
		}
		if len(bundled) > maxLocalModuleBytes {
			return nil, "", errfAt(p, "el módulo local %q supera el límite de 1 MiB", "local module %q exceeds the 1 MiB limit", spec)
		}
		src, cacheKey, moduleDir, display = bundled, "local:"+key, path.Dir(key), path.Base(key)
	} else {
		root := in.baseDir
		if root == "" {
			root, _ = os.Getwd()
		}
		fromDir := e.dir
		if fromDir == "" {
			fromDir = root
		}
		renombrada, errSpec := resolverSpecPaquete(spec, root, fromDir, p)
		if errSpec != nil {
			return nil, "", errSpec
		}
		spec = renombrada
		resolved, relKey, err := resolveLocalFile(root, fromDir, spec, p)
		if err != nil {
			return nil, "", err
		}
		f, err := os.Open(resolved)
		if err != nil {
			return nil, "", errfAt(p, "no pude leer el módulo local %q", "could not read local module %q", spec)
		}
		raw, err := io.ReadAll(io.LimitReader(f, maxLocalModuleBytes+1))
		f.Close()
		if err != nil || len(raw) > maxLocalModuleBytes {
			return nil, "", errfAt(p, "el módulo local %q supera el límite de 1 MiB o no se pudo leer", "local module %q exceeds the 1 MiB limit or could not be read", spec)
		}
		src, cacheKey, moduleDir, display = string(raw), "local:"+resolved, filepath.Dir(resolved), filepath.Base(resolved)
		_ = relKey
	}
	for _, inStack := range in.importStack {
		if inStack == cacheKey {
			chain := append(append([]string{}, in.importNames...), display)
			return nil, "", errfAt(p, "ciclo de importación de módulos: %s; rompe el ciclo moviendo lo común a otro módulo", "module import cycle: %s; break the cycle by moving the shared part to another module", strings.Join(chain, " -> "))
		}
	}
	if in.modCache == nil {
		in.modCache = map[string]*moduleNS{}
	}
	if ns, ok := in.modCache[cacheKey]; ok {
		return ns, derived, nil
	}
	prog, err := parseProgram(src)
	if err != nil {
		return nil, "", fmt.Errorf("%s: %w", display, err)
	}
	moduleEnv := newEnv(in.global)
	moduleEnv.dir = moduleDir
	for name, sd := range prog.structs {
		if existing, ok := in.prog.structs[name]; ok {
			if !sameStructDecl(existing, sd) {
				return nil, "", errfAt(p, "la estructura %q del módulo %s ya está declarada con otros campos; renómbrala en uno de los dos", "struct %q in module %s is already declared with different fields; rename it in one of them", name, display)
			}
		} else {
			in.prog.structs[name] = sd
		}
		moduleEnv.define(name, makeStructConstructor(name), true)
	}
	for name, fn := range prog.funcs {
		moduleEnv.define(name, &closure{params: fn.params, body: fn.body, env: moduleEnv, name: name, retType: fn.retType, isAsync: fn.isAsync}, false)
	}
	in.importStack = append(in.importStack, cacheKey)
	in.importNames = append(in.importNames, display)
	savedReturning, savedRet := in.returning, in.retVal
	in.returning, in.retVal = false, nil
	execErr := in.execBlock(prog.top, moduleEnv)
	moduleReturned := in.returning
	in.returning, in.retVal = savedReturning, savedRet
	in.importStack = in.importStack[:len(in.importStack)-1]
	in.importNames = in.importNames[:len(in.importNames)-1]
	if execErr != nil {
		return nil, "", fmt.Errorf("%s: %w", display, execErr)
	}
	if moduleReturned {
		return nil, "", errfAt(p, "el módulo %s usa retorna fuera de una función", "module %s uses return outside a function", display)
	}
	exported := map[string]bool{}
	var order []string
	for _, name := range envLocalNames(moduleEnv) {
		if strings.HasPrefix(name, "_") {
			continue // privado del módulo
		}
		exported[name] = true
		order = append(order, name)
	}
	sort.Strings(order)
	ns := &moduleNS{es: derived, en: derived, env: moduleEnv, exported: exported, order: order, local: true}
	in.modCache[cacheKey] = ns
	return ns, derived, nil
}

func sameStructDecl(a, b *structDecl) bool {
	if len(a.fields) != len(b.fields) {
		return false
	}
	for i := range a.fields {
		if a.fields[i] != b.fields[i] {
			return false
		}
	}
	return true
}

func envLocalNames(e *env) []string {
	if e.vars != nil {
		names := make([]string, 0, len(e.vars))
		for name := range e.vars {
			names = append(names, name)
		}
		return names
	}
	names := make([]string, 0, len(e.entries))
	for _, en := range e.entries {
		names = append(names, en.name)
	}
	return names
}

// collectLocalBundle reúne los módulos locales alcanzables desde el
// programa principal para empaquetarlos al compilar. Lo que no se puede
// empaquetar (no existe, escapa, demasiado grande, no parsea) se omite:
// si el programa lo importa al correr, el error claro sale en runtime,
// igual que interpretado. Claves: ruta relativa con / desde baseDir.
func collectLocalBundle(mainSrc, baseDir string) map[string]string {
	bundle := map[string]string{}
	total := 0
	var visit func(src, fromDir string)
	visit = func(src, fromDir string) {
		prog, err := parseProgram(src)
		if err != nil {
			return
		}
		for _, spec := range programUseSpecs(prog) {
			name := spec.name
			if rest, ok := strings.CutPrefix(name, "brakvo/"); ok && !strings.ContainsAny(rest, "/\\") {
				name = rest
			}
			if !isLocalSpec(name) || len(bundle) >= maxBundleFiles {
				continue
			}
			if usuario, paquete, esPaquete := partirSpecPaquete(name); esPaquete {
				nueva, ok := specPaqueteRelativa(usuario+"/"+paquete, baseDir, fromDir)
				if !ok {
					continue
				}
				name = nueva
				// El manifiesto viaja también: el binario lo necesita para
				// saber cuál archivo es el principal del paquete.
				claveMan := carpetaPaquetes + "/" + usuario + "/" + paquete + "/" + manifiestoPaquete
				if _, ya := bundle[claveMan]; !ya {
					if raw, err := os.ReadFile(filepath.Join(baseDir, filepath.FromSlash(claveMan))); err == nil && len(raw) <= maxLocalModuleBytes {
						bundle[claveMan] = string(raw)
					}
				}
			}
			resolved, relKey, err := resolveLocalFile(baseDir, fromDir, name, spec.p)
			if err != nil {
				continue
			}
			if _, ok := bundle[relKey]; ok {
				continue
			}
			raw, err := os.ReadFile(resolved)
			if err != nil || len(raw) > maxLocalModuleBytes || total+len(raw) > maxBundleBytes {
				continue
			}
			bundle[relKey] = string(raw)
			total += len(raw)
			visit(string(raw), filepath.Dir(resolved))
		}
	}
	visit(mainSrc, baseDir)
	return bundle
}

// programUseSpecs enumera todas las sentencias usar/use del programa
// (nivel superior, funciones, pruebas, bloques y clausuras).
func programUseSpecs(prog *program) []useSpec {
	var out []useSpec
	var walkBlock func([]stmt)
	var walkExpr func(expr)
	walkExpr = func(x expr) {
		if fn, ok := x.(*fnExpr); ok {
			walkBlock(fn.body)
			return
		}
		for _, sub := range subExprs(x) {
			walkExpr(sub)
		}
	}
	walkBlock = func(body []stmt) {
		for _, s := range body {
			if use, ok := s.(*useStmt); ok {
				out = append(out, use.specs...)
			}
			for _, e := range stmtOwnExprs(s) {
				walkExpr(e)
			}
			for _, child := range stmtChildBlocks(s) {
				walkBlock(child)
			}
		}
	}
	walkBlock(prog.top)
	for _, fn := range prog.funcs {
		walkBlock(fn.body)
	}
	for _, t := range prog.tests {
		walkBlock(t.body)
	}
	return out
}

// ---------- Ayudantes compartidos de las librerías ----------

const maxLibList = 1_000_000
const maxLibString = 10_000_000

// normWord: minúsculas sin acentos, como el normWord del motor JS.
func normWord(s string) string {
	return strings.ToLower(stripAccents(s))
}

var accentMap = map[rune]rune{}

func init() {
	groups := map[rune]string{
		'a': "àáâãäåāăąǎȁȃạảấầẩẫậắằẳẵặæ",
		'c': "çćĉċč",
		'd': "ďđð",
		'e': "èéêëēĕėęěȅȇẹẻẽếềểễệ",
		'g': "ĝğġģ",
		'h': "ĥħ",
		'i': "ìíîïĩīĭįıǐȉȋịỉ",
		'j': "ĵ",
		'k': "ķ",
		'l': "ĺļľŀł",
		'n': "ñńņňŉŋ",
		'o': "òóôõöøōŏőǒȍȏọỏốồổỗộớờởỡợœ",
		'r': "ŕŗř",
		's': "śŝşšșß",
		't': "ţťŧț",
		'u': "ùúûüũūŭůűųǔȕȗụủứừửữự",
		'y': "ýÿŷ",
		'z': "źżž",
	}
	for base, chars := range groups {
		for _, r := range chars {
			accentMap[r] = base
			accentMap[unicode.ToUpper(r)] = unicode.ToUpper(base)
		}
	}
}

// stripAccents quita acentos de letras latinas comunes y marcas
// combinantes (U+0300–U+036F, texto ya descompuesto). Sin dependencias:
// la stdlib de Go no trae normalización Unicode.
func stripAccents(s string) string {
	needs := false
	for _, r := range s {
		if r > 127 {
			needs = true
			break
		}
	}
	if !needs {
		return s
	}
	var sb strings.Builder
	sb.Grow(len(s))
	for _, r := range s {
		if r >= 0x300 && r <= 0x36f {
			continue
		}
		if base, ok := accentMap[r]; ok {
			sb.WriteRune(base)
		} else {
			sb.WriteRune(r)
		}
	}
	return sb.String()
}

func needArgs(name string, args []any, min, max int, p pos) error {
	if len(args) < min || len(args) > max {
		espera := strconv.Itoa(min)
		if min != max {
			espera = fmt.Sprintf("%d..%d", min, max)
		}
		return errfAt(p, "%s espera %s argumentos pero recibió %d", "%s expects %s arguments but got %d", name, espera, len(args))
	}
	return nil
}

func needNum(name string, v any, p pos) (float64, error) {
	if f, ok := toFloat(v); ok {
		return f, nil
	}
	return 0, errfAt(p, "%s espera un número pero recibió %s", "%s expects a number but got %s", name, typeName(v))
}

func needStr(name string, v any, p pos) (string, error) {
	if s, ok := v.(string); ok {
		return s, nil
	}
	return "", errfAt(p, "%s espera un texto pero recibió %s", "%s expects a string but got %s", name, typeName(v))
}

func needList(name string, v any, p pos) ([]any, error) {
	if l, ok := v.([]any); ok {
		return l, nil
	}
	return nil, errfAt(p, "%s espera una lista pero recibió %s", "%s expects a list but got %s", name, typeName(v))
}

func needCallable(name string, v any, p pos) (any, error) {
	switch v.(type) {
	case *closure, builtin:
		return v, nil
	case *moduleNS:
		if v.(*moduleNS).call != nil {
			return v, nil
		}
	}
	return nil, errfAt(p, "%s espera una función pero recibió %s", "%s expects a function but got %s", name, typeName(v))
}

// numResult devuelve entero cuando el valor es integral, para que
// imprimir(matematicas.raiz(81)) diga 9 y no 9.0, como en el JS.
func numResult(f float64) any {
	if f == math.Trunc(f) && !math.IsInf(f, 0) && f >= -9.007199254740992e15 && f <= 9.007199254740992e15 {
		return int64(f)
	}
	return f
}

func numList(name string, v any, p pos) ([]float64, error) {
	list, err := needList(name, v, p)
	if err != nil {
		return nil, err
	}
	out := make([]float64, len(list))
	for i, item := range list {
		f, err := needNum(name, item, p)
		if err != nil {
			return nil, err
		}
		out[i] = f
	}
	return out, nil
}

// callCallback llama una función Brakvo recortando/rellenando los
// argumentos extra (índice/clave) a los parámetros que declara, como
// el callCallback del JS. Los builtins reciben todo y validan aridad.
func callCallback(in *interp, fn any, args []any, p pos) (any, error) {
	if cl, ok := fn.(*closure); ok && len(args) != len(cl.params) {
		trimmed := make([]any, len(cl.params))
		copy(trimmed, args)
		args = trimmed
	}
	return in.call(fn, args, p)
}

func isFatalLibErr(err error) bool {
	msg := err.Error()
	return strings.Contains(msg, "límite de pasos") || strings.Contains(msg, "step limit") ||
		strings.Contains(msg, "recursión demasiado profunda") || strings.Contains(msg, "recursion too deep")
}

// cloneValue copia profunda de datos (listas/mapas/estructuras); un
// módulo se copia como mapa plano de sus miembros, como en el JS.
func cloneValue(v any, seen map[uintptr]bool) any {
	return cloneValueDepth(v, seen, 0)
}

func cloneValueDepth(v any, seen map[uintptr]bool, depth int) any {
	if depth > 512 {
		return nil
	}
	switch x := v.(type) {
	case []any:
		if len(x) == 0 {
			return []any{}
		}
		ptr := reflect.ValueOf(x).Pointer()
		if seen == nil {
			seen = map[uintptr]bool{}
		}
		if seen[ptr] {
			return x
		}
		seen[ptr] = true
		out := make([]any, len(x))
		for i, item := range x {
			out[i] = cloneValueDepth(item, seen, depth+1)
		}
		delete(seen, ptr)
		return out
	case map[string]any:
		ptr := reflect.ValueOf(x).Pointer()
		if seen == nil {
			seen = map[uintptr]bool{}
		}
		if seen[ptr] {
			return x
		}
		seen[ptr] = true
		out := make(map[string]any, len(x))
		for k, item := range x {
			out[k] = cloneValueDepth(item, seen, depth+1)
		}
		delete(seen, ptr)
		return out
	case *structVal:
		fields := make(map[string]any, len(x.fields))
		for k, item := range x.fields {
			fields[k] = cloneValueDepth(item, seen, depth+1)
		}
		return &structVal{typeName: x.typeName, order: append([]string{}, x.order...), fields: fields}
	case *moduleNS:
		out := map[string]any{}
		for _, e := range x.entries() {
			out[e.k] = cloneValueDepth(e.v, seen, depth+1)
		}
		return out
	}
	return v
}

// deepEqualLib: igualdad profunda de datos; números entero/decimal se
// comparan por valor y un módulo solo es igual a sí mismo o a otro con
// los mismos miembros datos.
func deepEqualLib(a, b any) bool {
	return deepEqualDepth(a, b, 0)
}

func deepEqualDepth(a, b any, depth int) bool {
	if depth > 512 {
		return false
	}
	if af, ok := toFloat(a); ok {
		bf, ok := toFloat(b)
		return ok && (af == bf || (math.IsNaN(af) && math.IsNaN(bf)))
	}
	switch av := a.(type) {
	case nil:
		return b == nil
	case string:
		bv, ok := b.(string)
		return ok && av == bv
	case bool:
		bv, ok := b.(bool)
		return ok && av == bv
	case []any:
		bv, ok := b.([]any)
		if !ok || len(av) != len(bv) {
			return false
		}
		for i := range av {
			if !deepEqualDepth(av[i], bv[i], depth+1) {
				return false
			}
		}
		return true
	case map[string]any:
		bv, ok := b.(map[string]any)
		if !ok || len(av) != len(bv) {
			return false
		}
		for k, v := range av {
			other, ok := bv[k]
			if !ok || !deepEqualDepth(v, other, depth+1) {
				return false
			}
		}
		return true
	case *structVal:
		bv, ok := b.(*structVal)
		if !ok || av.typeName != bv.typeName || len(av.fields) != len(bv.fields) {
			return false
		}
		for k, v := range av.fields {
			other, ok := bv.fields[k]
			if !ok || !deepEqualDepth(v, other, depth+1) {
				return false
			}
		}
		return true
	case *moduleNS:
		bv, ok := b.(*moduleNS)
		return ok && av == bv
	}
	return false
}

// mapEntriesOf acepta mapa, estructura o módulo (como el JS, donde el
// namespace es un mapa marcado) y devuelve sus pares en orden estable.
func mapEntriesOf(name string, v any, p pos) ([]kvPair, error) {
	switch x := v.(type) {
	case map[string]any:
		keys := make([]string, 0, len(x))
		for k := range x {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		out := make([]kvPair, 0, len(x))
		for _, k := range keys {
			out = append(out, kvPair{k, x[k]})
		}
		return out, nil
	case *structVal:
		out := make([]kvPair, 0, len(x.order))
		for _, k := range x.order {
			out = append(out, kvPair{k, x.fields[k]})
		}
		return out, nil
	case *moduleNS:
		return x.entries(), nil
	}
	return nil, errfAt(p, "%s espera un mapa pero recibió %s", "%s expects a map but got %s", name, typeName(v))
}

func mapLookup(name string, v any, key string, p pos) (any, bool, error) {
	switch x := v.(type) {
	case map[string]any:
		val, ok := x[key]
		return val, ok, nil
	case *structVal:
		val, ok := x.fields[key]
		return val, ok, nil
	case *moduleNS:
		val, ok := x.lookupRaw(key)
		return val, ok, nil
	}
	return nil, false, errfAt(p, "%s espera un mapa pero recibió %s", "%s expects a map but got %s", name, typeName(v))
}

// seededRng: misma secuencia exacta que el motor JS (mulberry32).
type seededRng struct{ state uint32 }

func newSeededRng(seed float64) *seededRng {
	state := uint32(int64(math.Trunc(seed)))
	if state == 0 {
		state = 0x9e3779b9
	}
	return &seededRng{state: state}
}

func (r *seededRng) next() float64 {
	r.state += 0x6d2b79f5
	t := r.state
	t = (t ^ (t >> 15)) * (t | 1)
	t ^= t + (t^(t>>7))*(t|61)
	return float64(t^(t>>14)) / 4294967296.0
}

func shuffleCopy(list []any, rng *seededRng) []any {
	out := append([]any{}, list...)
	for i := len(out) - 1; i > 0; i-- {
		j := int(rng.next() * float64(i+1))
		out[i], out[j] = out[j], out[i]
	}
	return out
}

// ---------- Combinadores para definir funciones de librería ----------

func libOne(name string, fn func(in *interp, v any, p pos) (any, error)) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 1, 1, p); err != nil {
			return nil, err
		}
		return fn(in, args[0], p)
	}
}

func libNum1(name string, fn func(x float64, p pos) (any, error)) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		x, err := needNum(name, v, p)
		if err != nil {
			return nil, err
		}
		return fn(x, p)
	})
}

func libStr1(name string, fn func(s string, p pos) (any, error)) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		s, err := needStr(name, v, p)
		if err != nil {
			return nil, err
		}
		return fn(s, p)
	})
}

func libNum2(name string, fn func(a, b float64, p pos) (any, error)) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := needNum(name, args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := needNum(name, args[1], p)
		if err != nil {
			return nil, err
		}
		return fn(a, b, p)
	}
}

// ---------- matematicas / math ----------

var libMathFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libMathFuncs = []libFunc{
		{"absoluto", "abs", libOne("absoluto/abs", func(in *interp, v any, p pos) (any, error) {
			return absBuiltin(in, []any{v}, p)
		})},
		{"raiz", "sqrt", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("raiz/sqrt", args, 1, 2, p); err != nil {
				return nil, err
			}
			x, err := needNum("raiz/sqrt", args[0], p)
			if err != nil {
				return nil, err
			}
			if len(args) == 2 {
				n, err := needNum("raiz/sqrt", args[1], p)
				if err != nil {
					return nil, err
				}
				return numResult(math.Pow(x, 1/n)), nil
			}
			if x < 0 {
				return nil, errAt(p, "raiz de un número negativo", "sqrt of a negative number")
			}
			return numResult(math.Sqrt(x)), nil
		}},
		{"raiz_cuadrada", "square_root", libNum1("raiz_cuadrada/square_root", func(x float64, p pos) (any, error) {
			if x < 0 {
				return nil, errAt(p, "raiz_cuadrada de un número negativo", "square_root of a negative number")
			}
			return numResult(math.Sqrt(x)), nil
		})},
		{"potencia", "power", libNum2("potencia/power", func(a, b float64, p pos) (any, error) {
			return numResult(math.Pow(a, b)), nil
		})},
		{"redondear", "round", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("redondear/round", args, 1, 2, p); err != nil {
				return nil, err
			}
			x, err := needNum("redondear/round", args[0], p)
			if err != nil {
				return nil, err
			}
			dec := 0.0
			if len(args) == 2 {
				if dec, err = needNum("redondear/round", args[1], p); err != nil {
					return nil, err
				}
			}
			f := math.Pow(10, math.Trunc(dec))
			return numResult(math.Round(x*f) / f), nil
		}},
		{"piso", "floor", libNum1("piso/floor", func(x float64, p pos) (any, error) { return numResult(math.Floor(x)), nil })},
		{"techo", "ceil", libNum1("techo/ceil", func(x float64, p pos) (any, error) { return numResult(math.Ceil(x)), nil })},
		{"truncar", "trunc", libNum1("truncar/trunc", func(x float64, p pos) (any, error) { return numResult(math.Trunc(x)), nil })},
		{"minimo", "min", func(in *interp, args []any, p pos) (any, error) { return minBuiltin(in, args, p) }},
		{"maximo", "max", func(in *interp, args []any, p pos) (any, error) { return maxBuiltin(in, args, p) }},
		{"limitar", "clamp", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("limitar/clamp", args, 3, 3, p); err != nil {
				return nil, err
			}
			var vals [3]float64
			for i := range vals {
				v, err := needNum("limitar/clamp", args[i], p)
				if err != nil {
					return nil, err
				}
				vals[i] = v
			}
			return numResult(math.Min(vals[2], math.Max(vals[1], vals[0]))), nil
		}},
		{"signo", "sign", libNum1("signo/sign", func(x float64, p pos) (any, error) {
			if x > 0 {
				return int64(1), nil
			}
			if x < 0 {
				return int64(-1), nil
			}
			return int64(0), nil
		})},
		{"es_par", "is_even", libNum1("es_par/is_even", func(x float64, p pos) (any, error) {
			return x == math.Trunc(x) && math.Mod(math.Abs(x), 2) == 0, nil
		})},
		{"es_impar", "is_odd", libNum1("es_impar/is_odd", func(x float64, p pos) (any, error) {
			return x == math.Trunc(x) && math.Mod(math.Abs(x), 2) == 1, nil
		})},
		{"factorial", "factorial", libNum1("factorial", func(x float64, p pos) (any, error) {
			if x != math.Trunc(x) || x < 0 || x > 170 {
				return nil, errAt(p, "factorial espera un entero entre 0 y 170", "factorial expects an integer from 0 to 170")
			}
			out := 1.0
			for i := 2.0; i <= x; i++ {
				out *= i
			}
			return numResult(out), nil
		})},
		{"mcd", "gcd", libNum2("mcd/gcd", func(a, b float64, p pos) (any, error) {
			x, y := int64(math.Abs(math.Trunc(a))), int64(math.Abs(math.Trunc(b)))
			for y != 0 {
				x, y = y, x%y
			}
			return x, nil
		})},
		{"mcm", "lcm", libNum2("mcm/lcm", func(a, b float64, p pos) (any, error) {
			x, y := int64(math.Abs(math.Trunc(a))), int64(math.Abs(math.Trunc(b)))
			if x == 0 || y == 0 {
				return int64(0), nil
			}
			g, h := x, y
			for h != 0 {
				g, h = h, g%h
			}
			return (x / g) * y, nil
		})},
		{"porcentaje", "percent", libNum2("porcentaje/percent", func(parte, total float64, p pos) (any, error) {
			if total == 0 {
				return nil, errAt(p, "porcentaje con total cero", "percent with zero total")
			}
			return numResult(parte / total * 100), nil
		})},
		{"hipotenusa", "hypot", libNum2("hipotenusa/hypot", func(a, b float64, p pos) (any, error) {
			return numResult(math.Hypot(a, b)), nil
		})},
		{"seno", "sin", libNum1("seno/sin", func(x float64, p pos) (any, error) { return numResult(math.Sin(x)), nil })},
		{"coseno", "cos", libNum1("coseno/cos", func(x float64, p pos) (any, error) { return numResult(math.Cos(x)), nil })},
		{"tangente", "tan", libNum1("tangente/tan", func(x float64, p pos) (any, error) { return numResult(math.Tan(x)), nil })},
		{"logaritmo", "log", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("logaritmo/log", args, 1, 2, p); err != nil {
				return nil, err
			}
			x, err := needNum("logaritmo/log", args[0], p)
			if err != nil {
				return nil, err
			}
			if x <= 0 {
				return nil, errAt(p, "logaritmo de un número no positivo", "log of a non-positive number")
			}
			if len(args) == 2 {
				base, err := needNum("logaritmo/log", args[1], p)
				if err != nil {
					return nil, err
				}
				if base <= 0 || base == 1 {
					return nil, errAt(p, "Base de logaritmo inválida", "Invalid log base")
				}
				return numResult(math.Log(x) / math.Log(base)), nil
			}
			return numResult(math.Log(x)), nil
		}},
		{"exponencial", "exp", libNum1("exponencial/exp", func(x float64, p pos) (any, error) { return numResult(math.Exp(x)), nil })},
		{"grados_a_radianes", "degrees_to_radians", libNum1("grados_a_radianes/degrees_to_radians", func(x float64, p pos) (any, error) {
			return numResult(x * math.Pi / 180), nil
		})},
		{"radianes_a_grados", "radians_to_degrees", libNum1("radianes_a_grados/radians_to_degrees", func(x float64, p pos) (any, error) {
			return numResult(x * 180 / math.Pi), nil
		})},
	}
}

// ---------- texto / text ----------

func strStr2(name string, fn func(a, b string) (any, error)) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := needStr(name, args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := needStr(name, args[1], p)
		if err != nil {
			return nil, err
		}
		return fn(a, b)
	}
}

func padString(s string, n int, fill string, left bool) string {
	runes := []rune(s)
	if len(runes) >= n {
		return s
	}
	fillRunes := []rune(fill)
	if len(fillRunes) == 0 {
		fillRunes = []rune{' '}
	}
	pad := make([]rune, 0, n-len(runes))
	for len(pad) < n-len(runes) {
		pad = append(pad, fillRunes...)
	}
	pad = pad[:n-len(runes)]
	if left {
		return string(pad) + s
	}
	return s + string(pad)
}

var libTextFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libTextFuncs = []libFunc{
		{"mayusculas", "upper", libStr1("mayusculas/upper", func(s string, p pos) (any, error) { return strings.ToUpper(s), nil })},
		{"minusculas", "lower", libStr1("minusculas/lower", func(s string, p pos) (any, error) { return strings.ToLower(s), nil })},
		{"capitalizar", "capitalize", libStr1("capitalizar/capitalize", func(s string, p pos) (any, error) {
			r := []rune(s)
			if len(r) == 0 {
				return s, nil
			}
			return string(unicode.ToUpper(r[0])) + strings.ToLower(string(r[1:])), nil
		})},
		{"titulo", "title", libStr1("titulo/title", func(s string, p pos) (any, error) {
			r := []rune(strings.ToLower(s))
			wordStart := true
			for i, c := range r {
				if unicode.IsSpace(c) {
					wordStart = true
				} else if wordStart {
					r[i] = unicode.ToUpper(c)
					wordStart = false
				}
			}
			return string(r), nil
		})},
		{"recortar", "trim", libStr1("recortar/trim", func(s string, p pos) (any, error) { return strings.TrimSpace(s), nil })},
		{"contiene", "contains", strStr2("contiene/contains", func(a, b string) (any, error) { return strings.Contains(a, b), nil })},
		{"empieza_con", "starts_with", strStr2("empieza_con/starts_with", func(a, b string) (any, error) { return strings.HasPrefix(a, b), nil })},
		{"termina_con", "ends_with", strStr2("termina_con/ends_with", func(a, b string) (any, error) { return strings.HasSuffix(a, b), nil })},
		{"reemplazar", "replace", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("reemplazar/replace", args, 3, 3, p); err != nil {
				return nil, err
			}
			var parts [3]string
			for i := range parts {
				s, err := needStr("reemplazar/replace", args[i], p)
				if err != nil {
					return nil, err
				}
				parts[i] = s
			}
			if parts[1] == "" {
				return parts[0], nil
			}
			out := strings.ReplaceAll(parts[0], parts[1], parts[2])
			if len(out) > maxLibString {
				return nil, errAt(p, "Texto demasiado largo", "String too long")
			}
			return out, nil
		}},
		{"dividir", "split", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("dividir/split", args, 1, 2, p); err != nil {
				return nil, err
			}
			s, err := needStr("dividir/split", args[0], p)
			if err != nil {
				return nil, err
			}
			sep := " "
			if len(args) == 2 {
				if sep, err = needStr("dividir/split", args[1], p); err != nil {
					return nil, err
				}
			}
			var parts []string
			if sep == "" {
				for _, r := range s {
					parts = append(parts, string(r))
				}
				if parts == nil {
					parts = []string{}
				}
			} else {
				parts = strings.Split(s, sep)
			}
			if len(parts) > maxLibList {
				return nil, errAt(p, "Resultado demasiado grande", "Result too large")
			}
			out := make([]any, len(parts))
			for i, part := range parts {
				out[i] = part
			}
			return out, nil
		}},
		{"unir", "join", libJoinFunc("unir/join")},
		{"repetir", "repeat", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("repetir/repeat", args, 2, 2, p); err != nil {
				return nil, err
			}
			s, err := needStr("repetir/repeat", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("repetir/repeat", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int64(math.Trunc(nf))
			if n < 0 || (len(s) > 0 && n > int64(maxLibString)/int64(len(s))) {
				return nil, errAt(p, "Repetición demasiado grande", "Repeat too large")
			}
			return strings.Repeat(s, int(n)), nil
		}},
		{"invertir", "reverse", libStr1("invertir/reverse", func(s string, p pos) (any, error) {
			r := []rune(s)
			for i, j := 0, len(r)-1; i < j; i, j = i+1, j-1 {
				r[i], r[j] = r[j], r[i]
			}
			return string(r), nil
		})},
		{"largo", "length", libStr1("largo/length", func(s string, p pos) (any, error) {
			return int64(utf8.RuneCountInString(s)), nil
		})},
		{"rellenar_izquierda", "pad_left", libPadFunc("rellenar_izquierda/pad_left", true)},
		{"rellenar_derecha", "pad_right", libPadFunc("rellenar_derecha/pad_right", false)},
		{"subtexto", "substring", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("subtexto/substring", args, 2, 3, p); err != nil {
				return nil, err
			}
			s, err := needStr("subtexto/substring", args[0], p)
			if err != nil {
				return nil, err
			}
			startF, err := needNum("subtexto/substring", args[1], p)
			if err != nil {
				return nil, err
			}
			chars := []rune(s)
			start := int(math.Trunc(startF))
			if start < 0 {
				start = len(chars) + start
				if start < 0 {
					start = 0
				}
			}
			if start > len(chars) {
				start = len(chars)
			}
			if len(args) == 3 {
				lenF, err := needNum("subtexto/substring", args[2], p)
				if err != nil {
					return nil, err
				}
				n := int(math.Trunc(lenF))
				if n < 0 {
					n = 0
				}
				end := start + n
				if end > len(chars) {
					end = len(chars)
				}
				return string(chars[start:end]), nil
			}
			return string(chars[start:]), nil
		}},
		{"indice_de", "index_of", strStr2("indice_de/index_of", func(a, b string) (any, error) {
			idx := strings.Index(a, b)
			if idx < 0 {
				return int64(-1), nil
			}
			return int64(utf8.RuneCountInString(a[:idx])), nil
		})},
		{"contar", "count", strStr2("contar/count", func(a, b string) (any, error) {
			if b == "" {
				return int64(0), nil
			}
			return int64(strings.Count(a, b)), nil
		})},
		{"quitar_acentos", "remove_accents", libStr1("quitar_acentos/remove_accents", func(s string, p pos) (any, error) {
			return stripAccents(s), nil
		})},
		{"es_vacio", "is_empty", libOne("es_vacio/is_empty", func(in *interp, v any, p pos) (any, error) {
			if v == nil {
				return true, nil
			}
			s, ok := v.(string)
			return ok && strings.TrimSpace(s) == "", nil
		})},
		{"a_lista", "to_list", libStr1("a_lista/to_list", func(s string, p pos) (any, error) {
			out := []any{}
			for _, r := range s {
				out = append(out, string(r))
			}
			return out, nil
		})},
	}
}

func libJoinFunc(name string) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 1, 2, p); err != nil {
			return nil, err
		}
		list, err := needList(name, args[0], p)
		if err != nil {
			return nil, err
		}
		sep := ""
		if len(args) == 2 {
			if sep, err = needStr(name, args[1], p); err != nil {
				return nil, err
			}
		}
		parts := make([]string, len(list))
		total := 0
		for i, v := range list {
			parts[i] = formatValue(v)
			total += len(parts[i]) + len(sep)
			if total > maxLibString {
				return nil, errAt(p, "Texto demasiado largo", "String too long")
			}
		}
		return strings.Join(parts, sep), nil
	}
}

func libPadFunc(name string, left bool) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 3, p); err != nil {
			return nil, err
		}
		s, err := needStr(name, args[0], p)
		if err != nil {
			return nil, err
		}
		nf, err := needNum(name, args[1], p)
		if err != nil {
			return nil, err
		}
		fill := " "
		if len(args) == 3 {
			if fill, err = needStr(name, args[2], p); err != nil {
				return nil, err
			}
		}
		n := int(math.Trunc(nf))
		if n > maxLibString {
			return nil, errAt(p, "Texto demasiado largo", "String too long")
		}
		if n < 0 {
			n = 0
		}
		return padString(s, n, fill, left), nil
	}
}

// ---------- listas / lists ----------

func compareLibValues(name string, a, b any, p pos) (int, error) {
	if af, ok := toFloat(a); ok {
		if bf, ok := toFloat(b); ok {
			if af < bf {
				return -1, nil
			}
			if af > bf {
				return 1, nil
			}
			return 0, nil
		}
	}
	if as, ok := a.(string); ok {
		if bs, ok := b.(string); ok {
			return strings.Compare(as, bs), nil
		}
	}
	if ab, ok := a.(bool); ok {
		if bb, ok := b.(bool); ok {
			ai, bi := 0, 0
			if ab {
				ai = 1
			}
			if bb {
				bi = 1
			}
			return ai - bi, nil
		}
	}
	return 0, errAt(p, name+" solo ordena números, textos o booleanos del mismo tipo",
		name+" only sorts numbers, strings or booleans of the same type")
}

func listRangeFunc(name string) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 1, 3, p); err != nil {
			return nil, err
		}
		var start, end, step float64
		step = 1
		var err error
		if len(args) == 1 {
			end, err = needNum(name, args[0], p)
		} else {
			start, err = needNum(name, args[0], p)
			if err == nil {
				end, err = needNum(name, args[1], p)
			}
			if err == nil && len(args) == 3 {
				step, err = needNum(name, args[2], p)
			}
		}
		if err != nil {
			return nil, err
		}
		if step == 0 {
			return nil, errAt(p, "rango con paso cero", "range with zero step")
		}
		out := []any{}
		for n := start; (step > 0 && n < end) || (step < 0 && n > end); n += step {
			out = append(out, numResult(n))
			if len(out) > maxLibList {
				return nil, errAt(p, "Rango demasiado grande", "Range too large")
			}
		}
		return out, nil
	}
}

func sliceLibList(list []any, start, end int, hasEnd bool) []any {
	n := len(list)
	if start < 0 {
		start += n
		if start < 0 {
			start = 0
		}
	}
	if start > n {
		start = n
	}
	if !hasEnd {
		end = n
	} else {
		if end < 0 {
			end += n
		}
		if end < start {
			end = start
		}
		if end > n {
			end = n
		}
	}
	out := make([]any, end-start)
	copy(out, list[start:end])
	return out
}

var libListFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libListFuncs = []libFunc{
		{"largo", "length", libOne("largo/length", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("largo/length", v, p)
			if err != nil {
				return nil, err
			}
			return int64(len(list)), nil
		})},
		{"agregar", "push", func(in *interp, args []any, p pos) (any, error) {
			// Como el agregar incorporado del CLI: devuelve lista nueva.
			if err := needArgs("agregar/push", args, 2, 2, p); err != nil {
				return nil, err
			}
			return pushBuiltin(in, args, p)
		}},
		{"primero", "first", libOne("primero/first", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("primero/first", v, p)
			if err != nil || len(list) == 0 {
				return nil, err
			}
			return list[0], nil
		})},
		{"ultimo", "last", libOne("ultimo/last", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("ultimo/last", v, p)
			if err != nil || len(list) == 0 {
				return nil, err
			}
			return list[len(list)-1], nil
		})},
		{"sacar", "pop", libOne("sacar/pop", func(in *interp, v any, p pos) (any, error) {
			// Las listas del CLI son valores: sacar devuelve el último sin
			// acortar la lista del llamador (igual que agregar devuelve una
			// nueva). Para acortarla: l = listas.tomar(l, largo(l) - 1).
			list, err := needList("sacar/pop", v, p)
			if err != nil || len(list) == 0 {
				return nil, err
			}
			return list[len(list)-1], nil
		})},
		{"invertir", "reverse", libOne("invertir/reverse", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("invertir/reverse", v, p)
			if err != nil {
				return nil, err
			}
			out := make([]any, len(list))
			for i, item := range list {
				out[len(list)-1-i] = item
			}
			return out, nil
		})},
		{"ordenar", "sort", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("ordenar/sort", args, 1, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("ordenar/sort", args[0], p)
			if err != nil {
				return nil, err
			}
			out := append([]any{}, list...)
			desc := len(args) == 2 && truthy(args[1])
			var sortErr error
			sort.SliceStable(out, func(i, j int) bool {
				if sortErr != nil {
					return false
				}
				cmp, err := compareLibValues("ordenar/sort", out[i], out[j], p)
				if err != nil {
					sortErr = err
					return false
				}
				if desc {
					return cmp > 0
				}
				return cmp < 0
			})
			if sortErr != nil {
				return nil, sortErr
			}
			// Valida tipos también con 0/1 elementos mezclados imposibles:
			// con 2+ el comparador ya corrió; lista homogénea no da error.
			return out, nil
		}},
		{"contiene", "contains", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("contiene/contains", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("contiene/contains", args[0], p)
			if err != nil {
				return nil, err
			}
			for _, item := range list {
				if deepEqualLib(item, args[1]) {
					return true, nil
				}
			}
			return false, nil
		}},
		{"indice_de", "index_of", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("indice_de/index_of", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("indice_de/index_of", args[0], p)
			if err != nil {
				return nil, err
			}
			for i, item := range list {
				if deepEqualLib(item, args[1]) {
					return int64(i), nil
				}
			}
			return int64(-1), nil
		}},
		{"unir", "join", libJoinFunc("unir/join")},
		{"sumar", "sum", libOne("sumar/sum", func(in *interp, v any, p pos) (any, error) {
			nums, err := numList("sumar/sum", v, p)
			if err != nil {
				return nil, err
			}
			total := 0.0
			for _, n := range nums {
				total += n
			}
			return numResult(total), nil
		})},
		{"filtrar", "filter", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("filtrar/filter", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("filtrar/filter", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("filtrar/filter", args[1], p)
			if err != nil {
				return nil, err
			}
			out := []any{}
			for i, item := range list {
				if err := in.step(p); err != nil {
					return nil, err
				}
				keep, err := callCallback(in, fn, []any{item, int64(i)}, p)
				if err != nil {
					return nil, err
				}
				if truthy(keep) {
					out = append(out, item)
				}
			}
			return out, nil
		}},
		{"mapear", "map", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("mapear/map", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("mapear/map", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("mapear/map", args[1], p)
			if err != nil {
				return nil, err
			}
			out := make([]any, len(list))
			for i, item := range list {
				if err := in.step(p); err != nil {
					return nil, err
				}
				v, err := callCallback(in, fn, []any{item, int64(i)}, p)
				if err != nil {
					return nil, err
				}
				out[i] = v
			}
			return out, nil
		}},
		{"reducir", "reduce", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("reducir/reduce", args, 2, 3, p); err != nil {
				return nil, err
			}
			list, err := needList("reducir/reduce", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("reducir/reduce", args[1], p)
			if err != nil {
				return nil, err
			}
			var acc any
			start := 0
			if len(args) == 3 {
				acc = args[2]
			} else {
				if len(list) == 0 {
					return nil, errAt(p, "reducir de una lista vacía sin valor inicial", "reduce of an empty list without an initial value")
				}
				acc, start = list[0], 1
			}
			for i := start; i < len(list); i++ {
				if err := in.step(p); err != nil {
					return nil, err
				}
				acc, err = callCallback(in, fn, []any{acc, list[i], int64(i)}, p)
				if err != nil {
					return nil, err
				}
			}
			return acc, nil
		}},
		{"para_cada", "each", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("para_cada/each", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("para_cada/each", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("para_cada/each", args[1], p)
			if err != nil {
				return nil, err
			}
			for i, item := range list {
				if err := in.step(p); err != nil {
					return nil, err
				}
				if _, err := callCallback(in, fn, []any{item, int64(i)}, p); err != nil {
					return nil, err
				}
			}
			return list, nil
		}},
		{"unicos", "unique", libOne("unicos/unique", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("unicos/unique", v, p)
			if err != nil {
				return nil, err
			}
			out := []any{}
			for _, item := range list {
				found := false
				for _, kept := range out {
					if deepEqualLib(kept, item) {
						found = true
						break
					}
				}
				if !found {
					out = append(out, item)
				}
			}
			return out, nil
		})},
		{"aplanar", "flatten", libOne("aplanar/flatten", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("aplanar/flatten", v, p)
			if err != nil {
				return nil, err
			}
			out := []any{}
			for _, item := range list {
				if inner, ok := item.([]any); ok {
					out = append(out, inner...)
				} else {
					out = append(out, item)
				}
				if len(out) > maxLibList {
					return nil, errAt(p, "Lista demasiado grande", "List too large")
				}
			}
			return out, nil
		})},
		{"trozos", "chunk", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("trozos/chunk", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("trozos/chunk", args[0], p)
			if err != nil {
				return nil, err
			}
			sizeF, err := needNum("trozos/chunk", args[1], p)
			if err != nil {
				return nil, err
			}
			size := int(math.Trunc(sizeF))
			if size < 1 {
				return nil, errAt(p, "trozos espera un tamaño de 1 o más", "chunk expects a size of 1 or more")
			}
			out := []any{}
			for i := 0; i < len(list); i += size {
				end := i + size
				if end > len(list) {
					end = len(list)
				}
				chunk := make([]any, end-i)
				copy(chunk, list[i:end])
				out = append(out, chunk)
			}
			return out, nil
		}},
		{"rango", "range", listRangeFunc("rango/range")},
		{"copiar", "copy", libOne("copiar/copy", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("copiar/copy", v, p)
			if err != nil {
				return nil, err
			}
			return cloneValue(list, nil), nil
		})},
		{"es_vacia", "is_empty", libOne("es_vacia/is_empty", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("es_vacia/is_empty", v, p)
			if err != nil {
				return nil, err
			}
			return len(list) == 0, nil
		})},
		{"mezclar", "shuffle", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("mezclar/shuffle", args, 1, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("mezclar/shuffle", args[0], p)
			if err != nil {
				return nil, err
			}
			seed := 123456789.0
			if len(args) == 2 {
				if seed, err = needNum("mezclar/shuffle", args[1], p); err != nil {
					return nil, err
				}
			}
			return shuffleCopy(list, newSeededRng(seed)), nil
		}},
		{"tomar", "take", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tomar/take", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("tomar/take", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("tomar/take", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int(math.Trunc(nf))
			if n < 0 {
				n = 0
			}
			return sliceLibList(list, 0, n, true), nil
		}},
		{"saltar", "drop", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("saltar/drop", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("saltar/drop", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("saltar/drop", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int(math.Trunc(nf))
			if n < 0 {
				n = 0
			}
			return sliceLibList(list, n, 0, false), nil
		}},
		{"rebanar", "slice", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rebanar/slice", args, 2, 3, p); err != nil {
				return nil, err
			}
			list, err := needList("rebanar/slice", args[0], p)
			if err != nil {
				return nil, err
			}
			startF, err := needNum("rebanar/slice", args[1], p)
			if err != nil {
				return nil, err
			}
			start := int(math.Trunc(startF))
			if len(args) == 3 {
				endF, err := needNum("rebanar/slice", args[2], p)
				if err != nil {
					return nil, err
				}
				return sliceLibList(list, start, int(math.Trunc(endF)), true), nil
			}
			return sliceLibList(list, start, 0, false), nil
		}},
	}
}

// ---------- mapas / maps ----------

func entriesToMap(entries []kvPair) map[string]any {
	out := make(map[string]any, len(entries))
	for _, e := range entries {
		out[e.k] = e.v
	}
	return out
}

var libMapFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libMapFuncs = []libFunc{
		{"claves", "keys", libOne("claves/keys", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("claves/keys", v, p)
			if err != nil {
				return nil, err
			}
			out := make([]any, len(entries))
			for i, e := range entries {
				out[i] = e.k
			}
			return out, nil
		})},
		{"valores", "values", libOne("valores/values", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("valores/values", v, p)
			if err != nil {
				return nil, err
			}
			out := make([]any, len(entries))
			for i, e := range entries {
				out[i] = e.v
			}
			return out, nil
		})},
		{"tiene", "has", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tiene/has", args, 2, 2, p); err != nil {
				return nil, err
			}
			key, err := needStr("tiene/has", args[1], p)
			if err != nil {
				return nil, err
			}
			_, ok, err := mapLookup("tiene/has", args[0], key, p)
			return ok, err
		}},
		{"obtener", "get", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("obtener/get", args, 2, 3, p); err != nil {
				return nil, err
			}
			key, err := needStr("obtener/get", args[1], p)
			if err != nil {
				return nil, err
			}
			v, ok, err := mapLookup("obtener/get", args[0], key, p)
			if err != nil {
				return nil, err
			}
			if ok {
				return v, nil
			}
			if len(args) == 3 {
				return args[2], nil
			}
			return nil, nil
		}},
		{"poner", "set", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("poner/set", args, 3, 3, p); err != nil {
				return nil, err
			}
			key, err := needStr("poner/set", args[1], p)
			if err != nil {
				return nil, err
			}
			switch m := args[0].(type) {
			case map[string]any:
				m[key] = args[2]
				return m, nil
			case *structVal:
				if err := in.setStructField(m, key, args[2], p); err != nil {
					return nil, err
				}
				return m, nil
			case *moduleNS:
				return nil, m.immutableErr(p)
			}
			return nil, errfAt(p, "poner/set espera un mapa pero recibió %s", "poner/set expects a map but got %s", typeName(args[0]))
		}},
		{"quitar", "remove", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("quitar/remove", args, 2, 2, p); err != nil {
				return nil, err
			}
			key, err := needStr("quitar/remove", args[1], p)
			if err != nil {
				return nil, err
			}
			switch m := args[0].(type) {
			case map[string]any:
				_, ok := m[key]
				delete(m, key)
				return ok, nil
			case *structVal:
				return nil, errAt(p, "quitar/remove no aplica a estructuras", "quitar/remove does not apply to structs")
			case *moduleNS:
				return nil, m.immutableErr(p)
			}
			return nil, errfAt(p, "quitar/remove espera un mapa pero recibió %s", "quitar/remove expects a map but got %s", typeName(args[0]))
		}},
		{"fusionar", "merge", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("fusionar/merge", args, 2, 2, p); err != nil {
				return nil, err
			}
			a, err := mapEntriesOf("fusionar/merge", args[0], p)
			if err != nil {
				return nil, err
			}
			b, err := mapEntriesOf("fusionar/merge", args[1], p)
			if err != nil {
				return nil, err
			}
			out := entriesToMap(a)
			for _, e := range b {
				out[e.k] = e.v
			}
			return out, nil
		}},
		{"copiar", "copy", libOne("copiar/copy", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("copiar/copy", v, p)
			if err != nil {
				return nil, err
			}
			out := make(map[string]any, len(entries))
			for _, e := range entries {
				out[e.k] = cloneValue(e.v, nil)
			}
			return out, nil
		})},
		{"largo", "size", libOne("largo/size", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("largo/size", v, p)
			if err != nil {
				return nil, err
			}
			return int64(len(entries)), nil
		})},
		{"es_vacio", "is_empty", libOne("es_vacio/is_empty", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("es_vacio/is_empty", v, p)
			if err != nil {
				return nil, err
			}
			return len(entries) == 0, nil
		})},
		{"entradas", "entries", libOne("entradas/entries", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("entradas/entries", v, p)
			if err != nil {
				return nil, err
			}
			out := make([]any, len(entries))
			for i, e := range entries {
				out[i] = []any{e.k, e.v}
			}
			return out, nil
		})},
		{"de_pares", "from_pairs", libOne("de_pares/from_pairs", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("de_pares/from_pairs", v, p)
			if err != nil {
				return nil, err
			}
			out := map[string]any{}
			for _, item := range list {
				pair, ok := item.([]any)
				if !ok || len(pair) != 2 {
					return nil, errAt(p, "de_pares/from_pairs espera una lista de pares [clave, valor]", "from_pairs expects a list of [key, value] pairs")
				}
				key, ok := pair[0].(string)
				if !ok {
					key = formatValue(pair[0])
				}
				out[key] = pair[1]
			}
			return out, nil
		})},
		{"invertir", "invert", libOne("invertir/invert", func(in *interp, v any, p pos) (any, error) {
			entries, err := mapEntriesOf("invertir/invert", v, p)
			if err != nil {
				return nil, err
			}
			out := map[string]any{}
			for _, e := range entries {
				key, ok := e.v.(string)
				if !ok {
					key = formatValue(e.v)
				}
				out[key] = e.k
			}
			return out, nil
		})},
		{"mapear_valores", "map_values", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("mapear_valores/map_values", args, 2, 2, p); err != nil {
				return nil, err
			}
			entries, err := mapEntriesOf("mapear_valores/map_values", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("mapear_valores/map_values", args[1], p)
			if err != nil {
				return nil, err
			}
			out := make(map[string]any, len(entries))
			for _, e := range entries {
				if err := in.step(p); err != nil {
					return nil, err
				}
				v, err := callCallback(in, fn, []any{e.v, e.k}, p)
				if err != nil {
					return nil, err
				}
				out[e.k] = v
			}
			return out, nil
		}},
	}
}

// ---------- fechas / dates (ISO UTC "AAAA-MM-DD") ----------

type libDate struct{ y, mo, d int }

func (f libDate) time() time.Time {
	return time.Date(f.y, time.Month(f.mo), f.d, 0, 0, 0, 0, time.UTC)
}

func (f libDate) iso() string {
	return fmt.Sprintf("%04d-%02d-%02d", f.y, f.mo, f.d)
}

func parseLibDate(name string, v any, p pos) (libDate, error) {
	s, err := needStr(name, v, p)
	if err != nil {
		return libDate{}, err
	}
	trimmed := strings.TrimSpace(s)
	parts := strings.Split(trimmed, "-")
	valid := len(parts) == 3 && len(parts[0]) == 4 && len(parts[1]) == 2 && len(parts[2]) == 2
	var nums [3]int
	if valid {
		for i, part := range parts {
			n, err := strconv.Atoi(part)
			if err != nil {
				valid = false
				break
			}
			nums[i] = n
		}
	}
	if !valid {
		return libDate{}, errfAt(p, "%s espera una fecha \"AAAA-MM-DD\" pero recibió %q", "%s expects a date \"YYYY-MM-DD\" but got %q", name, s)
	}
	f := libDate{nums[0], nums[1], nums[2]}
	t := f.time()
	if t.Year() != f.y || int(t.Month()) != f.mo || t.Day() != f.d {
		return libDate{}, errfAt(p, "Fecha inválida: %q", "Invalid date: %q", s)
	}
	return f, nil
}

func dateFromTime(t time.Time) libDate {
	t = t.UTC()
	return libDate{t.Year(), int(t.Month()), t.Day()}
}

func daysInMonth(y, mo int) int {
	return time.Date(y, time.Month(mo)+1, 0, 0, 0, 0, 0, time.UTC).Day()
}

var diasES = []string{"domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"}
var daysEN = []string{"Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"}
var mesesES = []string{"enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"}
var monthsEN = []string{"January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"}

func libDate1(name string, fn func(f libDate, p pos) (any, error)) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		f, err := parseLibDate(name, v, p)
		if err != nil {
			return nil, err
		}
		return fn(f, p)
	})
}

func libDate2(name string, fn func(a, b libDate, p pos) (any, error)) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := parseLibDate(name, args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := parseLibDate(name, args[1], p)
		if err != nil {
			return nil, err
		}
		return fn(a, b, p)
	}
}

var libDateFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libDateFuncs = []libFunc{
		{"hoy", "today", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("hoy/today", args, 0, 0, p); err != nil {
				return nil, err
			}
			return dateFromTime(time.Now()).iso(), nil
		}},
		{"ahora", "now", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("ahora/now", args, 0, 0, p); err != nil {
				return nil, err
			}
			return time.Now().UTC().Format("2006-01-02T15:04:05.000Z"), nil
		}},
		{"fecha", "date", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("fecha/date", args, 3, 3, p); err != nil {
				return nil, err
			}
			var nums [3]int
			for i := range nums {
				f, err := needNum("fecha/date", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = int(math.Trunc(f))
			}
			parsed, err := parseLibDate("fecha/date", fmt.Sprintf("%04d-%02d-%02d", nums[0], nums[1], nums[2]), p)
			if err != nil {
				return nil, err
			}
			return parsed.iso(), nil
		}},
		{"anio", "year", libDate1("anio/year", func(f libDate, p pos) (any, error) { return int64(f.y), nil })},
		{"mes", "month", libDate1("mes/month", func(f libDate, p pos) (any, error) { return int64(f.mo), nil })},
		{"dia", "day", libDate1("dia/day", func(f libDate, p pos) (any, error) { return int64(f.d), nil })},
		{"dia_semana", "weekday", libDate1("dia_semana/weekday", func(f libDate, p pos) (any, error) {
			return int64(f.time().Weekday()), nil
		})},
		{"nombre_dia", "day_name", libDate1("nombre_dia/day_name", func(f libDate, p pos) (any, error) {
			idx := int(f.time().Weekday())
			if english {
				return daysEN[idx], nil
			}
			return diasES[idx], nil
		})},
		{"nombre_mes", "month_name", libDate1("nombre_mes/month_name", func(f libDate, p pos) (any, error) {
			if english {
				return monthsEN[f.mo-1], nil
			}
			return mesesES[f.mo-1], nil
		})},
		{"sumar_dias", "add_days", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("sumar_dias/add_days", args, 2, 2, p); err != nil {
				return nil, err
			}
			f, err := parseLibDate("sumar_dias/add_days", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("sumar_dias/add_days", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int64(math.Trunc(nf))
			if n > 3_650_000 || n < -3_650_000 {
				return nil, errAt(p, "sumar_dias fuera de rango (máx 3650000 días)", "add_days out of range (max 3650000 days)")
			}
			return dateFromTime(f.time().AddDate(0, 0, int(n))).iso(), nil
		}},
		{"sumar_meses", "add_months", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("sumar_meses/add_months", args, 2, 2, p); err != nil {
				return nil, err
			}
			f, err := parseLibDate("sumar_meses/add_months", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("sumar_meses/add_months", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int64(math.Trunc(nf))
			if n > 120_000 || n < -120_000 {
				return nil, errAt(p, "sumar_meses fuera de rango (máx 120000 meses)", "add_months out of range (max 120000 months)")
			}
			total := int64(f.y*12+(f.mo-1)) + n
			y := total / 12
			mo := total - y*12 + 1
			if total < 0 && total%12 != 0 {
				y--
				mo = total - y*12 + 1
			}
			d := f.d
			if last := daysInMonth(int(y), int(mo)); d > last {
				d = last
			}
			return libDate{int(y), int(mo), d}.iso(), nil
		}},
		{"diferencia_dias", "diff_days", libDate2("diferencia_dias/diff_days", func(a, b libDate, p pos) (any, error) {
			return int64(math.Round(b.time().Sub(a.time()).Hours() / 24)), nil
		})},
		{"es_bisiesto", "is_leap_year", libOne("es_bisiesto/is_leap_year", func(in *interp, v any, p pos) (any, error) {
			var y int
			if _, isStr := v.(string); isStr {
				f, err := parseLibDate("es_bisiesto/is_leap_year", v, p)
				if err != nil {
					return nil, err
				}
				y = f.y
			} else {
				f, err := needNum("es_bisiesto/is_leap_year", v, p)
				if err != nil {
					return nil, err
				}
				y = int(math.Trunc(f))
			}
			return (y%4 == 0 && y%100 != 0) || y%400 == 0, nil
		})},
		{"dias_en_mes", "days_in_month", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("dias_en_mes/days_in_month", args, 1, 2, p); err != nil {
				return nil, err
			}
			if len(args) == 1 {
				f, err := parseLibDate("dias_en_mes/days_in_month", args[0], p)
				if err != nil {
					return nil, err
				}
				return int64(daysInMonth(f.y, f.mo)), nil
			}
			yf, err := needNum("dias_en_mes/days_in_month", args[0], p)
			if err != nil {
				return nil, err
			}
			mof, err := needNum("dias_en_mes/days_in_month", args[1], p)
			if err != nil {
				return nil, err
			}
			mo := int(math.Trunc(mof))
			if mo < 1 || mo > 12 {
				return nil, errfAt(p, "Mes fuera de rango: %d", "Month out of range: %d", mo)
			}
			return int64(daysInMonth(int(math.Trunc(yf)), mo)), nil
		}},
		{"es_valida", "is_valid", libOne("es_valida/is_valid", func(in *interp, v any, p pos) (any, error) {
			_, err := parseLibDate("es_valida/is_valid", v, p)
			return err == nil, nil
		})},
		{"formatear", "format", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("formatear/format", args, 1, 2, p); err != nil {
				return nil, err
			}
			f, err := parseLibDate("formatear/format", args[0], p)
			if err != nil {
				return nil, err
			}
			patron := lang("DD/MM/AAAA", "MM/DD/YYYY")
			if len(args) == 2 {
				if patron, err = needStr("dinero.formatear: el simbolo", args[1], p); err != nil {
					return nil, err
				}
			}
			out := strings.ReplaceAll(patron, "AAAA", fmt.Sprintf("%04d", f.y))
			out = strings.ReplaceAll(out, "YYYY", fmt.Sprintf("%04d", f.y))
			out = strings.ReplaceAll(out, "MM", fmt.Sprintf("%02d", f.mo))
			out = strings.ReplaceAll(out, "DD", fmt.Sprintf("%02d", f.d))
			return out, nil
		}},
		{"comparar", "compare", libDate2("comparar/compare", func(a, b libDate, p pos) (any, error) {
			if a.time().Before(b.time()) {
				return int64(-1), nil
			}
			if a.time().After(b.time()) {
				return int64(1), nil
			}
			return int64(0), nil
		})},
		{"antes", "before", libDate2("antes/before", func(a, b libDate, p pos) (any, error) {
			return a.time().Before(b.time()), nil
		})},
		{"despues", "after", libDate2("despues/after", func(a, b libDate, p pos) (any, error) {
			return a.time().After(b.time()), nil
		})},
		{"edad", "age", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("edad/age", args, 1, 2, p); err != nil {
				return nil, err
			}
			nacimiento, err := parseLibDate("edad/age", args[0], p)
			if err != nil {
				return nil, err
			}
			ref := dateFromTime(time.Now())
			if len(args) == 2 {
				if ref, err = parseLibDate("edad/age", args[1], p); err != nil {
					return nil, err
				}
			}
			edad := ref.y - nacimiento.y
			if ref.mo < nacimiento.mo || (ref.mo == nacimiento.mo && ref.d < nacimiento.d) {
				edad--
			}
			return int64(edad), nil
		}},
	}
}

// ---------- json (seguro: solo datos, sin eval) ----------

func jsonEncode(v any, pretty bool, depth int, seen map[uintptr]bool, p pos) (string, error) {
	if depth > 512 {
		return "", errAt(p, "JSON demasiado anidado", "JSON nested too deeply")
	}
	switch x := v.(type) {
	case nil:
		return "null", nil
	case bool:
		if x {
			return "true", nil
		}
		return "false", nil
	case int64:
		return strconv.FormatInt(x, 10), nil
	case float64:
		if math.IsNaN(x) || math.IsInf(x, 0) {
			return "", errAt(p, "JSON no acepta números infinitos ni NaN", "JSON does not accept infinite numbers or NaN")
		}
		if x == math.Trunc(x) && math.Abs(x) < 1e21 {
			return strconv.FormatFloat(x, 'f', 0, 64), nil
		}
		return strconv.FormatFloat(x, 'g', -1, 64), nil
	case string:
		var buf bytes.Buffer
		enc := json.NewEncoder(&buf)
		enc.SetEscapeHTML(false)
		if err := enc.Encode(x); err != nil {
			return "", err
		}
		return strings.TrimRight(buf.String(), "\n"), nil
	case []any:
		if len(x) == 0 {
			return "[]", nil
		}
		ptr := reflect.ValueOf(x).Pointer()
		if seen[ptr] {
			return "", errAt(p, "JSON no acepta valores con ciclos", "JSON does not accept cyclic values")
		}
		seen[ptr] = true
		defer delete(seen, ptr)
		parts := make([]string, len(x))
		for i, item := range x {
			part, err := jsonEncode(item, pretty, depth+1, seen, p)
			if err != nil {
				return "", err
			}
			parts[i] = part
		}
		if pretty {
			indent := strings.Repeat("  ", depth+1)
			return "[\n" + indent + strings.Join(parts, ",\n"+indent) + "\n" + strings.Repeat("  ", depth) + "]", nil
		}
		return "[" + strings.Join(parts, ",") + "]", nil
	case map[string]any:
		entries, _ := mapEntriesOf("a_json/to_json", x, p)
		return jsonEncodeEntries(entries, pretty, depth, seen, reflect.ValueOf(x).Pointer(), p)
	case *structVal:
		entries, _ := mapEntriesOf("a_json/to_json", x, p)
		return jsonEncodeEntries(entries, pretty, depth, seen, reflect.ValueOf(x).Pointer(), p)
	case *moduleNS:
		return "", errAt(p, "Una librería no se puede convertir a JSON", "A library cannot be converted to JSON")
	}
	return "", errfAt(p, "JSON no acepta valores de tipo %s", "JSON does not accept values of type %s", typeName(v))
}

func jsonEncodeEntries(entries []kvPair, pretty bool, depth int, seen map[uintptr]bool, ptr uintptr, p pos) (string, error) {
	if len(entries) == 0 {
		return "{}", nil
	}
	if seen[ptr] {
		return "", errAt(p, "JSON no acepta valores con ciclos", "JSON does not accept cyclic values")
	}
	seen[ptr] = true
	defer delete(seen, ptr)
	parts := make([]string, len(entries))
	for i, e := range entries {
		key, err := jsonEncode(e.k, false, depth+1, seen, p)
		if err != nil {
			return "", err
		}
		val, err := jsonEncode(e.v, pretty, depth+1, seen, p)
		if err != nil {
			return "", err
		}
		if pretty {
			parts[i] = key + ": " + val
		} else {
			parts[i] = key + ":" + val
		}
	}
	if pretty {
		indent := strings.Repeat("  ", depth+1)
		return "{\n" + indent + strings.Join(parts, ",\n"+indent) + "\n" + strings.Repeat("  ", depth) + "}", nil
	}
	return "{" + strings.Join(parts, ",") + "}", nil
}

func jsonFromPlain(v any, depth int, p pos) (any, error) {
	if depth > 512 {
		return nil, errAt(p, "JSON demasiado anidado", "JSON nested too deeply")
	}
	switch x := v.(type) {
	case nil, bool, string:
		return x, nil
	case json.Number:
		if n, err := x.Int64(); err == nil {
			return n, nil
		}
		f, err := x.Float64()
		if err != nil {
			return nil, errfAt(p, "JSON inválido: número %s", "Invalid JSON: number %s", x.String())
		}
		return f, nil
	case []any:
		out := make([]any, len(x))
		for i, item := range x {
			converted, err := jsonFromPlain(item, depth+1, p)
			if err != nil {
				return nil, err
			}
			out[i] = converted
		}
		return out, nil
	case map[string]any:
		out := make(map[string]any, len(x))
		for k, item := range x {
			converted, err := jsonFromPlain(item, depth+1, p)
			if err != nil {
				return nil, err
			}
			out[k] = converted
		}
		return out, nil
	}
	return nil, errAt(p, "JSON inválido", "Invalid JSON")
}

func jsonParse(s string, p pos) (any, error) {
	if len(s) > 4<<20 {
		return nil, errAt(p, "JSON demasiado largo (máx 4 MiB)", "JSON too long (max 4 MiB)")
	}
	dec := json.NewDecoder(strings.NewReader(s))
	dec.UseNumber()
	var raw any
	if err := dec.Decode(&raw); err != nil {
		return nil, errfAt(p, "JSON inválido: %s", "Invalid JSON: %s", err.Error())
	}
	if dec.More() {
		return nil, errAt(p, "JSON inválido: sobra contenido tras el valor", "Invalid JSON: trailing content after the value")
	}
	var extra any
	if err := dec.Decode(&extra); err != io.EOF {
		return nil, errAt(p, "JSON inválido: sobra contenido tras el valor", "Invalid JSON: trailing content after the value")
	}
	return jsonFromPlain(raw, 0, p)
}

func jsonToFunc(name string) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 1, 2, p); err != nil {
			return nil, err
		}
		pretty := len(args) == 2 && truthy(args[1])
		text, err := jsonEncode(args[0], pretty, 0, map[uintptr]bool{}, p)
		if err != nil {
			return nil, err
		}
		if len(text) > maxLibString {
			return nil, errAt(p, "JSON demasiado largo", "JSON too long")
		}
		return text, nil
	}
}

func jsonFromFunc(name string) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		s, err := needStr(name, v, p)
		if err != nil {
			return nil, err
		}
		return jsonParse(s, p)
	})
}

var libJSONFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libJSONFuncs = []libFunc{
		{"a_json", "to_json", jsonToFunc("a_json/to_json")},
		{"desde_json", "from_json", jsonFromFunc("desde_json/from_json")},
		{"es_valido", "is_valid", libOne("es_valido/is_valid", func(in *interp, v any, p pos) (any, error) {
			s, ok := v.(string)
			if !ok {
				return false, nil
			}
			_, err := jsonParse(s, p)
			return err == nil, nil
		})},
		{"codificar", "stringify", jsonToFunc("codificar/stringify")},
		{"decodificar", "parse", jsonFromFunc("decodificar/parse")},
	}
}

// ---------- aleatorio / random (determinista con semilla) ----------

func makeRandomModule() *moduleNS {
	rng := newSeededRng(123456789)
	entre := func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("entre/between", args, 2, 2, p); err != nil {
			return nil, err
		}
		loF, err := needNum("entre/between", args[0], p)
		if err != nil {
			return nil, err
		}
		hiF, err := needNum("entre/between", args[1], p)
		if err != nil {
			return nil, err
		}
		lo, hi := math.Ceil(loF), math.Floor(hiF)
		if hi < lo {
			lo, hi = hi, lo
		}
		return numResult(lo + math.Floor(rng.next()*(hi-lo+1))), nil
	}
	numero := func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("numero/number", args, 0, 0, p); err != nil {
			return nil, err
		}
		return rng.next(), nil
	}
	funcs := []libFunc{
		{"sembrar", "seed", libOne("sembrar/seed", func(in *interp, v any, p pos) (any, error) {
			seed, err := needNum("sembrar/seed", v, p)
			if err != nil {
				return nil, err
			}
			*rng = *newSeededRng(seed)
			return nil, nil
		})},
		{"numero", "number", numero},
		{"entre", "between", entre},
		{"decimal_entre", "float_between", libNum2("decimal_entre/float_between", func(lo, hi float64, p pos) (any, error) {
			return lo + rng.next()*(hi-lo), nil
		})},
		{"elegir", "choice", libOne("elegir/choice", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("elegir/choice", v, p)
			if err != nil {
				return nil, err
			}
			if len(list) == 0 {
				return nil, errAt(p, "elegir de una lista vacía", "choice from an empty list")
			}
			return list[int(rng.next()*float64(len(list)))], nil
		})},
		{"mezclar", "shuffle", libOne("mezclar/shuffle", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("mezclar/shuffle", v, p)
			if err != nil {
				return nil, err
			}
			return shuffleCopy(list, rng), nil
		})},
		{"moneda", "coin", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("moneda/coin", args, 0, 0, p); err != nil {
				return nil, err
			}
			return rng.next() < 0.5, nil
		}},
		{"dado", "dice", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("dado/dice", args, 0, 1, p); err != nil {
				return nil, err
			}
			caras := 6.0
			if len(args) == 1 {
				f, err := needNum("dado/dice", args[0], p)
				if err != nil {
					return nil, err
				}
				caras = math.Trunc(f)
			}
			if caras < 1 {
				return nil, errAt(p, "dado espera 1 cara o más", "dice expects 1 side or more")
			}
			return numResult(1 + math.Floor(rng.next()*caras)), nil
		}},
		{"muestra", "sample", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("muestra/sample", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := needList("muestra/sample", args[0], p)
			if err != nil {
				return nil, err
			}
			nf, err := needNum("muestra/sample", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int(math.Trunc(nf))
			if n < 0 || n > len(list) {
				return nil, errfAt(p, "muestra pide entre 0 y %d elementos", "sample asks for between 0 and %d items", len(list))
			}
			return shuffleCopy(list, rng)[:n], nil
		}},
	}
	ns := &moduleNS{es: "aleatorio", en: "random", members: map[string]any{}}
	for _, f := range funcs {
		for _, k := range []string{f.es, f.en} {
			if _, ok := ns.members[k]; !ok {
				ns.order = append(ns.order, k)
			}
			ns.members[k] = f.fn
		}
	}
	// aleatorio() = numero(); aleatorio(a, b) = entre(a, b), como el JS
	// sin host de juegos.
	ns.call = func(in *interp, args []any, p pos) (any, error) {
		if len(args) == 0 {
			return numero(in, args, p)
		}
		return entre(in, args, p)
	}
	return ns
}

// ---------- estadistica / stats ----------

func statsList(name string, v any, p pos) ([]float64, error) {
	list, err := numList(name, v, p)
	if err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, errAt(p, name+" de una lista vacía", name+" of an empty list")
	}
	return list, nil
}

func statsOne(name string, fn func(list []float64, p pos) (any, error)) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		list, err := statsList(name, v, p)
		if err != nil {
			return nil, err
		}
		return fn(list, p)
	})
}

func meanOf(list []float64) float64 {
	total := 0.0
	for _, n := range list {
		total += n
	}
	return total / float64(len(list))
}

func sortedCopy(list []float64) []float64 {
	out := append([]float64{}, list...)
	sort.Float64s(out)
	return out
}

func medianOf(list []float64) float64 {
	ordenada := sortedCopy(list)
	mid := len(ordenada) / 2
	if len(ordenada)%2 == 1 {
		return ordenada[mid]
	}
	return (ordenada[mid-1] + ordenada[mid]) / 2
}

func varianceOf(list []float64) float64 {
	media := meanOf(list)
	total := 0.0
	for _, x := range list {
		total += (x - media) * (x - media)
	}
	return total / float64(len(list))
}

var libStatsFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libStatsFuncs = []libFunc{
		{"suma", "sum", libOne("suma/sum", func(in *interp, v any, p pos) (any, error) {
			list, err := numList("suma/sum", v, p)
			if err != nil {
				return nil, err
			}
			total := 0.0
			for _, n := range list {
				total += n
			}
			return numResult(total), nil
		})},
		{"promedio", "mean", statsOne("promedio/mean", func(list []float64, p pos) (any, error) {
			return numResult(meanOf(list)), nil
		})},
		{"mediana", "median", statsOne("mediana/median", func(list []float64, p pos) (any, error) {
			return numResult(medianOf(list)), nil
		})},
		{"moda", "mode", libOne("moda/mode", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("moda/mode", v, p)
			if err != nil {
				return nil, err
			}
			if len(list) == 0 {
				return nil, errAt(p, "moda de una lista vacía", "mode of an empty list")
			}
			mejor, mejorN := list[0], 0
			for _, item := range list {
				n := 0
				for _, other := range list {
					if deepEqualLib(other, item) {
						n++
					}
				}
				if n > mejorN {
					mejorN, mejor = n, item
				}
			}
			return mejor, nil
		})},
		{"minimo", "min", statsOne("minimo/min", func(list []float64, p pos) (any, error) {
			return numResult(sortedCopy(list)[0]), nil
		})},
		{"maximo", "max", statsOne("maximo/max", func(list []float64, p pos) (any, error) {
			ordenada := sortedCopy(list)
			return numResult(ordenada[len(ordenada)-1]), nil
		})},
		{"rango", "range", statsOne("rango/range", func(list []float64, p pos) (any, error) {
			ordenada := sortedCopy(list)
			return numResult(ordenada[len(ordenada)-1] - ordenada[0]), nil
		})},
		{"varianza", "variance", statsOne("varianza/variance", func(list []float64, p pos) (any, error) {
			return numResult(varianceOf(list)), nil
		})},
		{"desviacion_estandar", "stddev", statsOne("desviacion_estandar/stddev", func(list []float64, p pos) (any, error) {
			return numResult(math.Sqrt(varianceOf(list))), nil
		})},
		{"percentil", "percentile", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("percentil/percentile", args, 2, 2, p); err != nil {
				return nil, err
			}
			list, err := statsList("percentil/percentile", args[0], p)
			if err != nil {
				return nil, err
			}
			pct, err := needNum("percentil/percentile", args[1], p)
			if err != nil {
				return nil, err
			}
			if pct < 0 || pct > 100 {
				return nil, errAt(p, "percentil espera un valor entre 0 y 100", "percentile expects a value from 0 to 100")
			}
			ordenada := sortedCopy(list)
			if len(ordenada) == 1 {
				return numResult(ordenada[0]), nil
			}
			posicion := pct / 100 * float64(len(ordenada)-1)
			lo := int(math.Floor(posicion))
			hi := int(math.Ceil(posicion))
			return numResult(ordenada[lo] + (ordenada[hi]-ordenada[lo])*(posicion-float64(lo))), nil
		}},
		{"conteo", "count", libOne("conteo/count", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("conteo/count", v, p)
			if err != nil {
				return nil, err
			}
			return int64(len(list)), nil
		})},
		{"frecuencias", "frequencies", libOne("frecuencias/frequencies", func(in *interp, v any, p pos) (any, error) {
			list, err := needList("frecuencias/frequencies", v, p)
			if err != nil {
				return nil, err
			}
			out := map[string]any{}
			for _, item := range list {
				var key string
				switch x := item.(type) {
				case string:
					key = x
				case int64:
					key = strconv.FormatInt(x, 10)
				case float64:
					key = formatValue(numResult(x))
				case bool:
					key = formatValue(x)
				default:
					key = formatValue(item)
				}
				if current, ok := out[key].(int64); ok {
					out[key] = current + 1
				} else {
					out[key] = int64(1)
				}
			}
			return out, nil
		})},
		{"resumen", "summary", statsOne("resumen/summary", func(list []float64, p pos) (any, error) {
			total := 0.0
			for _, n := range list {
				total += n
			}
			ordenada := sortedCopy(list)
			keys := []string{"conteo", "suma", "promedio", "mediana", "minimo", "maximo", "desviacion"}
			if english {
				keys = []string{"count", "sum", "mean", "median", "min", "max", "stddev"}
			}
			return map[string]any{
				keys[0]: int64(len(list)),
				keys[1]: numResult(total),
				keys[2]: numResult(meanOf(list)),
				keys[3]: numResult(medianOf(list)),
				keys[4]: numResult(ordenada[0]),
				keys[5]: numResult(ordenada[len(ordenada)-1]),
				keys[6]: numResult(math.Sqrt(varianceOf(list))),
			}, nil
		})},
		{"desviacion", "standard_deviation", statsOne("desviacion/standard_deviation", func(list []float64, p pos) (any, error) {
			return numResult(math.Sqrt(varianceOf(list))), nil
		})},
		{"promedio", "average", statsOne("promedio/average", func(list []float64, p pos) (any, error) {
			return numResult(meanOf(list)), nil
		})},
	}
}

// ---------- dinero / money ----------

func moneyRound(x float64) float64 {
	eps := 1e-9
	if x < 0 {
		eps = -1e-9
	}
	return math.Round((x+eps)*100) / 100
}

func moneyPct(name string, fn func(base, pct float64) float64) builtin {
	return libNum2(name, func(base, pct float64, p pos) (any, error) {
		return numResult(moneyRound(fn(base, pct))), nil
	})
}

var libMoneyFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libMoneyFuncs = []libFunc{
		{"formatear", "format", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("formatear/format", args, 1, 2, p); err != nil {
				return nil, err
			}
			x, err := needNum("dinero.formatear: el monto", args[0], p)
			if err != nil {
				return nil, err
			}
			simbolo := "$"
			if len(args) == 2 {
				if simbolo, err = needStr("formatear/format", args[1], p); err != nil {
					return nil, err
				}
			}
			x = moneyRound(x)
			negativo := x < 0
			texto := strconv.FormatFloat(math.Abs(x), 'f', 2, 64)
			partes := strings.SplitN(texto, ".", 2)
			entero := partes[0]
			var grouped strings.Builder
			for i, c := range entero {
				if i > 0 && (len(entero)-i)%3 == 0 {
					grouped.WriteByte(',')
				}
				grouped.WriteRune(c)
			}
			signo := ""
			if negativo {
				signo = "-"
			}
			return signo + simbolo + grouped.String() + "." + partes[1], nil
		}},
		{"redondear", "round", libNum1("redondear/round", func(x float64, p pos) (any, error) {
			return numResult(moneyRound(x)), nil
		})},
		{"impuesto", "tax", moneyPct("impuesto/tax", func(base, pct float64) float64 { return base * pct / 100 })},
		{"con_impuesto", "with_tax", moneyPct("con_impuesto/with_tax", func(base, pct float64) float64 { return base + base*pct/100 })},
		{"monto_descuento", "discount_amount", moneyPct("monto_descuento/discount_amount", func(base, pct float64) float64 { return base * pct / 100 })},
		{"precio_con_descuento", "price_after_discount", moneyPct("precio_con_descuento/price_after_discount", func(base, pct float64) float64 { return base - base*pct/100 })},
		{"propina", "tip", moneyPct("propina/tip", func(base, pct float64) float64 { return base * pct / 100 })},
		{"total_con_propina", "total_with_tip", moneyPct("total_con_propina/total_with_tip", func(base, pct float64) float64 { return base + base*pct/100 })},
		{"dividir_entre", "split", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("dividir_entre/split", args, 2, 2, p); err != nil {
				return nil, err
			}
			total, err := needNum("dividir_entre/split", args[0], p)
			if err != nil {
				return nil, err
			}
			personasF, err := needNum("dividir_entre/split", args[1], p)
			if err != nil {
				return nil, err
			}
			personas := int64(math.Trunc(personasF))
			if personas < 1 {
				return nil, errAt(p, "dividir_entre espera 1 persona o más", "split expects 1 person or more")
			}
			if personas > maxLibList {
				return nil, errAt(p, "dividir_entre pide demasiadas personas", "split asks for too many people")
			}
			centavos := int64(math.Round(total * 100))
			base := centavos / personas
			resto := centavos - base*personas
			out := make([]any, personas)
			for i := range out {
				parte := base
				if resto > 0 {
					parte++
					resto--
				} else if resto < 0 {
					parte--
					resto++
				}
				out[i] = numResult(float64(parte) / 100)
			}
			return out, nil
		}},
		{"a_centavos", "to_cents", libNum1("a_centavos/to_cents", func(x float64, p pos) (any, error) {
			return numResult(math.Round(x * 100)), nil
		})},
		{"desde_centavos", "from_cents", libNum1("desde_centavos/from_cents", func(x float64, p pos) (any, error) {
			return numResult(moneyRound(math.Trunc(x) / 100)), nil
		})},
		{"porcentaje_de", "percent_of", moneyPct("porcentaje_de/percent_of", func(base, pct float64) float64 { return base * pct / 100 })},
		{"cambio", "change", libNum2("cambio/change", func(pagado, precio float64, p pos) (any, error) {
			return numResult(moneyRound(pagado - precio)), nil
		})},
	}
}

// ---------- validacion / validation ----------

var (
	reCorreo       = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]{2,}$`)
	reTelefono     = regexp.MustCompile(`^[+()\-\.\s\d]+$`)
	reEnteroTexto  = regexp.MustCompile(`^[+-]?\d+$`)
	reURL          = regexp.MustCompile(`(?i)^https?://[^\s/$.?#].[^\s]*$`)
	reCodigoPostal = regexp.MustCompile(`^\d{5}(-\d{4})?$`)
	reSoloDigitos  = regexp.MustCompile(`^\d+$`)
)

func libBool1(name string, fn func(v any) bool) builtin {
	return libOne(name, func(in *interp, v any, p pos) (any, error) {
		return fn(v), nil
	})
}

var libValidationFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libValidationFuncs = []libFunc{
		{"es_correo", "is_email", libBool1("es_correo/is_email", func(v any) bool {
			s, ok := v.(string)
			return ok && reCorreo.MatchString(strings.TrimSpace(s))
		})},
		{"es_telefono", "is_phone", libBool1("es_telefono/is_phone", func(v any) bool {
			var s string
			switch x := v.(type) {
			case string:
				s = x
			case int64:
				s = strconv.FormatInt(x, 10)
			case float64:
				s = formatValue(numResult(x))
			default:
				return false
			}
			digitos := 0
			for _, r := range s {
				if unicode.IsDigit(r) {
					digitos++
				}
			}
			return digitos >= 7 && digitos <= 15 && reTelefono.MatchString(strings.TrimSpace(s))
		})},
		{"es_numero", "is_number", libBool1("es_numero/is_number", func(v any) bool {
			if f, ok := toFloat(v); ok {
				return !math.IsNaN(f) && !math.IsInf(f, 0)
			}
			if s, ok := v.(string); ok {
				trimmed := strings.TrimSpace(s)
				if trimmed == "" {
					return false
				}
				f, err := strconv.ParseFloat(trimmed, 64)
				return err == nil && !math.IsNaN(f) && !math.IsInf(f, 0)
			}
			return false
		})},
		{"es_entero", "is_integer", libBool1("es_entero/is_integer", func(v any) bool {
			if _, ok := v.(int64); ok {
				return true
			}
			if f, ok := v.(float64); ok {
				return f == math.Trunc(f) && !math.IsInf(f, 0)
			}
			if s, ok := v.(string); ok {
				return reEnteroTexto.MatchString(strings.TrimSpace(s))
			}
			return false
		})},
		{"es_texto", "is_string", libBool1("es_texto/is_string", func(v any) bool {
			_, ok := v.(string)
			return ok
		})},
		{"es_lista", "is_list", libBool1("es_lista/is_list", func(v any) bool {
			_, ok := v.([]any)
			return ok
		})},
		{"es_mapa", "is_map", libBool1("es_mapa/is_map", func(v any) bool {
			switch v.(type) {
			case map[string]any, *structVal, *moduleNS:
				return true
			}
			return false
		})},
		{"es_booleano", "is_boolean", libBool1("es_booleano/is_boolean", func(v any) bool {
			_, ok := v.(bool)
			return ok
		})},
		{"no_vacio", "not_empty", libBool1("no_vacio/not_empty", func(v any) bool {
			switch x := v.(type) {
			case nil:
				return false
			case string:
				return strings.TrimSpace(x) != ""
			case []any:
				return len(x) > 0
			case map[string]any:
				return len(x) > 0
			case *moduleNS:
				return len(x.order) > 0
			}
			return true
		})},
		{"largo_entre", "length_between", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("largo_entre/length_between", args, 3, 3, p); err != nil {
				return nil, err
			}
			var largo float64
			switch x := args[0].(type) {
			case string:
				largo = float64(utf8.RuneCountInString(x))
			case []any:
				largo = float64(len(x))
			case map[string]any:
				largo = float64(len(x))
			case *moduleNS:
				largo = float64(len(x.order))
			default:
				return false, nil
			}
			lo, err := needNum("largo_entre/length_between", args[1], p)
			if err != nil {
				return nil, err
			}
			hi, err := needNum("largo_entre/length_between", args[2], p)
			if err != nil {
				return nil, err
			}
			return largo >= lo && largo <= hi, nil
		}},
		{"entre", "between", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("entre/between", args, 3, 3, p); err != nil {
				return nil, err
			}
			x, ok := toFloat(args[0])
			if !ok {
				return false, nil
			}
			lo, err := needNum("entre/between", args[1], p)
			if err != nil {
				return nil, err
			}
			hi, err := needNum("entre/between", args[2], p)
			if err != nil {
				return nil, err
			}
			return x >= lo && x <= hi, nil
		}},
		{"es_url", "is_url", libBool1("es_url/is_url", func(v any) bool {
			s, ok := v.(string)
			return ok && reURL.MatchString(strings.TrimSpace(s))
		})},
		{"es_fecha", "is_date", libOne("es_fecha/is_date", func(in *interp, v any, p pos) (any, error) {
			_, err := parseLibDate("es_fecha/is_date", v, p)
			return err == nil, nil
		})},
		{"es_codigo_postal", "is_zip", libBool1("es_codigo_postal/is_zip", func(v any) bool {
			return reCodigoPostal.MatchString(strings.TrimSpace(formatValue(v)))
		})},
		{"solo_letras", "is_alpha", libBool1("solo_letras/is_alpha", func(v any) bool {
			s, ok := v.(string)
			if !ok || s == "" {
				return false
			}
			hasLetter := false
			for _, r := range s {
				if unicode.IsLetter(r) {
					hasLetter = true
				} else if !unicode.IsSpace(r) {
					return false
				}
			}
			return hasLetter
		})},
		{"solo_digitos", "is_digits", libBool1("solo_digitos/is_digits", func(v any) bool {
			return reSoloDigitos.MatchString(strings.TrimSpace(formatValue(v)))
		})},
		{"contrasena_fuerte", "is_strong_password", libBool1("contrasena_fuerte/is_strong_password", func(v any) bool {
			s, ok := v.(string)
			if !ok || utf8.RuneCountInString(s) < 8 {
				return false
			}
			var lower, upper, digit bool
			for _, r := range s {
				switch {
				case unicode.IsLower(r):
					lower = true
				case unicode.IsUpper(r):
					upper = true
				case unicode.IsDigit(r):
					digit = true
				}
			}
			return lower && upper && digit
		})},
	}
}

// ---------- colores / colors ----------

func parseHexColor(name string, v any, p pos) ([3]float64, error) {
	s, err := needStr(name, v, p)
	if err != nil {
		return [3]float64{}, err
	}
	trimmed := strings.TrimSpace(s)
	hex := strings.TrimPrefix(trimmed, "#")
	parsePair := func(pair string) (float64, bool) {
		n, err := strconv.ParseUint(pair, 16, 8)
		return float64(n), err == nil
	}
	if len(hex) == 6 {
		var rgb [3]float64
		for i := 0; i < 3; i++ {
			n, ok := parsePair(hex[i*2 : i*2+2])
			if !ok {
				break
			}
			rgb[i] = n
			if i == 2 {
				return rgb, nil
			}
		}
	}
	if len(hex) == 3 {
		var rgb [3]float64
		for i := 0; i < 3; i++ {
			n, ok := parsePair(string([]byte{hex[i], hex[i]}))
			if !ok {
				break
			}
			rgb[i] = n
			if i == 2 {
				return rgb, nil
			}
		}
	}
	return [3]float64{}, errfAt(p, "%s espera un color \"#rrggbb\" pero recibió %q", "%s expects a \"#rrggbb\" color but got %q", name, s)
}

func hexColor(rgb [3]float64) string {
	var sb strings.Builder
	sb.WriteByte('#')
	for _, v := range rgb {
		n := int(math.Round(math.Max(0, math.Min(255, v))))
		fmt.Fprintf(&sb, "%02x", n)
	}
	return sb.String()
}

func clamp01(x float64) float64 { return math.Max(0, math.Min(1, x)) }

func colorMixFunc(name string, fn func(rgb [3]float64, t float64) [3]float64) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		rgb, err := parseHexColor(name, args[0], p)
		if err != nil {
			return nil, err
		}
		t, err := needNum(name, args[1], p)
		if err != nil {
			return nil, err
		}
		return hexColor(fn(rgb, clamp01(t))), nil
	}
}

func luminance(rgb [3]float64) float64 {
	return (0.2126*rgb[0] + 0.7152*rgb[1] + 0.0722*rgb[2]) / 255
}

var libColorFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libColorFuncs = []libFunc{
		{"rgb", "rgb", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rgb", args, 3, 3, p); err != nil {
				return nil, err
			}
			var rgb [3]float64
			for i := range rgb {
				f, err := needNum("rgb", args[i], p)
				if err != nil {
					return nil, err
				}
				rgb[i] = f
			}
			return hexColor(rgb), nil
		}},
		{"rgba", "rgba", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rgba", args, 4, 4, p); err != nil {
				return nil, err
			}
			var rgb [3]int
			for i := range rgb {
				f, err := needNum("rgba", args[i], p)
				if err != nil {
					return nil, err
				}
				rgb[i] = int(math.Round(math.Max(0, math.Min(255, f))))
			}
			alphaF, err := needNum("rgba", args[3], p)
			if err != nil {
				return nil, err
			}
			alpha := clamp01(alphaF)
			alphaText := strconv.FormatFloat(alpha, 'g', -1, 64)
			return fmt.Sprintf("rgba(%d, %d, %d, %s)", rgb[0], rgb[1], rgb[2], alphaText), nil
		}},
		{"desde_hex", "from_hex", libOne("desde_hex/from_hex", func(in *interp, v any, p pos) (any, error) {
			rgb, err := parseHexColor("desde_hex/from_hex", v, p)
			if err != nil {
				return nil, err
			}
			return []any{numResult(rgb[0]), numResult(rgb[1]), numResult(rgb[2])}, nil
		})},
		{"mezclar", "mix", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("mezclar/mix", args, 2, 3, p); err != nil {
				return nil, err
			}
			a, err := parseHexColor("mezclar/mix", args[0], p)
			if err != nil {
				return nil, err
			}
			b, err := parseHexColor("mezclar/mix", args[1], p)
			if err != nil {
				return nil, err
			}
			t := 0.5
			if len(args) == 3 {
				f, err := needNum("mezclar/mix", args[2], p)
				if err != nil {
					return nil, err
				}
				t = clamp01(f)
			}
			var rgb [3]float64
			for i := range rgb {
				rgb[i] = a[i] + (b[i]-a[i])*t
			}
			return hexColor(rgb), nil
		}},
		{"aclarar", "lighten", colorMixFunc("aclarar/lighten", func(rgb [3]float64, t float64) [3]float64 {
			for i := range rgb {
				rgb[i] = rgb[i] + (255-rgb[i])*t
			}
			return rgb
		})},
		{"oscurecer", "darken", colorMixFunc("oscurecer/darken", func(rgb [3]float64, t float64) [3]float64 {
			for i := range rgb {
				rgb[i] = rgb[i] * (1 - t)
			}
			return rgb
		})},
		{"invertir", "invert", libOne("invertir/invert", func(in *interp, v any, p pos) (any, error) {
			rgb, err := parseHexColor("invertir/invert", v, p)
			if err != nil {
				return nil, err
			}
			for i := range rgb {
				rgb[i] = 255 - rgb[i]
			}
			return hexColor(rgb), nil
		})},
		{"es_claro", "is_light", libOne("es_claro/is_light", func(in *interp, v any, p pos) (any, error) {
			rgb, err := parseHexColor("es_claro/is_light", v, p)
			if err != nil {
				return nil, err
			}
			return luminance(rgb) > 0.6, nil
		})},
		{"contraste", "contrast", libOne("contraste/contrast", func(in *interp, v any, p pos) (any, error) {
			rgb, err := parseHexColor("contraste/contrast", v, p)
			if err != nil {
				return nil, err
			}
			if luminance(rgb) > 0.6 {
				return "#000000", nil
			}
			return "#ffffff", nil
		})},
		{"aleatorio", "random_color", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("aleatorio/random_color", args, 0, 1, p); err != nil {
				return nil, err
			}
			seed := 123456789.0
			if len(args) == 1 {
				f, err := needNum("aleatorio/random_color", args[0], p)
				if err != nil {
					return nil, err
				}
				seed = f
			}
			rng := newSeededRng(seed)
			return hexColor([3]float64{rng.next() * 256, rng.next() * 256, rng.next() * 256}), nil
		}},
		{"hsl_a_hex", "hsl_to_hex", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("hsl_a_hex/hsl_to_hex", args, 3, 3, p); err != nil {
				return nil, err
			}
			var vals [3]float64
			for i := range vals {
				f, err := needNum("hsl_a_hex/hsl_to_hex", args[i], p)
				if err != nil {
					return nil, err
				}
				vals[i] = f
			}
			h := math.Mod(vals[0], 360)
			if h < 0 {
				h += 360
			}
			s := math.Max(0, math.Min(100, vals[1])) / 100
			l := math.Max(0, math.Min(100, vals[2])) / 100
			c := (1 - math.Abs(2*l-1)) * s
			x := c * (1 - math.Abs(math.Mod(h/60, 2)-1))
			m := l - c/2
			var rgb [3]float64
			switch {
			case h < 60:
				rgb = [3]float64{c, x, 0}
			case h < 120:
				rgb = [3]float64{x, c, 0}
			case h < 180:
				rgb = [3]float64{0, c, x}
			case h < 240:
				rgb = [3]float64{0, x, c}
			case h < 300:
				rgb = [3]float64{x, 0, c}
			default:
				rgb = [3]float64{c, 0, x}
			}
			for i := range rgb {
				rgb[i] = (rgb[i] + m) * 255
			}
			return hexColor(rgb), nil
		}},
	}
}

var libColorConsts = []libConst{
	{"rojo", "red", "#e03131"}, {"verde", "green", "#2f9e44"}, {"azul", "blue", "#1971c2"},
	{"amarillo", "yellow", "#f5b921"}, {"dorado", "gold", "#f5b921"}, {"negro", "black", "#000000"},
	{"blanco", "white", "#ffffff"}, {"morado", "purple", "#7048e8"}, {"rosado", "pink", "#e64980"},
	{"naranja", "orange", "#f08c00"}, {"gris", "gray", "#868e96"}, {"turquesa", "teal", "#0ca678"},
	{"marron", "brown", "#8d5524"}, {"celeste", "sky", "#35d3ff"},
}

// ---------- utilidades / utils ----------

var libUtilsFuncs []libFunc

// Tabla en init(): como var con inicializador creaba un ciclo de
// inicialización (tabla -> callCallback -> eval -> registro -> tabla).
func init() {
	libUtilsFuncs = []libFunc{
		{"es_nulo", "is_null", libBool1("es_nulo/is_null", func(v any) bool { return v == nil })},
		{"por_defecto", "default_to", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("por_defecto/default_to", args, 2, 2, p); err != nil {
				return nil, err
			}
			if args[0] == nil {
				return args[1], nil
			}
			return args[0], nil
		}},
		{"tipo", "type", libOne("tipo/type", func(in *interp, v any, p pos) (any, error) {
			return typeName(v), nil
		})},
		{"copiar", "copy", libOne("copiar/copy", func(in *interp, v any, p pos) (any, error) {
			return cloneValue(v, nil), nil
		})},
		{"igual", "equals", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("igual/equals", args, 2, 2, p); err != nil {
				return nil, err
			}
			return deepEqualLib(args[0], args[1]), nil
		}},
		{"es_vacio", "is_empty", libBool1("es_vacio/is_empty", func(v any) bool {
			switch x := v.(type) {
			case nil:
				return true
			case string:
				return strings.TrimSpace(x) == ""
			case []any:
				return len(x) == 0
			case map[string]any:
				return len(x) == 0
			case *moduleNS:
				return len(x.order) == 0
			}
			return false
		})},
		{"a_lista", "to_list", libOne("a_lista/to_list", func(in *interp, v any, p pos) (any, error) {
			switch x := v.(type) {
			case nil:
				return []any{}, nil
			case []any:
				return append([]any{}, x...), nil
			case string:
				out := []any{}
				for _, r := range x {
					out = append(out, string(r))
				}
				return out, nil
			case map[string]any, *structVal, *moduleNS:
				entries, err := mapEntriesOf("a_lista/to_list", v, p)
				if err != nil {
					return nil, err
				}
				out := make([]any, len(entries))
				for i, e := range entries {
					out[i] = []any{e.k, e.v}
				}
				return out, nil
			}
			return []any{v}, nil
		})},
		{"a_texto", "to_string", libOne("a_texto/to_string", func(in *interp, v any, p pos) (any, error) {
			return formatValue(v), nil
		})},
		{"a_numero", "to_number", libOne("a_numero/to_number", func(in *interp, v any, p pos) (any, error) {
			return toFloatBuiltin(in, []any{v}, p)
		})},
		{"rango", "range", listRangeFunc("rango/range")},
		{"repetir_veces", "times", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("repetir_veces/times", args, 2, 2, p); err != nil {
				return nil, err
			}
			nf, err := needNum("repetir_veces/times", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("repetir_veces/times", args[1], p)
			if err != nil {
				return nil, err
			}
			n := int(math.Trunc(nf))
			if n < 0 || n > maxLibList {
				return nil, errfAt(p, "repetir_veces pide entre 0 y %d", "times asks for 0 to %d", maxLibList)
			}
			out := make([]any, n)
			for i := 0; i < n; i++ {
				if err := in.step(p); err != nil {
					return nil, err
				}
				v, err := callCallback(in, fn, []any{int64(i)}, p)
				if err != nil {
					return nil, err
				}
				out[i] = v
			}
			return out, nil
		}},
		{"intentar", "try_call", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("intentar/try_call", args, 1, 2, p); err != nil {
				return nil, err
			}
			fn, err := needCallable("intentar/try_call", args[0], p)
			if err != nil {
				return nil, err
			}
			// romper/continua cruzan como panic y no se capturan aquí; el
			// límite de pasos/recursión tampoco se traga (fatal, como el JS).
			v, err := callCallback(in, fn, nil, p)
			if err != nil {
				if isFatalLibErr(err) {
					return nil, err
				}
				if len(args) == 2 {
					return args[1], nil
				}
				return nil, nil
			}
			return v, nil
		}},
		{"listar_modulos", "list_modules", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("listar_modulos/list_modules", args, 0, 0, p); err != nil {
				return nil, err
			}
			registerLibs()
			out := make([]any, len(libDefs))
			for i, def := range libDefs {
				out[i] = lang(def.es, def.en)
			}
			return out, nil
		}},
		{"version_librerias", "library_version", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("version_librerias/library_version", args, 0, 0, p); err != nil {
				return nil, err
			}
			return "1.0", nil
		}},
	}
}

// ---------- creacion / creation ----------
// Recetas vivas: una semilla (un número) crea nombre, paleta, personaje,
// enemigo, mundo, historia, melodía y nivel. Misma semilla = mismo
// resultado que el motor JS, sin archivos ni assets.

func hslAHex(h, s, l float64) string {
	h = math.Mod(h, 360)
	if h < 0 {
		h += 360
	}
	s = math.Max(0, math.Min(100, s)) / 100
	l = math.Max(0, math.Min(100, l)) / 100
	c := (1 - math.Abs(2*l-1)) * s
	x := c * (1 - math.Abs(math.Mod(h/60, 2)-1))
	m := l - c/2
	var rgb [3]float64
	switch {
	case h < 60:
		rgb = [3]float64{c, x, 0}
	case h < 120:
		rgb = [3]float64{x, c, 0}
	case h < 180:
		rgb = [3]float64{0, c, x}
	case h < 240:
		rgb = [3]float64{0, x, c}
	case h < 300:
		rgb = [3]float64{x, 0, c}
	default:
		rgb = [3]float64{c, 0, x}
	}
	for i := range rgb {
		rgb[i] = (rgb[i] + m) * 255
	}
	return hexColor(rgb)
}

var creacionSilabasIni = []string{"Ka", "Mi", "Ta", "Lu", "Ra", "Se", "Ni", "Va", "Yo", "Zu", "Bre", "Co", "Dra", "Fen", "Gal", "Hor"}
var creacionSilabasMid = []string{"la", "ri", "me", "ta", "sol", "na", "ki", "ver", "du", "sha", "lo", "mi"}
var creacionSilabasFin = []string{"n", "ra", "th", "s", "mar", "lia", "dor", "x", "na", "bel", "ron", "mia"}

func nombreDeSemilla(seed float64) string {
	rng := newSeededRng(seed)
	pick := func(arr []string) string { return arr[int(rng.next()*float64(len(arr)))] }
	return pick(creacionSilabasIni) + pick(creacionSilabasMid) + pick(creacionSilabasFin)
}

func paletaDeSemilla(seed float64, n int) []any {
	rng := newSeededRng(seed)
	base := rng.next() * 360
	out := make([]any, n)
	for i := 0; i < n; i++ {
		out[i] = hslAHex(base+float64(i)*137.508, float64(60+(i*17)%30), float64(45+(i*23)%25))
	}
	return out
}

func semillaDe(nombre string, args []any, p pos, max int) (float64, error) {
	if err := needArgs(nombre, args, 0, max, p); err != nil {
		return 0, err
	}
	if len(args) >= 1 {
		return needNum(nombre, args[0], p)
	}
	return 123456789, nil
}

func elegirTexto(rng *seededRng, es, en []string) string {
	if english {
		return en[int(rng.next()*float64(len(en)))]
	}
	return es[int(rng.next()*float64(len(es)))]
}

var libCreacionFuncs []libFunc

func init() {
	libCreacionFuncs = []libFunc{
		{"nombre", "name", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("nombre/name", args, p, 1)
			if err != nil {
				return nil, err
			}
			return nombreDeSemilla(seed), nil
		}},
		{"paleta", "palette", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("paleta/palette", args, p, 2)
			if err != nil {
				return nil, err
			}
			n := 5
			if len(args) == 2 {
				f, err := needNum("paleta/palette", args[1], p)
				if err != nil {
					return nil, err
				}
				n = int(math.Trunc(f))
				if n < 1 || n > 64 {
					return nil, errfAt(p, "paleta pide entre 1 y 64 colores", "palette asks for 1 to 64 colors")
				}
			}
			return paletaDeSemilla(seed, n), nil
		}},
		{"personaje", "character", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("personaje/character", args, p, 1)
			if err != nil {
				return nil, err
			}
			rng := newSeededRng(seed + 101)
			nivel := 1 + int(rng.next()*20)
			clase := elegirTexto(rng,
				[]string{"exploradora", "guerrero", "maga", "curandera", "arquera", "bardo", "guardiana", "inventor"},
				[]string{"explorer", "warrior", "mage", "healer", "ranger", "bard", "guardian", "inventor"})
			vida := 80 + nivel*12 + int(rng.next()*40)
			ataque := 8 + nivel*2 + int(rng.next()*10)
			defensa := 4 + nivel + int(rng.next()*8)
			velocidad := 5 + int(rng.next()*6)
			color := paletaDeSemilla(seed, 1)[0]
			nombre := nombreDeSemilla(seed)
			if english {
				return map[string]any{"name": nombre, "class": clase, "level": int64(nivel), "health": int64(vida), "attack": int64(ataque), "defense": int64(defensa), "speed": int64(velocidad), "color": color}, nil
			}
			return map[string]any{"nombre": nombre, "clase": clase, "nivel": int64(nivel), "vida": int64(vida), "ataque": int64(ataque), "defensa": int64(defensa), "velocidad": int64(velocidad), "color": color}, nil
		}},
		{"enemigo", "enemy", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("enemigo/enemy", args, p, 1)
			if err != nil {
				return nil, err
			}
			rng := newSeededRng(seed + 202)
			tipo := elegirTexto(rng,
				[]string{"sombra", "esqueleto", "bestia del pantano", "robot rebelde", "murciélago de cueva", "gólem de piedra", "fantasma pirata", "baba de lava"},
				[]string{"shadow", "skeleton", "swamp beast", "rogue robot", "cave bat", "stone golem", "pirate ghost", "lava slime"})
			nivel := 1 + int(rng.next()*20)
			vida := 40 + nivel*15 + int(rng.next()*60)
			ataque := 6 + nivel*2 + int(rng.next()*12)
			recompensa := 10 + nivel*7 + int(rng.next()*50)
			debilidad := elegirTexto(rng,
				[]string{"luz", "fuego", "agua", "música", "hielo", "rayo"},
				[]string{"light", "fire", "water", "music", "ice", "lightning"})
			nombre := nombreDeSemilla(seed)
			if english {
				return map[string]any{"name": nombre, "type": tipo, "level": int64(nivel), "health": int64(vida), "attack": int64(ataque), "reward": int64(recompensa), "weakness": debilidad}, nil
			}
			return map[string]any{"nombre": nombre, "tipo": tipo, "nivel": int64(nivel), "vida": int64(vida), "ataque": int64(ataque), "recompensa": int64(recompensa), "debilidad": debilidad}, nil
		}},
		{"mundo", "world", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("mundo/world", args, p, 1)
			if err != nil {
				return nil, err
			}
			rng := newSeededRng(seed + 303)
			bioma := elegirTexto(rng,
				[]string{"jungla", "desierto", "picos de nieve", "costa de coral", "volcán", "ciudad de nubes", "cueva de cristal", "sabana dorada"},
				[]string{"jungle", "desert", "snowy peaks", "coral coast", "volcano", "cloud city", "crystal cave", "golden savanna"})
			clima := elegirTexto(rng,
				[]string{"soleado", "lluvioso", "con niebla", "ventoso", "noche estrellada", "atardecer dorado"},
				[]string{"sunny", "rainy", "foggy", "windy", "starry night", "golden sunset"})
			peligro := 1 + int(rng.next()*10)
			tesoro := elegirTexto(rng,
				[]string{"moneda dorada", "llave antigua", "cristal de estrella", "mapa del tesoro", "semilla mágica", "caracola que canta"},
				[]string{"golden coin", "ancient key", "star crystal", "treasure map", "magic seed", "singing shell"})
			nombre := nombreDeSemilla(seed)
			jefe := nombreDeSemilla(seed + 7)
			if english {
				return map[string]any{"name": nombre, "biome": bioma, "weather": clima, "danger": int64(peligro), "treasure": tesoro, "boss": jefe}, nil
			}
			return map[string]any{"nombre": nombre, "bioma": bioma, "clima": clima, "peligro": int64(peligro), "tesoro": tesoro, "jefe": jefe}, nil
		}},
		{"historia", "story", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("historia/story", args, p, 1)
			if err != nil {
				return nil, err
			}
			rng := newSeededRng(seed + 404)
			objeto := elegirTexto(rng,
				[]string{"el último faro", "la moneda que canta", "el reloj sin agujas", "la semilla del amanecer", "el mapa de los ecos"},
				[]string{"the last lighthouse", "the singing coin", "the clock without hands", "the seed of dawn", "the map of echoes"})
			conflicto := elegirTexto(rng,
				[]string{"la marea se está robando los colores", "nadie recuerda el camino a casa", "la montaña guarda la lluvia", "las estrellas se apagan una a una"},
				[]string{"the tide is stealing the colors", "nobody remembers the way home", "the mountain keeps the rain", "the stars are going out one by one"})
			lugar := elegirTexto(rng,
				[]string{"un pueblo junto al mar", "los techos de la ciudad vieja", "un tren que nunca para", "el bosque de las luciérnagas"},
				[]string{"a village by the sea", "the rooftops of the old city", "a train that never stops", "the forest of fireflies"})
			final := elegirTexto(rng,
				[]string{"y el amanecer volvió cantando", "y todos encontraron el camino a casa", "y la lluvia cayó como música", "y nació una estrella nueva"},
				[]string{"and the dawn came back singing", "and everyone found the way home", "and the rain fell like music", "and a new star was born"})
			heroe := nombreDeSemilla(seed)
			titulo := "El cuento de " + heroe + " y " + objeto
			if english {
				titulo = "The tale of " + heroe + " and " + objeto
				return map[string]any{"title": titulo, "hero": heroe, "conflict": conflicto, "place": lugar, "ending": final}, nil
			}
			return map[string]any{"titulo": titulo, "heroe": heroe, "conflicto": conflicto, "lugar": lugar, "final": final}, nil
		}},
		{"melodia", "melody", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("melodia/melody", args, p, 2)
			if err != nil {
				return nil, err
			}
			n := 8
			if len(args) == 2 {
				f, err := needNum("melodia/melody", args[1], p)
				if err != nil {
					return nil, err
				}
				n = int(math.Trunc(f))
				if n < 1 || n > 128 {
					return nil, errfAt(p, "melodia pide entre 1 y 128 notas", "melody asks for 1 to 128 notes")
				}
			}
			rng := newSeededRng(seed + 505)
			notas := []string{"do", "re", "mi", "sol", "la"}
			if english {
				notas = []string{"C", "D", "E", "G", "A"}
			}
			out := make([]any, 0, n)
			paso := int(rng.next() * float64(len(notas)))
			for i := 0; i < n; i++ {
				octava := "4"
				if rng.next() < 0.25 {
					octava = "5"
				}
				out = append(out, notas[paso]+octava)
				paso = paso + int(rng.next()*5) - 2
				if paso < 0 {
					paso = 0
				}
				if paso > len(notas)-1 {
					paso = len(notas) - 1
				}
			}
			return out, nil
		}},
		{"nivel", "level", func(in *interp, args []any, p pos) (any, error) {
			seed, err := semillaDe("nivel/level", args, p, 1)
			if err != nil {
				return nil, err
			}
			rng := newSeededRng(seed + 606)
			out := make([]any, 0, 8)
			x, y := 0, 0
			for i := 0; i < 8; i++ {
				ancho := 3 + int(rng.next()*5)
				tipo := elegirTexto(rng,
					[]string{"tierra", "madera", "piedra", "nube", "hielo", "oro"},
					[]string{"ground", "wood", "stone", "cloud", "ice", "gold"})
				if english {
					out = append(out, map[string]any{"x": int64(x), "y": int64(y), "width": int64(ancho), "type": tipo})
				} else {
					out = append(out, map[string]any{"x": int64(x), "y": int64(y), "ancho": int64(ancho), "tipo": tipo})
				}
				x += ancho + 1 + int(rng.next()*3)
				y = y + int(rng.next()*3) - 1
				if y < -3 {
					y = -3
				}
				if y > 3 {
					y = 3
				}
			}
			return out, nil
		}},
	}
}
