// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

import "strings"

// Tipos graduales de Brakvo 0.4: estructuras tipadas y chequeo estático en
// `verificar` solo cuando el tipo se conoce; lo dinámico sigue válido.

func normalizeType(name string) string {
	switch strings.ToLower(name) {
	case "texto", "string", "str", "cadena":
		return "texto"
	case "entero", "int", "i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64", "uint":
		return "entero"
	case "decimal", "float", "f32", "f64", "double":
		return "decimal"
	case "booleano", "bool", "boolean":
		return "booleano"
	case "lista", "array", "vec", "vector":
		return "lista"
	case "mapa", "map", "dict", "diccionario":
		return "mapa"
	case "nulo", "nil", "null", "void", "nada", "unit":
		return "nulo"
	case "cualquiera", "any", "dinamico", "dynamic", "":
		return ""
	default:
		return name // nombre de estructura u otro tipo declarado
	}
}

func valueType(v any) string {
	switch x := v.(type) {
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
	case []any:
		return "lista"
	case map[string]any:
		return "mapa"
	case *structVal:
		return x.typeName
	case *resultVal:
		if x.err != nil {
			return "resultado"
		}
		return valueType(x.v) + "!"
	case *moduleNS:
		return "libreria"
	default:
		return "funcion"
	}
}

// typeCompatible: declarado vacío/desconocido acepta todo (gradual);
// entero puede subir a decimal; el resto exige coincidencia.
func typeCompatible(declared, actual string) bool {
	if declared == "" || actual == "" || actual == "desconocido" {
		return true
	}
	if declared == actual {
		return true
	}
	// texto? acepta texto y nulo; texto NO acepta nulo (nulo seguro)
	if strings.HasSuffix(declared, "?") {
		base := strings.TrimSuffix(declared, "?")
		return actual == "nulo" || typeCompatible(base, actual)
	}
	// entero! acepta entero (el retorno dentro de la función) y entero!
	if strings.HasSuffix(declared, "!") {
		base := strings.TrimSuffix(declared, "!")
		return typeCompatible(base, actual) || typeCompatible(base, strings.TrimSuffix(actual, "!"))
	}
	if declared == "decimal" && actual == "entero" {
		return true
	}
	return false
}
func stripOptional(t string) string {
	t = strings.TrimSuffix(t, "?")
	return strings.TrimSuffix(t, "!")
}

func checkValueType(declared string, v any) bool {
	return typeCompatible(declared, valueType(v))
}

func (in *interp) makeStruct(name string, vals map[string]any, p pos) (any, error) {
	sd, ok := in.prog.structs[name]
	if !ok {
		return nil, errfAt(p, "estructura no declarada: %q", "undeclared struct: %q", name)
	}
	known := map[string]structField{}
	order := make([]string, 0, len(sd.fields))
	for _, f := range sd.fields {
		known[f.name] = f
		order = append(order, f.name)
	}
	for k := range vals {
		if _, ok := known[k]; !ok {
			return nil, errfAt(p, "%s no tiene el campo %q", "%s has no field %q", name, k)
		}
	}
	fields := map[string]any{}
	for _, f := range sd.fields {
		v, present := vals[f.name]
		if !present {
			return nil, errfAt(p, "a %s le falta el campo %q", "%s is missing field %q", name, f.name)
		}
		if !checkValueType(f.typ, v) {
			return nil, errfAt(p, "el campo %q de %s espera %s y recibió %s", "field %q of %s expects %s and got %s", f.name, name, f.typ, valueType(v))
		}
		fields[f.name] = v
	}
	return &structVal{typeName: name, order: order, fields: fields}, nil
}

func makeStructConstructor(name string) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		sd := in.prog.structs[name]
		if sd == nil {
			return nil, errfAt(p, "estructura no declarada: %q", "undeclared struct: %q", name)
		}
		if len(args) == 1 {
			if m, ok := args[0].(map[string]any); ok {
				return in.makeStruct(name, m, p)
			}
		}
		if len(args) != len(sd.fields) {
			return nil, errfAt(p, "%s espera %d campos (%s) o un mapa, y recibió %d argumentos", "%s expects %d fields or a map, and got %d arguments", name, len(sd.fields), fieldNames(sd), len(args))
		}
		vals := map[string]any{}
		for i, f := range sd.fields {
			vals[f.name] = args[i]
		}
		return in.makeStruct(name, vals, p)
	}
}

func fieldNames(sd *structDecl) string {
	names := make([]string, len(sd.fields))
	for i, f := range sd.fields {
		names[i] = f.name
	}
	return strings.Join(names, ", ")
}

func (in *interp) setStructField(sv *structVal, field string, v any, p pos) error {
	sd := in.prog.structs[sv.typeName]
	if sd != nil {
		for _, f := range sd.fields {
			if f.name == field {
				if !checkValueType(f.typ, v) {
					return errfAt(p, "el campo %q de %s espera %s y recibió %s", "field %q of %s expects %s and got %s", field, sv.typeName, f.typ, valueType(v))
				}
				sv.fields[field] = v
				return nil
			}
		}
	}
	return errfAt(p, "%s no tiene el campo %q", "%s has no field %q", sv.typeName, field)
}

// ---------- Chequeo estático gradual ----------

type typeScope struct {
	vars   map[string]string
	parent *typeScope
}

func (s *typeScope) get(name string) (string, bool) {
	for c := s; c != nil; c = c.parent {
		if t, ok := c.vars[name]; ok {
			return t, true
		}
	}
	return "", false
}

type checker struct {
	prog    *program
	retType string
}

func staticCheck(prog *program) error {
	c := &checker{prog: prog}
	global := &typeScope{vars: map[string]string{}}
	for name := range prog.structs {
		global.vars[name] = "funcion"
	}
	if err := c.checkBlock(prog.top, global); err != nil {
		return err
	}
	for _, fn := range prog.funcs {
		scope := &typeScope{vars: map[string]string{}, parent: global}
		for i, param := range fn.params {
			t := ""
			if i < len(fn.paramTypes) {
				t = fn.paramTypes[i]
			}
			scope.vars[param] = t
		}
		c.retType = fn.retType
		if err := c.checkBlock(fn.body, scope); err != nil {
			return err
		}
	}
	c.retType = ""
	for _, t := range prog.tests {
		if err := c.checkBlock(t.body, &typeScope{vars: map[string]string{}, parent: global}); err != nil {
			return err
		}
	}
	return nil
}

func isNumber(t string) bool { return t == "entero" || t == "decimal" }

func (c *checker) checkBlock(body []stmt, scope *typeScope) error {
	for _, s := range body {
		if err := c.checkStmt(s, scope); err != nil {
			return err
		}
	}
	return nil
}

func (c *checker) childBlock(body []stmt, scope *typeScope) error {
	return c.checkBlock(body, &typeScope{vars: map[string]string{}, parent: scope})
}

func (c *checker) checkStmt(s stmt, scope *typeScope) error {
	switch st := s.(type) {
	case *letStmt:
		t := ""
		if st.value != nil {
			var err error
			t, err = c.infer(st.value, scope)
			if err != nil {
				return err
			}
		}
		if st.typ != "" && !typeCompatible(st.typ, t) {
			return errfAt(st.p, "%q se declaró %s pero el valor es %s", "%q was declared %s but the value is %s", st.name, st.typ, t)
		}
		if st.typ != "" {
			scope.vars[st.name] = st.typ
		} else {
			scope.vars[st.name] = t
		}
	case *assignStmt:
		vt, err := c.infer(st.value, scope)
		if err != nil {
			return err
		}
		if st.op != "=" {
			tt, err := c.infer(st.target, scope)
			if err != nil {
				return err
			}
			if _, err := c.binaryType(strings.TrimSuffix(st.op, "="), tt, vt, st.p); err != nil {
				return err
			}
			return nil
		}
		switch target := st.target.(type) {
		case *varExpr:
			if known, ok := scope.get(target.name); ok && known != "" && !typeCompatible(known, vt) {
				return errfAt(st.p, "no se puede asignar %s a %q que es %s", "cannot assign %s to %q which is %s", vt, target.name, known)
			}
		case *memberExpr:
			ot, err := c.infer(target.x, scope)
			if err != nil {
				return err
			}
			if sd := c.prog.structs[ot]; sd != nil {
				found := false
				for _, f := range sd.fields {
					if f.name == target.name {
						found = true
						if !typeCompatible(f.typ, vt) {
							return errfAt(st.p, "el campo %q de %s espera %s y recibió %s", "field %q of %s expects %s and got %s", target.name, ot, f.typ, vt)
						}
					}
				}
				if !found {
					return errfAt(st.p, "%s no tiene el campo %q", "%s has no field %q", ot, target.name)
				}
			}
		default:
			if _, err := c.infer(st.target, scope); err != nil {
				return err
			}
		}
	case *returnStmt:
		t := "nulo"
		if st.value != nil {
			var err error
			t, err = c.infer(st.value, scope)
			if err != nil {
				return err
			}
		}
		if c.retType != "" && !typeCompatible(c.retType, t) {
			return errfAt(st.p, "la función declara retornar %s pero retorna %s", "function declares return %s but returns %s", c.retType, t)
		}
	case *ifStmt:
		if _, err := c.infer(st.cond, scope); err != nil {
			return err
		}
		if err := c.childBlock(st.then, scope); err != nil {
			return err
		}
		return c.childBlock(st.els, scope)
	case *whileStmt:
		if _, err := c.infer(st.cond, scope); err != nil {
			return err
		}
		return c.childBlock(st.body, scope)
	case *loopStmt:
		return c.childBlock(st.body, scope)
	case *forStmt:
		it, err := c.infer(st.iter, scope)
		if err != nil {
			return err
		}
		child := &typeScope{vars: map[string]string{}, parent: scope}
		if _, isRange := st.iter.(*rangeExpr); isRange {
			child.vars[st.name] = "entero"
		} else if it == "texto" {
			child.vars[st.name] = "texto"
		} else {
			child.vars[st.name] = ""
		}
		return c.checkBlock(st.body, child)
	case *matchStmt:
		if _, err := c.infer(st.subject, scope); err != nil {
			return err
		}
		for _, mc := range st.cases {
			for _, v := range mc.vals {
				if _, err := c.infer(v, scope); err != nil {
					return err
				}
			}
			if mc.pat {
				child := &typeScope{vars: map[string]string{}, parent: scope}
				for _, f := range mc.patFields {
					child.vars[f.bind] = ""
				}
				if err := c.checkBlock(mc.body, child); err != nil {
					return err
				}
				continue
			}
			if err := c.childBlock(mc.body, scope); err != nil {
				return err
			}
		}
	case *tryStmt:
		if err := c.childBlock(st.body, scope); err != nil {
			return err
		}
		child := &typeScope{vars: map[string]string{st.errName: "texto"}, parent: scope}
		return c.checkBlock(st.catch, child)
	case *blockStmt:
		return c.childBlock(st.body, scope)
	case *assertStmt:
		_, err := c.infer(st.x, scope)
		return err
	case *failStmt:
		_, err := c.infer(st.x, scope)
		return err
	case *exprStmt:
		_, err := c.infer(st.x, scope)
		return err
	}
	return nil
}

func (c *checker) binaryType(op, l, r string, p pos) (string, error) {
	known := func(t string) bool { return t != "" && t != "desconocido" }
	if op == "?:" {
		if l == "nulo" {
			return r, nil
		}
		base := stripOptional(l)
		if base != "" && r != "" && r != "nulo" && !typeCompatible(base, r) && !typeCompatible(r, base) {
			return "", errfAt(p, "?: mezcla %s con %s; la alternativa debe ser del mismo tipo", "?: mixes %s with %s; the fallback must be the same type", l, r)
		}
		return base, nil
	}
	if (strings.HasSuffix(l, "?") || strings.HasSuffix(r, "?")) && op != "==" && op != "!=" {
		return "", errfAt(p, "valor que puede faltar (%s) en operación %s; usa ?: para dar una alternativa primero", "possibly-missing value (%s) in %s operation; use ?: to provide a fallback first", l, op)
	}
	switch op {
	case "&&", "||":
		return "booleano", nil
	case "==", "!=", "in":
		return "booleano", nil
	case "<", ">", "<=", ">=":
		if known(l) && known(r) && !((isNumber(l) && isNumber(r)) || (l == "texto" && r == "texto")) {
			return "", errfAt(p, "no se puede comparar %s con %s", "cannot compare %s with %s", l, r)
		}
		return "booleano", nil
	case "+":
		if l == "texto" || r == "texto" {
			return "texto", nil
		}
		if l == "lista" && r == "lista" {
			return "lista", nil
		}
		if known(l) && known(r) {
			if isNumber(l) && isNumber(r) {
				if l == "decimal" || r == "decimal" {
					return "decimal", nil
				}
				return "entero", nil
			}
			return "", errfAt(p, "no se puede sumar %s y %s", "cannot add %s and %s", l, r)
		}
		return "", nil
	case "-", "*", "/", "%":
		if known(l) && known(r) {
			if isNumber(l) && isNumber(r) {
				if l == "decimal" || r == "decimal" {
					return "decimal", nil
				}
				return "entero", nil
			}
			return "", errfAt(p, "no se puede aplicar %s entre %s y %s", "cannot apply %s between %s and %s", op, l, r)
		}
		return "", nil
	}
	return "", nil
}

var builtinReturnTypes = map[string]string{
	"imprimir": "nulo", "print": "nulo", "println": "nulo", "escribir": "nulo", "write": "nulo",
	"largo": "entero", "len": "entero", "texto": "texto", "str": "texto",
	"entero": "entero", "int": "entero", "decimal": "decimal", "float": "decimal",
	"tipo": "texto", "type": "texto", "agregar": "lista", "push": "lista",
	"claves": "lista", "keys": "lista", "rango": "lista", "range": "lista",
	"filtrar": "lista", "filter": "lista", "mapear": "lista", "map": "lista",
}

func (c *checker) infer(x expr, scope *typeScope) (string, error) {
	switch ex := x.(type) {
	case *litExpr:
		return valueType(ex.v), nil
	case *strExpr:
		for _, part := range ex.parts {
			if e, ok := part.(expr); ok {
				if _, err := c.infer(e, scope); err != nil {
					return "", err
				}
			}
		}
		return "texto", nil
	case *varExpr:
		if t, ok := scope.get(ex.name); ok {
			return t, nil
		}
		return "", nil
	case *unaryExpr:
		t, err := c.infer(ex.x, scope)
		if err != nil {
			return "", err
		}
		if ex.op == "!" {
			return "booleano", nil
		}
		if ex.op == "-" && t != "" && !isNumber(t) {
			return "", errfAt(ex.p, "no se puede negar %s", "cannot negate %s", t)
		}
		return t, nil
	case *binaryExpr:
		l, err := c.infer(ex.l, scope)
		if err != nil {
			return "", err
		}
		r, err := c.infer(ex.r, scope)
		if err != nil {
			return "", err
		}
		return c.binaryType(ex.op, l, r, ex.p)
	case *rangeExpr:
		if _, err := c.infer(ex.lo, scope); err != nil {
			return "", err
		}
		if _, err := c.infer(ex.hi, scope); err != nil {
			return "", err
		}
		return "lista", nil
	case *comprExpr:
		if _, err := c.infer(ex.iter, scope); err != nil {
			return "", err
		}
		child := &typeScope{vars: map[string]string{ex.name: ""}, parent: scope}
		if ex.cond != nil {
			if _, err := c.infer(ex.cond, child); err != nil {
				return "", err
			}
		}
		if _, err := c.infer(ex.elem, child); err != nil {
			return "", err
		}
		return "lista", nil
	case *arrayExpr:
		for _, e := range ex.elems {
			if _, err := c.infer(e, scope); err != nil {
				return "", err
			}
		}
		return "lista", nil
	case *mapExpr:
		for _, e := range ex.vals {
			if _, err := c.infer(e, scope); err != nil {
				return "", err
			}
		}
		return "mapa", nil
	case *structExpr:
		sd := c.prog.structs[ex.name]
		if sd == nil {
			return ex.name, nil
		}
		seen := map[string]bool{}
		for i, k := range ex.keys {
			vt, err := c.infer(ex.vals[i], scope)
			if err != nil {
				return "", err
			}
			seen[k] = true
			found := false
			for _, f := range sd.fields {
				if f.name == k {
					found = true
					if !typeCompatible(f.typ, vt) {
						return "", errfAt(ex.p, "el campo %q de %s espera %s y recibió %s", "field %q of %s expects %s and got %s", k, ex.name, f.typ, vt)
					}
				}
			}
			if !found {
				return "", errfAt(ex.p, "%s no tiene el campo %q", "%s has no field %q", ex.name, k)
			}
		}
		for _, f := range sd.fields {
			if !seen[f.name] {
				return "", errfAt(ex.p, "a %s le falta el campo %q", "%s is missing field %q", ex.name, f.name)
			}
		}
		return ex.name, nil
	case *tryExpr:
		t, err := c.infer(ex.x, scope)
		if err != nil {
			return "", err
		}
		return stripOptional(t), nil
	case *awaitExpr:
		// esperar tarea da el tipo del resultado (desconocido aquí);
		// se revisa la expresión de adentro.
		if _, err := c.infer(ex.x, scope); err != nil {
			return "", err
		}
		return "", nil
	case *spawnExpr:
		if ex.call != nil {
			if _, err := c.infer(ex.call, scope); err != nil {
				return "", err
			}
		}
		if ex.body != nil {
			if err := c.childBlock(ex.body, scope); err != nil {
				return "", err
			}
		}
		return "tarea", nil
	case *indexExpr:
		ot, err := c.infer(ex.x, scope)
		if err != nil {
			return "", err
		}
		if _, err := c.infer(ex.idx, scope); err != nil {
			return "", err
		}
		if ot == "texto" || ot == "texto?" {
			if ex.safe {
				return "texto?", nil
			}
			return "texto", nil
		}
		return "", nil
	case *memberExpr:
		ot, err := c.infer(ex.x, scope)
		if err != nil {
			return "", err
		}
		if sd := c.prog.structs[strings.TrimSuffix(ot, "?")]; sd != nil {
			for _, f := range sd.fields {
				if f.name == ex.name {
					if ex.safe && f.typ != "" && !strings.HasSuffix(f.typ, "?") {
						return f.typ + "?", nil
					}
					return f.typ, nil
				}
			}
			var names []string
			for _, f := range sd.fields {
				names = append(names, f.name)
			}
			return "", errfAt(ex.p, "%s no tiene el campo %q%s", "%s has no field %q%s", ot, ex.name, suggestSuffix(ex.name, names))
		}
		if ex.name == "largo" || ex.name == "len" || ex.name == "length" {
			if ex.safe {
				return "entero?", nil
			}
			return "entero", nil
		}
		return "", nil
	case *fnExpr:
		child := &typeScope{vars: map[string]string{}, parent: scope}
		for _, param := range ex.params {
			child.vars[param] = ""
		}
		saved := c.retType
		c.retType = ""
		err := c.checkBlock(ex.body, child)
		c.retType = saved
		if err != nil {
			return "", err
		}
		return "funcion", nil
	case *callExpr:
		argTypes := make([]string, len(ex.args))
		for i, a := range ex.args {
			t, err := c.infer(a, scope)
			if err != nil {
				return "", err
			}
			argTypes[i] = t
		}
		if v, ok := ex.fn.(*varExpr); ok {
			if sd := c.prog.structs[v.name]; sd != nil {
				if len(ex.args) == 1 {
					if m, ok := ex.args[0].(*mapExpr); ok {
						return c.infer(&structExpr{base: ex.base, name: v.name, keys: m.keys, vals: m.vals}, scope)
					}
					return v.name, nil
				}
				if len(ex.args) == len(sd.fields) {
					for i, f := range sd.fields {
						if !typeCompatible(f.typ, argTypes[i]) {
							return "", errfAt(ex.p, "el campo %q de %s espera %s y recibió %s", "field %q of %s expects %s and got %s", f.name, v.name, f.typ, argTypes[i])
						}
					}
				}
				return v.name, nil
			}
			if fn := c.prog.funcs[v.name]; fn != nil {
				for i, pt := range fn.paramTypes {
					if i < len(argTypes) && pt != "" && !typeCompatible(pt, argTypes[i]) {
						return "", errfAt(ex.p, "%s espera %s en el argumento %d y recibió %s", "%s expects %s for argument %d and got %s", v.name, pt, i+1, argTypes[i])
					}
				}
				return fn.retType, nil
			}
			if rt, ok := builtinReturnTypes[v.name]; ok {
				return rt, nil
			}
			if v.name == "absoluto" || v.name == "abs" || v.name == "minimo" || v.name == "min" || v.name == "maximo" || v.name == "max" {
				if len(argTypes) > 0 {
					return argTypes[0], nil
				}
			}
		}
		if _, err := c.infer(ex.fn, scope); err != nil {
			return "", err
		}
		return "", nil
	}
	return "", nil
}
