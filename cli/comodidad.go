// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import "strings"

// Etapa 2 — Comodidad (Python/Elixir hecha en Brakvo, sin puentes):
// operador en/in, rebanadas lista[1..3], comprensión [x para x en xs si c],
// encadenar con |> (desazucarado en el parser) y desestructurar en segun.
// Todo con la misma semántica en CLI, playground y compilado.

// containsValue: l en r — lista (igualdad profunda), mapa/estructura
// (clave/campo de texto), texto (subtexto) y rango ya materializado
// como lista por el evaluador de rangos.
func containsValue(l, r any, p pos) (any, error) {
	switch c := r.(type) {
	case []any:
		for _, item := range c {
			if valuesEqual(l, item) {
				return true, nil
			}
		}
		return false, nil
	case map[string]any:
		k, ok := l.(string)
		if !ok {
			return false, nil
		}
		_, ok = c[k]
		return ok, nil
	case *structVal:
		k, ok := l.(string)
		if !ok {
			return false, nil
		}
		_, ok = c.fields[k]
		return ok, nil
	case *moduleNS:
		k, ok := l.(string)
		if !ok {
			return false, nil
		}
		_, err := c.member(k, p)
		return err == nil, nil
	case string:
		s, ok := l.(string)
		if !ok {
			return nil, errfAt(p, "a la izquierda de en/in con un texto va un texto, no %s", "left of in with a string must be a string, not %s", typeName(l))
		}
		return strings.Contains(c, s), nil
	}
	return nil, errfAt(p, "no se puede usar en/in dentro de %s; usa una lista, un mapa o un texto", "cannot use in inside %s; use a list, a map or a string", typeName(r))
}

// sliceValue: lista[1..3] / lista[1..=3] / texto[0..2]. Índices negativos
// cuentan desde el final y los extremos se recortan al largo (como
// Python): nunca tumba por pasarse. Rango descendente devuelve el tramo
// al revés: lista[3..0] = [lista[3], lista[2], lista[1]].
func sliceValue(obj any, lo, hi int64, inclusive bool, p pos) (any, error) {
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
	case []any:
		n := int64(len(o))
		a, b := norm(lo, n), norm(hi, n)
		if inclusive && hi >= 0 && b < n {
			b++
		} else if inclusive && hi < 0 && b < n {
			b++
		}
		if a <= b {
			out := make([]any, b-a)
			copy(out, o[a:b])
			return out, nil
		}
		// descendente: de a bajando hasta b (exclusivo) o b inclusive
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
		return out, nil
	case string:
		runes := []rune(o)
		v, err := sliceValue(func() []any {
			out := make([]any, len(runes))
			for i, r := range runes {
				out[i] = string(r)
			}
			return out
		}(), lo, hi, inclusive, p)
		if err != nil {
			return nil, err
		}
		var sb strings.Builder
		for _, part := range v.([]any) {
			sb.WriteString(part.(string))
		}
		return sb.String(), nil
	}
	return nil, errfAt(p, "solo se puede rebanar una lista o un texto, no %s", "only a list or a string can be sliced, not %s", typeName(obj))
}

// matchPattern prueba la desestructuración contra el sujeto y devuelve
// los enlaces campo->valor si calza.
func matchPattern(c *matchCase, subject any) (map[string]any, bool) {
	binds := map[string]any{}
	switch s := subject.(type) {
	case *structVal:
		if c.patName != "" && c.patName != s.typeName {
			return nil, false
		}
		for _, f := range c.patFields {
			v, ok := s.fields[f.field]
			if !ok {
				return nil, false
			}
			binds[f.bind] = v
		}
		return binds, true
	case map[string]any:
		if c.patName != "" {
			return nil, false
		}
		for _, f := range c.patFields {
			v, ok := s[f.field]
			if !ok {
				return nil, false
			}
			binds[f.bind] = v
		}
		return binds, true
	}
	return nil, false
}

// Globales de comodidad pa' encadenar: lista |> filtrar(f) |> mapear(g)
// |> suma. Mismos nombres que la librería listas/estadistica.
func filtrarBuiltin(in *interp, args []any, p pos) (any, error) {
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
}

func mapearBuiltin(in *interp, args []any, p pos) (any, error) {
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
}

func reducirBuiltin(in *interp, args []any, p pos) (any, error) {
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
		acc = list[0]
		start = 1
	}
	for i := start; i < len(list); i++ {
		if err := in.step(p); err != nil {
			return nil, err
		}
		v, err := callCallback(in, fn, []any{acc, list[i], int64(i)}, p)
		if err != nil {
			return nil, err
		}
		acc = v
	}
	return acc, nil
}

func sumaBuiltin(in *interp, args []any, p pos) (any, error) {
	if err := needArgs("suma/sum", args, 1, 1, p); err != nil {
		return nil, err
	}
	if arr, ok := args[0].(*arregloVal); ok {
		return arr.suma(p) // contiguo: sin boxing ni pasos por elemento
	}
	nums, err := numList("suma/sum", args[0], p)
	if err != nil {
		return nil, err
	}
	total := 0.0
	for _, n := range nums {
		total += n
	}
	return numResult(total), nil
}
