// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Brakvo core: lexer, parser and tree-walking interpreter written for Brakvo.
// It has no Blood dependency, no network access and never shells out.

import (
	"fmt"
	"io"
	"math"
	"os"
	"reflect"
	"sort"
	"strconv"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"
)

type pos struct{ line, col int }

type brakvoError struct {
	p   pos
	msg string
}

func (e *brakvoError) Error() string {
	if english {
		return fmt.Sprintf("line %d, column %d: %s", e.p.line, e.p.col, e.msg)
	}
	return fmt.Sprintf("línea %d, columna %d: %s", e.p.line, e.p.col, e.msg)
}

func errAt(p pos, es, en string) error {
	return &brakvoError{p, lang(es, en)}
}
func errfAt(p pos, es, en string, args ...any) error {
	return &brakvoError{p, fmt.Sprintf(lang(es, en), args...)}
}

// ---------- Lexer ----------

type token struct {
	kind string // ident, int, float, string, punct, eof
	lit  string
	p    pos
}

var keywords = map[string]string{
	"funcion": "fn", "sea": "let", "si": "if", "sino": "else",
	"retorna": "return", "verdadero": "true", "falso": "false",
	"prueba": "test", "afirma": "assert", "publico": "pub",
	"privado": "priv", "constante": "const", "estructura": "struct",
	"enumeracion": "enum", "mientras": "while", "para": "for",
	"en": "in", "segun": "match", "cuando": "case", "caso": "case",
	"defecto": "default", "romper": "break",
	"continua": "continue", "mutable": "mut", "mueve": "move", "inmutable": "const", "immutable": "const",
	"bucle": "loop", "falla": "fail", "intenta": "try", "captura": "catch",
	"nulo": "nil", "nada": "nil",
	"asincrono": "async", "asíncrono": "async", "esperar": "await", "lanzar": "spawn",
}

type lexer struct {
	src  []rune
	i    int
	line int
	col  int
}

func (l *lexer) cur() rune {
	if l.i >= len(l.src) {
		return 0
	}
	return l.src[l.i]
}
func (l *lexer) peek(n int) rune {
	if l.i+n >= len(l.src) {
		return 0
	}
	return l.src[l.i+n]
}
func (l *lexer) adv() rune {
	c := l.cur()
	l.i++
	if c == '\n' {
		l.line++
		l.col = 1
	} else {
		l.col++
	}
	return c
}

func lex(src string) ([]token, error) {
	if !utf8.ValidString(src) {
		return nil, errAt(pos{1, 1}, "el archivo no está codificado en UTF-8 válido", "the file is not valid UTF-8")
	}
	l := &lexer{src: []rune(src), line: 1, col: 1}
	var toks []token
	for {
		// whitespace and comments
		for {
			c := l.cur()
			if c == ' ' || c == '\t' || c == '\r' || c == '\n' {
				l.adv()
				continue
			}
			if c == '/' && l.peek(1) == '/' {
				for l.cur() != 0 && l.cur() != '\n' {
					l.adv()
				}
				continue
			}
			if c == '/' && l.peek(1) == '*' {
				start := pos{l.line, l.col}
				l.adv()
				l.adv()
				depth := 1
				for depth > 0 {
					if l.cur() == 0 {
						return nil, errAt(start, "falta cerrar el comentario /* */", "unterminated /* */ comment")
					}
					if l.cur() == '/' && l.peek(1) == '*' {
						depth++
						l.adv()
						l.adv()
					} else if l.cur() == '*' && l.peek(1) == '/' {
						depth--
						l.adv()
						l.adv()
					} else {
						l.adv()
					}
				}
				continue
			}
			break
		}
		p := pos{l.line, l.col}
		c := l.cur()
		if c == 0 {
			toks = append(toks, token{"eof", "", p})
			return toks, nil
		}
		switch {
		case c == '_' || unicode.IsLetter(c):
			start := l.i
			for l.cur() == '_' || unicode.IsLetter(l.cur()) || unicode.IsDigit(l.cur()) {
				l.adv()
			}
			word := string(l.src[start:l.i])
			// raw string r#"..."# / r"..."
			if word == "r" && (l.cur() == '"' || l.cur() == '#') {
				hashes := 0
				for l.cur() == '#' {
					hashes++
					l.adv()
				}
				if l.cur() == '"' {
					l.adv()
					var sb strings.Builder
					for {
						if l.cur() == 0 {
							return nil, errAt(p, "falta cerrar la cadena sin escapes", "unterminated raw string")
						}
						if l.cur() == '"' {
							ok := true
							for k := 0; k < hashes; k++ {
								if l.peek(1+k) != '#' {
									ok = false
								}
							}
							if ok {
								l.adv()
								for k := 0; k < hashes; k++ {
									l.adv()
								}
								break
							}
						}
						sb.WriteRune(l.adv())
					}
					toks = append(toks, token{"string", sb.String(), p})
					continue
				}
			}
			if canon, ok := keywords[word]; ok {
				word = canon
			}
			toks = append(toks, token{"ident", word, p})
		case unicode.IsDigit(c):
			start := l.i
			isFloat := false
			for unicode.IsDigit(l.cur()) || l.cur() == '_' {
				l.adv()
			}
			if l.cur() == '.' && unicode.IsDigit(l.peek(1)) {
				isFloat = true
				l.adv()
				for unicode.IsDigit(l.cur()) || l.cur() == '_' {
					l.adv()
				}
			}
			if l.cur() == 'e' || l.cur() == 'E' {
				n := 1
				if l.peek(n) == '+' || l.peek(n) == '-' {
					n++
				}
				if unicode.IsDigit(l.peek(n)) {
					isFloat = true
					for k := 0; k < n; k++ {
						l.adv()
					}
					for unicode.IsDigit(l.cur()) {
						l.adv()
					}
				}
			}
			num := string(l.src[start:l.i])
			// numeric suffix such as u64, i32, f64, usize
			for unicode.IsLetter(l.cur()) || unicode.IsDigit(l.cur()) {
				if l.cur() == 'f' {
					isFloat = true
				}
				l.adv()
			}
			kind := "int"
			if isFloat {
				kind = "float"
			}
			toks = append(toks, token{kind, strings.ReplaceAll(num, "_", ""), p})
		case c == '"' || c == '\'':
			quote := l.adv()
			var sb strings.Builder
			for {
				ch := l.cur()
				if ch == 0 || (quote == '\'' && ch == '\n') {
					return nil, errAt(p, "falta cerrar la cadena de texto", "unterminated string")
				}
				if ch == quote {
					l.adv()
					break
				}
				if ch == '\\' {
					sb.WriteRune(l.adv())
					if l.cur() != 0 {
						sb.WriteRune(l.adv())
					}
					continue
				}
				if quote == '"' && ch == '$' && l.peek(1) == '{' {
					// copy interpolation verbatim, tracking nested braces/strings
					depth := 0
					for l.cur() != 0 {
						cc := l.cur()
						sb.WriteRune(l.adv())
						if cc == '{' {
							depth++
						} else if cc == '}' {
							depth--
							if depth == 0 {
								break
							}
						} else if cc == '"' || cc == '\'' {
							q := cc
							for l.cur() != 0 && l.cur() != q {
								if l.cur() == '\\' {
									sb.WriteRune(l.adv())
								}
								if l.cur() != 0 {
									sb.WriteRune(l.adv())
								}
							}
							if l.cur() == q {
								sb.WriteRune(l.adv())
							}
						}
					}
					if depth != 0 {
						return nil, errAt(p, "falta cerrar la interpolación con }", "interpolation is missing its closing }")
					}
					continue
				}
				sb.WriteRune(l.adv())
			}
			toks = append(toks, token{"string", sb.String(), p})
		default:
			three := string([]rune{c, l.peek(1), l.peek(2)})
			two := string([]rune{c, l.peek(1)})
			matched := ""
			for _, op := range []string{"..=", "->", "..", "?.", "?:", "=>", "==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", "%=", "|>"} {
				if three == op || two == op {
					matched = op
					break
				}
			}
			if matched != "" {
				for range matched {
					l.adv()
				}
				toks = append(toks, token{"punct", matched, p})
				continue
			}
			if strings.ContainsRune("(){}[],:;.?=<>+-*/%!@#", c) {
				l.adv()
				toks = append(toks, token{"punct", string(c), p})
				continue
			}
			return nil, errfAt(p, "carácter no reconocido %q", "unrecognized character %q", string(c))
		}
	}
}

// ---------- AST ----------

type expr interface{ exprPos() pos }
type stmt interface{ stmtPos() pos }

type base struct{ p pos }

func (b base) exprPos() pos { return b.p }
func (b base) stmtPos() pos { return b.p }

type litExpr struct {
	base
	v any
}
type strExpr struct {
	base
	parts []any // string or expr
}
type varExpr struct {
	base
	name string
}
type unaryExpr struct {
	base
	op string
	x  expr
}
type binaryExpr struct {
	base
	op   string
	l, r expr
}
type callExpr struct {
	base
	fn   expr
	args []expr
}
type indexExpr struct {
	base
	x, idx expr
	safe   bool
}
type memberExpr struct {
	base
	x    expr
	name string
	safe bool
}
type tryExpr struct {
	base
	x expr
}
type arrayExpr struct {
	base
	elems []expr
}
type mapExpr struct {
	base
	keys []string
	vals []expr
}
type rangeExpr struct {
	base
	lo, hi    expr
	inclusive bool
}
type fnExpr struct {
	base
	params  []string
	body    []stmt
	isAsync bool
}
type structExpr struct {
	base
	name string
	keys []string
	vals []expr
}

// comprExpr: [x * 2 para x en lista si x > 0] (Etapa 2, comodidad).
type comprExpr struct {
	base
	elem expr
	name string
	iter expr
	cond expr // nil = sin filtro
}

type exprStmt struct {
	base
	x expr
}
type letStmt struct {
	base
	name  string
	value expr
	isCon bool
	typ   string
}
type patField struct{ field, bind string }
type matchCase struct {
	vals      []expr // nil = default (salvo patrón)
	body      []stmt
	p         pos
	hasLet    bool // anotado al parsear: el bloque declara sea/let directo
	pat       bool // desestructuración: cuando Persona{nombre, edad} { ... }
	patName   string
	patFields []patField
}
type matchStmt struct {
	base
	subject expr
	cases   []matchCase
}
type assignStmt struct {
	base
	target expr
	op     string
	value  expr
}
type returnStmt struct {
	base
	value expr
}
type ifStmt struct {
	base
	cond                  expr
	then, els             []stmt
	thenHasLet, elsHasLet bool
}
type whileStmt struct {
	base
	cond         expr
	body         []stmt
	bodyHasLet   bool
	hasBreakCont bool // romper/continua que apuntan a este bucle
	hasBreak     bool
}
type forStmt struct {
	base
	name         string
	iter         expr
	body         []stmt
	bodyHasLet   bool
	bodyHasFn    bool // alguna funcion anonima (captura entorno) en el cuerpo
	hasBreakCont bool
	hasBreak     bool
}
type loopStmt struct {
	base
	body         []stmt
	bodyHasLet   bool
	hasBreakCont bool
	hasBreak     bool
}
type breakStmt struct{ base }
type continueStmt struct{ base }
type assertStmt struct {
	base
	x expr
}
type failStmt struct {
	base
	x expr
}
type tryStmt struct {
	base
	body       []stmt
	errName    string
	catch      []stmt
	bodyHasLet bool
}
type blockStmt struct {
	base
	body   []stmt
	hasLet bool
}

type funcDecl struct {
	name       string
	params     []string
	paramTypes []string
	retType    string
	body       []stmt
	p          pos
	isAsync    bool
}
type structField struct {
	name string
	typ  string
}
type structDecl struct {
	name   string
	fields []structField
	p      pos
}
type structVal struct {
	typeName string
	order    []string
	fields   map[string]any
}
type testDecl struct {
	name string
	body []stmt
	p    pos
}
type program struct {
	funcs   map[string]*funcDecl
	structs map[string]*structDecl
	enums   map[string][]string
	tests   []testDecl
	top     []stmt
}

// ---------- Parser ----------

type parser struct {
	toks        []token
	i           int
	structNames map[string]bool
}

func (p *parser) cur() token { return p.toks[p.i] }
func (p *parser) next() token {
	t := p.toks[p.i]
	if p.i < len(p.toks)-1 {
		p.i++
	}
	return t
}
func (p *parser) at(lit string) bool {
	t := p.cur()
	return (t.kind == "punct" || t.kind == "ident") && t.lit == lit
}
func (p *parser) eat(lit string) bool {
	if p.at(lit) {
		p.next()
		return true
	}
	return false
}
func (p *parser) expect(lit string) token {
	if !p.at(lit) {
		panic(errfAt(p.cur().p, "se esperaba %q y se encontró %q", "expected %q but found %q", lit, displayTok(p.cur())))
	}
	return p.next()
}
func displayTok(t token) string {
	if t.kind == "eof" {
		return lang("fin del archivo", "end of file")
	}
	return t.lit
}
func (p *parser) expectIdent() token {
	t := p.cur()
	if t.kind != "ident" {
		panic(errfAt(t.p, "se esperaba un nombre y se encontró %q", "expected a name but found %q", displayTok(t)))
	}
	return p.next()
}

func parseProgram(src string) (prog *program, err error) {
	toks, lerr := lex(src)
	if lerr != nil {
		return nil, lerr
	}
	p := &parser{toks: toks}
	prog = &program{funcs: map[string]*funcDecl{}, structs: map[string]*structDecl{}, enums: map[string][]string{}}
	p.structNames = map[string]bool{}
	defer func() {
		if r := recover(); r != nil {
			if be, ok := r.(error); ok {
				prog, err = nil, be
			} else {
				panic(r)
			}
		}
	}()
	for p.cur().kind != "eof" {
		p.skipSemis()
		if p.cur().kind == "eof" {
			break
		}
		p.skipAnnotations()
		if p.at("namespace") {
			p.next()
			for !p.at(";") && p.cur().kind != "eof" {
				p.next()
			}
			p.eat(";")
			continue
		}
		p.eat("pub")
		p.eat("priv")
		switch {
		case p.at("fn") || p.at("async"):
			fn := p.parseFunc()
			prog.funcs[fn.name] = fn
		case p.at("test"):
			start := p.next()
			nameTok := p.cur()
			if nameTok.kind != "string" {
				panic(errAt(nameTok.p, "la prueba necesita un nombre entre comillas", "a test needs a quoted name"))
			}
			p.next()
			prog.tests = append(prog.tests, testDecl{unescape(nameTok.lit), p.parseBlock(), start.p})
		case p.at("struct"):
			sd := p.parseStructDecl()
			prog.structs[sd.name] = sd
			p.structNames[sd.name] = true
		case p.at("enum"):
			// enumeracion Color { Rojo, Verde } -> Color.Rojo == "Rojo"
			p.next()
			name := p.cur().lit
			p.next()
			var variants []string
			if p.at("{") {
				p.next()
				for !p.at("}") && p.cur().kind != "eof" {
					if p.cur().kind == "ident" {
						variants = append(variants, p.cur().lit)
					}
					p.next()
				}
				if p.at("}") {
					p.next()
				}
			}
			if name != "" {
				prog.enums[name] = variants
			}
		default:
			prog.top = append(prog.top, p.parseStmt())
		}
	}
	annotateProgram(prog)
	return prog, nil
}

// ---------- Anotaciones para el intérprete rápido ----------
// Se calculan una sola vez al parsear (sin mutación en runtime, seguro si el
// mismo programa corre en paralelo): qué bloques declaran sea/let directo
// (esos necesitan entorno propio; los demás pueden correr en el entorno
// padre sin cambiar semántica) y qué bucles tienen romper/continua propios
// (solo esos necesitan el recover por iteración).

func blockHasLet(body []stmt) bool {
	for _, s := range body {
		switch s.(type) {
		case *letStmt, *useStmt: // usar/use declara el namespace en el bloque
			return true
		}
	}
	return false
}

func stmtOwnExprs(s stmt) []expr {
	switch st := s.(type) {
	case *letStmt:
		if st.value != nil {
			return []expr{st.value}
		}
	case *assignStmt:
		return []expr{st.target, st.value}
	case *returnStmt:
		if st.value != nil {
			return []expr{st.value}
		}
	case *ifStmt:
		return []expr{st.cond}
	case *whileStmt:
		return []expr{st.cond}
	case *forStmt:
		return []expr{st.iter}
	case *matchStmt:
		out := []expr{st.subject}
		for _, c := range st.cases {
			out = append(out, c.vals...)
		}
		return out
	case *assertStmt:
		return []expr{st.x}
	case *failStmt:
		return []expr{st.x}
	case *exprStmt:
		return []expr{st.x}
	}
	return nil
}

func stmtChildBlocks(s stmt) [][]stmt {
	switch st := s.(type) {
	case *ifStmt:
		return [][]stmt{st.then, st.els}
	case *whileStmt:
		return [][]stmt{st.body}
	case *forStmt:
		return [][]stmt{st.body}
	case *loopStmt:
		return [][]stmt{st.body}
	case *blockStmt:
		return [][]stmt{st.body}
	case *tryStmt:
		return [][]stmt{st.body, st.catch}
	case *matchStmt:
		out := make([][]stmt, 0, len(st.cases))
		for _, c := range st.cases {
			out = append(out, c.body)
		}
		return out
	}
	return nil
}

// subExprs enumera las subexpresiones directas (sin entrar en cuerpos fn).
func subExprs(x expr) []expr {
	switch ex := x.(type) {
	case *strExpr:
		var out []expr
		for _, part := range ex.parts {
			if e, ok := part.(expr); ok {
				out = append(out, e)
			}
		}
		return out
	case *unaryExpr:
		return []expr{ex.x}
	case *binaryExpr:
		return []expr{ex.l, ex.r}
	case *callExpr:
		return append([]expr{ex.fn}, ex.args...)
	case *indexExpr:
		return []expr{ex.x, ex.idx}
	case *memberExpr:
		return []expr{ex.x}
	case *tryExpr:
		return []expr{ex.x}
	case *awaitExpr:
		return []expr{ex.x}
	case *spawnExpr:
		if ex.call != nil {
			return []expr{ex.call}
		}
		return nil
	case *arrayExpr:
		return ex.elems
	case *mapExpr:
		return ex.vals
	case *rangeExpr:
		return []expr{ex.lo, ex.hi}
	case *structExpr:
		return ex.vals
	case *comprExpr:
		out := []expr{ex.elem, ex.iter}
		if ex.cond != nil {
			out = append(out, ex.cond)
		}
		return out
	}
	return nil
}

// scanBreakCont busca romper/continua que apunten al bucle dueño de body.
// Los de bucles anidados no cuentan; los dentro de una funcion anonima
// cuentan como propios (conservador: esa clausura podría llamarse dentro
// del bucle y su panic llegaría hasta aquí, como en el intérprete original).
func scanBreakCont(body []stmt) (hasBreakCont, hasBreak bool) {
	var scanBlock func([]stmt, bool)
	var scanExpr func(expr, bool)
	scanExpr = func(x expr, nested bool) {
		if fn, ok := x.(*fnExpr); ok {
			// La clausura puede escaparse y llamarse en cualquier bucle
			// envolvente: su romper/continua cuenta para todos (conservador).
			scanBlock(fn.body, false)
			return
		}
		for _, sub := range subExprs(x) {
			scanExpr(sub, nested)
		}
	}
	scanBlock = func(b []stmt, nested bool) {
		for _, s := range b {
			switch s.(type) {
			case *breakStmt:
				if !nested {
					hasBreakCont, hasBreak = true, true
				}
			case *continueStmt:
				if !nested {
					hasBreakCont = true
				}
			}
			for _, e := range stmtOwnExprs(s) {
				scanExpr(e, nested)
			}
			inner := nested
			switch s.(type) {
			case *whileStmt, *forStmt, *loopStmt:
				inner = true
			}
			for _, child := range stmtChildBlocks(s) {
				scanBlock(child, inner)
			}
		}
	}
	scanBlock(body, false)
	return hasBreakCont, hasBreak
}

func blockHasFn(body []stmt) bool {
	found := false
	var scanExpr func(expr)
	var scanBlock func([]stmt)
	scanExpr = func(x expr) {
		if found {
			return
		}
		if _, ok := x.(*fnExpr); ok {
			found = true
			return
		}
		for _, sub := range subExprs(x) {
			scanExpr(sub)
		}
	}
	scanBlock = func(b []stmt) {
		for _, s := range b {
			if found {
				return
			}
			for _, e := range stmtOwnExprs(s) {
				scanExpr(e)
			}
			for _, child := range stmtChildBlocks(s) {
				scanBlock(child)
			}
		}
	}
	scanBlock(body)
	return found
}

func annotateProgram(prog *program) {
	annotateBlock(prog.top)
	for _, fn := range prog.funcs {
		annotateBlock(fn.body)
	}
	for _, t := range prog.tests {
		annotateBlock(t.body)
	}
}

func annotateBlock(body []stmt) {
	for _, s := range body {
		annotateStmt(s)
	}
}

func annotateStmt(s stmt) {
	switch st := s.(type) {
	case *ifStmt:
		st.thenHasLet = blockHasLet(st.then)
		st.elsHasLet = blockHasLet(st.els)
	case *whileStmt:
		st.bodyHasLet = blockHasLet(st.body)
		st.hasBreakCont, st.hasBreak = scanBreakCont(st.body)
	case *forStmt:
		st.bodyHasLet = blockHasLet(st.body)
		st.bodyHasFn = blockHasFn(st.body)
		st.hasBreakCont, st.hasBreak = scanBreakCont(st.body)
	case *loopStmt:
		st.bodyHasLet = blockHasLet(st.body)
		st.hasBreakCont, st.hasBreak = scanBreakCont(st.body)
	case *blockStmt:
		st.hasLet = blockHasLet(st.body)
	case *tryStmt:
		st.bodyHasLet = blockHasLet(st.body)
	case *matchStmt:
		for i := range st.cases {
			st.cases[i].hasLet = blockHasLet(st.cases[i].body)
		}
	}
	for _, e := range stmtOwnExprs(s) {
		annotateExpr(e)
	}
	for _, child := range stmtChildBlocks(s) {
		annotateBlock(child)
	}
}

func annotateExpr(x expr) {
	if fn, ok := x.(*fnExpr); ok {
		annotateBlock(fn.body)
		return
	}
	if sp, ok := x.(*spawnExpr); ok && sp.body != nil {
		sp.hasLet = blockHasLet(sp.body)
		annotateBlock(sp.body)
		return
	}
	for _, sub := range subExprs(x) {
		annotateExpr(sub)
	}
}

func (p *parser) skipSemis() {
	for p.eat(";") {
	}
}
func (p *parser) skipAnnotations() {
	for p.at("@") {
		p.next()
		p.expectIdent()
		if p.at("(") {
			p.skipBalanced("(", ")")
		}
	}
}
func (p *parser) skipBalanced(open, close string) {
	p.expect(open)
	depth := 1
	for depth > 0 {
		t := p.next()
		if t.kind == "eof" {
			panic(errAt(t.p, "falta cerrar "+close, "missing closing "+close))
		}
		if t.lit == open {
			depth++
		} else if t.lit == close {
			depth--
		}
	}
}

// skipType consumes a type annotation up to (not including) a stop token at depth 0.
func (p *parser) skipType(stops ...string) {
	depth := 0
	for p.cur().kind != "eof" {
		lit := p.cur().lit
		if depth == 0 {
			for _, s := range stops {
				if lit == s {
					return
				}
			}
			if lit == "needs" || lit == "fails" {
				return
			}
		}
		switch lit {
		case "<", "[", "(", "{":
			depth++
		case ">", "]", ")", "}":
			if depth == 0 {
				return
			}
			depth--
		}
		p.next()
	}
}

// parseTypeName consumes one type annotation and returns its canonical name.
func (p *parser) parseTypeName() string {
	if p.eat("[") {
		p.expect("]")
		_ = p.parseTypeName()
		if p.eat("?") {
			return "lista?"
		}
		if p.eat("!") {
			return "lista!"
		}
		return "lista"
	}
	t := p.cur()
	if t.kind != "ident" {
		p.skipType(",", ")", "=", ";", "}", "{")
		return ""
	}
	name := p.next().lit
	for p.at(".") {
		p.next()
		name = p.expectIdent().lit
	}
	if p.at("<") {
		p.skipBalanced("<", ">")
	}
	typ := normalizeType(name)
	if p.eat("?") {
		return typ + "?"
	}
	if p.eat("!") {
		return typ + "!"
	}
	return typ
}

func (p *parser) parseStructDecl() *structDecl {
	start := p.expect("struct")
	name := p.expectIdent().lit
	p.expect("{")
	sd := &structDecl{name: name, p: start.p}
	for !p.at("}") {
		if p.cur().kind == "eof" {
			panic(errAt(start.p, "falta cerrar la estructura con }", "missing closing } for struct"))
		}
		p.skipSemis()
		if p.at("}") {
			break
		}
		p.eat("pub")
		p.eat("priv")
		fname := p.expectIdent().lit
		typ := ""
		if p.eat(":") {
			typ = p.parseTypeName()
		}
		sd.fields = append(sd.fields, structField{fname, typ})
		p.eat(",")
		p.skipSemis()
	}
	p.expect("}")
	return sd
}

func (p *parser) parseFunc() *funcDecl {
	isAsync := p.eat("async")
	start := p.expect("fn")
	name := p.expectIdent().lit
	params, paramTypes := p.parseParams()
	retType := ""
	if p.eat("->") {
		retType = p.parseTypeName()
	}
	// optional capability clauses: needs { ... } fails { ... }
	for p.at("needs") || p.at("fails") {
		p.next()
		if p.at("{") {
			p.skipBalanced("{", "}")
		}
	}
	body := p.parseBlock()
	return &funcDecl{name: name, params: params, paramTypes: paramTypes, retType: retType, body: body, p: start.p, isAsync: isAsync}
}

func (p *parser) parseParams() ([]string, []string) {
	p.expect("(")
	var params, types []string
	for !p.at(")") {
		p.eat("mut")
		p.eat("move")
		name := p.expectIdent().lit
		params = append(params, name)
		typ := ""
		if p.eat(":") {
			typ = p.parseTypeName()
		}
		types = append(types, typ)
		if !p.eat(",") {
			break
		}
	}
	p.expect(")")
	return params, types
}

func (p *parser) parseBlock() []stmt {
	p.expect("{")
	var body []stmt
	for !p.at("}") {
		if p.cur().kind == "eof" {
			panic(errAt(p.cur().p, "falta cerrar el bloque con }", "missing closing } for block"))
		}
		p.skipSemis()
		if p.at("}") {
			break
		}
		body = append(body, p.parseStmt())
		p.skipSemis()
	}
	p.expect("}")
	return body
}

func (p *parser) parseStmt() stmt {
	t := p.cur()
	switch {
	case p.at("mut"):
		p.next()
		name := p.expectIdent().lit
		typ := ""
		if p.eat(":") {
			typ = p.parseTypeName()
		}
		var v expr
		if p.eat("=") {
			v = p.parseExpr()
		}
		return &letStmt{base{t.p}, name, v, false, typ}
	case p.at("let") || p.at("const"):
		isCon := p.at("const")
		p.next()
		p.eat("mut")
		name := p.expectIdent().lit
		typ := ""
		if p.eat(":") {
			typ = p.parseTypeName()
		}
		var v expr
		if p.eat("=") {
			v = p.parseExpr()
		}
		return &letStmt{base{t.p}, name, v, isCon, typ}
	case p.at("return"):
		p.next()
		if p.at("}") || p.at(";") || p.cur().kind == "eof" {
			return &returnStmt{base{t.p}, nil}
		}
		return &returnStmt{base{t.p}, p.parseExpr()}
	case p.at("if"):
		p.next()
		cond := p.parseExpr()
		then := p.parseBlock()
		var els []stmt
		if p.eat("else") {
			if p.at("if") {
				els = []stmt{p.parseStmt()}
			} else {
				els = p.parseBlock()
			}
		}
		return &ifStmt{base: base{t.p}, cond: cond, then: then, els: els}
	case p.at("while"):
		p.next()
		cond := p.parseExpr()
		return &whileStmt{base: base{t.p}, cond: cond, body: p.parseBlock()}
	case p.at("loop"):
		p.next()
		return &loopStmt{base: base{t.p}, body: p.parseBlock()}
	case p.at("for"):
		p.next()
		name := p.expectIdent().lit
		p.expect("in")
		iter := p.parseExpr()
		return &forStmt{base: base{t.p}, name: name, iter: iter, body: p.parseBlock()}
	case p.at("break"):
		p.next()
		return &breakStmt{base{t.p}}
	case p.at("continue"):
		p.next()
		return &continueStmt{base{t.p}}
	case p.at("assert"):
		p.next()
		return &assertStmt{base{t.p}, p.parseExpr()}
	case p.at("fail"):
		p.next()
		return &failStmt{base{t.p}, p.parseExpr()}
	case p.at("try"):
		p.next()
		body := p.parseBlock()
		errName := "error"
		if p.eat("catch") {
			if p.cur().kind == "ident" && !p.at("{") {
				errName = p.next().lit
			}
			return &tryStmt{base: base{t.p}, body: body, errName: errName, catch: p.parseBlock()}
		}
		return &tryStmt{base: base{t.p}, body: body, errName: errName}
	case p.at("{"):
		return &blockStmt{base: base{t.p}, body: p.parseBlock()}
	case p.at("match"):
		p.next()
		subject := p.parseExpr()
		p.expect("{")
		ms := &matchStmt{base: base{t.p}, subject: subject}
		for !p.at("}") {
			p.skipSemis()
			if p.at("}") {
				break
			}
			ct := p.cur()
			mc := matchCase{p: ct.p}
			switch {
			case p.at("case") || p.at("cuando") || p.at("caso"):
				p.next()
				if name, fields, ok := p.tryParsePattern(); ok {
					mc.pat, mc.patName, mc.patFields = true, name, fields
				} else {
					mc.vals = append(mc.vals, p.parseExpr())
					for p.eat(",") {
						mc.vals = append(mc.vals, p.parseExpr())
					}
				}
			case p.at("default") || p.at("defecto") || p.at("otro") || p.at("else"):
				p.next()
			default:
				panic(errfAt(ct.p, "en segun/match se esperaba cuando/case o sino/default y se encontró %q", "in match expected case or default but found %q", displayTok(ct)))
			}
			p.eat("=>")
			p.eat(":")
			mc.body = p.parseBlock()
			ms.cases = append(ms.cases, mc)
			p.skipSemis()
		}
		p.expect("}")
		return ms
	case p.at("struct"):
		panic(errAt(t.p, "declara la estructura fuera de funciones, al principio del archivo", "declare structs at top level, outside functions"))
	case isUseStmtStart(p):
		st, _ := p.tryParseUseStmt()
		return st
	case p.at("provide"):
		panic(errAt(t.p, "provide es de la etapa anterior; usa las baterías con capacidades: archivos/http/bd/ui con su flag --permitir-*", "provide is from the previous stage; use capability batteries: archivos/http/bd/ui with their --permitir-* flag"))
	}
	x := p.parseExpr()
	for _, op := range []string{"=", "+=", "-=", "*=", "/=", "%="} {
		if p.at(op) {
			p.next()
			return &assignStmt{base{t.p}, x, op, p.parseExpr()}
		}
	}
	return &exprStmt{base{t.p}, x}
}

// tryParsePattern reconoce desestructuración en segun/match:
// cuando Persona{nombre, edad} { ... } / cuando Persona{nombre: n} { ... }
// cuando {nombre, edad} { ... } (mapa). Solo consume si calza entero;
// si no, no toca el parser y el caso se parsea como valor de siempre.
func (p *parser) tryParsePattern() (string, []patField, bool) {
	i := p.i
	name := ""
	if p.toks[i].kind == "ident" && i+1 < len(p.toks) && p.toks[i+1].lit == "{" {
		name = p.toks[i].lit
		i += 2
	} else if p.toks[i].lit == "{" {
		i++
	} else {
		return "", nil, false
	}
	var fields []patField
	renamed := false
	for {
		if i >= len(p.toks) || p.toks[i].kind != "ident" {
			return "", nil, false
		}
		f := patField{p.toks[i].lit, p.toks[i].lit}
		i++
		if i+1 < len(p.toks) && p.toks[i].lit == ":" && p.toks[i+1].kind == "ident" {
			f.bind = p.toks[i+1].lit
			renamed = true
			i += 2
		}
		fields = append(fields, f)
		if i < len(p.toks) && p.toks[i].lit == "," {
			i++
			if i < len(p.toks) && p.toks[i].lit == "}" {
				break
			}
			continue
		}
		break
	}
	if len(fields) == 0 || i >= len(p.toks) || p.toks[i].lit != "}" {
		return "", nil, false
	}
	i++
	// Tras el patrón viene el cuerpo { } (o => / :). Un literal de
	// estructura con renombre Persona{nombre: otraVar} seguido de cuerpo
	// solo es patrón si Persona es estructura declarada; la forma corta
	// {nombre, edad} nunca fue literal válido, siempre es patrón.
	if renamed && name != "" && !p.structNames[name] {
		return "", nil, false
	}
	if i < len(p.toks) && !(p.toks[i].lit == "{" || p.toks[i].lit == "=>" || p.toks[i].lit == ":") {
		return "", nil, false
	}
	p.i = i
	return name, fields, true
}

func (p *parser) parseExpr() expr { return p.parsePipe() }

// parsePipe: encadenar estilo Elixir (Etapa 2). lista |> filtrar(f) es
// filtrar(lista, f); lista |> suma es suma(lista). Se desazucara al
// parsear: intérprete, tipos y transpilador ven una llamada normal.
func (p *parser) parsePipe() expr {
	l := p.parseElvis()
	for p.at("|>") {
		t := p.next()
		r := p.parsePostfix()
		switch call := r.(type) {
		case *callExpr:
			call.args = append([]expr{l}, call.args...)
			l = call
		case *varExpr, *memberExpr:
			l = &callExpr{base{t.p}, r, []expr{l}}
		default:
			panic(errAt(t.p, "después de |> va una función, ej. lista |> filtrar(esPar) |> suma", "after |> comes a function, e.g. list |> filter(isEven) |> sum"))
		}
	}
	return l
}
func (p *parser) parseElvis() expr {
	l := p.parseOr()
	if p.at("?:") {
		t := p.next()
		return &binaryExpr{base{t.p}, "?:", l, p.parseElvis()}
	}
	return l
}

// makeBinary pliega constantes literales en tiempo de parseo (2+3 -> 5).
// Solo pliega operaciones válidas sin error: 1/0, "a"-"b" o 1<"a" quedan
// como binaryExpr para que el chequeo de tipos y el runtime den el mismo
// error de siempre. Sin efectos secundarios que perder: ambos lados son
// literales.
func makeBinary(p pos, op string, l, r expr) expr {
	ll, lok := l.(*litExpr)
	rl, rok := r.(*litExpr)
	if lok && rok {
		if v, ok := foldBinary(op, ll.v, rl.v); ok {
			return &litExpr{base{p}, v}
		}
	}
	return &binaryExpr{base{p}, op, l, r}
}

func foldBinary(op string, l, r any) (any, bool) {
	switch op {
	case "&&":
		return truthy(l) && truthy(r), true
	case "||":
		return truthy(l) || truthy(r), true
	case "==":
		return valuesEqual(l, r), true
	case "!=":
		return !valuesEqual(l, r), true
	case "+":
		if ls, ok := l.(string); ok {
			return ls + formatValue(r), true
		}
		if rs, ok := r.(string); ok {
			return formatValue(l) + rs, true
		}
	}
	lf, lok := toFloat(l)
	rf, rok := toFloat(r)
	if lok && rok {
		li, lInt := l.(int64)
		ri, rInt := r.(int64)
		bothInt := lInt && rInt
		switch op {
		case "+":
			if bothInt {
				if (ri > 0 && li > 9223372036854775807-ri) || (ri < 0 && li < -9223372036854775808-ri) {
					return nil, false // desbordamiento: error en runtime
				}
				return li + ri, true
			}
			return lf + rf, true
		case "-":
			if bothInt {
				if (ri < 0 && li > 9223372036854775807+ri) || (ri > 0 && li < -9223372036854775808+ri) {
					return nil, false
				}
				return li - ri, true
			}
			return lf - rf, true
		case "*":
			if bothInt {
				if li != 0 && ri != 0 && (li*ri)/ri != li {
					return nil, false
				}
				return li * ri, true
			}
			return lf * rf, true
		case "/":
			if rf == 0 {
				return nil, false // error en runtime, como siempre
			}
			if bothInt {
				if li%ri != 0 {
					return float64(li) / float64(ri), true
				}
				return li / ri, true
			}
			return lf / rf, true
		case "%":
			if bothInt {
				if ri == 0 {
					return nil, false
				}
				return li % ri, true
			}
			return math.Mod(lf, rf), true
		case "<":
			return lf < rf, true
		case ">":
			return lf > rf, true
		case "<=":
			return lf <= rf, true
		case ">=":
			return lf >= rf, true
		}
		return nil, false
	}
	if ls, ok := l.(string); ok {
		if rs, ok := r.(string); ok {
			switch op {
			case "<":
				return ls < rs, true
			case ">":
				return ls > rs, true
			case "<=":
				return ls <= rs, true
			case ">=":
				return ls >= rs, true
			}
		}
	}
	return nil, false
}

func makeUnary(p pos, op string, x expr) expr {
	if lit, ok := x.(*litExpr); ok {
		switch op {
		case "!":
			return &litExpr{base{p}, !truthy(lit.v)}
		case "+":
			return lit
		case "-":
			switch n := lit.v.(type) {
			case int64:
				return &litExpr{base{p}, -n}
			case float64:
				return &litExpr{base{p}, -n}
			}
		}
	}
	return &unaryExpr{base{p}, op, x}
}

func (p *parser) parseOr() expr {
	l := p.parseAnd()
	for p.at("||") {
		t := p.next()
		l = makeBinary(t.p, "||", l, p.parseAnd())
	}
	return l
}
func (p *parser) parseAnd() expr {
	l := p.parseEquality()
	for p.at("&&") {
		t := p.next()
		l = makeBinary(t.p, "&&", l, p.parseEquality())
	}
	return l
}
func (p *parser) parseEquality() expr {
	l := p.parseComparison()
	for p.at("==") || p.at("!=") {
		t := p.next()
		l = makeBinary(t.p, t.lit, l, p.parseComparison())
	}
	return l
}
func (p *parser) parseComparison() expr {
	l := p.parseRange()
	for p.at("<") || p.at(">") || p.at("<=") || p.at(">=") || p.at("in") {
		// do not eat a generic argument list: name<Type>(...)
		// "en"/"in" (Etapa 2): "clave" en mapa, 7 en lista, "un" en "Juncos".
		t := p.next()
		l = makeBinary(t.p, t.lit, l, p.parseRange())
	}
	return l
}
func (p *parser) parseRange() expr {
	l := p.parseAdditive()
	if p.at("..") || p.at("..=") {
		t := p.next()
		return &rangeExpr{base{t.p}, l, p.parseAdditive(), t.lit == "..="}
	}
	return l
}
func (p *parser) parseAdditive() expr {
	l := p.parseMultiplicative()
	for p.at("+") || p.at("-") {
		t := p.next()
		l = makeBinary(t.p, t.lit, l, p.parseMultiplicative())
	}
	return l
}
func (p *parser) parseMultiplicative() expr {
	l := p.parseUnary()
	for p.at("*") || p.at("/") || p.at("%") {
		t := p.next()
		l = makeBinary(t.p, t.lit, l, p.parseUnary())
	}
	return l
}
func (p *parser) parseUnary() expr {
	if p.at("await") {
		t := p.next()
		return &awaitExpr{base{t.p}, p.parseUnary()}
	}
	if p.at("spawn") {
		t := p.next()
		if p.at("{") {
			return &spawnExpr{base: base{t.p}, body: p.parseBlock()}
		}
		return &spawnExpr{base: base{t.p}, call: p.parsePostfix()}
	}
	if p.at("-") || p.at("!") || p.at("+") {
		t := p.next()
		return makeUnary(t.p, t.lit, p.parseUnary())
	}
	p.eat("mut")
	p.eat("move")
	return p.parsePostfix()
}

func (p *parser) parsePostfix() expr {
	x := p.parsePrimary()
	for {
		t := p.cur()
		switch {
		case p.at("("):
			p.next()
			var args []expr
			for !p.at(")") {
				args = append(args, p.parseExpr())
				if !p.eat(",") {
					break
				}
			}
			p.expect(")")
			x = &callExpr{base{t.p}, x, args}
		case p.at("["):
			p.next()
			idx := p.parseExpr()
			p.expect("]")
			x = &indexExpr{base: base{t.p}, x: x, idx: idx}
		case p.at("?."):
			p.next()
			if p.at("[") {
				p.next()
				idx := p.parseExpr()
				p.expect("]")
				x = &indexExpr{base: base{t.p}, x: x, idx: idx, safe: true}
			} else {
				name := p.expectIdent().lit
				x = &memberExpr{base: base{t.p}, x: x, name: name, safe: true}
			}
		case p.at("."):
			p.next()
			name := p.expectIdent().lit
			x = &memberExpr{base: base{t.p}, x: x, name: name}
		case p.at("?"):
			p.next()
			x = &tryExpr{base{t.p}, x}
		case p.at("<") && p.genericCallAhead():
			// skip <Type, ...> before a call; types are not checked by the core
			depth := 0
			for {
				tk := p.next()
				if tk.lit == "<" {
					depth++
				} else if tk.lit == ">" {
					depth--
					if depth == 0 {
						break
					}
				}
			}
		default:
			return x
		}
	}
}

func (p *parser) genericCallAhead() bool {
	depth := 0
	for i := p.i; i < len(p.toks); i++ {
		lit := p.toks[i].lit
		if lit == "<" {
			depth++
		} else if lit == ">" {
			depth--
			if depth == 0 {
				return i+1 < len(p.toks) && p.toks[i+1].lit == "("
			}
		} else if depth == 1 && !(p.toks[i].kind == "ident" || lit == "." || lit == "," || lit == "[") {
			return false
		}
	}
	return false
}

func (p *parser) parsePrimary() expr {
	t := p.cur()
	switch t.kind {
	case "int":
		p.next()
		n, err := strconv.ParseInt(t.lit, 10, 64)
		if err != nil {
			panic(errfAt(t.p, "número entero fuera de rango: %s", "integer out of range: %s", t.lit))
		}
		return &litExpr{base{t.p}, n}
	case "float":
		p.next()
		f, err := strconv.ParseFloat(t.lit, 64)
		if err != nil {
			panic(errfAt(t.p, "número decimal inválido: %s", "invalid decimal number: %s", t.lit))
		}
		return &litExpr{base{t.p}, f}
	case "string":
		p.next()
		return parseStringParts(t)
	}
	switch {
	case p.at("true"):
		p.next()
		return &litExpr{base{t.p}, true}
	case p.at("false"):
		p.next()
		return &litExpr{base{t.p}, false}
	case p.at("nil") || p.at("null") || p.at("None"):
		p.next()
		return &litExpr{base{t.p}, nil}
	case p.at("("):
		p.next()
		x := p.parseExpr()
		p.expect(")")
		return x
	case p.at("["):
		p.next()
		if p.at("]") {
			p.next()
			return &arrayExpr{base{t.p}, nil}
		}
		first := p.parseExpr()
		if p.at("for") {
			// Comprensión (Etapa 2): [x * 2 para x en lista si x > 0]
			p.next()
			name := p.expectIdent().lit
			p.expect("in")
			iter := p.parsePipe()
			var cond expr
			if p.eat("if") {
				cond = p.parseExpr()
			}
			p.expect("]")
			return &comprExpr{base{t.p}, first, name, iter, cond}
		}
		elems := []expr{first}
		for p.eat(",") {
			if p.at("]") {
				break
			}
			elems = append(elems, p.parseExpr())
		}
		p.expect("]")
		return &arrayExpr{base{t.p}, elems}
	case p.at("{"):
		p.next()
		m := &mapExpr{base: base{t.p}}
		for !p.at("}") {
			kt := p.cur()
			var key string
			if kt.kind == "string" {
				key = unescape(kt.lit)
				p.next()
			} else {
				key = p.expectIdent().lit
			}
			p.expect(":")
			m.keys = append(m.keys, key)
			m.vals = append(m.vals, p.parseExpr())
			if !p.eat(",") {
				break
			}
		}
		p.expect("}")
		return m
	case p.at("."):
		// variant literal such as .None / .Some
		p.next()
		name := p.expectIdent().lit
		if name == "None" {
			return &litExpr{base{t.p}, nil}
		}
		return &litExpr{base{t.p}, "." + name}
	case p.at("fn") || p.at("async"):
		isAsync := p.eat("async")
		p.expect("fn")
		params, _ := p.parseParams()
		if p.eat("->") {
			p.skipType("{")
		}
		return &fnExpr{base: base{t.p}, params: params, body: p.parseBlock(), isAsync: isAsync}
	case t.kind == "ident":
		p.next()
		if p.structNames[t.lit] && p.at("{") {
			p.next()
			se := &structExpr{base: base{t.p}, name: t.lit}
			for !p.at("}") {
				kt := p.cur()
				var key string
				if kt.kind == "string" {
					key = unescape(kt.lit)
					p.next()
				} else {
					key = p.expectIdent().lit
				}
				if !p.eat(":") {
					p.expect("=")
				}
				se.keys = append(se.keys, key)
				se.vals = append(se.vals, p.parseExpr())
				if !p.eat(",") {
					break
				}
			}
			p.expect("}")
			return se
		}
		return &varExpr{base{t.p}, t.lit}
	}
	panic(errfAt(t.p, "se esperaba un valor y se encontró %q", "expected a value but found %q", displayTok(t)))
}

func unescape(s string) string {
	var sb strings.Builder
	for i := 0; i < len(s); i++ {
		if s[i] == '\\' && i+1 < len(s) {
			i++
			switch s[i] {
			case 'n':
				sb.WriteByte('\n')
			case 't':
				sb.WriteByte('\t')
			case 'r':
				sb.WriteByte('\r')
			case '0':
				sb.WriteByte(0)
			default:
				sb.WriteByte(s[i])
			}
			continue
		}
		sb.WriteByte(s[i])
	}
	return sb.String()
}

func parseStringParts(t token) expr {
	raw := t.lit
	if !strings.Contains(raw, "${") && !strings.Contains(raw, "$$") {
		return &litExpr{base{t.p}, unescape(raw)}
	}
	se := &strExpr{base: base{t.p}}
	rest := raw
	for len(rest) > 0 {
		iDollar := strings.Index(rest, "$$")
		iHole := strings.Index(rest, "${")
		if iHole < 0 && iDollar < 0 {
			se.parts = append(se.parts, unescape(rest))
			break
		}
		if iDollar >= 0 && (iHole < 0 || iDollar < iHole) {
			// "$${a}": primer $ literal y luego interpolación ${a}
			if iHole == iDollar+1 {
				se.parts = append(se.parts, unescape(rest[:iDollar])+"$")
				rest = rest[iDollar+1:]
				continue
			}
			se.parts = append(se.parts, unescape(rest[:iDollar])+"$")
			rest = rest[iDollar+2:]
			continue
		}
		if iHole > 0 {
			se.parts = append(se.parts, unescape(rest[:iHole]))
		}
		// find matching }
		depth := 0
		end := -1
		for i := iHole + 1; i < len(rest); i++ {
			switch rest[i] {
			case '{':
				depth++
			case '}':
				depth--
				if depth == 0 {
					end = i
				}
			case '"', '\'':
				q := rest[i]
				for i++; i < len(rest) && rest[i] != q; i++ {
					if rest[i] == '\\' {
						i++
					}
				}
			}
			if end >= 0 {
				break
			}
		}
		if end < 0 {
			panic(errAt(t.p, "falta cerrar la interpolación con }", "interpolation is missing its closing }"))
		}
		inner := rest[iHole+2 : end]
		toks, err := lex(inner)
		if err != nil {
			panic(err)
		}
		sub := &parser{toks: toks}
		se.parts = append(se.parts, sub.parseExpr())
		if sub.cur().kind != "eof" {
			panic(errAt(t.p, "interpolación inválida", "invalid interpolation"))
		}
		rest = rest[end+1:]
	}
	return se
}

// ---------- Interpreter ----------

// env: los ámbitos locales típicos tienen 1-4 nombres; guardarlos en un
// slice con búsqueda lineal evita asignar dos mapas por llamada/iteración
// (era el costo dominante del intérprete). Al pasar de 8 nombres se promueve
// a mapa. El ámbito global usa mapa desde el inicio (builtins + baterías).
// Semántica idéntica: sea/let redefine en el mismo ámbito, la asignación
// busca hacia afuera y las constantes no se pueden cambiar.
type envEntry struct {
	name  string
	v     any
	isCon bool
}

type env struct {
	vars    map[string]any // no nil solo en modo mapa (global o promovido)
	consts  map[string]bool
	entries []envEntry // modo slice (ámbitos pequeños)
	parent  *env
	dir     string // carpeta del archivo dueño (módulos locales relativos)
	// shared/mu (etapa 3): solo los entornos que una tarea lanzada puede
	// tocar a la vez que el hilo principal se protegen con mutex. Sin
	// concurrencia shared es false y no se paga candado alguno.
	shared bool
	mu     *sync.RWMutex // solo se crea al compartir (marcarCompartido)
}

func newEnv(parent *env) *env {
	e := &env{parent: parent}
	if parent != nil {
		e.dir = parent.dir
	}
	return e
}

func (e *env) lookupLocal(name string) (any, bool) {
	if e.shared {
		e.mu.RLock()
		v, ok := e.lookupLocked(name)
		e.mu.RUnlock()
		return v, ok
	}
	return e.lookupLocked(name)
}

func (e *env) lookupLocked(name string) (any, bool) {
	if e.vars != nil {
		v, ok := e.vars[name]
		return v, ok
	}
	for i := range e.entries {
		if e.entries[i].name == name {
			return e.entries[i].v, true
		}
	}
	return nil, false
}

// define declara o redefine name en este ámbito (sea/let, parámetros,
// variable de para/for, error de captura).
func (e *env) define(name string, v any, isCon bool) {
	if e.shared {
		e.mu.Lock()
		e.defineLocked(name, v, isCon)
		e.mu.Unlock()
		return
	}
	e.defineLocked(name, v, isCon)
}

func (e *env) defineLocked(name string, v any, isCon bool) {
	if e.vars != nil {
		e.vars[name] = v
		if isCon {
			if e.consts == nil {
				e.consts = map[string]bool{}
			}
			e.consts[name] = true
		}
		return
	}
	for i := range e.entries {
		if e.entries[i].name == name {
			e.entries[i].v = v
			if isCon {
				e.entries[i].isCon = true
			}
			return
		}
	}
	if len(e.entries) >= 8 {
		e.vars = make(map[string]any, len(e.entries)+8)
		for _, en := range e.entries {
			e.vars[en.name] = en.v
			if en.isCon {
				if e.consts == nil {
					e.consts = map[string]bool{}
				}
				e.consts[en.name] = true
			}
		}
		e.entries = nil
		e.defineLocked(name, v, isCon)
		return
	}
	e.entries = append(e.entries, envEntry{name, v, isCon})
}

func (e *env) get(name string) (any, bool) {
	for cur := e; cur != nil; cur = cur.parent {
		if cur.shared {
			cur.mu.RLock()
			v, ok := cur.lookupLocked(name)
			cur.mu.RUnlock()
			if ok {
				return v, true
			}
			continue
		}
		if cur.vars != nil {
			if v, ok := cur.vars[name]; ok {
				return v, true
			}
			continue
		}
		for i := range cur.entries {
			if cur.entries[i].name == name {
				return cur.entries[i].v, true
			}
		}
	}
	return nil, false
}
func (e *env) set(name string, v any, p pos) error {
	for cur := e; cur != nil; cur = cur.parent {
		if cur.shared {
			cur.mu.Lock()
			err, hecho := cur.setLocal(name, v, p)
			cur.mu.Unlock()
			if hecho {
				return err
			}
			continue
		}
		if err, hecho := cur.setLocal(name, v, p); hecho {
			return err
		}
	}
	return errfAt(p, "nombre no declarado: %q (decláralo con sea/let)", "undeclared name: %q (declare it with let/sea)", name)
}

// setFound asigna en una sola subida por la cadena de entornos y dice si el
// nombre existía (antes assign hacía get + set: dos subidas por asignación,
// el costo dominante junto al bucle). Mismos errores que set: constante
// protegida si existe; si no existe, hecho=false y el llamador decide el
// mensaje (pista de módulo o no declarado).
func (e *env) setFound(name string, v any, p pos) (error, bool) {
	for cur := e; cur != nil; cur = cur.parent {
		if cur.shared {
			cur.mu.Lock()
			err, hecho := cur.setLocal(name, v, p)
			cur.mu.Unlock()
			if hecho {
				return err, true
			}
			continue
		}
		if err, hecho := cur.setLocal(name, v, p); hecho {
			return err, true
		}
	}
	return nil, false
}

// setLocal intenta asignar en este entorno; hecho=false si el nombre no
// vive aquí y hay que seguir subiendo.
func (e *env) setLocal(name string, v any, p pos) (error, bool) {
	{
		cur := e
		if cur.vars != nil {
			if _, ok := cur.vars[name]; ok {
				if cur.consts[name] {
					return errfAt(p, "no se puede cambiar la constante %q", "cannot change constant %q", name), true
				}
				cur.vars[name] = v
				return nil, true
			}
			return nil, false
		}
		for i := range cur.entries {
			if cur.entries[i].name == name {
				if cur.entries[i].isCon {
					return errfAt(p, "no se puede cambiar la constante %q", "cannot change constant %q", name), true
				}
				cur.entries[i].v = v
				return nil, true
			}
		}
	}
	return nil, false
}

func (e *env) allNames() []string {
	var out []string
	for cur := e; cur != nil; cur = cur.parent {
		if cur.vars != nil {
			for k := range cur.vars {
				out = append(out, k)
			}
		}
		for _, en := range cur.entries {
			out = append(out, en.name)
		}
	}
	return out
}
func suggestSuffix(name string, candidates []string) string {
	best, bestD := "", 3
	for _, c := range candidates {
		if c == name {
			continue
		}
		d := editDistance(strings.ToLower(name), strings.ToLower(c))
		if d < bestD {
			best, bestD = c, d
		}
	}
	if best == "" {
		return ""
	}
	return lang("; ¿quisiste decir ", "; did you mean ") + best + "?"
}
func editDistance(a, b string) int {
	ra, rb := []rune(a), []rune(b)
	prev := make([]int, len(rb)+1)
	for j := range prev {
		prev[j] = j
	}
	for i := 1; i <= len(ra); i++ {
		cur := make([]int, len(rb)+1)
		cur[0] = i
		for j := 1; j <= len(rb); j++ {
			cost := 1
			if ra[i-1] == rb[j-1] {
				cost = 0
			}
			cur[j] = min3(cur[j-1]+1, prev[j]+1, prev[j-1]+cost)
		}
		prev = cur
	}
	return prev[len(rb)]
}
func min3(a, b, c int) int {
	if a < b {
		if a < c {
			return a
		}
		return c
	}
	if b < c {
		return b
	}
	return c
}

type closure struct {
	params  []string
	body    []stmt
	env     *env
	name    string
	retType string
	isAsync bool   // etapa 3: llamarla devuelve una tarea
	modulo  string // "modulo.funcion" si es función de librería (mensajes claros)
}
type resultVal struct {
	v   any
	err error
}
type builtin func(in *interp, args []any, p pos) (any, error)

type interp struct {
	out      io.Writer
	errOut   io.Writer
	prog     *program
	global   *env
	steps    int
	maxSteps int
	// proximoLento: valor de steps en que toca la ruta lenta de step
	// (límite propio o lote compartido, lo que llegue primero). Se
	// recalcula en stepLento y al activar compartido/clonar tarea.
	proximoLento int
	depth        int
	caps         capabilities
	// tresd: estado del módulo 3D del binario (cámara, luces, calidad).
	tresd *tresdEstado
	// dibujos: lo que llevan pintado lienzo y tresd en esta corrida; es lo
	// que devuelve lienzo.cuantos(), igual que en el motor web.
	dibujos int
	db           *brakvoDB
	// returning/retVal: retorna sin panic. Antes cada llamada pagaba un
	// panic+recover al retornar; ahora returnStmt marca la bandera,
	// execBlock/loops la propagan parando, y call() la consume. Solo
	// call() la limpia; un retorna a nivel superior es error claro.
	// romper/continua siguen siendo panic (pueden cruzar funciones y el
	// unwind inmediato es su semántica actual).
	returning bool
	retVal    any
	// Módulos (modulos.go): carpeta del programa, bundle compilado,
	// instancias ya importadas y pila para detectar ciclos locales.
	baseDir     string
	bundle      map[string]string
	modCache    map[string]*moduleNS
	importStack []string
	importNames []string
	// argFree: buffers de argumentos reciclados entre llamadas. Ningún
	// builtin retiene el slice args tras retornar (verificado en
	// batteries.go: extraen valores, no guardan el slice), y las
	// clausuras copian los parámetros a su entorno.
	argFree [][]any
	shared  *estadoCompartido // etapa 3: tareas/canales (nil sin concurrencia)
	// sonido: comandos de sonido de juego acumulados en la corrida
	// (sonido_juego.go). El host los toca con docs/brakvo-sonido.js.
	sonido *estadoSonido
}

type breakSignal struct{}
type continueSignal struct{}

func (in *interp) getArgs(n int) []any {
	for i := len(in.argFree) - 1; i >= 0; i-- {
		if cap(in.argFree[i]) >= n {
			buf := in.argFree[i]
			in.argFree = append(in.argFree[:i], in.argFree[i+1:]...)
			return buf[:n]
		}
	}
	return make([]any, n)
}

func (in *interp) putArgs(buf []any) {
	if buf == nil || cap(buf) > 64 || len(in.argFree) >= 64 {
		return
	}
	for i := range buf {
		buf[i] = nil // no retener valores entre llamadas
	}
	in.argFree = append(in.argFree, buf[:0])
}

// step cuenta un paso. Camino caliente mínimo (incremento + dos chequeos)
// pa' que el compilador lo inlinee en exec/eval/bucles; los errores y el
// lote compartido viven en funciones aparte. Mismo conteo y mismo límite.
func (in *interp) step(p pos) error {
	in.steps++
	if in.steps >= in.proximoLento {
		return in.stepLento(p)
	}
	return nil
}

// stepLento corre solo al llegar al límite propio o a un lote compartido
// (etapa 3: presupuesto de todas las tareas, sumado por lotes de 1024 pa'
// no pagar un atómico por paso). Mismo conteo, mismos límites y mismos
// errores que chequear ambas condiciones en cada paso; al salir recalcula
// proximoLento. Si el error de límite se captura y se sigue ejecutando,
// steps ya pasó proximoLento y cada paso nuevo vuelve aquí y re-errora,
// igual que antes.
func (in *interp) recalcularProximoLento() {
	proximo := in.maxSteps + 1
	if in.shared != nil {
		if lote := (in.steps &^ (pasosPorLote - 1)) + pasosPorLote; lote < proximo {
			proximo = lote
		}
	}
	in.proximoLento = proximo
}

//go:noinline
func (in *interp) stepLento(p pos) error {
	if in.steps > in.maxSteps {
		return errAt(p, "límite de pasos alcanzado (posible bucle infinito)", "step limit reached (possible infinite loop)")
	}
	var err error
	if in.shared != nil && in.steps&(pasosPorLote-1) == 0 {
		if in.shared.pasos.Add(pasosPorLote) > int64(in.maxSteps) {
			err = errAt(p, "límite de pasos alcanzado entre todas las tareas (posible bucle infinito)", "step limit reached across all tasks (possible infinite loop)")
		}
	}
	in.recalcularProximoLento()
	return err
}

// formatoEnteroGrande: imprimir bonito el mapa de enteros-grandes
// {"signo","digitos" base 10^7} sin obligar a_texto. Solo si calza exacto.
func formatoEnteroGrande(x map[string]any) (string, bool) {
	if len(x) != 2 {
		return "", false
	}
	signo, ok1 := x["signo"].(int64)
	digitos, ok2 := x["digitos"].([]any)
	if !ok1 || !ok2 || len(digitos) == 0 || signo < -1 || signo > 1 {
		return "", false
	}
	partes := make([]string, len(digitos))
	for i, d := range digitos {
		n, ok := d.(int64)
		if !ok || n < 0 || n >= 10000000 {
			return "", false
		}
		if i == len(digitos)-1 {
			partes[len(digitos)-1-i] = strconv.FormatInt(n, 10)
		} else {
			partes[len(digitos)-1-i] = fmt.Sprintf("%07d", n)
		}
	}
	if signo == 0 {
		if len(digitos) == 1 && digitos[0] == int64(0) {
			return "0", true
		}
		return "", false
	}
	s := strings.Join(partes, "")
	if signo < 0 {
		s = "-" + s
	}
	return s, true
}

func formatValue(v any) string {
	return formatValueDepth(v, 0)
}

func formatValueDepth(v any, depth int) string {
	if depth > 100 {
		return "..."
	}
	switch x := v.(type) {
	case nil:
		return lang("nulo", "nil")
	case bool:
		if x {
			return lang("verdadero", "true")
		}
		return lang("falso", "false")
	case int64:
		return strconv.FormatInt(x, 10)
	case float64:
		if x == math.Trunc(x) && !math.IsInf(x, 0) {
			return strconv.FormatFloat(x, 'f', 1, 64)
		}
		return strconv.FormatFloat(x, 'g', 12, 64)
	case string:
		return x
	case []any:
		parts := make([]string, len(x))
		for i, e := range x {
			parts[i] = formatValueDepth(e, depth+1)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	case map[string]any:
		if s, ok := formatoEnteroGrande(x); ok {
			return s
		}
		keys := make([]string, 0, len(x))
		for k := range x {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		parts := make([]string, 0, len(keys))
		for _, k := range keys {
			parts = append(parts, k+": "+formatValueDepth(x[k], depth+1))
		}
		return "{" + strings.Join(parts, ", ") + "}"
	case *structVal:
		parts := make([]string, 0, len(x.order))
		for _, k := range x.order {
			parts = append(parts, k+": "+formatValueDepth(x.fields[k], depth+1))
		}
		return x.typeName + "{" + strings.Join(parts, ", ") + "}"
	case *resultVal:
		if x.err != nil {
			msg := x.err.Error()
			if be, ok := x.err.(*brakvoError); ok {
				msg = be.msg
			}
			return lang("fallo(", "fail(") + msg + ")"
		}
		return "ok(" + formatValueDepth(x.v, depth+1) + ")"
	case *moduleNS:
		return x.display()
	case *tareaVal:
		return lang("<tarea>", "<task>")
	case *canalVal:
		return lang("<canal>", "<channel>")
	case *arregloVal:
		return x.formato()
	case *closure:
		return lang("<funcion ", "<fn ") + x.name + ">"
	case builtin:
		return lang("<funcion nativa>", "<native fn>")
	default:
		return fmt.Sprintf("%v", v)
	}
}

// writeValue escribe formatValue(v) directo en el builder para los
// escalares comunes, sin string intermedio.
func writeValue(sb *strings.Builder, v any) {
	switch x := v.(type) {
	case string:
		sb.WriteString(x)
	case int64:
		var buf [20]byte
		sb.Write(strconv.AppendInt(buf[:0], x, 10))
	case bool:
		if x {
			sb.WriteString(lang("verdadero", "true"))
		} else {
			sb.WriteString(lang("falso", "false"))
		}
	case nil:
		sb.WriteString(lang("nulo", "nil"))
	default:
		sb.WriteString(formatValue(v))
	}
}

func typeName(v any) string {
	switch x := v.(type) {
	case nil:
		return lang("nulo", "nil")
	case bool:
		return lang("booleano", "bool")
	case int64:
		return lang("entero", "int")
	case float64:
		return lang("decimal", "float")
	case string:
		return lang("texto", "string")
	case []any:
		return lang("lista", "array")
	case *arregloVal:
		return lang("arreglo", "array")
	case map[string]any:
		return lang("mapa", "map")
	case *structVal:
		return x.typeName
	case *resultVal:
		return lang("resultado", "result")
	case *moduleNS:
		return lang("librería", "library")
	default:
		return lang("funcion", "function")
	}
}

func truthy(v any) bool {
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
	case []any:
		return len(x) > 0
	case map[string]any:
		return len(x) > 0
	default:
		return true
	}
}

func toFloat(v any) (float64, bool) {
	switch x := v.(type) {
	case int64:
		return float64(x), true
	case float64:
		return x, true
	}
	return 0, false
}

func valuesEqual(a, b any) bool {
	if am, ok := a.(*moduleNS); ok {
		bm, ok := b.(*moduleNS)
		return ok && am == bm
	}
	if _, ok := b.(*moduleNS); ok {
		return false
	}
	if ai, ok := a.(int64); ok {
		if bi, ok := b.(int64); ok {
			return ai == bi
		}
		if bf, ok := b.(float64); ok {
			return float64(ai) == bf
		}
		return false
	}
	if af, ok := a.(float64); ok {
		if bf, ok := toFloat(b); ok {
			return af == bf
		}
		return false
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
	}
	return reflect.DeepEqual(a, b)
}

func (in *interp) makeGlobal() {
	g := &env{vars: map[string]any{}, dir: in.baseDir}
	if in.bundle != nil {
		g.dir = "." // claves relativas del bundle compilado
	}
	in.global = g
	printFn := func(newline bool) builtin {
		return func(in *interp, args []any, p pos) (any, error) {
			if len(args) == 1 {
				s := formatValue(args[0])
				if newline {
					s += "\n"
				}
				_, err := io.WriteString(in.out, s)
				return nil, err
			}
			var sb strings.Builder
			for i, a := range args {
				if i > 0 {
					sb.WriteByte(' ')
				}
				sb.WriteString(formatValue(a))
			}
			if newline {
				sb.WriteByte('\n')
			}
			_, err := io.WriteString(in.out, sb.String())
			return nil, err
		}
	}
	builtins := map[string]builtin{
		"imprimir": printFn(true), "print": printFn(true), "println": printFn(true),
		"escribir": printFn(false), "write": printFn(false),
		"largo": func(in *interp, args []any, p pos) (any, error) { return lengthOf(args, p) },
		"len":   func(in *interp, args []any, p pos) (any, error) { return lengthOf(args, p) },
		"texto": func(in *interp, args []any, p pos) (any, error) {
			if len(args) != 1 {
				return nil, errAt(p, "texto(x) recibe 1 argumento", "str(x) takes 1 argument")
			}
			return formatValue(args[0]), nil
		},
		"str": func(in *interp, args []any, p pos) (any, error) {
			if len(args) != 1 {
				return nil, errAt(p, "str(x) recibe 1 argumento", "str(x) takes 1 argument")
			}
			return formatValue(args[0]), nil
		},
		"entero": toIntBuiltin, "int": toIntBuiltin,
		"decimal": toFloatBuiltin, "float": toFloatBuiltin,
		"tipo": func(in *interp, args []any, p pos) (any, error) {
			if len(args) != 1 {
				return nil, errAt(p, "tipo(x) recibe 1 argumento", "type(x) takes 1 argument")
			}
			return typeName(args[0]), nil
		},
		"type": func(in *interp, args []any, p pos) (any, error) {
			if len(args) != 1 {
				return nil, errAt(p, "type(x) takes 1 argument", "type(x) takes 1 argument")
			}
			return typeName(args[0]), nil
		},
		"agregar": pushBuiltin, "push": pushBuiltin,
		"claves": keysBuiltin, "keys": keysBuiltin,
		"absoluto": absBuiltin, "abs": absBuiltin,
		"minimo": minBuiltin, "min": minBuiltin,
		"maximo": maxBuiltin, "max": maxBuiltin,
		"rango": rangeBuiltin, "range": rangeBuiltin,
		"filtrar": filtrarBuiltin, "filter": filtrarBuiltin,
		"mapear": mapearBuiltin, "map": mapearBuiltin,
		"reducir": reducirBuiltin, "reduce": reducirBuiltin,
		"suma": sumaBuiltin, "sumar": sumaBuiltin, "sum": sumaBuiltin,
	}
	for name, fn := range builtins {
		g.vars[name] = fn
	}
	// Minimal std namespace used by existing examples: std.sys.Stdio.write_out/write_err
	writeOut := builtin(func(in *interp, args []any, p pos) (any, error) {
		for _, a := range args {
			if _, err := io.WriteString(in.out, formatValue(a)); err != nil {
				return nil, err
			}
		}
		return nil, nil
	})
	writeErr := builtin(func(in *interp, args []any, p pos) (any, error) {
		for _, a := range args {
			if _, err := io.WriteString(in.errOut, formatValue(a)); err != nil {
				return nil, err
			}
		}
		return nil, nil
	})
	g.vars["std"] = map[string]any{
		"sys": map[string]any{
			"Stdio": map[string]any{"write_out": writeOut, "write_err": writeErr},
		},
	}
	for name := range in.prog.structs {
		g.vars[name] = makeStructConstructor(name)
	}
	for name, variants := range in.prog.enums {
		m := map[string]any{}
		for _, v := range variants {
			m[v] = v
		}
		g.vars[name] = m
	}
	installBatteries(in, g)
	instalarConcurrencia(g)
	instalarVelocidad(g)
	for name, fn := range in.prog.funcs {
		g.vars[name] = &closure{params: fn.params, body: fn.body, env: g, name: name, retType: fn.retType, isAsync: fn.isAsync}
	}
}

func lengthOf(args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "largo(x) recibe 1 argumento", "len(x) takes 1 argument")
	}
	switch x := args[0].(type) {
	case string:
		return int64(utf8.RuneCountInString(x)), nil
	case []any:
		return int64(len(x)), nil
	case *arregloVal:
		return int64(x.largo()), nil
	case map[string]any:
		return int64(len(x)), nil
	case *structVal:
		return int64(len(x.fields)), nil
	case *moduleNS:
		return int64(len(x.order)), nil
	}
	return nil, errfAt(p, "largo no aplica a %s", "len does not apply to %s", typeName(args[0]))
}
func toIntBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "entero(x) recibe 1 argumento", "int(x) takes 1 argument")
	}
	switch x := args[0].(type) {
	case int64:
		return x, nil
	case float64:
		return int64(x), nil
	case string:
		n, err := strconv.ParseInt(strings.TrimSpace(x), 10, 64)
		if err != nil {
			return nil, errfAt(p, "no se puede convertir %q a entero", "cannot convert %q to int", x)
		}
		return n, nil
	case bool:
		if x {
			return int64(1), nil
		}
		return int64(0), nil
	}
	return nil, errfAt(p, "no se puede convertir %s a entero", "cannot convert %s to int", typeName(args[0]))
}
func toFloatBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "decimal(x) recibe 1 argumento", "float(x) takes 1 argument")
	}
	if f, ok := toFloat(args[0]); ok {
		return f, nil
	}
	if s, ok := args[0].(string); ok {
		f, err := strconv.ParseFloat(strings.TrimSpace(s), 64)
		if err == nil {
			return f, nil
		}
	}
	return nil, errfAt(p, "no se puede convertir %s a decimal", "cannot convert %s to float", typeName(args[0]))
}
func pushBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 2 {
		return nil, errAt(p, "agregar(lista, valor) recibe 2 argumentos", "push(array, value) takes 2 arguments")
	}
	arr, ok := args[0].([]any)
	if !ok {
		return nil, errAt(p, "agregar espera una lista primero", "push expects an array first")
	}
	if len(arr) >= 1_000_000 {
		return nil, errAt(p, "lista demasiado grande", "array too large")
	}
	return append(append([]any{}, arr...), args[1]), nil
}
func keysBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "claves(mapa) recibe 1 argumento", "keys(map) takes 1 argument")
	}
	if ns, ok := args[0].(*moduleNS); ok {
		out := make([]any, len(ns.order))
		for i, k := range ns.order {
			out[i] = k
		}
		return out, nil
	}
	if sv, ok := args[0].(*structVal); ok {
		out := make([]any, len(sv.order))
		for i, k := range sv.order {
			out[i] = k
		}
		return out, nil
	}
	m, ok := args[0].(map[string]any)
	if !ok {
		return nil, errAt(p, "claves espera un mapa", "keys expects a map")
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
	return out, nil
}
func absBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "absoluto(x) recibe 1 argumento", "abs(x) takes 1 argument")
	}
	switch x := args[0].(type) {
	case int64:
		if x < 0 {
			return -x, nil
		}
		return x, nil
	case float64:
		return math.Abs(x), nil
	}
	return nil, errAt(p, "absoluto espera un número", "abs expects a number")
}
func minBuiltin(in *interp, args []any, p pos) (any, error) { return minMax(args, p, true) }
func maxBuiltin(in *interp, args []any, p pos) (any, error) { return minMax(args, p, false) }
func minMax(args []any, p pos, isMin bool) (any, error) {
	if len(args) == 0 {
		return nil, errAt(p, "se necesita al menos 1 argumento", "at least 1 argument is required")
	}
	best := args[0]
	bf, ok := toFloat(best)
	if !ok {
		return nil, errAt(p, "solo números", "numbers only")
	}
	for _, a := range args[1:] {
		f, ok := toFloat(a)
		if !ok {
			return nil, errAt(p, "solo números", "numbers only")
		}
		if (isMin && f < bf) || (!isMin && f > bf) {
			best, bf = a, f
		}
	}
	return best, nil
}
func rangeBuiltin(in *interp, args []any, p pos) (any, error) {
	var lo, hi int64
	if len(args) == 1 {
		v, err := toIntBuiltin(in, args, p)
		if err != nil {
			return nil, err
		}
		hi = v.(int64)
	} else if len(args) == 2 {
		a, err := toIntBuiltin(in, args[:1], p)
		if err != nil {
			return nil, err
		}
		b, err := toIntBuiltin(in, args[1:], p)
		if err != nil {
			return nil, err
		}
		lo, hi = a.(int64), b.(int64)
	} else {
		return nil, errAt(p, "rango(fin) o rango(inicio, fin)", "range(end) or range(start, end)")
	}
	if hi < lo {
		if lo-hi > 1_000_000 {
			return nil, errAt(p, "rango demasiado grande", "range too large")
		}
		out := make([]any, 0, lo-hi)
		for i := lo; i > hi; i-- {
			out = append(out, i)
		}
		return out, nil
	}
	if hi-lo > 1_000_000 {
		return nil, errAt(p, "rango demasiado grande", "range too large")
	}
	out := make([]any, hi-lo)
	for i := lo; i < hi; i++ {
		out[i-lo] = i
	}
	return out, nil
}

func (in *interp) execBlock(body []stmt, e *env) (err error) {
	for _, s := range body {
		if err := in.exec(s, e); err != nil {
			return err
		}
		if in.returning {
			return nil
		}
	}
	return nil
}

// execBlockScoped corre un bloque en entorno hijo solo si declara sea/let
// directo; sin declaraciones propias, el entorno hijo vacío no cambia
// ninguna resolución (las clausuras capturan el padre, que resuelve igual)
// y se ahorra una asignación por bloque/iteración.
func (in *interp) execBlockScoped(body []stmt, e *env, hasLet bool) error {
	if hasLet {
		e = newEnv(e)
	}
	return in.execBlock(body, e)
}

func (in *interp) exec(s stmt, e *env) (err error) {
	if err := in.step(s.stmtPos()); err != nil {
		return err
	}
	switch st := s.(type) {
	case *letStmt:
		var v any
		if st.value != nil {
			v, err = in.eval(st.value, e)
			if err != nil {
				return err
			}
		}
		if st.typ != "" && !checkValueType(st.typ, v) {
			return errfAt(st.p, "%q se declaró %s pero el valor es %s; si puede faltar, declara %s?", "%q was declared %s but the value is %s; if it may be missing, declare %s?", st.name, st.typ, valueType(v), st.typ)
		}
		if st.name != "_" {
			e.define(st.name, v, st.isCon)
		}
		return nil
	case *assignStmt:
		v, err := in.eval(st.value, e)
		if err != nil {
			return err
		}
		if st.op != "=" {
			cur, err := in.eval(st.target, e)
			if err != nil {
				return err
			}
			v, err = in.binary(strings.TrimSuffix(st.op, "="), cur, v, st.p)
			if err != nil {
				return err
			}
		}
		return in.assign(st.target, v, e)
	case *returnStmt:
		var v any
		if st.value != nil {
			v, err = in.eval(st.value, e)
			if err != nil {
				return err
			}
		}
		in.returning = true
		in.retVal = v
		return nil
	case *ifStmt:
		cond, err := in.eval(st.cond, e)
		if err != nil {
			return err
		}
		if truthy(cond) {
			return in.execBlockScoped(st.then, e, st.thenHasLet)
		}
		return in.execBlockScoped(st.els, e, st.elsHasLet)
	case *whileStmt:
		for {
			if err := in.step(st.p); err != nil {
				return err
			}
			cond, err := in.eval(st.cond, e)
			if err != nil {
				return err
			}
			if !truthy(cond) {
				return nil
			}
			if sig := in.execLoopBody(st.body, e, st.bodyHasLet, st.hasBreakCont); sig != nil {
				if _, isBreak := sig.(breakSignal); isBreak {
					return nil
				}
				if _, isCont := sig.(continueSignal); isCont {
					continue
				}
				return sig.(error)
			}
			if in.returning {
				return nil
			}
		}
	case *loopStmt:
		for {
			if err := in.step(st.p); err != nil {
				return err
			}
			if sig := in.execLoopBody(st.body, e, st.bodyHasLet, st.hasBreakCont); sig != nil {
				if _, isBreak := sig.(breakSignal); isBreak {
					return nil
				}
				if _, isCont := sig.(continueSignal); isCont {
					continue
				}
				return sig.(error)
			}
			if in.returning {
				return nil
			}
		}
	case *forStmt:
		return in.execFor(st, e)
	case *breakStmt:
		panic(breakSignal{})
	case *continueStmt:
		panic(continueSignal{})
	case *assertStmt:
		v, err := in.eval(st.x, e)
		if err != nil {
			return err
		}
		if !truthy(v) {
			return errAt(st.p, "afirmación falló", "assertion failed")
		}
		return nil
	case *failStmt:
		v, err := in.eval(st.x, e)
		if err != nil {
			return err
		}
		return errAt(st.p, formatValue(v), formatValue(v))
	case *tryStmt:
		return in.execTry(st, e)
	case *matchStmt:
		subject, err := in.eval(st.subject, e)
		if err != nil {
			return err
		}
		var def *matchCase
		for i := range st.cases {
			c := &st.cases[i]
			if c.pat {
				if binds, ok := matchPattern(c, subject); ok {
					child := newEnv(e)
					for name, v := range binds {
						child.define(name, v, false)
					}
					return in.execBlock(c.body, child)
				}
				continue
			}
			if c.vals == nil {
				def = c
				continue
			}
			for _, ve := range c.vals {
				v, err := in.eval(ve, e)
				if err != nil {
					return err
				}
				if valuesEqual(subject, v) {
					return in.execBlockScoped(c.body, e, c.hasLet)
				}
			}
		}
		if def != nil {
			return in.execBlockScoped(def.body, e, def.hasLet)
		}
		return nil
	case *blockStmt:
		return in.execBlockScoped(st.body, e, st.hasLet)
	case *useStmt:
		return in.execUse(st, e)
	case *exprStmt:
		_, err := in.eval(st.x, e)
		return err
	}
	return errAt(s.stmtPos(), "instrucción no soportada", "unsupported statement")
}

// execFor: para/for. Si el iterable es un rango literal (0..n / 0..=n) se
// itera en int64 directo sin materializar la lista de []any con un boxing
// por número (era el costo dominante de los bucles). Mismos errores, mismo
// límite de tamaño de rango y mismo conteo de pasos que evaluar el rango
// como lista: paso del rango + pasos de lo/hi + un paso por vuelta.
// El entorno hijo se reusa entre vueltas solo si el cuerpo no declara
// sea/let directo ni crea clausuras que pudieran capturarlo; si no, cada
// vuelta estrena entorno como siempre.
// execForItem corre una vuelta del para. Es método y no closure a propósito
// (etapa 5): la closure capturaba child/reuse y escapaba al heap, pagando
// asignaciones por vuelta en bucles de millones.
func (in *interp) execForItem(st *forStmt, e *env, child **env, reuse bool, item any) (done bool, err error) {
	if err := in.step(st.p); err != nil {
		return true, err
	}
	if reuse {
		if *child == nil {
			*child = newEnv(e)
			(*child).define(st.name, item, false)
		} else if len((*child).entries) > 0 {
			(*child).entries[0].v = item
		} else {
			(*child).define(st.name, item, false)
		}
	} else {
		*child = newEnv(e)
		(*child).define(st.name, item, false)
	}
	sig := in.execLoopBody(st.body, *child, st.bodyHasLet, st.hasBreakCont)
	if sig == nil {
		return in.returning, nil
	}
	if _, isBreak := sig.(breakSignal); isBreak {
		return true, nil
	}
	if _, isCont := sig.(continueSignal); isCont {
		return false, nil
	}
	return true, sig.(error)
}

// formulaSumaRango: s=s+i / s+=i en rango, serie aritmética exacta
// (misma idea que el motor web). Solo entero, sin desbordar; si no
// calza, false y corre el bucle normal con sus errores de siempre.
func (in *interp) formulaSumaRango(st *forStmt, e *env, primero, ultimo, total int64) (bool, error) {
	if total <= 0 || len(st.body) != 1 || in.shared != nil {
		return false, nil
	}
	as, ok := st.body[0].(*assignStmt)
	if !ok {
		return false, nil
	}
	target, ok := as.target.(*varExpr)
	if !ok || target.name == st.name {
		return false, nil
	}
	esVar := func(x expr, nombre string) bool { v, ok := x.(*varExpr); return ok && v.name == nombre }
	calza := (as.op == "+=" && esVar(as.value, st.name))
	if as.op == "=" {
		if b, ok := as.value.(*binaryExpr); ok && b.op == "+" {
			calza = (esVar(b.l, target.name) && esVar(b.r, st.name)) || (esVar(b.l, st.name) && esVar(b.r, target.name))
		}
	}
	if !calza {
		return false, nil
	}
	actual, ok := e.get(target.name)
	acc, esEntero := actual.(int64)
	if !ok || !esEntero {
		return false, nil
	}
	// suma = total*(primero+ultimo)/2, dividiendo el factor par primero
	a, b := total, primero+ultimo
	if (primero > 0 && ultimo > 9223372036854775807-primero) || (primero < 0 && ultimo < -9223372036854775808-primero) {
		return false, nil
	}
	if a%2 == 0 {
		a /= 2
	} else {
		b /= 2
	}
	if a != 0 && (b > 9223372036854775807/a || b < -9223372036854775808/a) {
		return false, nil
	}
	suma := a * b
	if (suma > 0 && acc > 9223372036854775807-suma) || (suma < 0 && acc < -9223372036854775808-suma) {
		return false, nil
	}
	in.steps += int(total)
	if in.steps > in.maxSteps {
		return true, errAt(st.p, "límite de pasos alcanzado (posible bucle infinito)", "step limit reached (possible infinite loop)")
	}
	in.recalcularProximoLento()
	return true, e.set(target.name, acc+suma, st.p)
}

func (in *interp) execFor(st *forStmt, e *env) error {
	reuse := !st.bodyHasLet && !st.bodyHasFn
	var child *env
	if re, ok := st.iter.(*rangeExpr); ok {
		if err := in.step(re.p); err != nil {
			return err
		}
		lo, err := in.eval(re.lo, e)
		if err != nil {
			return err
		}
		hi, err := in.eval(re.hi, e)
		if err != nil {
			return err
		}
		loI, ok1 := lo.(int64)
		hiI, ok2 := hi.(int64)
		if !ok1 || !ok2 {
			return errAt(re.p, "el rango necesita enteros, ej. 0..5", "a range needs integers, e.g. 0..5")
		}
		if loI <= hiI {
			end := hiI
			if re.inclusive {
				end++
			}
			if end-loI > 10_000_000 {
				return errAt(re.p, "rango demasiado grande (máx 10000000)", "range too large (max 10000000)")
			}
			if hecho, err := in.formulaSumaRango(st, e, loI, end-1, end-loI); hecho {
				return err
			}
			// Vuelta directa sin capas (execForItem/execLoopBody/
			// execBlockScoped) cuando el entorno se reusa y no hay
			// romper/continua propios: mismo paso por vuelta, misma
			// variable por índice (entries[0]) y mismos errores/retorna.
			if reuse && !st.hasBreakCont {
				hijo := newEnv(e)
				hijo.define(st.name, loI, false)
				for i := loI; i < end; i++ {
					if err := in.step(st.p); err != nil {
						return err
					}
					hijo.entries[0].v = i
					if err := in.execBlock(st.body, hijo); err != nil {
						return err
					}
					if in.returning {
						return nil
					}
				}
				return nil
			}
			for i := loI; i < end; i++ {
				done, err := in.execForItem(st, e, &child, reuse, i)
				if err != nil {
					return err
				}
				if done {
					return nil
				}
			}
			return nil
		}
		// Rango descendente: 3..0 = 3,2,1 ; 3..=0 = 3,2,1,0 (como playground)
		end := hiI
		if re.inclusive {
			end--
		}
		if loI-end > 10_000_000 {
			return errAt(re.p, "rango demasiado grande (máx 10000000)", "range too large (max 10000000)")
		}
		if hecho, err := in.formulaSumaRango(st, e, loI, end+1, loI-end); hecho {
			return err
		}
		if reuse && !st.hasBreakCont {
			hijo := newEnv(e)
			hijo.define(st.name, loI, false)
			for i := loI; i > end; i-- {
				if err := in.step(st.p); err != nil {
					return err
				}
				hijo.entries[0].v = i
				if err := in.execBlock(st.body, hijo); err != nil {
					return err
				}
				if in.returning {
					return nil
				}
			}
			return nil
		}
		for i := loI; i > end; i-- {
			done, err := in.execForItem(st, e, &child, reuse, i)
			if err != nil {
				return err
			}
			if done {
				return nil
			}
		}
		return nil
	}
	iter, err := in.eval(st.iter, e)
	if err != nil {
		return err
	}
	items, err := iterable(iter, st.p)
	if err != nil {
		return err
	}
	if reuse && !st.hasBreakCont {
		hijo := newEnv(e)
		hijo.define(st.name, nil, false)
		for _, item := range items {
			if err := in.step(st.p); err != nil {
				return err
			}
			hijo.entries[0].v = item
			if err := in.execBlock(st.body, hijo); err != nil {
				return err
			}
			if in.returning {
				return nil
			}
		}
		return nil
	}
	for _, item := range items {
		done, err := in.execForItem(st, e, &child, reuse, item)
		if err != nil {
			return err
		}
		if done {
			return nil
		}
	}
	return nil
}

// execLoopBody convierte los panics de romper/continua en señales; el resto
// pasa de largo. Si el cuerpo no tiene romper/continua propios (anotado al
// parsear) se corre directo, sin defer/recover por iteración.
func (in *interp) execLoopBody(body []stmt, e *env, hasLet, hasBreakCont bool) (sig any) {
	if !hasBreakCont {
		if err := in.execBlockScoped(body, e, hasLet); err != nil {
			return err
		}
		return nil
	}
	defer func() {
		if r := recover(); r != nil {
			switch r.(type) {
			case breakSignal, continueSignal:
				sig = r
			default:
				panic(r)
			}
		}
	}()
	if err := in.execBlockScoped(body, e, hasLet); err != nil {
		return err
	}
	return nil
}

func (in *interp) execTry(st *tryStmt, e *env) (err error) {
	defer func() {
		if r := recover(); r != nil {
			switch v := r.(type) {
			case breakSignal, continueSignal:
				panic(r)
			case error:
				if st.catch == nil {
					err = v
					return
				}
				child := newEnv(e)
				child.define(st.errName, v.Error(), false)
				err = in.execBlock(st.catch, child)
			default:
				panic(r)
			}
		}
	}()
	err = in.execBlockScoped(st.body, e, st.bodyHasLet)
	if err != nil && st.catch != nil {
		child := newEnv(e)
		child.define(st.errName, err.Error(), false)
		return in.execBlock(st.catch, child)
	}
	return err
}

func iterable(v any, p pos) ([]any, error) {
	switch x := v.(type) {
	case []any:
		return x, nil
	case *arregloVal:
		out := make([]any, x.largo())
		for i := range out {
			out[i] = x.en(int64(i))
		}
		return out, nil
	case string:
		var out []any
		for _, r := range x {
			out = append(out, string(r))
		}
		return out, nil
	case map[string]any:
		keys, _ := keysBuiltin(nil, []any{x}, p)
		return keys.([]any), nil
	case *moduleNS:
		keys, _ := keysBuiltin(nil, []any{x}, p)
		return keys.([]any), nil
	}
	return nil, errfAt(p, "no se puede recorrer %s con para/for", "cannot iterate %s with for", typeName(v))
}

func (in *interp) assign(target expr, v any, e *env) error {
	switch t := target.(type) {
	case *varExpr:
		if t.name == "_" {
			return nil
		}
		if err, hecho := e.setFound(t.name, v, t.p); hecho {
			return err
		}
		if hint := moduleNameHint(t.name, t.p); hint != nil {
			return hint
		}
		return errfAt(t.p, "nombre no declarado: %q (decláralo con sea/let)", "undeclared name: %q (declare it with let/sea)", t.name)
	case *indexExpr:
		obj, err := in.eval(t.x, e)
		if err != nil {
			return err
		}
		idx, err := in.eval(t.idx, e)
		if err != nil {
			return err
		}
		switch o := obj.(type) {
		case *moduleNS:
			return o.immutableErr(t.p)
		case *structVal:
			k, ok := idx.(string)
			if !ok {
				return errAt(t.p, "el campo de una estructura se nombra con texto", "struct field name must be a string")
			}
			return in.setStructField(o, k, v, t.p)
		case []any:
			i, ok := idx.(int64)
			if !ok || i < 0 || i >= int64(len(o)) {
				return errAt(t.p, "índice fuera de rango", "index out of range")
			}
			o[i] = v
			return nil
		case map[string]any:
			k, ok := idx.(string)
			if !ok {
				return errAt(t.p, "la clave del mapa debe ser texto", "map key must be a string")
			}
			o[k] = v
			return nil
		}
		return errfAt(t.p, "no se puede asignar dentro de %s", "cannot assign into %s", typeName(obj))
	case *memberExpr:
		obj, err := in.eval(t.x, e)
		if err != nil {
			return err
		}
		if ns, ok := obj.(*moduleNS); ok {
			return ns.immutableErr(t.p)
		}
		if sv, ok := obj.(*structVal); ok {
			return in.setStructField(sv, t.name, v, t.p)
		}
		if m, ok := obj.(map[string]any); ok {
			m[t.name] = v
			return nil
		}
		return errfAt(t.p, "no se puede asignar un campo de %s", "cannot assign a field of %s", typeName(obj))
	}
	return errAt(target.exprPos(), "destino de asignación inválido", "invalid assignment target")
}

func (in *interp) eval(x expr, e *env) (any, error) {
	if err := in.step(x.exprPos()); err != nil {
		return nil, err
	}
	switch ex := x.(type) {
	case *litExpr:
		return ex.v, nil
	case *strExpr:
		var sb strings.Builder
		grow := 0
		for _, part := range ex.parts {
			if s, ok := part.(string); ok {
				grow += len(s)
			}
		}
		sb.Grow(grow + 16)
		for _, part := range ex.parts {
			if s, ok := part.(string); ok {
				sb.WriteString(s)
			} else {
				v, err := in.eval(part.(expr), e)
				if err != nil {
					return nil, err
				}
				writeValue(&sb, v)
			}
			if sb.Len() > 10_000_000 {
				return nil, errAt(ex.p, "texto demasiado grande", "string too large")
			}
		}
		return sb.String(), nil
	case *varExpr:
		// Vía rápida por índice: en un bucle la variable vive en el ámbito
		// local (la del para) o en el padre (el acumulador). Solo entries
		// sin compartir; cualquier otra forma cae a get completo, mismo
		// orden de resolución y mismos errores.
		if !e.shared && e.vars == nil {
			for i := range e.entries {
				if e.entries[i].name == ex.name {
					return e.entries[i].v, nil
				}
			}
			if p := e.parent; p != nil && !p.shared && p.vars == nil {
				for i := range p.entries {
					if p.entries[i].name == ex.name {
						return p.entries[i].v, nil
					}
				}
			}
		}
		if v, ok := e.get(ex.name); ok {
			return v, nil
		}
		if hint := moduleNameHint(ex.name, ex.p); hint != nil {
			return nil, hint
		}
		if ex.name == "sql" || ex.name == "sqlite" {
			return nil, errAt(ex.p, "no hay SQLite en Brakvo; usa bd.* (almacén embebido propio) con --permitir-archivos=RUTA", "there is no SQLite in Brakvo; use bd.* (built-in embedded store) with --permitir-archivos=PATH")
		}
		return nil, errfAt(ex.p, "nombre no declarado: %q%s", "undeclared name: %q%s", ex.name, suggestSuffix(ex.name, e.allNames()))
	case *unaryExpr:
		v, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		switch ex.op {
		case "!":
			return !truthy(v), nil
		case "-":
			switch n := v.(type) {
			case int64:
				return -n, nil
			case float64:
				return -n, nil
			}
			return nil, errfAt(ex.p, "no se puede negar %s", "cannot negate %s", typeName(v))
		case "+":
			return v, nil
		}
	case *binaryExpr:
		if ex.op == "?:" {
			l, err := in.eval(ex.l, e)
			if err != nil {
				return nil, err
			}
			if l != nil {
				if rv, ok := l.(*resultVal); ok && rv.err == nil {
					return rv.v, nil
				}
				return l, nil
			}
			return in.eval(ex.r, e)
		}
		if ex.op == "&&" {
			l, err := in.eval(ex.l, e)
			if err != nil || !truthy(l) {
				return false, err
			}
			r, err := in.eval(ex.r, e)
			return truthy(r), err
		}
		if ex.op == "||" {
			l, err := in.eval(ex.l, e)
			if err != nil || truthy(l) {
				return true, err
			}
			r, err := in.eval(ex.r, e)
			return truthy(r), err
		}
		l, err := in.eval(ex.l, e)
		if err != nil {
			return nil, err
		}
		r, err := in.eval(ex.r, e)
		if err != nil {
			return nil, err
		}
		return in.binary(ex.op, l, r, ex.p)
	case *rangeExpr:
		lo, err := in.eval(ex.lo, e)
		if err != nil {
			return nil, err
		}
		hi, err := in.eval(ex.hi, e)
		if err != nil {
			return nil, err
		}
		loI, ok1 := lo.(int64)
		hiI, ok2 := hi.(int64)
		if !ok1 || !ok2 {
			return nil, errAt(ex.p, "el rango necesita enteros, ej. 0..5", "a range needs integers, e.g. 0..5")
		}
		if loI > hiI {
			end := hiI
			if ex.inclusive {
				end--
			}
			if loI-end > 1_000_000 {
				return nil, errAt(ex.p, "rango demasiado grande", "range too large")
			}
			out := make([]any, 0, loI-end)
			for i := loI; i > end; i-- {
				out = append(out, i)
			}
			return out, nil
		}
		end := hiI
		if ex.inclusive {
			end++
		}
		if end-loI > 1_000_000 {
			return nil, errAt(ex.p, "rango demasiado grande", "range too large")
		}
		if end <= loI {
			return []any{}, nil
		}
		out := make([]any, end-loI)
		for i := loI; i < end; i++ {
			out[i-loI] = i
		}
		return out, nil
	case *arrayExpr:
		out := make([]any, len(ex.elems))
		for i, el := range ex.elems {
			v, err := in.eval(el, e)
			if err != nil {
				return nil, err
			}
			out[i] = v
		}
		return out, nil
	case *mapExpr:
		out := make(map[string]any, len(ex.keys))
		for i, k := range ex.keys {
			v, err := in.eval(ex.vals[i], e)
			if err != nil {
				return nil, err
			}
			out[k] = v
		}
		return out, nil
	case *tryExpr:
		v, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		if rv, ok := v.(*resultVal); ok {
			if rv.err != nil {
				return nil, rv.err
			}
			return rv.v, nil
		}
		// ? sobre un valor que no es resultado (incluido nulo, p. ej.
		// write_out(...)?) pasa tal cual: no romper código existente.
		return v, nil
	case *comprExpr:
		iter, err := in.eval(ex.iter, e)
		if err != nil {
			return nil, err
		}
		items, err := iterable(iter, ex.p)
		if err != nil {
			return nil, err
		}
		out := []any{}
		for _, item := range items {
			if err := in.step(ex.p); err != nil {
				return nil, err
			}
			child := newEnv(e)
			child.define(ex.name, item, false)
			if ex.cond != nil {
				ok, err := in.eval(ex.cond, child)
				if err != nil {
					return nil, err
				}
				if !truthy(ok) {
					continue
				}
			}
			v, err := in.eval(ex.elem, child)
			if err != nil {
				return nil, err
			}
			out = append(out, v)
			if len(out) > 1_000_000 {
				return nil, errAt(ex.p, "lista demasiado grande", "array too large")
			}
		}
		return out, nil
	case *indexExpr:
		obj, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		if re, isRange := ex.idx.(*rangeExpr); isRange {
			// Rebanada (Etapa 2): lista[1..3], texto[0..=2]
			loV, err := in.eval(re.lo, e)
			if err != nil {
				return nil, err
			}
			hiV, err := in.eval(re.hi, e)
			if err != nil {
				return nil, err
			}
			lo, ok1 := loV.(int64)
			hi, ok2 := hiV.(int64)
			if !ok1 || !ok2 {
				return nil, errAt(re.p, "la rebanada necesita enteros, ej. lista[1..3]", "a slice needs integers, e.g. list[1..3]")
			}
			return sliceValue(obj, lo, hi, re.inclusive, ex.p)
		}
		if obj == nil && ex.safe {
			return nil, nil
		}
		idx, err := in.eval(ex.idx, e)
		if err != nil {
			return nil, err
		}
		switch o := obj.(type) {
		case *moduleNS:
			k, ok := idx.(string)
			if !ok {
				return nil, errAt(ex.p, "el miembro de una librería se nombra con texto, ej. matematicas[\"raiz\"]", "a library member is named with a string, e.g. math[\"sqrt\"]")
			}
			return o.member(k, ex.p)
		case *structVal:
			k, ok := idx.(string)
			if !ok {
				return nil, errAt(ex.p, "el campo de una estructura se nombra con texto", "struct field name must be a string")
			}
			if v, ok := o.fields[k]; ok {
				return v, nil
			}
			return nil, errfAt(ex.p, "%s no tiene el campo %q", "%s has no field %q", o.typeName, k)
		case []any:
			i, ok := idx.(int64)
			if !ok {
				return nil, errAt(ex.p, "el índice de una lista debe ser entero", "array index must be an integer")
			}
			if i < 0 {
				i += int64(len(o))
			}
			if i < 0 || i >= int64(len(o)) {
				return nil, errfAt(ex.p, "índice %d fuera de rango (largo %d)", "index %d out of range (length %d)", i, len(o))
			}
			return o[i], nil
		case *arregloVal:
			i, ok := idx.(int64)
			if !ok {
				return nil, errAt(ex.p, "el índice de un arreglo debe ser entero", "array index must be an integer")
			}
			if i < 0 {
				i += int64(o.largo())
			}
			if i < 0 || i >= int64(o.largo()) {
				return nil, errfAt(ex.p, "índice %d fuera de rango (largo %d)", "index %d out of range (length %d)", i, o.largo())
			}
			return o.en(i), nil
		case string:
			i, ok := idx.(int64)
			if !ok {
				return nil, errAt(ex.p, "índice de texto fuera de rango", "string index out of range")
			}
			runes := []rune(o)
			if i < 0 {
				i += int64(len(runes))
			}
			if i < 0 || i >= int64(len(runes)) {
				return nil, errAt(ex.p, "índice de texto fuera de rango", "string index out of range")
			}
			return string(runes[i]), nil
		case map[string]any:
			k, ok := idx.(string)
			if !ok {
				return nil, errAt(ex.p, "la clave del mapa debe ser texto", "map key must be a string")
			}
			v, ok := o[k]
			if !ok {
				return nil, errfAt(ex.p, "clave no encontrada: %q", "key not found: %q", k)
			}
			return v, nil
		}
		return nil, errfAt(ex.p, "no se puede indexar %s", "cannot index %s", typeName(obj))
	case *memberExpr:
		obj, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		if obj == nil {
			if ex.safe {
				return nil, nil
			}
			return nil, errfAt(ex.p, "no se puede leer %q de nulo; usa ?. o ?: para un valor que puede faltar", "cannot read %q of null; use ?. or ?: for a value that may be missing", ex.name)
		}
		if ns, ok := obj.(*moduleNS); ok {
			return ns.member(ex.name, ex.p)
		}
		if sv, ok := obj.(*structVal); ok {
			if v, ok := sv.fields[ex.name]; ok {
				return v, nil
			}
			return nil, errfAt(ex.p, "%s no tiene el campo %q%s", "%s has no field %q%s", sv.typeName, ex.name, suggestSuffix(ex.name, sv.order))
		}
		if m, ok := obj.(map[string]any); ok {
			if v, ok := m[ex.name]; ok {
				return v, nil
			}
			return nil, errfAt(ex.p, "campo no encontrado: %q", "field not found: %q", ex.name)
		}
		if ex.name == "largo" || ex.name == "len" || ex.name == "length" {
			return lengthOf([]any{obj}, ex.p)
		}
		return nil, errfAt(ex.p, "%s no tiene el campo %q", "%s has no field %q", typeName(obj), ex.name)
	case *structExpr:
		vals := map[string]any{}
		for i, k := range ex.keys {
			v, err := in.eval(ex.vals[i], e)
			if err != nil {
				return nil, err
			}
			vals[k] = v
		}
		return in.makeStruct(ex.name, vals, ex.p)
	case *fnExpr:
		return &closure{params: ex.params, body: ex.body, env: e, name: "anonima", isAsync: ex.isAsync}, nil
	case *awaitExpr:
		v, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		return esperarValor(v, ex.p)
	case *spawnExpr:
		marcarCompartido(e)
		marcarCompartido(in.global)
		if ex.call != nil {
			call := ex.call
			t, err := in.lanzarTarea(ex.p, func(clon *interp) (any, error) {
				return clon.eval(call, e)
			})
			if err != nil {
				return nil, err
			}
			return t, nil
		}
		body, hasLet := ex.body, ex.hasLet
		t, err := in.lanzarTarea(ex.p, func(clon *interp) (any, error) {
			if err := clon.execBlockScoped(body, e, hasLet); err != nil {
				return nil, err
			}
			if clon.returning {
				clon.returning = false
				v := clon.retVal
				clon.retVal = nil
				return v, nil
			}
			return nil, nil
		})
		if err != nil {
			return nil, err
		}
		return t, nil
	case *callExpr:
		fn, err := in.eval(ex.fn, e)
		if err != nil {
			return nil, err
		}
		var args []any
		if len(ex.args) > 0 {
			args = in.getArgs(len(ex.args))
			for i, a := range ex.args {
				v, err := in.eval(a, e)
				if err != nil {
					in.putArgs(args)
					return nil, err
				}
				args[i] = v
			}
		}
		result, err := in.call(fn, args, ex.p)
		in.putArgs(args)
		if err == nil && len(ex.args) >= 1 {
			// agregar/push muta como en el playground: si el primer
			// argumento es una variable, se le asigna la lista nueva.
			isPush := false
			if v, ok := ex.fn.(*varExpr); ok && (v.name == "agregar" || v.name == "push") {
				isPush = true
			}
			if m, ok := ex.fn.(*memberExpr); ok && (m.name == "agregar" || m.name == "push") {
				isPush = true
			}
			if isPush {
				if v, ok := ex.args[0].(*varExpr); ok {
					_ = e.set(v.name, result, ex.p)
				}
			}
		}
		return result, err
	}
	return nil, errAt(x.exprPos(), "expresión no soportada", "unsupported expression")
}

func (in *interp) binary(op string, l, r any, p pos) (any, error) {
	if op == "in" {
		return containsValue(l, r, p)
	}
	// Fast-path entero: el caso dominante en bucles/recursión, sin pasar
	// por toFloat ni valuesEqual. Misma semántica y mismos errores.
	if li, ok := l.(int64); ok {
		if ri, ok := r.(int64); ok {
			switch op {
			case "+":
				if (ri > 0 && li > 9223372036854775807-ri) || (ri < 0 && li < -9223372036854775808-ri) {
					return nil, errAt(p, "desbordamiento de entero: el resultado no cabe en un entero de 64 bits", "integer overflow: result does not fit in a 64-bit integer")
				}
				return li + ri, nil
			case "-":
				if (ri < 0 && li > 9223372036854775807+ri) || (ri > 0 && li < -9223372036854775808+ri) {
					return nil, errAt(p, "desbordamiento de entero: el resultado no cabe en un entero de 64 bits", "integer overflow: result does not fit in a 64-bit integer")
				}
				return li - ri, nil
			case "*":
				if li != 0 && ri != 0 {
					r := li * ri
					if r/ri != li {
						return nil, errAt(p, "desbordamiento de entero: el resultado no cabe en un entero de 64 bits", "integer overflow: result does not fit in a 64-bit integer")
					}
					return r, nil
				}
				return li * ri, nil
			case "/":
				if ri == 0 {
					return nil, errAt(p, "división por cero", "division by zero")
				}
				if li == -9223372036854775808 && ri == -1 {
					return nil, errAt(p, "desbordamiento de entero: el resultado no cabe en un entero de 64 bits", "integer overflow: result does not fit in a 64-bit integer")
				}
				if li%ri != 0 {
					return float64(li) / float64(ri), nil
				}
				return li / ri, nil
			case "%":
				if ri == 0 {
					return nil, errAt(p, "módulo por cero", "modulo by zero")
				}
				return li % ri, nil
			case "<":
				return li < ri, nil
			case ">":
				return li > ri, nil
			case "<=":
				return li <= ri, nil
			case ">=":
				return li >= ri, nil
			case "==":
				return li == ri, nil
			case "!=":
				return li != ri, nil
			}
		}
	}
	if ls, ok := l.(string); ok {
		if rs, ok := r.(string); ok {
			switch op {
			case "+":
				return ls + rs, nil
			case "<":
				return ls < rs, nil
			case ">":
				return ls > rs, nil
			case "<=":
				return ls <= rs, nil
			case ">=":
				return ls >= rs, nil
			case "==":
				return ls == rs, nil
			case "!=":
				return ls != rs, nil
			}
		}
	}
	switch op {
	case "==":
		return valuesEqual(l, r), nil
	case "!=":
		return !valuesEqual(l, r), nil
	case "+":
		if ls, ok := l.(string); ok {
			return ls + formatValue(r), nil
		}
		if rs, ok := r.(string); ok {
			return formatValue(l) + rs, nil
		}
		if la, ok := l.([]any); ok {
			if ra, ok := r.([]any); ok {
				return append(append([]any{}, la...), ra...), nil
			}
		}
	}
	lf, lok := toFloat(l)
	rf, rok := toFloat(r)
	if lok && rok {
		_, lInt := l.(int64)
		_, rInt := r.(int64)
		bothInt := lInt && rInt
		switch op {
		case "+":
			if bothInt {
				return l.(int64) + r.(int64), nil
			}
			return lf + rf, nil
		case "-":
			if bothInt {
				return l.(int64) - r.(int64), nil
			}
			return lf - rf, nil
		case "*":
			if bothInt {
				return l.(int64) * r.(int64), nil
			}
			return lf * rf, nil
		case "/":
			if rf == 0 {
				return nil, errAt(p, "división por cero", "division by zero")
			}
			if bothInt {
				li, ri := l.(int64), r.(int64)
				if li%ri != 0 {
					return float64(li) / float64(ri), nil
				}
				return li / ri, nil
			}
			return lf / rf, nil
		case "%":
			if bothInt {
				if r.(int64) == 0 {
					return nil, errAt(p, "módulo por cero", "modulo by zero")
				}
				return l.(int64) % r.(int64), nil
			}
			return math.Mod(lf, rf), nil
		case "<":
			return lf < rf, nil
		case ">":
			return lf > rf, nil
		case "<=":
			return lf <= rf, nil
		case ">=":
			return lf >= rf, nil
		}
	}
	if ls, ok := l.(string); ok {
		if rs, ok := r.(string); ok {
			switch op {
			case "<":
				return ls < rs, nil
			case ">":
				return ls > rs, nil
			case "<=":
				return ls <= rs, nil
			case ">=":
				return ls >= rs, nil
			case "*":
				return nil, errAt(p, "texto * número no está soportado", "string * number is not supported")
			}
		}
	}
	return nil, errfAt(p, "no se puede aplicar %s entre %s y %s", "cannot apply %s between %s and %s", op, typeName(l), typeName(r))
}

func (in *interp) call(fn any, args []any, p pos) (result any, err error) {
	switch f := fn.(type) {
	case builtin:
		return f(in, args, p)
	case *moduleNS:
		if f.call != nil {
			return f.call(in, args, p)
		}
		return nil, errfAt(p, "la librería '%s' no se puede llamar como función; llama una de sus funciones, ej. %s.<funcion>(...)", "library '%s' cannot be called as a function; call one of its functions, e.g. %s.<function>(...)", lang(f.es, f.en), lang(f.es, f.en))
	case *closure:
		if len(args) != len(f.params) {
			return nil, errfAt(p, "%s espera %d argumentos y recibió %d", "%s expects %d arguments and got %d", f.name, len(f.params), len(args))
		}
		if f.isAsync {
			// Etapa 3: corre en paralelo y devuelve la tarea al momento.
			// Los argumentos se copian: el llamador recicla su buffer.
			copiaArgs := append([]any{}, args...)
			sincrona := *f
			sincrona.isAsync = false
			marcarCompartido(f.env)
			marcarCompartido(in.global)
			t, err := in.lanzarTarea(p, func(clon *interp) (any, error) {
				return clon.call(&sincrona, copiaArgs, p)
			})
			if err != nil {
				return nil, err
			}
			return t, nil
		}
		if in.depth >= 1000 {
			return nil, errAt(p, "recursión demasiado profunda (límite 1000 llamadas)", "recursion too deep (limit 1000 calls)")
		}
		in.depth++
		child := newEnv(f.env)
		if len(f.params) > 0 {
			child.entries = make([]envEntry, 0, len(f.params))
			for i, name := range f.params {
				child.define(name, args[i], false)
			}
		}
		defer func() {
			in.depth--
			if r := recover(); r != nil {
				panic(r) // romper/continua que cruza la función, como antes
			}
		}()
		if err := in.execBlock(f.body, child); err != nil {
			if f.modulo != "" {
				err = errorClaroModulo(f.modulo, f.params, args, p, err)
			}
			if strings.HasSuffix(f.retType, "!") {
				return &resultVal{err: err}, nil
			}
			return nil, err
		}
		if in.returning {
			in.returning = false
			v := in.retVal
			in.retVal = nil
			if strings.HasSuffix(f.retType, "!") {
				if rv, ok := v.(*resultVal); ok {
					return rv, nil
				}
				return &resultVal{v: v}, nil
			}
			return v, nil
		}
		if strings.HasSuffix(f.retType, "!") {
			return &resultVal{v: nil}, nil
		}
		return nil, nil
	}
	return nil, errfAt(p, "%s no es una función", "%s is not a function", typeName(fn))
}

// ---------- Entry points ----------

// maxPasosPorDefecto es el tope de pasos del intérprete: 10 millones.
// Protege al que corre un .brakvo ajeno de un bucle infinito. Se puede
// subir con BRAKVO_MAX_PASOS o con --max-pasos N (el default no cambia).
const maxPasosPorDefecto = 10_000_000

// maxPasosAmbiente lee el tope de pasos del entorno. Sin variable, o con
// un valor inválido, devuelve el de siempre (nunca deja el intérprete sin
// tope por un error de tipeo).
func maxPasosAmbiente() int {
	s := strings.TrimSpace(os.Getenv("BRAKVO_MAX_PASOS"))
	if s == "" {
		return maxPasosPorDefecto
	}
	n, err := strconv.Atoi(s)
	if err != nil || n <= 0 {
		return maxPasosPorDefecto
	}
	return n
}

func newInterp(prog *program, out, errOut io.Writer) *interp {
	return newInterpCaps(prog, out, errOut, capabilities{})
}

func newInterpCaps(prog *program, out, errOut io.Writer, caps capabilities) *interp {
	muSalida := &sync.Mutex{}
		tope := maxPasosAmbiente()
	in := &interp{out: &escritorSeguro{out, muSalida}, errOut: &escritorSeguro{errOut, muSalida}, prog: prog, maxSteps: tope, proximoLento: tope + 1, caps: caps,
		baseDir: caps.baseDir, bundle: caps.bundle}
	if caps.baseFile != "" {
		// El archivo principal cuenta en la pila: importarse a sí mismo
		// (directo o en ciclo) es ciclo de importación.
		key := caps.baseFile
		if caps.bundle != nil {
			key = "local:" + caps.baseFile
		} else if resolved, err := filepathEvalSymlinks(caps.baseFile); err == nil {
			key = "local:" + resolved
		} else {
			key = "local:" + caps.baseFile
		}
		in.importStack = []string{key}
		in.importNames = []string{filepathBase(caps.baseFile)}
	}
	in.makeGlobal()
	return in
}

// runSource executes a program with the independent core. Returns a process exit code.
func runSource(src string, out, errOut io.Writer, args []string) (int, error) {
	return runSourceCaps(src, out, errOut, args, capabilities{})
}

func runSourceCaps(src string, out, errOut io.Writer, args []string, caps capabilities) (int, error) {
	prog, err := parseProgram(src)
	if err != nil {
		return 1, err
	}
	in := newInterpCaps(prog, out, errOut, caps)
	if err := in.execBlock(prog.top, in.global); err != nil {
		return 1, err
	}
	if in.returning {
		return 1, errAt(pos{1, 1}, "retorna fuera de una función", "return outside a function")
	}
	mainFn, ok := in.global.lookupLocal("main")
	if !ok {
		if err := in.esperarTareasPendientes(); err != nil {
			return 1, err
		}
		return 0, nil
	}
	var callArgs []any
	if cl, ok := mainFn.(*closure); ok && len(cl.params) == 1 {
		arr := make([]any, len(args))
		for i, a := range args {
			arr[i] = a
		}
		callArgs = []any{arr}
	}
	result, err := in.call(mainFn, callArgs, pos{1, 1})
	if err != nil {
		return 1, err
	}
	if err := in.esperarTareasPendientes(); err != nil {
		return 1, err
	}
	switch v := result.(type) {
	case int64:
		if v < 0 {
			return 1, nil
		}
		if v > 255 {
			return 255, nil
		}
		return int(v), nil
	case bool:
		if v {
			return 0, nil
		}
		return 1, nil
	case float64:
		return int(v), nil
	default:
		return 0, nil
	}
}

func checkSource(src string) error {
	prog, err := parseProgram(src)
	if err != nil {
		return err
	}
	return staticCheck(prog)
}

// runTests executes prueba/test blocks. Returns number of failures.
func runTests(src string, out, errOut io.Writer) (int, error) {
	return runTestsCaps(src, out, errOut, capabilities{})
}

func runTestsCaps(src string, out, errOut io.Writer, caps capabilities) (int, error) {
	prog, err := parseProgram(src)
	if err != nil {
		return 1, err
	}
	if len(prog.tests) == 0 {
		fmt.Fprintln(out, lang("Brakvo: no hay pruebas (prueba \"nombre\" { ... }) en el archivo.", "Brakvo: no tests (test \"name\" { ... }) in the file."))
		return 0, nil
	}
	failures := 0
	for _, t := range prog.tests {
		in := newInterpCaps(prog, out, errOut, caps)
		err := func() (err error) {
			defer func() {
				if r := recover(); r != nil {
					if e, ok := r.(error); ok {
						err = e
					} else {
						panic(r)
					}
				}
			}()
			if err := in.execBlock(prog.top, in.global); err != nil {
				return err
			}
			in.returning, in.retVal = false, nil
			err = in.execBlock(t.body, newEnv(in.global))
			in.returning, in.retVal = false, nil
			return err
		}()
		if err != nil {
			failures++
			fmt.Fprintf(out, lang("✗ %s — %v\n", "✗ %s — %v\n"), t.name, err)
		} else {
			fmt.Fprintf(out, "✓ %s\n", t.name)
		}
	}
	fmt.Fprintf(out, lang("Brakvo: %d/%d pruebas pasaron.\n", "Brakvo: %d/%d tests passed.\n"), len(prog.tests)-failures, len(prog.tests))
	return failures, nil
}
