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
	"reflect"
	"sort"
	"strconv"
	"strings"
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
	"continua": "continue", "mutable": "mut", "mueve": "move",
	"bucle": "loop", "falla": "fail", "intenta": "try", "captura": "catch",
	"nulo": "nil", "nada": "nil",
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
			for _, op := range []string{"..=", "->", "..", "==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", "%="} {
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
}
type memberExpr struct {
	base
	x    expr
	name string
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
	params []string
	body   []stmt
}
type structExpr struct {
	base
	name string
	keys []string
	vals []expr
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
type matchCase struct {
	vals []expr // nil = default
	body []stmt
	p    pos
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
	cond      expr
	then, els []stmt
}
type whileStmt struct {
	base
	cond expr
	body []stmt
}
type forStmt struct {
	base
	name string
	iter expr
	body []stmt
}
type loopStmt struct {
	base
	body []stmt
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
	body    []stmt
	errName string
	catch   []stmt
}
type blockStmt struct {
	base
	body []stmt
}

type funcDecl struct {
	name       string
	params     []string
	paramTypes []string
	retType    string
	body       []stmt
	p          pos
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
	prog = &program{funcs: map[string]*funcDecl{}, structs: map[string]*structDecl{}}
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
		case p.at("fn"):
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
			// Enum declarations are accepted; variants are plain values for now.
			for !p.at("{") && p.cur().kind != "eof" {
				p.next()
			}
			p.skipBalanced("{", "}")
		default:
			prog.top = append(prog.top, p.parseStmt())
		}
	}
	return prog, nil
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
	return normalizeType(name)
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
	return &funcDecl{name: name, params: params, paramTypes: paramTypes, retType: retType, body: body, p: start.p}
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
		return &ifStmt{base{t.p}, cond, then, els}
	case p.at("while"):
		p.next()
		cond := p.parseExpr()
		return &whileStmt{base{t.p}, cond, p.parseBlock()}
	case p.at("loop"):
		p.next()
		return &loopStmt{base{t.p}, p.parseBlock()}
	case p.at("for"):
		p.next()
		name := p.expectIdent().lit
		p.expect("in")
		iter := p.parseExpr()
		return &forStmt{base{t.p}, name, iter, p.parseBlock()}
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
			return &tryStmt{base{t.p}, body, errName, p.parseBlock()}
		}
		return &tryStmt{base{t.p}, body, errName, nil}
	case p.at("{"):
		return &blockStmt{base{t.p}, p.parseBlock()}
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
				mc.vals = append(mc.vals, p.parseExpr())
				for p.eat(",") {
					mc.vals = append(mc.vals, p.parseExpr())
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

func (p *parser) parseExpr() expr { return p.parseOr() }

func (p *parser) parseOr() expr {
	l := p.parseAnd()
	for p.at("||") {
		t := p.next()
		l = &binaryExpr{base{t.p}, "||", l, p.parseAnd()}
	}
	return l
}
func (p *parser) parseAnd() expr {
	l := p.parseEquality()
	for p.at("&&") {
		t := p.next()
		l = &binaryExpr{base{t.p}, "&&", l, p.parseEquality()}
	}
	return l
}
func (p *parser) parseEquality() expr {
	l := p.parseComparison()
	for p.at("==") || p.at("!=") {
		t := p.next()
		l = &binaryExpr{base{t.p}, t.lit, l, p.parseComparison()}
	}
	return l
}
func (p *parser) parseComparison() expr {
	l := p.parseRange()
	for p.at("<") || p.at(">") || p.at("<=") || p.at(">=") {
		// do not eat a generic argument list: name<Type>(...)
		t := p.next()
		l = &binaryExpr{base{t.p}, t.lit, l, p.parseRange()}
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
		l = &binaryExpr{base{t.p}, t.lit, l, p.parseMultiplicative()}
	}
	return l
}
func (p *parser) parseMultiplicative() expr {
	l := p.parseUnary()
	for p.at("*") || p.at("/") || p.at("%") {
		t := p.next()
		l = &binaryExpr{base{t.p}, t.lit, l, p.parseUnary()}
	}
	return l
}
func (p *parser) parseUnary() expr {
	if p.at("-") || p.at("!") || p.at("+") {
		t := p.next()
		return &unaryExpr{base{t.p}, t.lit, p.parseUnary()}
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
			x = &indexExpr{base{t.p}, x, idx}
		case p.at("."):
			p.next()
			name := p.expectIdent().lit
			x = &memberExpr{base{t.p}, x, name}
		case p.at("?"):
			p.next() // propagation marker: core values pass through unchanged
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
		var elems []expr
		for !p.at("]") {
			elems = append(elems, p.parseExpr())
			if !p.eat(",") {
				break
			}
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
	case p.at("fn"):
		p.next()
		params, _ := p.parseParams()
		if p.eat("->") {
			p.skipType("{")
		}
		return &fnExpr{base{t.p}, params, p.parseBlock()}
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

type env struct {
	vars   map[string]any
	consts map[string]bool
	parent *env
}

func newEnv(parent *env) *env {
	return &env{vars: map[string]any{}, consts: map[string]bool{}, parent: parent}
}
func (e *env) get(name string) (any, bool) {
	for cur := e; cur != nil; cur = cur.parent {
		if v, ok := cur.vars[name]; ok {
			return v, true
		}
	}
	return nil, false
}
func (e *env) set(name string, v any, p pos) error {
	for cur := e; cur != nil; cur = cur.parent {
		if _, ok := cur.vars[name]; ok {
			if cur.consts[name] {
				return errfAt(p, "no se puede cambiar la constante %q", "cannot change constant %q", name)
			}
			cur.vars[name] = v
			return nil
		}
	}
	return errfAt(p, "nombre no declarado: %q (decláralo con sea/let)", "undeclared name: %q (declare it with let/sea)", name)
}

type closure struct {
	params []string
	body   []stmt
	env    *env
	name   string
}
type builtin func(in *interp, args []any, p pos) (any, error)

type interp struct {
	out      io.Writer
	errOut   io.Writer
	prog     *program
	global   *env
	steps    int
	maxSteps int
	depth    int
	caps     capabilities
	db       *brakvoDB
}

type returnSignal struct{ v any }
type breakSignal struct{}
type continueSignal struct{}

func (in *interp) step(p pos) error {
	in.steps++
	if in.steps > in.maxSteps {
		return errAt(p, "límite de pasos alcanzado (posible bucle infinito)", "step limit reached (possible infinite loop)")
	}
	return nil
}

func formatValue(v any) string {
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
		return strconv.FormatFloat(x, 'g', -1, 64)
	case string:
		return x
	case []any:
		parts := make([]string, len(x))
		for i, e := range x {
			parts[i] = formatValue(e)
		}
		return "[" + strings.Join(parts, ", ") + "]"
	case map[string]any:
		keys := make([]string, 0, len(x))
		for k := range x {
			keys = append(keys, k)
		}
		sort.Strings(keys)
		parts := make([]string, 0, len(keys))
		for _, k := range keys {
			parts = append(parts, k+": "+formatValue(x[k]))
		}
		return "{" + strings.Join(parts, ", ") + "}"
	case *structVal:
		parts := make([]string, 0, len(x.order))
		for _, k := range x.order {
			parts = append(parts, k+": "+formatValue(x.fields[k]))
		}
		return x.typeName + "{" + strings.Join(parts, ", ") + "}"
	case *closure:
		return lang("<funcion ", "<fn ") + x.name + ">"
	case builtin:
		return lang("<funcion nativa>", "<native fn>")
	default:
		return fmt.Sprintf("%v", v)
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
	case map[string]any:
		return lang("mapa", "map")
	case *structVal:
		return x.typeName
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
	if af, ok := toFloat(a); ok {
		if bf, ok := toFloat(b); ok {
			return af == bf
		}
		return false
	}
	return reflect.DeepEqual(a, b)
}

func (in *interp) makeGlobal() {
	g := newEnv(nil)
	in.global = g
	printFn := func(newline bool) builtin {
		return func(in *interp, args []any, p pos) (any, error) {
			parts := make([]string, len(args))
			for i, a := range args {
				parts[i] = formatValue(a)
			}
			s := strings.Join(parts, " ")
			if newline {
				s += "\n"
			}
			_, err := io.WriteString(in.out, s)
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
	installBatteries(in, g)
	for name, fn := range in.prog.funcs {
		g.vars[name] = &closure{fn.params, fn.body, g, name}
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
	case map[string]any:
		return int64(len(x)), nil
	case *structVal:
		return int64(len(x.fields)), nil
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
	if hi-lo > 1_000_000 || hi < lo {
		if hi < lo {
			return []any{}, nil
		}
		return nil, errAt(p, "rango demasiado grande", "range too large")
	}
	out := make([]any, 0, hi-lo)
	for i := lo; i < hi; i++ {
		out = append(out, i)
	}
	return out, nil
}

func (in *interp) execBlock(body []stmt, e *env) (err error) {
	for _, s := range body {
		if err := in.exec(s, e); err != nil {
			return err
		}
	}
	return nil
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
		if st.name != "_" {
			e.vars[st.name] = v
			if st.isCon {
				e.consts[st.name] = true
			}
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
		panic(returnSignal{v})
	case *ifStmt:
		cond, err := in.eval(st.cond, e)
		if err != nil {
			return err
		}
		if truthy(cond) {
			return in.execBlock(st.then, newEnv(e))
		}
		return in.execBlock(st.els, newEnv(e))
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
			if sig := in.execLoopBody(st.body, e); sig != nil {
				if _, isBreak := sig.(breakSignal); isBreak {
					return nil
				}
				if _, isCont := sig.(continueSignal); isCont {
					continue
				}
				return sig.(error)
			}
		}
	case *loopStmt:
		for {
			if err := in.step(st.p); err != nil {
				return err
			}
			if sig := in.execLoopBody(st.body, e); sig != nil {
				if _, isBreak := sig.(breakSignal); isBreak {
					return nil
				}
				if _, isCont := sig.(continueSignal); isCont {
					continue
				}
				return sig.(error)
			}
		}
	case *forStmt:
		iter, err := in.eval(st.iter, e)
		if err != nil {
			return err
		}
		items, err := iterable(iter, st.p)
		if err != nil {
			return err
		}
		for _, item := range items {
			if err := in.step(st.p); err != nil {
				return err
			}
			child := newEnv(e)
			child.vars[st.name] = item
			if sig := in.execLoopBody(st.body, child); sig != nil {
				if _, isBreak := sig.(breakSignal); isBreak {
					return nil
				}
				if _, isCont := sig.(continueSignal); isCont {
					continue
				}
				return sig.(error)
			}
		}
		return nil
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
					return in.execBlock(c.body, newEnv(e))
				}
			}
		}
		if def != nil {
			return in.execBlock(def.body, newEnv(e))
		}
		return nil
	case *blockStmt:
		return in.execBlock(st.body, newEnv(e))
	case *exprStmt:
		_, err := in.eval(st.x, e)
		return err
	}
	return errAt(s.stmtPos(), "instrucción no soportada", "unsupported statement")
}

// execLoopBody converts break/continue panics into signals; other panics pass through.
func (in *interp) execLoopBody(body []stmt, e *env) (sig any) {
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
	if err := in.execBlock(body, newEnv(e)); err != nil {
		return err
	}
	return nil
}

func (in *interp) execTry(st *tryStmt, e *env) (err error) {
	defer func() {
		if r := recover(); r != nil {
			switch v := r.(type) {
			case returnSignal, breakSignal, continueSignal:
				panic(r)
			case error:
				if st.catch == nil {
					err = v
					return
				}
				child := newEnv(e)
				child.vars[st.errName] = v.Error()
				err = in.execBlock(st.catch, child)
			default:
				panic(r)
			}
		}
	}()
	err = in.execBlock(st.body, newEnv(e))
	if err != nil && st.catch != nil {
		child := newEnv(e)
		child.vars[st.errName] = err.Error()
		return in.execBlock(st.catch, child)
	}
	return err
}

func iterable(v any, p pos) ([]any, error) {
	switch x := v.(type) {
	case []any:
		return x, nil
	case string:
		var out []any
		for _, r := range x {
			out = append(out, string(r))
		}
		return out, nil
	case map[string]any:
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
		return e.set(t.name, v, t.p)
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
		for _, part := range ex.parts {
			if s, ok := part.(string); ok {
				sb.WriteString(s)
			} else {
				v, err := in.eval(part.(expr), e)
				if err != nil {
					return nil, err
				}
				sb.WriteString(formatValue(v))
			}
			if sb.Len() > 10_000_000 {
				return nil, errAt(ex.p, "texto demasiado grande", "string too large")
			}
		}
		return sb.String(), nil
	case *varExpr:
		if v, ok := e.get(ex.name); ok {
			return v, nil
		}
		if ex.name == "sql" || ex.name == "sqlite" {
			return nil, errAt(ex.p, "no hay SQLite en Brakvo; usa bd.* (almacén embebido propio) con --permitir-archivos=RUTA", "there is no SQLite in Brakvo; use bd.* (built-in embedded store) with --permitir-archivos=PATH")
		}
		return nil, errfAt(ex.p, "nombre no declarado: %q", "undeclared name: %q", ex.name)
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
		end := hiI
		if ex.inclusive {
			end++
		}
		if end-loI > 1_000_000 {
			return nil, errAt(ex.p, "rango demasiado grande", "range too large")
		}
		var out []any
		for i := loI; i < end; i++ {
			out = append(out, i)
		}
		if out == nil {
			out = []any{}
		}
		return out, nil
	case *arrayExpr:
		out := make([]any, 0, len(ex.elems))
		for _, el := range ex.elems {
			v, err := in.eval(el, e)
			if err != nil {
				return nil, err
			}
			out = append(out, v)
		}
		return out, nil
	case *mapExpr:
		out := map[string]any{}
		for i, k := range ex.keys {
			v, err := in.eval(ex.vals[i], e)
			if err != nil {
				return nil, err
			}
			out[k] = v
		}
		return out, nil
	case *indexExpr:
		obj, err := in.eval(ex.x, e)
		if err != nil {
			return nil, err
		}
		idx, err := in.eval(ex.idx, e)
		if err != nil {
			return nil, err
		}
		switch o := obj.(type) {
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
		case string:
			i, ok := idx.(int64)
			runes := []rune(o)
			if !ok || i < 0 || i >= int64(len(runes)) {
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
		if sv, ok := obj.(*structVal); ok {
			if v, ok := sv.fields[ex.name]; ok {
				return v, nil
			}
			return nil, errfAt(ex.p, "%s no tiene el campo %q", "%s has no field %q", sv.typeName, ex.name)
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
		return &closure{ex.params, ex.body, e, "anonima"}, nil
	case *callExpr:
		fn, err := in.eval(ex.fn, e)
		if err != nil {
			return nil, err
		}
		args := make([]any, 0, len(ex.args))
		for _, a := range ex.args {
			v, err := in.eval(a, e)
			if err != nil {
				return nil, err
			}
			args = append(args, v)
		}
		return in.call(fn, args, ex.p)
	}
	return nil, errAt(x.exprPos(), "expresión no soportada", "unsupported expression")
}

func (in *interp) binary(op string, l, r any, p pos) (any, error) {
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
				return l.(int64) / r.(int64), nil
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
	case *closure:
		if len(args) != len(f.params) {
			return nil, errfAt(p, "%s espera %d argumentos y recibió %d", "%s expects %d arguments and got %d", f.name, len(f.params), len(args))
		}
		if in.depth >= 1000 {
			return nil, errAt(p, "recursión demasiado profunda", "recursion too deep")
		}
		in.depth++
		defer func() { in.depth-- }()
		child := newEnv(f.env)
		for i, name := range f.params {
			child.vars[name] = args[i]
		}
		defer func() {
			if r := recover(); r != nil {
				if ret, ok := r.(returnSignal); ok {
					result, err = ret.v, nil
				} else {
					panic(r)
				}
			}
		}()
		if err := in.execBlock(f.body, child); err != nil {
			return nil, err
		}
		return nil, nil
	}
	return nil, errfAt(p, "%s no es una función", "%s is not a function", typeName(fn))
}

// ---------- Entry points ----------

func newInterp(prog *program, out, errOut io.Writer) *interp {
	return newInterpCaps(prog, out, errOut, capabilities{})
}

func newInterpCaps(prog *program, out, errOut io.Writer, caps capabilities) *interp {
	in := &interp{out: out, errOut: errOut, prog: prog, maxSteps: 10_000_000, caps: caps}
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
	mainFn, ok := in.global.vars["main"]
	if !ok {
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
					if ret, ok := r.(returnSignal); ok {
						_ = ret
						err = nil
					} else if e, ok := r.(error); ok {
						err = e
					} else {
						panic(r)
					}
				}
			}()
			if err := in.execBlock(prog.top, in.global); err != nil {
				return err
			}
			return in.execBlock(t.body, newEnv(in.global))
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
