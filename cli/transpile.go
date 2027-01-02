// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Transpilador Brakvo -> Go (ruta rápida de `brakvo compilar`).
//
// Cuando el programa usa solo el subconjunto soportado, se genera código Go
// directo (solo stdlib): funciones Go reales con recursión nativa, bucles
// Go, y tipos inferidos (int64/float64/string/bool) donde se puede probar;
// lo demás viaja como any con helpers que replican la semántica del
// intérprete. El resultado se compila con el toolchain de Go a nativo/WASM
// igual que antes, pero sin intérprete adentro: fib/bucle corren >=10x.
//
// Fallback seguro: si el análisis detecta ANTES de compilar cualquier
// feature no soportada (baterías archivos/http/bd/ui, estructuras,
// clausuras funcion anonima, intenta/captura, llamadas a valores locales,
// nombres sin declarar, constantes reasignadas, etc.), no se transpila y
// compile.go usa la ruta de siempre: runtime Brakvo embebido con su
// sandbox, capacidades y límites intactos. Si el build transpilado
// fallara por cualquier razón, también se cae a la ruta embebida.
//
// Seguridad: el binario transpilado es el propio código del usuario ya
// compilado; NO aplica el límite de pasos/recursión ni el sandbox de
// capacidades del intérprete (no hay baterías en esta ruta: quien las usa
// va por la ruta embebida). Eso se documenta en el encabezado del código
// generado y en el mensaje de `brakvo compilar`.

import (
	"fmt"
	"sort"
	"strconv"
	"strings"
)

// ---------- Tipos inferidos ----------

type bkType int

const (
	tBottom bkType = iota // aún sin evidencia (parámetro de función no llamada, etc.)
	tInt
	tFloat
	tString
	tBool
	tAny
)

func joinType(a, b bkType) bkType {
	if a == tBottom {
		return b
	}
	if b == tBottom || a == b {
		return a
	}
	return tAny // int+float también es any: preservar formato/división exactos
}

func (t bkType) goName() string {
	switch t {
	case tInt:
		return "int64"
	case tFloat:
		return "float64"
	case tString:
		return "string"
	case tBool:
		return "bool"
	}
	return "any"
}

func litType(v any) bkType {
	switch v.(type) {
	case int64:
		return tInt
	case float64:
		return tFloat
	case string:
		return tString
	case bool:
		return tBool
	}
	return tAny
}

// ---------- Análisis / resolución ----------

type tDecl struct {
	name     string
	goName   string
	typ      bkType
	isConst  bool
	isGlobal bool
}

type tFunc struct {
	decl   *funcDecl
	goName string
	params []*tDecl
	ret    bkType
}

type tCall struct {
	fn      *tFunc // llamada a función del usuario
	builtin string // o builtin soportado
}

type tScope struct {
	vars   map[string]*tDecl
	parent *tScope
}

func (s *tScope) lookup(name string) *tDecl {
	for cur := s; cur != nil; cur = cur.parent {
		if d, ok := cur.vars[name]; ok {
			return d
		}
	}
	return nil
}

var tBuiltins = map[string][2]int{ // nombre -> [minArgs, maxArgs] (-1 = sin tope)
	"imprimir": {0, -1}, "print": {0, -1}, "println": {0, -1},
	"escribir": {0, -1}, "write": {0, -1},
	"largo": {1, 1}, "len": {1, 1},
	"texto": {1, 1}, "str": {1, 1},
	"entero": {1, 1}, "int": {1, 1},
	"decimal": {1, 1}, "float": {1, 1},
	"tipo": {1, 1}, "type": {1, 1},
	"agregar": {2, 2}, "push": {2, 2},
	"claves": {1, 1}, "keys": {1, 1},
	"absoluto": {1, 1}, "abs": {1, 1},
	"minimo": {1, -1}, "min": {1, -1},
	"maximo": {1, -1}, "max": {1, -1},
	"rango": {1, 2}, "range": {1, 2},
}

var tBatteries = map[string]bool{
	"archivos": true, "files": true, "http": true, "bd": true,
	"db": true, "ui": true, "std": true, "sql": true, "sqlite": true,
}

type analyzer struct {
	prog       *program
	funcs      map[string]*tFunc
	funcOrder  []string
	globals    map[string]*tDecl
	globalOrd  []string
	varDecl    map[*varExpr]*tDecl
	callTarget map[*callExpr]tCall
	letDecl    map[*letStmt]*tDecl
	forDecl    map[*forStmt]*tDecl
	assignDecl map[*assignStmt]*tDecl
	seq        int
	reason     string // primera razón de fallback ("" = transpilable)

	inTop       bool
	topDeclared map[string]bool
	globalRefs  map[*tDecl]bool // globales leídas desde funciones
	topLetIndex map[*tDecl]int  // primera declaración sea a nivel superior
	barrier     int             // primer stmt superior que puede llamar funciones
	changed     bool            // inferencia: algo se ensanchó en esta pasada
}

func (a *analyzer) fail(reason string) {
	if a.reason == "" {
		a.reason = reason
	}
}

func sanitizeIdent(name string) string {
	var sb strings.Builder
	for _, r := range name {
		if r == '_' || ('a' <= r && r <= 'z') || ('A' <= r && r <= 'Z') || ('0' <= r && r <= '9') {
			sb.WriteRune(r)
		} else {
			sb.WriteByte('_')
		}
	}
	if sb.Len() == 0 {
		return "x"
	}
	return sb.String()
}

func (a *analyzer) newDecl(name string, isConst, isGlobal bool) *tDecl {
	a.seq++
	return &tDecl{
		name: name, isConst: isConst, isGlobal: isGlobal,
		goName: fmt.Sprintf("v_%s_%d", sanitizeIdent(name), a.seq),
	}
}

// transpileProgram genera Go autónomo (solo stdlib) para src, o devuelve
// reason != "" si el programa debe ir por la ruta embebida con sandbox.
func transpileProgram(src string) (goSrc string, reason string) {
	prog, err := parseProgram(src)
	if err != nil {
		return "", "error de sintaxis"
	}
	a := &analyzer{
		prog:        prog,
		funcs:       map[string]*tFunc{},
		globals:     map[string]*tDecl{},
		varDecl:     map[*varExpr]*tDecl{},
		callTarget:  map[*callExpr]tCall{},
		letDecl:     map[*letStmt]*tDecl{},
		forDecl:     map[*forStmt]*tDecl{},
		assignDecl:  map[*assignStmt]*tDecl{},
		topDeclared: map[string]bool{},
		globalRefs:  map[*tDecl]bool{},
		topLetIndex: map[*tDecl]int{},
		barrier:     -1,
	}
	a.analyze()
	if a.reason != "" {
		return "", a.reason
	}
	a.infer()
	if a.reason != "" {
		return "", a.reason
	}
	return a.generate(), ""
}

func blockReturns(body []stmt) bool {
	for _, s := range body {
		if stmtReturns(s) {
			return true
		}
	}
	return false
}

func stmtReturns(s stmt) bool {
	switch st := s.(type) {
	case *returnStmt:
		return true
	case *ifStmt:
		return len(st.els) > 0 && blockReturns(st.then) && blockReturns(st.els)
	case *blockStmt:
		return blockReturns(st.body)
	case *loopStmt:
		return !st.hasBreak // bucle sin romper: retorna o no termina
	case *matchStmt:
		hasDefault := false
		for _, c := range st.cases {
			if c.vals == nil {
				hasDefault = true
			}
			if !blockReturns(c.body) {
				return false
			}
		}
		return hasDefault
	}
	return false
}

func (a *analyzer) analyze() {
	if len(a.prog.structs) > 0 {
		a.fail("estructuras")
		return
	}
	// Funciones del usuario.
	for name := range a.prog.funcs {
		a.funcOrder = append(a.funcOrder, name)
	}
	sort.Strings(a.funcOrder)
	for _, name := range a.funcOrder {
		fd := a.prog.funcs[name]
		if fd.isAsync {
			a.fail("función asíncrona (concurrencia): " + name)
			return
		}
		a.seq++
		tf := &tFunc{decl: fd, goName: fmt.Sprintf("bkFn_%s_%d", sanitizeIdent(name), a.seq), ret: tBottom}
		if !blockReturns(fd.body) {
			tf.ret = tAny // puede caer al final devolviendo nulo
		}
		for _, param := range fd.params {
			tf.params = append(tf.params, a.newDecl(param, false, false))
		}
		a.funcs[name] = tf
	}
	if mainFn, ok := a.funcs["main"]; ok {
		if len(mainFn.params) > 1 {
			a.fail("main con más de 1 parámetro")
			return
		}
		if len(mainFn.params) == 1 {
			mainFn.params[0].typ = tAny // lista de argumentos
		}
	}
	// Globales: sea/let directos a nivel superior (un solo slot por nombre,
	// como el entorno global del intérprete).
	for i, s := range a.prog.top {
		if a.barrier < 0 {
			if ls, ok := s.(*letStmt); !ok || (ls.value != nil && exprCallsUserFunc(ls.value, a.funcs)) {
				a.barrier = i
			}
		}
		ls, ok := s.(*letStmt)
		if !ok || ls.name == "_" {
			continue
		}
		if _, isFunc := a.funcs[ls.name]; isFunc {
			a.fail("sea a nivel superior pisa una función: " + ls.name)
			return
		}
		if _, isBuiltin := tBuiltins[ls.name]; isBuiltin || tBatteries[ls.name] {
			a.fail("sea a nivel superior pisa un builtin/batería: " + ls.name)
			return
		}
		if _, exists := a.globals[ls.name]; !exists {
			d := a.newDecl(ls.name, ls.isCon, true)
			a.globals[ls.name] = d
			a.globalOrd = append(a.globalOrd, ls.name)
			a.topLetIndex[d] = i
		} else if ls.isCon {
			a.globals[ls.name].isConst = true
		}
	}
	globalScope := &tScope{vars: a.globals}
	// Cuerpos de funciones (ven todas las globales: se llaman tras el top).
	for _, name := range a.funcOrder {
		tf := a.funcs[name]
		scope := &tScope{vars: map[string]*tDecl{}, parent: globalScope}
		for _, pd := range tf.params {
			scope.vars[pd.name] = pd
		}
		a.walkBlock(tf.decl.body, scope, tf, 0, false)
		if a.reason != "" {
			return
		}
	}
	// Nivel superior, secuencial: una global no existe antes de su sea.
	a.inTop = true
	a.walkBlock(a.prog.top, globalScope, nil, 0, true)
	a.inTop = false
	if a.reason != "" {
		return
	}
	// Una función no puede leer una global declarada después de que el
	// nivel superior ya pudo llamarla (el intérprete daría no-declarado;
	// el transpilado leería el cero de Go). A fallback.
	if a.barrier >= 0 {
		for d := range a.globalRefs {
			if a.topLetIndex[d] > a.barrier {
				a.fail("global leída por función pero declarada tarde: " + d.name)
				return
			}
		}
	}
}

func exprCallsUserFunc(x expr, funcs map[string]*tFunc) bool {
	if ce, ok := x.(*callExpr); ok {
		if v, ok := ce.fn.(*varExpr); ok {
			if _, isUser := funcs[v.name]; isUser {
				return true
			}
		}
	}
	for _, sub := range subExprs(x) {
		if exprCallsUserFunc(sub, funcs) {
			return true
		}
	}
	if fn, ok := x.(*fnExpr); ok {
		_ = fn
		return true // clausura a nivel superior: barrera conservadora
	}
	return false
}

func (a *analyzer) resolveVar(x *varExpr, scope *tScope, fn *tFunc) *tDecl {
	d := scope.lookup(x.name)
	if d == nil {
		if tBatteries[x.name] {
			a.fail("batería/capacidad: " + x.name)
		} else if _, isFunc := a.funcs[x.name]; isFunc {
			a.fail("función usada como valor: " + x.name)
		} else if _, isBuiltin := tBuiltins[x.name]; isBuiltin {
			a.fail("builtin usado como valor: " + x.name)
		} else {
			a.fail("nombre no declarado: " + x.name)
		}
		return nil
	}
	if d.isGlobal {
		if a.inTop && !a.topDeclared[d.name] {
			a.fail("global usada antes de su sea: " + d.name)
			return nil
		}
		if fn != nil {
			a.globalRefs[d] = true
		}
	}
	a.varDecl[x] = d
	return d
}

func (a *analyzer) walkBlock(body []stmt, scope *tScope, fn *tFunc, loopDepth int, topLevel bool) {
	for _, s := range body {
		a.walkStmt(s, scope, fn, loopDepth, topLevel)
		if a.reason != "" {
			return
		}
	}
}

func (a *analyzer) walkStmt(s stmt, scope *tScope, fn *tFunc, loopDepth int, topLevel bool) {
	switch st := s.(type) {
	case *letStmt:
		if st.value != nil {
			a.walkExpr(st.value, scope, fn)
		}
		if topLevel && st.name != "_" {
			d := a.globals[st.name]
			a.letDecl[st] = d
			a.topDeclared[st.name] = true
			return
		}
		d := a.newDecl(st.name, st.isCon, false)
		a.letDecl[st] = d
		if st.name != "_" {
			scope.vars[st.name] = d
		}
	case *assignStmt:
		a.walkExpr(st.value, scope, fn)
		switch target := st.target.(type) {
		case *varExpr:
			d := a.resolveVar(target, scope, fn)
			if d != nil {
				if d.isConst {
					a.fail("asignación a constante: " + d.name)
					return
				}
				a.assignDecl[st] = d
			}
		case *indexExpr:
			a.walkExpr(target, scope, fn)
		case *memberExpr:
			a.walkExpr(target.x, scope, fn)
		default:
			a.fail("destino de asignación no soportado")
		}
	case *returnStmt:
		if fn == nil {
			a.fail("retorna fuera de una función")
			return
		}
		if st.value != nil {
			a.walkExpr(st.value, scope, fn)
		}
	case *ifStmt:
		a.walkExpr(st.cond, scope, fn)
		a.walkBlock(st.then, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth, false)
		a.walkBlock(st.els, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth, false)
	case *whileStmt:
		a.walkExpr(st.cond, scope, fn)
		a.walkBlock(st.body, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth+1, false)
	case *loopStmt:
		a.walkBlock(st.body, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth+1, false)
	case *forStmt:
		a.walkExpr(st.iter, scope, fn)
		d := a.newDecl(st.name, false, false)
		a.forDecl[st] = d
		loopScope := &tScope{vars: map[string]*tDecl{st.name: d}, parent: scope}
		a.walkBlock(st.body, &tScope{vars: map[string]*tDecl{}, parent: loopScope}, fn, loopDepth+1, false)
	case *breakStmt, *continueStmt:
		if loopDepth == 0 {
			a.fail("romper/continua fuera de un bucle")
		}
	case *assertStmt:
		a.walkExpr(st.x, scope, fn)
	case *failStmt:
		a.walkExpr(st.x, scope, fn)
	case *matchStmt:
		for _, c := range st.cases {
			if c.pat {
				a.fail("desestructuración en segun/match")
				return
			}
		}
		a.walkExpr(st.subject, scope, fn)
		for _, c := range st.cases {
			for _, v := range c.vals {
				a.walkExpr(v, scope, fn)
			}
			a.walkBlock(c.body, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth, false)
		}
	case *blockStmt:
		a.walkBlock(st.body, &tScope{vars: map[string]*tDecl{}, parent: scope}, fn, loopDepth, false)
	case *exprStmt:
		a.walkExpr(st.x, scope, fn)
	case *tryStmt:
		a.fail("intenta/captura")
	case *useStmt:
		a.fail("módulos/librerías (usar/use)")
	default:
		a.fail(fmt.Sprintf("instrucción no soportada: %T", s))
	}
}

func (a *analyzer) walkExpr(x expr, scope *tScope, fn *tFunc) {
	if a.reason != "" {
		return
	}
	switch ex := x.(type) {
	case *litExpr:
	case *strExpr:
		for _, part := range ex.parts {
			if e, ok := part.(expr); ok {
				a.walkExpr(e, scope, fn)
			}
		}
	case *varExpr:
		a.resolveVar(ex, scope, fn)
	case *fnExpr:
		a.fail("funcion anonima (clausura)")
	case *awaitExpr:
		a.fail("esperar/await (concurrencia)")
	case *spawnExpr:
		a.fail("lanzar/spawn (concurrencia)")
	case *structExpr:
		a.fail("estructura: " + ex.name)
	case *callExpr:
		v, ok := ex.fn.(*varExpr)
		if !ok {
			a.fail("llamada a valor no nombrado (método/clausura)")
			return
		}
		if scope.lookup(v.name) != nil {
			a.fail("llamada a variable local: " + v.name)
			return
		}
		if tf, isUser := a.funcs[v.name]; isUser {
			if len(ex.args) != len(tf.params) {
				a.fail("aridad incorrecta en llamada a " + v.name)
				return
			}
			a.callTarget[ex] = tCall{fn: tf}
		} else if arity, isBuiltin := tBuiltins[v.name]; isBuiltin {
			if len(ex.args) < arity[0] || (arity[1] >= 0 && len(ex.args) > arity[1]) {
				a.fail("aridad incorrecta en builtin " + v.name)
				return
			}
			a.callTarget[ex] = tCall{builtin: v.name}
		} else if tBatteries[v.name] {
			a.fail("batería/capacidad: " + v.name)
			return
		} else {
			a.fail("nombre no declarado: " + v.name)
			return
		}
		for _, arg := range ex.args {
			a.walkExpr(arg, scope, fn)
		}
	default:
		for _, sub := range subExprs(x) {
			a.walkExpr(sub, scope, fn)
		}
	}
}

// ---------- Inferencia de tipos (punto fijo, solo ensancha) ----------

func (a *analyzer) joinDecl(d *tDecl, t bkType) {
	if nt := joinType(d.typ, t); nt != d.typ {
		d.typ = nt
		a.changed = true
	}
}

func binaryResultType(op string, lt, rt bkType) bkType {
	if op == "+" && (lt == tString || rt == tString) {
		return tString
	}
	if lt == tBottom || rt == tBottom {
		return tBottom
	}
	if lt == tInt && rt == tInt {
		return tInt
	}
	if (lt == tInt || lt == tFloat) && (rt == tInt || rt == tFloat) {
		return tFloat
	}
	return tAny
}

func (a *analyzer) infer() {
	for iter := 0; iter < 1000; iter++ {
		a.changed = false
		a.inferBlock(a.prog.top, nil)
		for _, name := range a.funcOrder {
			tf := a.funcs[name]
			a.inferBlock(tf.decl.body, tf)
		}
		if !a.changed {
			break
		}
	}
}

func (a *analyzer) inferBlock(body []stmt, fn *tFunc) {
	for _, s := range body {
		a.inferStmt(s, fn)
	}
}

func (a *analyzer) inferStmt(s stmt, fn *tFunc) {
	switch st := s.(type) {
	case *letStmt:
		t := tAny
		if st.value != nil {
			t = a.inferExpr(st.value)
		}
		a.joinDecl(a.letDecl[st], t)
	case *assignStmt:
		vt := a.inferExpr(st.value)
		if d, ok := a.assignDecl[st]; ok {
			if st.op == "=" {
				a.joinDecl(d, vt)
			} else {
				a.joinDecl(d, binaryResultType(strings.TrimSuffix(st.op, "="), d.typ, vt))
			}
		} else {
			a.inferExpr(st.target)
		}
	case *returnStmt:
		t := tAny
		if st.value != nil {
			t = a.inferExpr(st.value)
		}
		if fn != nil {
			if nt := joinType(fn.ret, t); nt != fn.ret {
				fn.ret = nt
				a.changed = true
			}
		}
	case *ifStmt:
		a.inferExpr(st.cond)
		a.inferBlock(st.then, fn)
		a.inferBlock(st.els, fn)
	case *whileStmt:
		a.inferExpr(st.cond)
		a.inferBlock(st.body, fn)
	case *loopStmt:
		a.inferBlock(st.body, fn)
	case *forStmt:
		a.inferExpr(st.iter)
		if _, isRange := st.iter.(*rangeExpr); isRange {
			a.joinDecl(a.forDecl[st], tInt)
		} else {
			a.joinDecl(a.forDecl[st], tAny)
		}
		a.inferBlock(st.body, fn)
	case *assertStmt:
		a.inferExpr(st.x)
	case *failStmt:
		a.inferExpr(st.x)
	case *matchStmt:
		a.inferExpr(st.subject)
		for _, c := range st.cases {
			for _, v := range c.vals {
				a.inferExpr(v)
			}
			a.inferBlock(c.body, fn)
		}
	case *blockStmt:
		a.inferBlock(st.body, fn)
	case *exprStmt:
		a.inferExpr(st.x)
	}
}

func (a *analyzer) inferExpr(x expr) bkType {
	switch ex := x.(type) {
	case *litExpr:
		return litType(ex.v)
	case *strExpr:
		for _, part := range ex.parts {
			if e, ok := part.(expr); ok {
				a.inferExpr(e)
			}
		}
		return tString
	case *varExpr:
		if d := a.varDecl[ex]; d != nil {
			return d.typ
		}
		return tAny
	case *unaryExpr:
		t := a.inferExpr(ex.x)
		switch ex.op {
		case "!":
			return tBool
		case "-":
			if t == tInt || t == tFloat || t == tBottom {
				return t
			}
			return tAny
		}
		return t
	case *binaryExpr:
		lt := a.inferExpr(ex.l)
		rt := a.inferExpr(ex.r)
		switch ex.op {
		case "&&", "||", "==", "!=", "<", ">", "<=", ">=", "in":
			return tBool
		}
		return binaryResultType(ex.op, lt, rt)
	case *callExpr:
		argTypes := make([]bkType, len(ex.args))
		for i, arg := range ex.args {
			argTypes[i] = a.inferExpr(arg)
		}
		target := a.callTarget[ex]
		if target.fn != nil {
			for i, pd := range target.fn.params {
				a.joinDecl(pd, argTypes[i])
			}
			return target.fn.ret
		}
		switch target.builtin {
		case "largo", "len", "entero", "int":
			return tInt
		case "decimal", "float":
			return tFloat
		case "texto", "str", "tipo", "type":
			return tString
		case "absoluto", "abs":
			if argTypes[0] == tInt || argTypes[0] == tFloat || argTypes[0] == tBottom {
				return argTypes[0]
			}
			return tAny
		case "minimo", "min", "maximo", "max":
			t := tBottom
			for _, at := range argTypes {
				t = joinType(t, at)
			}
			return t
		}
		return tAny
	default:
		for _, sub := range subExprs(x) {
			a.inferExpr(sub)
		}
		return tAny
	}
}

// exprType recalcula el tipo final de una expresión (bottom -> any) sin
// efectos secundarios, para decidir la generación de código.
func (a *analyzer) exprType(x expr) bkType {
	switch ex := x.(type) {
	case *litExpr:
		return litType(ex.v)
	case *strExpr:
		return tString
	case *varExpr:
		if d := a.varDecl[ex]; d != nil && d.typ != tBottom {
			return d.typ
		}
		return tAny
	case *unaryExpr:
		t := a.exprType(ex.x)
		if ex.op == "!" {
			return tBool
		}
		if ex.op == "-" && t != tInt && t != tFloat {
			return tAny
		}
		return t
	case *binaryExpr:
		switch ex.op {
		case "&&", "||", "==", "!=", "<", ">", "<=", ">=", "in":
			return tBool
		}
		t := binaryResultType(ex.op, a.exprType(ex.l), a.exprType(ex.r))
		if t == tBottom {
			return tAny
		}
		return t
	case *callExpr:
		target := a.callTarget[ex]
		if target.fn != nil {
			if target.fn.ret == tBottom {
				return tAny
			}
			return target.fn.ret
		}
		switch target.builtin {
		case "largo", "len", "entero", "int":
			return tInt
		case "decimal", "float":
			return tFloat
		case "texto", "str", "tipo", "type":
			return tString
		case "absoluto", "abs":
			t := a.exprType(ex.args[0])
			if t == tInt || t == tFloat {
				return t
			}
			return tAny
		case "minimo", "min", "maximo", "max":
			t := tBottom
			for _, arg := range ex.args {
				t = joinType(t, a.exprType(arg))
			}
			if t == tBottom {
				return tAny
			}
			return t
		}
		return tAny
	}
	return tAny
}

// ---------- Generación de código Go ----------

type generator struct {
	a        *analyzer
	sb       strings.Builder
	indent   int
	tmpSeq   int
	usesMath bool // el cuerpo generado usa math. (Abs/Mod): import exacto
}

func (g *generator) line(s string) {
	g.sb.WriteString(strings.Repeat("\t", g.indent))
	g.sb.WriteString(s)
	g.sb.WriteByte('\n')
}

func (g *generator) tmp(prefix string) string {
	g.tmpSeq++
	return fmt.Sprintf("bk%s%d", prefix, g.tmpSeq)
}

// convert adapta code (tipo from) a un slot de tipo to. Los slots tipados
// solo reciben valores probados de ese tipo; bkExpect* cubre los casos que
// la inferencia no pudo probar (bottom/any) con chequeo en runtime.
func convert(code string, from, to bkType) string {
	if to == tAny || to == tBottom || from == to {
		return code
	}
	switch to {
	case tInt:
		if from == tFloat {
			return "int64(" + code + ")"
		}
		return "bkExpectInt(" + code + ")"
	case tFloat:
		if from == tInt {
			return "float64(" + code + ")"
		}
		return "bkExpectFloat(" + code + ")"
	case tString:
		return "bkExpectString(" + code + ")"
	case tBool:
		return "bkExpectBool(" + code + ")"
	}
	return code
}

func boolCode(code string, t bkType) string {
	if t == tBool {
		return code
	}
	return "bkTruthy(" + code + ")"
}

func (a *analyzer) generate() string {
	g := &generator{a: a}
	// El encabezado/imports se arman al final: solo viajan los helpers
	// bk* que el programa usa de verdad (ver helpersUsados), así el Go
	// generado es más corto y compila más rápido. Antes iban los ~14 KB
	// completos en cada programa, usados o no.
	for _, name := range a.globalOrd {
		d := a.globals[name]
		g.line(fmt.Sprintf("var %s %s // %s", d.goName, d.typ.goName(), d.name))
	}
	if len(a.globalOrd) > 0 {
		g.sb.WriteByte('\n')
	}
	for _, name := range a.funcOrder {
		tf := a.funcs[name]
		params := make([]string, len(tf.params))
		for i, pd := range tf.params {
			params[i] = pd.goName + " " + pd.typ.goName()
		}
		g.line(fmt.Sprintf("func %s(%s) %s { // funcion %s", tf.goName, strings.Join(params, ", "), tf.ret.goName(), name))
		g.indent++
		g.block(tf.decl.body, tf, false)
		if !blockReturns(tf.decl.body) {
			g.line("return nil")
		}
		g.indent--
		g.line("}")
		g.sb.WriteByte('\n')
	}
	g.line("func bkTop() {")
	g.indent++
	g.block(a.prog.top, nil, true)
	g.indent--
	g.line("}")
	g.sb.WriteByte('\n')
	// Entrada: argumentos estilo parseCaps (flags de capacidad se aceptan y
	// se ignoran: esta ruta no tiene baterías), código de salida como el
	// intérprete (entero 0-255, verdadero=0/falso=1, decimal truncado).
	g.sb.WriteString("func main() { os.Exit(bkRun()) }\n\n")
	g.sb.WriteString("func bkRun() (bkCode int) {\n")
	g.sb.WriteString("\tdefer func() {\n")
	g.sb.WriteString("\t\tif r := recover(); r != nil {\n")
	g.sb.WriteString("\t\t\tif e, ok := r.(bkError); ok {\n")
	g.sb.WriteString("\t\t\t\tfmt.Fprintln(os.Stderr, \"Brakvo:\", e.msg)\n")
	g.sb.WriteString("\t\t\t} else {\n")
	g.sb.WriteString("\t\t\t\tfmt.Fprintln(os.Stderr, \"Brakvo:\", r)\n")
	g.sb.WriteString("\t\t\t}\n\t\t\tbkCode = 1\n\t\t}\n\t}()\n")
	g.sb.WriteString("\tbkArgs, bkErr := bkParseArgs(os.Args[1:])\n")
	g.sb.WriteString("\tif bkErr != \"\" {\n\t\tfmt.Fprintln(os.Stderr, \"Brakvo:\", bkErr)\n\t\treturn 2\n\t}\n")
	g.sb.WriteString("\t_ = bkArgs\n\tbkTop()\n")
	if mainFn, ok := a.funcs["main"]; ok {
		if len(mainFn.params) == 1 {
			g.sb.WriteString("\tvar bkRes any = " + mainFn.goName + "(bkArgs)\n")
		} else {
			g.sb.WriteString("\tvar bkRes any = " + mainFn.goName + "()\n")
		}
		g.sb.WriteString("\treturn bkExitCode(bkRes)\n")
	} else {
		g.sb.WriteString("\treturn 0\n")
	}
	g.sb.WriteString("}\n\n")
	body := g.sb.String()
	helpers, imports := helpersUsados(body, g.usesMath)
	var out strings.Builder
	out.WriteString(`// Generado por brakvo compilar (transpilado Brakvo -> Go, solo stdlib).
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// Este binario es tu propio programa compilado: no lleva intérprete ni
// sandbox de pasos/capacidades (eso protege al ejecutar .brakvo ajeno con
// el intérprete; las baterías archivos/http/bd/ui compilan por la ruta
// embebida con sandbox). Corre sin Brakvo, sin Blood y sin Go en destino.
package main

import (
`)
	for _, imp := range imports {
		out.WriteString("\t" + strconv.Quote(imp) + "\n")
	}
	out.WriteString(")\n\n")
	out.WriteString(body)
	out.WriteString(helpers)
	return out.String()
}

// helpersUsados recorta bkRuntimeHelpers a las funciones/tipos bk* que
// body referencia, cerrando por dependencias entre helpers (bkPrint usa
// bkFormat, bkAdd usa bkArith, etc.), y devuelve también los imports
// exactos: fmt/os del bkRun, math solo si el cuerpo lo usa, y los que
// pidan los helpers incluidos. Un nombre bk* dentro de un texto del
// usuario puede incluir un helper de más: inofensivo, nunca de menos.
func helpersUsados(body string, bodyUsesMath bool) (string, []string) {
	type chunk struct{ name, code string }
	var preamble strings.Builder
	var chunks []chunk
	var cur *chunk
	for _, line := range strings.SplitAfter(bkRuntimeHelpers, "\n") {
		if strings.HasPrefix(line, "func bk") || strings.HasPrefix(line, "type bk") {
			name := strings.Fields(line)[1]
			name = strings.TrimSuffix(name, "(")
			if i := strings.IndexByte(name, '('); i >= 0 {
				name = name[:i]
			}
			chunks = append(chunks, chunk{name: name})
			cur = &chunks[len(chunks)-1]
		}
		if cur == nil {
			preamble.WriteString(line)
		} else {
			cur.code += line
		}
	}
	byName := map[string]*chunk{}
	for i := range chunks {
		byName[chunks[i].name] = &chunks[i]
	}
	used := map[string]bool{}
	queue := []string{}
	for name := range bkIdents(body) {
		if _, ok := byName[name]; ok && !used[name] {
			used[name] = true
			queue = append(queue, name)
		}
	}
	for len(queue) > 0 {
		name := queue[0]
		queue = queue[1:]
		for dep := range bkIdents(byName[name].code) {
			if _, ok := byName[dep]; ok && !used[dep] {
				used[dep] = true
				queue = append(queue, dep)
			}
		}
	}
	imports := map[string]bool{"fmt": true, "os": true}
	if bodyUsesMath {
		imports["math"] = true
	}
	pkgs := map[string]string{
		"fmt.": "fmt", "math.": "math", "os.": "os", "sort.": "sort",
		"strconv.": "strconv", "strings.": "strings", "utf8.": "unicode/utf8",
	}
	var out strings.Builder
	out.WriteString(preamble.String())
	for i := range chunks {
		if !used[chunks[i].name] {
			continue
		}
		out.WriteString(chunks[i].code)
		for prefix, imp := range pkgs {
			if strings.Contains(chunks[i].code, prefix) {
				imports[imp] = true
			}
		}
	}
	list := make([]string, 0, len(imports))
	for imp := range imports {
		list = append(list, imp)
	}
	sort.Strings(list)
	return out.String(), list
}

// bkIdents recoge los identificadores bk* que aparecen en código Go.
func bkIdents(code string) map[string]bool {
	found := map[string]bool{}
	for i := 0; i < len(code); {
		c := code[i]
		if c == '_' || ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z') {
			j := i + 1
			for j < len(code) {
				d := code[j]
				if d != '_' && !('a' <= d && d <= 'z') && !('A' <= d && d <= 'Z') && !('0' <= d && d <= '9') {
					break
				}
				j++
			}
			if strings.HasPrefix(code[i:j], "bk") {
				found[code[i:j]] = true
			}
			i = j
		} else {
			i++
		}
	}
	return found
}

func (g *generator) block(body []stmt, fn *tFunc, topLevel bool) {
	for _, s := range body {
		g.stmt(s, fn, topLevel)
	}
}

func (g *generator) stmt(s stmt, fn *tFunc, topLevel bool) {
	a := g.a
	switch st := s.(type) {
	case *letStmt:
		d := a.letDecl[st]
		if st.name == "_" {
			if st.value != nil {
				code, _ := g.expr(st.value)
				g.line("_ = " + code)
			}
			return
		}
		if topLevel && d.isGlobal {
			if st.value != nil {
				code, t := g.expr(st.value)
				g.line(d.goName + " = " + convert(code, t, d.typ))
			}
			return
		}
		if st.value != nil {
			code, t := g.expr(st.value)
			g.line(fmt.Sprintf("var %s %s = %s", d.goName, d.typ.goName(), convert(code, t, d.typ)))
		} else {
			g.line(fmt.Sprintf("var %s any", d.goName))
		}
		g.line("_ = " + d.goName)
	case *assignStmt:
		g.assign(st, fn)
	case *returnStmt:
		if st.value == nil {
			g.line("return nil")
			return
		}
		code, t := g.expr(st.value)
		g.line("return " + convert(code, t, fn.ret))
	case *ifStmt:
		code, t := g.expr(st.cond)
		g.line("if " + boolCode(code, t) + " {")
		g.indent++
		g.block(st.then, fn, false)
		g.indent--
		if len(st.els) > 0 {
			g.line("} else {")
			g.indent++
			g.block(st.els, fn, false)
			g.indent--
		}
		g.line("}")
	case *whileStmt:
		code, t := g.expr(st.cond)
		g.line("for " + boolCode(code, t) + " {")
		g.indent++
		g.block(st.body, fn, false)
		g.indent--
		g.line("}")
	case *loopStmt:
		g.line("for {")
		g.indent++
		g.block(st.body, fn, false)
		g.indent--
		g.line("}")
	case *forStmt:
		g.forStmt(st, fn)
	case *breakStmt:
		g.line("break")
	case *continueStmt:
		g.line("continue")
	case *assertStmt:
		code, t := g.expr(st.x)
		msg := fmt.Sprintf("línea %d, columna %d: afirmación falló", st.p.line, st.p.col)
		g.line("if !" + boolCode(code, t) + " { panic(bkError{msg: " + strconv.Quote(msg) + "}) }")
	case *failStmt:
		code, _ := g.expr(st.x)
		prefix := fmt.Sprintf("línea %d, columna %d: ", st.p.line, st.p.col)
		g.line("panic(bkError{msg: " + strconv.Quote(prefix) + " + bkFormat(" + code + ")})")
	case *matchStmt:
		g.matchStmt(st, fn)
	case *blockStmt:
		g.line("{")
		g.indent++
		g.block(st.body, fn, false)
		g.indent--
		g.line("}")
	case *exprStmt:
		code, _ := g.expr(st.x)
		g.line("_ = " + code)
	}
}

func (g *generator) assign(st *assignStmt, fn *tFunc) {
	a := g.a
	if d, ok := a.assignDecl[st]; ok {
		code, t := g.expr(st.value)
		if st.op == "=" {
			g.line(d.goName + " = " + convert(code, t, d.typ))
			return
		}
		// El intérprete evalúa el valor antes de leer el actual.
		tmp := g.tmp("Val")
		g.line("{")
		g.indent++
		g.line(fmt.Sprintf("var %s %s = %s", tmp, t.goName(), code))
		op := strings.TrimSuffix(st.op, "=")
		resCode, resType := g.binaryCode(op, d.goName, d.typ, tmp, t)
		g.line(d.goName + " = " + convert(resCode, resType, d.typ))
		g.indent--
		g.line("}")
		return
	}
	// Índice o miembro: temporales en el orden del intérprete
	// (valor, objeto, índice) para no duplicar efectos secundarios.
	valCode, valType := g.expr(st.value)
	valTmp := g.tmp("Val")
	valInt := valType == tInt
	g.line("{")
	g.indent++
	if valInt {
		g.line("var " + valTmp + " int64 = " + valCode)
	} else {
		g.line("var " + valTmp + " any = " + valCode)
	}
	var objCode, idxCode string
	isIndex := false
	idxInt := false
	switch target := st.target.(type) {
	case *indexExpr:
		isIndex = true
		oc, _ := g.expr(target.x)
		ic, idxType := g.expr(target.idx)
		objTmp, idxTmp := g.tmp("Obj"), g.tmp("Idx")
		g.line("var " + objTmp + " any = " + oc)
		if idxType == tInt {
			// El índice entero viaja como int64: sin caja al escribir.
			idxInt = true
			g.line("var " + idxTmp + " int64 = " + ic)
		} else {
			g.line("var " + idxTmp + " any = " + ic)
		}
		objCode, idxCode = objTmp, idxTmp
	case *memberExpr:
		oc, _ := g.expr(target.x)
		objTmp := g.tmp("Obj")
		g.line("var " + objTmp + " any = " + oc)
		objCode, idxCode = objTmp, strconv.Quote(target.name)
	}
	if st.op != "=" {
		var cur string
		if isIndex {
			cur = "bkIndex(" + objCode + ", " + idxCode + ")"
		} else {
			cur = "bkMember(" + objCode + ", " + idxCode + ")"
		}
		op := strings.TrimSuffix(st.op, "=")
		resCode, _ := g.binaryCode(op, cur, tAny, valTmp, tAny)
		g.line(valTmp + " = " + resCode)
	}
	if isIndex && idxInt && valInt && st.op == "=" {
		g.line("bkSetIndexInt64(" + objCode + ", " + idxCode + ", " + valTmp + ")")
	} else if isIndex {
		g.line("bkSetIndex(" + objCode + ", " + idxCode + ", " + valTmp + ")")
	} else {
		g.line("bkSetMember(" + objCode + ", " + idxCode + ", " + valTmp + ")")
	}
	g.indent--
	g.line("}")
}

func (g *generator) forStmt(st *forStmt, fn *tFunc) {
	a := g.a
	d := a.forDecl[st]
	if re, ok := st.iter.(*rangeExpr); ok {
		loCode, loType := g.expr(re.lo)
		hiCode, hiType := g.expr(re.hi)
		if loType == tInt && hiType == tInt {
			// Bucle nativo int64, mismo límite de rango que CLI/web.
			lo, hi, end, ctr := g.tmp("Lo"), g.tmp("Hi"), g.tmp("End"), g.tmp("I")
			g.line("{")
			g.indent++
			g.line("var " + lo + " int64 = " + loCode)
			g.line("var " + hi + " int64 = " + hiCode)
			if re.inclusive {
				g.line("var " + end + " int64")
				g.line("if " + hi + " == 9223372036854775807 { " + end + " = " + lo + " } else { " + end + " = " + hi + " + 1 }")
			} else {
				g.line("var " + end + " int64 = " + hi)
			}
			g.line("if " + end + " > " + lo + " && " + end + "-" + lo + " > 10000000 { panic(bkError{msg: \"rango demasiado grande (máx 10000000)\"}) }")
			g.line("for " + ctr + " := " + lo + "; " + ctr + " < " + end + "; " + ctr + "++ {")
			g.indent++
			g.line(fmt.Sprintf("var %s %s = %s", d.goName, d.typ.goName(), convert(ctr, tInt, d.typ)))
			g.line("_ = " + d.goName)
			g.block(st.body, fn, false)
			g.indent--
			g.line("}")
			g.indent--
			g.line("}")
			return
		}
		incl := "false"
		if re.inclusive {
			incl = "true"
		}
		g.iterateList("bkRangeList("+loCode+", "+hiCode+", "+incl+")", st, fn)
		return
	}
	code, _ := g.expr(st.iter)
	g.iterateList("bkIterable("+code+")", st, fn)
}

func (g *generator) iterateList(listCode string, st *forStmt, fn *tFunc) {
	d := g.a.forDecl[st]
	items, item := g.tmp("Items"), g.tmp("Item")
	g.line("{")
	g.indent++
	g.line("var " + items + " []any = " + listCode)
	g.line("for _, " + item + " := range " + items + " {")
	g.indent++
	g.line(fmt.Sprintf("var %s %s = %s", d.goName, d.typ.goName(), convert(item, tAny, d.typ)))
	g.line("_ = " + d.goName)
	g.block(st.body, fn, false)
	g.indent--
	g.line("}")
	g.indent--
	g.line("}")
}

func (g *generator) matchStmt(st *matchStmt, fn *tFunc) {
	subjCode, _ := g.expr(st.subject)
	subj := g.tmp("Subj")
	g.line("{")
	g.indent++
	g.line("var " + subj + " any = " + subjCode)
	var def *matchCase
	first := true
	for i := range st.cases {
		c := &st.cases[i]
		if c.vals == nil {
			def = c
			continue
		}
		conds := make([]string, len(c.vals))
		for j, v := range c.vals {
			vc, _ := g.expr(v)
			conds[j] = "bkEqual(" + subj + ", " + vc + ")"
		}
		kw := "if"
		if !first {
			kw = "} else if"
		}
		first = false
		g.line(kw + " " + strings.Join(conds, " || ") + " {")
		g.indent++
		g.block(c.body, fn, false)
		g.indent--
	}
	if def != nil {
		if first {
			g.line("_ = " + subj)
			g.block(def.body, fn, false)
		} else {
			g.line("} else {")
			g.indent++
			g.block(def.body, fn, false)
			g.indent--
			g.line("}")
		}
	} else if !first {
		g.line("}")
	} else {
		g.line("_ = " + subj)
	}
	g.indent--
	g.line("}")
}

// binaryCode genera una operación binaria ya evaluados ambos lados.
func (g *generator) binaryCode(op, lc string, lt bkType, rc string, rt bkType) (string, bkType) {
	if op == "in" {
		return "bkContains(" + lc + ", " + rc + ")", tBool
	}
	switch op {
	case "&&":
		return "(" + boolCode(lc, lt) + " && " + boolCode(rc, rt) + ")", tBool
	case "||":
		return "(" + boolCode(lc, lt) + " || " + boolCode(rc, rt) + ")", tBool
	case "==", "!=":
		var eq string
		switch {
		case lt == rt && (lt == tInt || lt == tFloat || lt == tString || lt == tBool):
			eq = "(" + lc + " == " + rc + ")"
		case lt == tInt && rt == tFloat:
			eq = "(float64(" + lc + ") == " + rc + ")"
		case lt == tFloat && rt == tInt:
			eq = "(" + lc + " == float64(" + rc + "))"
		default:
			eq = "bkEqual(" + lc + ", " + rc + ")"
		}
		if op == "!=" {
			eq = "(!" + eq + ")"
		}
		return eq, tBool
	case "<", ">", "<=", ">=":
		switch {
		case lt == tInt && rt == tInt, lt == tFloat && rt == tFloat, lt == tString && rt == tString:
			return "(" + lc + " " + op + " " + rc + ")", tBool
		case lt == tInt && rt == tFloat:
			return "(float64(" + lc + ") " + op + " " + rc + ")", tBool
		case lt == tFloat && rt == tInt:
			return "(" + lc + " " + op + " float64(" + rc + "))", tBool
		}
		helper := map[string]string{"<": "bkLt", ">": "bkGt", "<=": "bkLe", ">=": "bkGe"}[op]
		return helper + "(" + lc + ", " + rc + ")", tBool
	}
	// Aritmética y concatenación.
	if op == "+" && (lt == tString || rt == tString) {
		l, r := lc, rc
		if lt != tString {
			l = "bkFormat(" + lc + ")"
		}
		if rt != tString {
			r = "bkFormat(" + rc + ")"
		}
		return "(" + l + " + " + r + ")", tString
	}
	if lt == tInt && rt == tInt {
		switch op {
		case "/":
			return "bkDivInt(" + lc + ", " + rc + ")", tInt
		case "%":
			return "bkModInt(" + lc + ", " + rc + ")", tInt
		}
		return "(" + lc + " " + op + " " + rc + ")", tInt
	}
	numeric := func(t bkType) bool { return t == tInt || t == tFloat }
	if numeric(lt) && numeric(rt) {
		l, r := lc, rc
		if lt == tInt {
			l = "float64(" + lc + ")"
		}
		if rt == tInt {
			r = "float64(" + rc + ")"
		}
		switch op {
		case "/":
			return "bkDivFloat(" + l + ", " + r + ")", tFloat
		case "%":
			g.usesMath = true
			return "math.Mod(" + l + ", " + r + ")", tFloat
		}
		return "(" + l + " " + op + " " + r + ")", tFloat
	}
	helper := map[string]string{"+": "bkAdd", "-": "bkSub", "*": "bkMul", "/": "bkDiv", "%": "bkMod"}[op]
	return helper + "(" + lc + ", " + rc + ")", tAny
}

func (g *generator) expr(x expr) (string, bkType) {
	a := g.a
	switch ex := x.(type) {
	case *litExpr:
		switch v := ex.v.(type) {
		case int64:
			return "int64(" + strconv.FormatInt(v, 10) + ")", tInt
		case float64:
			return "float64(" + strconv.FormatFloat(v, 'g', -1, 64) + ")", tFloat
		case string:
			return strconv.Quote(v), tString
		case bool:
			if v {
				return "true", tBool
			}
			return "false", tBool
		}
		return "nil", tAny
	case *strExpr:
		var parts []string
		for _, part := range ex.parts {
			if s, ok := part.(string); ok {
				if s != "" {
					parts = append(parts, strconv.Quote(s))
				}
			} else {
				code, t := g.expr(part.(expr))
				if t != tString {
					code = "bkFormat(" + code + ")"
				}
				parts = append(parts, code)
			}
		}
		if len(parts) == 0 {
			return `""`, tString
		}
		return "(" + strings.Join(parts, " + ") + ")", tString
	case *varExpr:
		d := a.varDecl[ex]
		t := d.typ
		if t == tBottom {
			t = tAny
		}
		return d.goName, t
	case *unaryExpr:
		code, t := g.expr(ex.x)
		switch ex.op {
		case "!":
			return "(!" + boolCode(code, t) + ")", tBool
		case "-":
			if t == tInt || t == tFloat {
				return "(-" + code + ")", t
			}
			return "bkNeg(" + code + ")", tAny
		}
		return code, t
	case *binaryExpr:
		lc, lt := g.expr(ex.l)
		rc, rt := g.expr(ex.r)
		return g.binaryCode(ex.op, lc, lt, rc, rt)
	case *callExpr:
		return g.callExpr(ex)
	case *indexExpr:
		oc, _ := g.expr(ex.x)
		if re, isRange := ex.idx.(*rangeExpr); isRange {
			lc, _ := g.expr(re.lo)
			hc, _ := g.expr(re.hi)
			incl := "false"
			if re.inclusive {
				incl = "true"
			}
			return "bkSliceRange(" + oc + ", " + lc + ", " + hc + ", " + incl + ")", tAny
		}
		ic, _ := g.expr(ex.idx)
		return "bkIndex(" + oc + ", " + ic + ")", tAny
	case *memberExpr:
		oc, _ := g.expr(ex.x)
		return "bkMember(" + oc + ", " + strconv.Quote(ex.name) + ")", tAny
	case *arrayExpr:
		elems := make([]string, len(ex.elems))
		for i, el := range ex.elems {
			code, _ := g.expr(el)
			elems[i] = code
		}
		return "[]any{" + strings.Join(elems, ", ") + "}", tAny
	case *mapExpr:
		pairs := make([]string, len(ex.keys))
		for i, k := range ex.keys {
			code, _ := g.expr(ex.vals[i])
			pairs[i] = strconv.Quote(k) + ": " + code
		}
		return "map[string]any{" + strings.Join(pairs, ", ") + "}", tAny
	case *rangeExpr:
		lc, _ := g.expr(ex.lo)
		hc, _ := g.expr(ex.hi)
		incl := "false"
		if ex.inclusive {
			incl = "true"
		}
		return "bkRangeList(" + lc + ", " + hc + ", " + incl + ")", tAny
	}
	return "nil", tAny // inalcanzable: el análisis ya filtró lo no soportado
}

func (g *generator) callExpr(ex *callExpr) (string, bkType) {
	a := g.a
	target := a.callTarget[ex]
	argCodes := make([]string, len(ex.args))
	argTypes := make([]bkType, len(ex.args))
	for i, arg := range ex.args {
		argCodes[i], argTypes[i] = g.expr(arg)
	}
	if target.fn != nil {
		for i, pd := range target.fn.params {
			argCodes[i] = convert(argCodes[i], argTypes[i], pd.typ)
		}
		t := target.fn.ret
		if t == tBottom {
			t = tAny
		}
		return target.fn.goName + "(" + strings.Join(argCodes, ", ") + ")", t
	}
	joined := strings.Join(argCodes, ", ")
	switch target.builtin {
	case "imprimir", "print", "println":
		if joined != "" {
			joined = ", " + joined
		}
		return "bkPrint(true" + joined + ")", tAny
	case "escribir", "write":
		if joined != "" {
			joined = ", " + joined
		}
		return "bkPrint(false" + joined + ")", tAny
	case "largo", "len":
		return "bkLen(" + joined + ")", tInt
	case "texto", "str":
		return "bkFormat(" + joined + ")", tString
	case "entero", "int":
		return "bkToInt(" + joined + ")", tInt
	case "decimal", "float":
		return "bkToFloat(" + joined + ")", tFloat
	case "tipo", "type":
		return "bkTypeName(" + joined + ")", tString
	case "agregar", "push":
		return "bkPush(" + joined + ")", tAny
	case "claves", "keys":
		return "bkKeys(" + joined + ")", tAny
	case "absoluto", "abs":
		switch argTypes[0] {
		case tInt:
			return "bkAbsInt(" + joined + ")", tInt
		case tFloat:
			g.usesMath = true
			return "math.Abs(" + joined + ")", tFloat
		}
		return "bkAbs(" + joined + ")", tAny
	case "minimo", "min", "maximo", "max":
		isMin := target.builtin == "minimo" || target.builtin == "min"
		allInt, allFloat := true, true
		for _, t := range argTypes {
			if t != tInt {
				allInt = false
			}
			if t != tFloat {
				allFloat = false
			}
		}
		switch {
		case allInt && isMin:
			return "bkMinInt(" + joined + ")", tInt
		case allInt:
			return "bkMaxInt(" + joined + ")", tInt
		case allFloat && isMin:
			return "bkMinFloat(" + joined + ")", tFloat
		case allFloat:
			return "bkMaxFloat(" + joined + ")", tFloat
		}
		flag := "false"
		if isMin {
			flag = "true"
		}
		if joined != "" {
			joined = ", " + joined
		}
		return "bkMinMax(" + flag + joined + ")", tAny
	case "rango", "range":
		return "bkRangeBuiltin(" + joined + ")", tAny
	}
	return "nil", tAny
}

// bkRuntimeHelpers: runtime mínimo del programa transpilado. Replica la
// semántica del intérprete para valores any (formato, igualdad, errores en
// español como la ruta embebida anterior, límites de lista/rango-valor).
const bkRuntimeHelpers = `
// ---------- Runtime Brakvo transpilado (solo stdlib) ----------

type bkError struct{ msg string }

func bkFormat(v any) string {
	switch x := v.(type) {
	case nil:
		return "nulo"
	case bool:
		if x {
			return "verdadero"
		}
		return "falso"
	case int64:
		return strconv.FormatInt(x, 10)
	case float64:
		if x == math.Trunc(x) && !math.IsInf(x, 0) {
			return strconv.FormatFloat(x, 'f', 1, 64)
		}
		return strconv.FormatFloat(x, 'g', -1, 64)
	case string:
		return x
	case []int64:
		parts := make([]string, len(x))
		for i, e := range x {
			parts[i] = bkFormat(e)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	case []any:
		parts := make([]string, len(x))
		for i, e := range x {
			parts[i] = bkFormat(e)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	case map[string]any:
		if len(x) == 2 {
			if signo, ok1 := x["signo"].(int64); ok1 {
				if digitos, ok2 := x["digitos"].([]any); ok2 && len(digitos) > 0 && signo >= -1 && signo <= 1 {
					partes := make([]string, len(digitos)); valido := true
					for i, d := range digitos {
						n, ok := d.(int64)
						if !ok || n < 0 || n >= 10000000 { valido = false; break }
						if i == len(digitos)-1 { partes[len(digitos)-1-i] = strconv.FormatInt(n, 10) } else { partes[len(digitos)-1-i] = fmt.Sprintf("%07d", n) }
					}
					if valido && signo == 0 && len(digitos) == 1 && digitos[0] == int64(0) { return "0" }
					if valido && signo != 0 {
						s := strings.Join(partes, "")
						if signo < 0 { s = "-" + s }
						return s
					}
				}
			}
		}
		keys := make([]string, 0, len(x))
		for k := range x {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		parts := make([]string, 0, len(keys))
		for _, k := range keys {
			parts = append(parts, k+": "+bkFormat(x[k]))
		}
		return "{" + strings.Join(parts, ", ") + "}"
	}
	return fmt.Sprintf("%v", v)
}

func bkTypeName(v any) string {
	switch v.(type) {
	case nil:
		return "nulo"
	case bool:
		return "booleano"
	case int64:
		return "entero"
	case float64:
		return "decimal"
	case string:
		return "texto"
	case []int64:
		return "lista"
	case []any:
		return "lista"
	case map[string]any:
		return "mapa"
	}
	return "funcion"
}

func bkTruthy(v any) bool {
	switch x := v.(type) {
	case nil:
		return false
	case bool:
		return x
	case int64:
		return x != 0
	case float64:
		return x != 0
	case string:
		return len(x) > 0
	case []int64:
		return len(x) > 0
	case []any:
		return len(x) > 0
	case map[string]any:
		return len(x) > 0
	}
	return true
}

func bkNum(v any) (float64, bool) {
	switch x := v.(type) {
	case int64:
		return float64(x), true
	case float64:
		return x, true
	}
	return 0, false
}

func bkEqual(a, b any) bool {
	if af, ok := bkNum(a); ok {
		bf, ok := bkNum(b)
		return ok && af == bf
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
	case []int64:
		bv, ok := b.([]int64)
		if !ok || len(av) != len(bv) {
			return false
		}
		for i := range av {
			if av[i] != bv[i] {
				return false
			}
		}
		return true
	case []any:
		bv, ok := b.([]any)
		if !ok || len(av) != len(bv) {
			return false
		}
		for i := range av {
			if !bkEqual(av[i], bv[i]) {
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
			w, ok := bv[k]
			if !ok || !bkEqual(v, w) {
				return false
			}
		}
		return true
	}
	return false
}

func bkArith(op string, l, r any) any {
	if op == "+" {
		if ls, ok := l.(string); ok {
			return ls + bkFormat(r)
		}
		if rs, ok := r.(string); ok {
			return bkFormat(l) + rs
		}
		if la, ok := l.([]any); ok {
			if ra, ok := r.([]any); ok {
				return append(append([]any{}, la...), ra...)
			}
		}
	}
	lf, lok := bkNum(l)
	rf, rok := bkNum(r)
	if lok && rok {
		li, lInt := l.(int64)
		ri, rInt := r.(int64)
		if lInt && rInt {
			switch op {
			case "+":
				return li + ri
			case "-":
				return li - ri
			case "*":
				return li * ri
			case "/":
				return bkDivInt(li, ri)
			case "%":
				return bkModInt(li, ri)
			}
		}
		switch op {
		case "+":
			return lf + rf
		case "-":
			return lf - rf
		case "*":
			return lf * rf
		case "/":
			return bkDivFloat(lf, rf)
		case "%":
			return math.Mod(lf, rf)
		}
	}
	panic(bkError{msg: "no se puede aplicar " + op + " entre " + bkTypeName(l) + " y " + bkTypeName(r)})
}

func bkAdd(l, r any) any { return bkArith("+", l, r) }
func bkSub(l, r any) any { return bkArith("-", l, r) }
func bkMul(l, r any) any { return bkArith("*", l, r) }
func bkDiv(l, r any) any { return bkArith("/", l, r) }
func bkMod(l, r any) any { return bkArith("%", l, r) }

func bkDivInt(a, b int64) int64 {
	if b == 0 {
		panic(bkError{msg: "división por cero"})
	}
	return a / b
}

func bkModInt(a, b int64) int64 {
	if b == 0 {
		panic(bkError{msg: "módulo por cero"})
	}
	return a % b
}

func bkDivFloat(a, b float64) float64 {
	if b == 0 {
		panic(bkError{msg: "división por cero"})
	}
	return a / b
}

func bkNeg(v any) any {
	switch n := v.(type) {
	case int64:
		return -n
	case float64:
		return -n
	}
	panic(bkError{msg: "no se puede negar " + bkTypeName(v)})
}

func bkCmp(op string, l, r any) bool {
	if lf, lok := bkNum(l); lok {
		if rf, rok := bkNum(r); rok {
			switch op {
			case "<":
				return lf < rf
			case ">":
				return lf > rf
			case "<=":
				return lf <= rf
			case ">=":
				return lf >= rf
			}
		}
	}
	if ls, lok := l.(string); lok {
		if rs, rok := r.(string); rok {
			switch op {
			case "<":
				return ls < rs
			case ">":
				return ls > rs
			case "<=":
				return ls <= rs
			case ">=":
				return ls >= rs
			}
		}
	}
	panic(bkError{msg: "no se puede aplicar " + op + " entre " + bkTypeName(l) + " y " + bkTypeName(r)})
}

func bkLt(l, r any) bool { return bkCmp("<", l, r) }
func bkGt(l, r any) bool { return bkCmp(">", l, r) }
func bkLe(l, r any) bool { return bkCmp("<=", l, r) }
func bkGe(l, r any) bool { return bkCmp(">=", l, r) }

func bkExpectInt(v any) int64 {
	switch n := v.(type) {
	case int64:
		return n
	case float64:
		return int64(n)
	}
	panic(bkError{msg: "se esperaba entero y llegó " + bkTypeName(v)})
}

func bkExpectFloat(v any) float64 {
	if f, ok := bkNum(v); ok {
		return f
	}
	panic(bkError{msg: "se esperaba decimal y llegó " + bkTypeName(v)})
}

func bkExpectString(v any) string {
	if s, ok := v.(string); ok {
		return s
	}
	panic(bkError{msg: "se esperaba texto y llegó " + bkTypeName(v)})
}

func bkExpectBool(v any) bool {
	if b, ok := v.(bool); ok {
		return b
	}
	panic(bkError{msg: "se esperaba booleano y llegó " + bkTypeName(v)})
}

func bkPrint(newline bool, args ...any) any {
	var sb strings.Builder
	for i, a := range args {
		if i > 0 {
			sb.WriteByte(' ')
		}
		sb.WriteString(bkFormat(a))
	}
	if newline {
		sb.WriteByte('\n')
	}
	if _, err := fmt.Fprint(os.Stdout, sb.String()); err != nil {
		panic(bkError{msg: err.Error()})
	}
	return nil
}

func bkLen(v any) int64 {
	switch x := v.(type) {
	case string:
		return int64(utf8.RuneCountInString(x))
	case []int64:
		return int64(len(x))
	case []any:
		return int64(len(x))
	case map[string]any:
		return int64(len(x))
	}
	panic(bkError{msg: "largo no aplica a " + bkTypeName(v)})
}

func bkToInt(v any) int64 {
	switch x := v.(type) {
	case int64:
		return x
	case float64:
		return int64(x)
	case string:
		n, err := strconv.ParseInt(strings.TrimSpace(x), 10, 64)
		if err != nil {
			panic(bkError{msg: "no se puede convertir " + strconv.Quote(x) + " a entero"})
		}
		return n
	case bool:
		if x {
			return 1
		}
		return 0
	}
	panic(bkError{msg: "no se puede convertir " + bkTypeName(v) + " a entero"})
}

func bkToFloat(v any) float64 {
	if f, ok := bkNum(v); ok {
		return f
	}
	if s, ok := v.(string); ok {
		if f, err := strconv.ParseFloat(strings.TrimSpace(s), 64); err == nil {
			return f
		}
	}
	panic(bkError{msg: "no se puede convertir " + bkTypeName(v) + " a decimal"})
}

func bkPush(list, v any) any {
	arr, ok := list.([]any)
	if !ok {
		panic(bkError{msg: "agregar espera una lista primero"})
	}
	if len(arr) >= 1000000 {
		panic(bkError{msg: "lista demasiado grande"})
	}
	return append(append([]any{}, arr...), v)
}

func bkKeys(v any) any {
	m, ok := v.(map[string]any)
	if !ok {
		panic(bkError{msg: "claves espera un mapa"})
	}
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	out := make([]any, len(keys))
	for i, k := range keys {
		out[i] = k
	}
	return out
}

func bkAbsInt(x int64) int64 {
	if x < 0 {
		return -x
	}
	return x
}

func bkAbs(v any) any {
	switch x := v.(type) {
	case int64:
		return bkAbsInt(x)
	case float64:
		return math.Abs(x)
	}
	panic(bkError{msg: "absoluto espera un número"})
}

func bkMinInt(args ...int64) int64 {
	best := args[0]
	for _, a := range args[1:] {
		if a < best {
			best = a
		}
	}
	return best
}

func bkMaxInt(args ...int64) int64 {
	best := args[0]
	for _, a := range args[1:] {
		if a > best {
			best = a
		}
	}
	return best
}

func bkMinFloat(args ...float64) float64 {
	best := args[0]
	for _, a := range args[1:] {
		if a < best {
			best = a
		}
	}
	return best
}

func bkMaxFloat(args ...float64) float64 {
	best := args[0]
	for _, a := range args[1:] {
		if a > best {
			best = a
		}
	}
	return best
}

func bkMinMax(isMin bool, args ...any) any {
	best := args[0]
	bf, ok := bkNum(best)
	if !ok {
		panic(bkError{msg: "solo números"})
	}
	for _, a := range args[1:] {
		f, ok := bkNum(a)
		if !ok {
			panic(bkError{msg: "solo números"})
		}
		if (isMin && f < bf) || (!isMin && f > bf) {
			best, bf = a, f
		}
	}
	return best
}

func bkRangeList(loV, hiV any, inclusive bool) []any {
	lo, ok1 := loV.(int64)
	hi, ok2 := hiV.(int64)
	if !ok1 || !ok2 {
		panic(bkError{msg: "el rango necesita enteros, ej. 0..5"})
	}
	end := hi
	if inclusive {
		end++
	}
	if end-lo > 1000000 {
		panic(bkError{msg: "rango demasiado grande"})
	}
	if end <= lo {
		return []any{}
	}
	out := make([]any, end-lo)
	for i := lo; i < end; i++ {
		out[i-lo] = i
	}
	return out
}

func bkRangeBuiltin(args ...any) any {
	var lo, hi int64
	if len(args) == 1 {
		hi = bkToInt(args[0])
	} else {
		lo = bkToInt(args[0])
		hi = bkToInt(args[1])
	}
	if hi < lo {
		return []int64{}
	}
	if hi-lo > 1000000 {
		panic(bkError{msg: "rango demasiado grande"})
	}
	out := make([]int64, hi-lo)
	for i := lo; i < hi; i++ {
		out[i-lo] = i
	}
	return out
}

func bkContains(l, r any) bool {
	switch c := r.(type) {
	case []int64:
		for _, item := range c {
			if bkEqual(l, item) {
				return true
			}
		}
		return false
	case []any:
		for _, item := range c {
			if bkEqual(l, item) {
				return true
			}
		}
		return false
	case map[string]any:
		k, ok := l.(string)
		if !ok {
			return false
		}
		_, ok = c[k]
		return ok
	case string:
		s, ok := l.(string)
		if !ok {
			panic(bkError{msg: "a la izquierda de en/in con un texto va un texto"})
		}
		return strings.Contains(c, s)
	}
	panic(bkError{msg: "no se puede usar en/in dentro de " + bkTypeName(r)})
}

func bkSliceRange(obj, loV, hiV any, inclusive bool) any {
	lo, ok1 := loV.(int64)
	hi, ok2 := hiV.(int64)
	if !ok1 || !ok2 {
		panic(bkError{msg: "la rebanada necesita enteros, ej. lista[1..3]"})
	}
	norm := func(i, n int64) int64 {
		if i < 0 {
			i += n
		}
		if i < 0 {
			i = 0
		}
		if i > n {
			i = n
		}
		return i
	}
	switch o := obj.(type) {
	case []int64:
		n := int64(len(o))
		a, b := norm(lo, n), norm(hi, n)
		if a > b {
			a = b
		}
		return o[a:b]
	case []any:
		n := int64(len(o))
		a, b := norm(lo, n), norm(hi, n)
		if inclusive && b < n {
			b++
		}
		if a <= b {
			out := make([]any, b-a)
			copy(out, o[a:b])
			return out
		}
		end := b
		if inclusive {
			end--
		}
		out := []any{}
		for i := a; i > end && i >= 0; i-- {
			if i < n {
				out = append(out, o[i])
			}
		}
		return out
	case string:
		runes := []rune(o)
		parts := make([]any, len(runes))
		for i, r := range runes {
			parts[i] = string(r)
		}
		v := bkSliceRange(parts, lo, hi, inclusive).([]any)
		var sb strings.Builder
		for _, part := range v {
			sb.WriteString(part.(string))
		}
		return sb.String()
	}
	panic(bkError{msg: "solo se puede rebanar una lista o un texto"})
}

func bkIndex(obj, idx any) any {
	switch o := obj.(type) {
	case []int64:
		i, ok := idx.(int64)
		if !ok {
			panic(bkError{msg: "el índice de una lista debe ser entero"})
		}
		if i < 0 {
			i += int64(len(o))
		}
		if i < 0 || i >= int64(len(o)) {
			panic(bkError{msg: fmt.Sprintf("índice %d fuera de rango (largo %d)", i, len(o))})
		}
		return o[i]
	case []any:
		i, ok := idx.(int64)
		if !ok {
			panic(bkError{msg: "el índice de una lista debe ser entero"})
		}
		if i < 0 {
			i += int64(len(o))
		}
		if i < 0 || i >= int64(len(o)) {
			panic(bkError{msg: fmt.Sprintf("índice %d fuera de rango (largo %d)", i, len(o))})
		}
		return o[i]
	case string:
		i, ok := idx.(int64)
		if !ok || i < 0 {
			panic(bkError{msg: "índice de texto fuera de rango"})
		}
		n := int64(0)
		for _, r := range o {
			if n == i {
				return string(r)
			}
			n++
		}
		panic(bkError{msg: "índice de texto fuera de rango"})
	case map[string]any:
		k, ok := idx.(string)
		if !ok {
			panic(bkError{msg: "la clave del mapa debe ser texto"})
		}
		v, ok := o[k]
		if !ok {
			panic(bkError{msg: "clave no encontrada: " + strconv.Quote(k)})
		}
		return v
	}
	panic(bkError{msg: "no se puede indexar " + bkTypeName(obj)})
}

func bkMember(obj any, name string) any {
	if m, ok := obj.(map[string]any); ok {
		if v, ok := m[name]; ok {
			return v
		}
		panic(bkError{msg: "campo no encontrado: " + strconv.Quote(name)})
	}
	if name == "largo" || name == "len" || name == "length" {
		return bkLen(obj)
	}
	panic(bkError{msg: bkTypeName(obj) + " no tiene el campo " + strconv.Quote(name)})
}

func bkSetIndex(obj, idx, v any) {
	switch o := obj.(type) {
	case []int64:
		i, ok := idx.(int64)
		if !ok || i < 0 || i >= int64(len(o)) {
			panic(bkError{msg: "índice fuera de rango"})
		}
		o[i] = bkToInt(v)
		return
	case []any:
		i, ok := idx.(int64)
		if !ok || i < 0 || i >= int64(len(o)) {
			panic(bkError{msg: "índice fuera de rango"})
		}
		o[i] = v
		return
	case map[string]any:
		k, ok := idx.(string)
		if !ok {
			panic(bkError{msg: "la clave del mapa debe ser texto"})
		}
		o[k] = v
		return
	}
	panic(bkError{msg: "no se puede asignar dentro de " + bkTypeName(obj)})
}

// bkSetIndexInt64 escribe un entero en una lista sin pasar por any:
// el índice y el valor viajan como int64 y solo se guardan tal cual.
func bkSetIndexInt64(obj any, idx int64, v int64) {
	switch o := obj.(type) {
	case []int64:
		if idx < 0 || idx >= int64(len(o)) {
			panic(bkError{msg: "índice fuera de rango"})
		}
		o[idx] = v
		return
	case []any:
		if idx < 0 || idx >= int64(len(o)) {
			panic(bkError{msg: "índice fuera de rango"})
		}
		o[idx] = v
		return
	}
	panic(bkError{msg: "no se puede asignar dentro de " + bkTypeName(obj)})
}

func bkSetMember(obj any, name string, v any) {
	if m, ok := obj.(map[string]any); ok {
		m[name] = v
		return
	}
	panic(bkError{msg: "no se puede asignar un campo de " + bkTypeName(obj)})
}

func bkIterable(v any) []any {
	switch x := v.(type) {
	case []int64:
		out := make([]any, len(x))
		for i, e := range x {
			out[i] = e
		}
		return out
	case []any:
		return x
	case string:
		var out []any
		for _, r := range x {
			out = append(out, string(r))
		}
		return out
	case map[string]any:
		return bkKeys(x).([]any)
	}
	panic(bkError{msg: "no se puede recorrer " + bkTypeName(v) + " con para/for"})
}

func bkExitCode(v any) int {
	switch x := v.(type) {
	case int64:
		if x < 0 {
			return 1
		}
		if x > 255 {
			return 255
		}
		return int(x)
	case bool:
		if x {
			return 0
		}
		return 1
	case float64:
		return int(x)
	}
	return 0
}

// bkParseArgs acepta los flags de capacidad de siempre (se ignoran: el
// programa transpilado no tiene baterías) y recoge el resto como argumentos.
func bkParseArgs(args []string) ([]any, string) {
	var rest []any
	for i := 0; i < len(args); i++ {
		a := args[i]
		if a == "--" {
			for _, extra := range args[i+1:] {
				rest = append(rest, extra)
			}
			break
		}
		switch {
		case strings.HasPrefix(a, "--permitir-archivos="), strings.HasPrefix(a, "--allow-files="):
		case a == "--permitir-archivos" || a == "--allow-files":
			if i+1 >= len(args) {
				return nil, "falta la ruta base tras --permitir-archivos"
			}
			i++
		case a == "--permitir-red" || a == "--allow-network",
			a == "--permitir-red-local" || a == "--allow-local-network",
			a == "--permitir-ui" || a == "--allow-ui":
		default:
			rest = append(rest, a)
		}
	}
	if rest == nil {
		rest = []any{}
	}
	return rest, ""
}
`
