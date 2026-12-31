// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Etapa 4 — Bibliotecas propias (2026-12-29): patrones, datos, vectores,
// csv y hash, hechas dentro de Brakvo (sin puentes ni FFI), más fechas
// con zona horaria. Todo puro: no toca red, archivos ni entorno, así que
// no necesita capacidades. Mismo resultado en CLI y playground
// (docs/brakvo-engine.js); el compilado embebe este mismo intérprete.
//
// Seguridad: patrones usa RE2 (regexp de Go), tiempo lineal, sin
// backtracking catastrófico; límites de tamaño en patrón y texto.

import (
	"bytes"
	"crypto/hmac"
	"crypto/sha256"
	"crypto/sha512"
	"crypto/subtle"
	"encoding/base64"
	"encoding/csv"
	"encoding/hex"
	"math"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---------- patrones / patterns ----------

var patronCache sync.Map // string -> *regexp.Regexp

func compilarPatron(name, patron string, p pos) (*regexp.Regexp, error) {
	if len(patron) > 1000 {
		return nil, errAt(p, "patrón demasiado largo (máx 1000 caracteres)", "pattern too long (max 1000 characters)")
	}
	if v, ok := patronCache.Load(patron); ok {
		return v.(*regexp.Regexp), nil
	}
	re, err := regexp.Compile(patron)
	if err != nil {
		return nil, errfAt(p, "patrón inválido: %s", "invalid pattern: %s", err.Error())
	}
	patronCache.Store(patron, re)
	return re, nil
}

func patronArgs(name string, args []any, p pos) (*regexp.Regexp, string, error) {
	if err := needArgs(name, args, 2, 2, p); err != nil {
		return nil, "", err
	}
	patron, err := needStr(name, args[0], p)
	if err != nil {
		return nil, "", err
	}
	texto, err := needStr(name, args[1], p)
	if err != nil {
		return nil, "", err
	}
	if len(texto) > maxLibString {
		return nil, "", errAt(p, "texto demasiado largo para patrones", "text too long for patterns")
	}
	re, err := compilarPatron(name, patron, p)
	return re, texto, err
}

var libPatronesFuncs = []libFunc{
	{"coincide", "matches", func(in *interp, args []any, p pos) (any, error) {
		re, texto, err := patronArgs("coincide/matches", args, p)
		if err != nil {
			return nil, err
		}
		return re.MatchString(texto), nil
	}},
	{"buscar", "find", func(in *interp, args []any, p pos) (any, error) {
		re, texto, err := patronArgs("buscar/find", args, p)
		if err != nil {
			return nil, err
		}
		m := re.FindString(texto)
		if m == "" && !re.MatchString(texto) {
			return nil, nil
		}
		return m, nil
	}},
	{"buscar_todos", "find_all", func(in *interp, args []any, p pos) (any, error) {
		re, texto, err := patronArgs("buscar_todos/find_all", args, p)
		if err != nil {
			return nil, err
		}
		out := []any{}
		for _, m := range re.FindAllString(texto, maxLibList) {
			out = append(out, m)
		}
		return out, nil
	}},
	{"grupos", "groups", func(in *interp, args []any, p pos) (any, error) {
		re, texto, err := patronArgs("grupos/groups", args, p)
		if err != nil {
			return nil, err
		}
		m := re.FindStringSubmatch(texto)
		if m == nil {
			return nil, nil
		}
		out := make([]any, len(m))
		for i, g := range m {
			out[i] = g
		}
		return out, nil
	}},
	{"reemplazar", "replace", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("reemplazar/replace", args, 3, 3, p); err != nil {
			return nil, err
		}
		re, texto, err := patronArgs("reemplazar/replace", args[:2], p)
		if err != nil {
			return nil, err
		}
		reemplazo, err := needStr("reemplazar/replace", args[2], p)
		if err != nil {
			return nil, err
		}
		return re.ReplaceAllString(texto, reemplazo), nil
	}},
	{"dividir", "split", func(in *interp, args []any, p pos) (any, error) {
		re, texto, err := patronArgs("dividir/split", args, p)
		if err != nil {
			return nil, err
		}
		partes := re.Split(texto, -1)
		if len(partes) > maxLibList {
			return nil, errAt(p, "demasiadas partes al dividir", "too many parts when splitting")
		}
		out := make([]any, len(partes))
		for i, s := range partes {
			out[i] = s
		}
		return out, nil
	}},
}

// ---------- datos / data (consultas sobre listas de mapas) ----------

func campoDe(name string, fila any, campo string, p pos) (any, error) {
	m, ok := fila.(map[string]any)
	if !ok {
		return nil, errfAt(p, "%s espera filas que sean mapas, recibió %s", "%s expects rows that are maps, got %s", name, typeName(fila))
	}
	v, ok := m[campo]
	if !ok {
		return nil, errfAt(p, "la fila no tiene el campo %q", "row has no field %q", campo)
	}
	return v, nil
}

func compararValores(a, b any) (int, bool) {
	if fa, ok := toFloat(a); ok {
		if fb, ok := toFloat(b); ok {
			switch {
			case fa < fb:
				return -1, true
			case fa > fb:
				return 1, true
			}
			return 0, true
		}
	}
	sa, oka := a.(string)
	sb, okb := b.(string)
	if oka && okb {
		return strings.Compare(sa, sb), true
	}
	return 0, false
}

var libDatosFuncs []libFunc

func init() {
	libDatosFuncs = []libFunc{
		{"donde", "where", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("donde/where", args, 2, 2, p); err != nil {
				return nil, err
			}
			lista, err := needList("donde/where", args[0], p)
			if err != nil {
				return nil, err
			}
			fn, err := needCallable("donde/where", args[1], p)
			if err != nil {
				return nil, err
			}
			out := []any{}
			for i, fila := range lista {
				ok, err := callCallback(in, fn, []any{fila, int64(i)}, p)
				if err != nil {
					return nil, err
				}
				if truthy(ok) {
					out = append(out, fila)
				}
			}
			return out, nil
		}},
		{"seleccionar", "select", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("seleccionar/select", args, 2, 64, p); err != nil {
				return nil, err
			}
			lista, err := needList("seleccionar/select", args[0], p)
			if err != nil {
				return nil, err
			}
			campos := make([]string, 0, len(args)-1)
			for _, a := range args[1:] {
				c, err := needStr("seleccionar/select", a, p)
				if err != nil {
					return nil, err
				}
				campos = append(campos, c)
			}
			out := make([]any, 0, len(lista))
			for _, fila := range lista {
				nueva := map[string]any{}
				for _, c := range campos {
					v, err := campoDe("seleccionar/select", fila, c, p)
					if err != nil {
						return nil, err
					}
					nueva[c] = v
				}
				out = append(out, nueva)
			}
			return out, nil
		}},
		{"ordenar_por", "sort_by", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("ordenar_por/sort_by", args, 2, 3, p); err != nil {
				return nil, err
			}
			lista, err := needList("ordenar_por/sort_by", args[0], p)
			if err != nil {
				return nil, err
			}
			campo, err := needStr("ordenar_por/sort_by", args[1], p)
			if err != nil {
				return nil, err
			}
			desc := len(args) == 3 && truthy(args[2])
			claves := make([]any, len(lista))
			for i, fila := range lista {
				if claves[i], err = campoDe("ordenar_por/sort_by", fila, campo, p); err != nil {
					return nil, err
				}
			}
			idx := make([]int, len(lista))
			for i := range idx {
				idx[i] = i
			}
			var sortErr error
			sort.SliceStable(idx, func(a, b int) bool {
				c, ok := compararValores(claves[idx[a]], claves[idx[b]])
				if !ok {
					sortErr = errfAt(p, "ordenar_por: el campo %q mezcla tipos que no se comparan", "sort_by: field %q mixes incomparable types", campo)
					return false
				}
				if desc {
					return c > 0
				}
				return c < 0
			})
			if sortErr != nil {
				return nil, sortErr
			}
			out := make([]any, len(lista))
			for i, j := range idx {
				out[i] = lista[j]
			}
			return out, nil
		}},
		{"agrupar", "group_by", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("agrupar/group_by", args, 2, 2, p); err != nil {
				return nil, err
			}
			lista, err := needList("agrupar/group_by", args[0], p)
			if err != nil {
				return nil, err
			}
			campo, err := needStr("agrupar/group_by", args[1], p)
			if err != nil {
				return nil, err
			}
			out := map[string]any{}
			for _, fila := range lista {
				v, err := campoDe("agrupar/group_by", fila, campo, p)
				if err != nil {
					return nil, err
				}
				clave := formatValue(v)
				grupo, _ := out[clave].([]any)
				out[clave] = append(grupo, fila)
			}
			return out, nil
		}},
		{"contar_por", "count_by", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("contar_por/count_by", args, 2, 2, p); err != nil {
				return nil, err
			}
			lista, err := needList("contar_por/count_by", args[0], p)
			if err != nil {
				return nil, err
			}
			campo, err := needStr("contar_por/count_by", args[1], p)
			if err != nil {
				return nil, err
			}
			out := map[string]any{}
			for _, fila := range lista {
				v, err := campoDe("contar_por/count_by", fila, campo, p)
				if err != nil {
					return nil, err
				}
				clave := formatValue(v)
				n, _ := out[clave].(int64)
				out[clave] = n + 1
			}
			return out, nil
		}},
		{"suma_por", "sum_by", datosAgrega("suma_por/sum_by", false)},
		{"promedio_por", "avg_by", datosAgrega("promedio_por/avg_by", true)},
		{"primero", "first", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("primero/first", args, 1, 2, p); err != nil {
				return nil, err
			}
			lista, err := needList("primero/first", args[0], p)
			if err != nil {
				return nil, err
			}
			if len(args) == 1 {
				if len(lista) == 0 {
					return nil, nil
				}
				return lista[0], nil
			}
			fn, err := needCallable("primero/first", args[1], p)
			if err != nil {
				return nil, err
			}
			for i, fila := range lista {
				ok, err := callCallback(in, fn, []any{fila, int64(i)}, p)
				if err != nil {
					return nil, err
				}
				if truthy(ok) {
					return fila, nil
				}
			}
			return nil, nil
		}},
	}
}

func datosAgrega(name string, promedio bool) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		lista, err := needList(name, args[0], p)
		if err != nil {
			return nil, err
		}
		campo, err := needStr(name, args[1], p)
		if err != nil {
			return nil, err
		}
		suma := 0.0
		for _, fila := range lista {
			v, err := campoDe(name, fila, campo, p)
			if err != nil {
				return nil, err
			}
			f, err := needNum(name, v, p)
			if err != nil {
				return nil, err
			}
			suma += f
		}
		if promedio {
			if len(lista) == 0 {
				return nil, errAt(p, "promedio de una lista vacía", "average of an empty list")
			}
			return numResult(suma / float64(len(lista))), nil
		}
		return numResult(suma), nil
	}
}

// ---------- vectores / vectors (matemáticas sobre listas) ----------

func vectorBinario(name string, op func(a, b float64) float64) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs(name, args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := numList(name, args[0], p)
		if err != nil {
			return nil, err
		}
		if escalar, err := needNum(name, args[1], p); err == nil {
			out := make([]any, len(a))
			for i, x := range a {
				out[i] = numResult(op(x, escalar))
			}
			return out, nil
		}
		b, err := numList(name, args[1], p)
		if err != nil {
			return nil, err
		}
		if len(a) != len(b) {
			return nil, errfAt(p, "%s: los vectores tienen largos distintos (%d y %d)", "%s: vectors have different lengths (%d and %d)", name, len(a), len(b))
		}
		out := make([]any, len(a))
		for i := range a {
			out[i] = numResult(op(a[i], b[i]))
		}
		return out, nil
	}
}

var libVectoresFuncs = []libFunc{
	{"sumar", "add", vectorBinario("sumar/add", func(a, b float64) float64 { return a + b })},
	{"restar", "subtract", vectorBinario("restar/subtract", func(a, b float64) float64 { return a - b })},
	{"multiplicar", "multiply", vectorBinario("multiplicar/multiply", func(a, b float64) float64 { return a * b })},
	{"escalar", "scale", vectorBinario("escalar/scale", func(a, b float64) float64 { return a * b })},
	{"punto", "dot", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("punto/dot", args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := numList("punto/dot", args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := numList("punto/dot", args[1], p)
		if err != nil {
			return nil, err
		}
		if len(a) != len(b) {
			return nil, errfAt(p, "punto: los vectores tienen largos distintos (%d y %d)", "dot: vectors have different lengths (%d and %d)", len(a), len(b))
		}
		suma := 0.0
		for i := range a {
			suma += a[i] * b[i]
		}
		return numResult(suma), nil
	}},
	{"magnitud", "magnitude", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("magnitud/magnitude", args, 1, 1, p); err != nil {
			return nil, err
		}
		a, err := numList("magnitud/magnitude", args[0], p)
		if err != nil {
			return nil, err
		}
		suma := 0.0
		for _, x := range a {
			suma += x * x
		}
		return numResult(math.Sqrt(suma)), nil
	}},
	{"normalizar", "normalize", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("normalizar/normalize", args, 1, 1, p); err != nil {
			return nil, err
		}
		a, err := numList("normalizar/normalize", args[0], p)
		if err != nil {
			return nil, err
		}
		suma := 0.0
		for _, x := range a {
			suma += x * x
		}
		mag := math.Sqrt(suma)
		if mag == 0 {
			return nil, errAt(p, "no se puede normalizar el vector cero", "cannot normalize the zero vector")
		}
		out := make([]any, len(a))
		for i, x := range a {
			out[i] = numResult(x / mag)
		}
		return out, nil
	}},
	{"distancia", "distance", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("distancia/distance", args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := numList("distancia/distance", args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := numList("distancia/distance", args[1], p)
		if err != nil {
			return nil, err
		}
		if len(a) != len(b) {
			return nil, errfAt(p, "distancia: los vectores tienen largos distintos (%d y %d)", "distance: vectors have different lengths (%d and %d)", len(a), len(b))
		}
		suma := 0.0
		for i := range a {
			d := a[i] - b[i]
			suma += d * d
		}
		return numResult(math.Sqrt(suma)), nil
	}},
}

// ---------- csv ----------

func csvFilas(name string, v any, p pos) ([][]string, error) {
	lista, err := needList(name, v, p)
	if err != nil {
		return nil, err
	}
	filas := make([][]string, 0, len(lista))
	for _, fila := range lista {
		celdas, err := needList(name, fila, p)
		if err != nil {
			return nil, err
		}
		row := make([]string, len(celdas))
		for i, c := range celdas {
			row[i] = formatValue(c)
		}
		filas = append(filas, row)
	}
	return filas, nil
}

var libCSVFuncs = []libFunc{
	{"analizar", "parse", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("analizar/parse", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := needStr("csv.analizar: el texto", args[0], p)
		if err != nil {
			return nil, err
		}
		if len(texto) > maxLibString {
			return nil, errAt(p, "csv demasiado grande", "csv too large")
		}
		r := csv.NewReader(strings.NewReader(texto))
		r.FieldsPerRecord = -1
		registros, err := r.ReadAll()
		if err != nil {
			return nil, errfAt(p, "csv inválido: %s", "invalid csv: %s", err.Error())
		}
		out := make([]any, 0, len(registros))
		for _, reg := range registros {
			fila := make([]any, len(reg))
			for i, c := range reg {
				fila[i] = c
			}
			out = append(out, fila)
		}
		return out, nil
	}},
	{"a_mapas", "to_maps", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("a_mapas/to_maps", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := needStr("a_mapas/to_maps", args[0], p)
		if err != nil {
			return nil, err
		}
		if len(texto) > maxLibString {
			return nil, errAt(p, "csv demasiado grande", "csv too large")
		}
		r := csv.NewReader(strings.NewReader(texto))
		r.FieldsPerRecord = -1
		registros, err := r.ReadAll()
		if err != nil {
			return nil, errfAt(p, "csv inválido: %s", "invalid csv: %s", err.Error())
		}
		out := []any{}
		if len(registros) == 0 {
			return out, nil
		}
		encabezado := registros[0]
		for _, reg := range registros[1:] {
			m := map[string]any{}
			for i, clave := range encabezado {
				if i < len(reg) {
					m[clave] = reg[i]
				} else {
					m[clave] = ""
				}
			}
			out = append(out, m)
		}
		return out, nil
	}},
	{"generar", "generate", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("generar/generate", args, 1, 1, p); err != nil {
			return nil, err
		}
		filas, err := csvFilas("generar/generate", args[0], p)
		if err != nil {
			return nil, err
		}
		var buf bytes.Buffer
		w := csv.NewWriter(&buf)
		if err := w.WriteAll(filas); err != nil {
			return nil, errfAt(p, "no se pudo generar el csv: %s", "could not generate csv: %s", err.Error())
		}
		return strings.TrimSuffix(buf.String(), "\n"), nil
	}},
	{"columnas", "columns", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("columnas/columns", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := needStr("columnas/columns", args[0], p)
		if err != nil {
			return nil, err
		}
		r := csv.NewReader(strings.NewReader(texto))
		r.FieldsPerRecord = -1
		encabezado, err := r.Read()
		if err != nil {
			return []any{}, nil
		}
		out := make([]any, len(encabezado))
		for i, c := range encabezado {
			out[i] = c
		}
		return out, nil
	}},
	{"de_mapas", "from_maps", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("de_mapas/from_maps", args, 1, 1, p); err != nil {
			return nil, err
		}
		lista, err := needList("de_mapas/from_maps", args[0], p)
		if err != nil {
			return nil, err
		}
		if len(lista) == 0 {
			return "", nil
		}
		primera, ok := lista[0].(map[string]any)
		if !ok {
			return nil, errAt(p, "de_mapas espera una lista de mapas", "from_maps expects a list of maps")
		}
		claves := make([]string, 0, len(primera))
		for k := range primera {
			claves = append(claves, k)
		}
		sort.Strings(claves)
		filas := [][]string{claves}
		for _, fila := range lista {
			m, ok := fila.(map[string]any)
			if !ok {
				return nil, errAt(p, "de_mapas espera una lista de mapas", "from_maps expects a list of maps")
			}
			row := make([]string, len(claves))
			for i, k := range claves {
				if v, ok := m[k]; ok {
					row[i] = formatValue(v)
				}
			}
			filas = append(filas, row)
		}
		var buf bytes.Buffer
		w := csv.NewWriter(&buf)
		if err := w.WriteAll(filas); err != nil {
			return nil, errfAt(p, "no se pudo generar el csv: %s", "could not generate csv: %s", err.Error())
		}
		return strings.TrimSuffix(buf.String(), "\n"), nil
	}},
}

// ---------- hash / cripto ----------

func hashTexto(name string, args []any, p pos, suma func([]byte) []byte) (any, error) {
	if err := needArgs(name, args, 1, 1, p); err != nil {
		return nil, err
	}
	texto, err := needStr(name, args[0], p)
	if err != nil {
		return nil, err
	}
	if len(texto) > maxLibString {
		return nil, errAt(p, "texto demasiado largo para hash", "text too long for hash")
	}
	return hex.EncodeToString(suma([]byte(texto))), nil
}

var libHashFuncs = []libFunc{
	{"sha256", "sha256", func(in *interp, args []any, p pos) (any, error) {
		return hashTexto("sha256", args, p, func(b []byte) []byte { s := sha256.Sum256(b); return s[:] })
	}},
	{"sha512", "sha512", func(in *interp, args []any, p pos) (any, error) {
		return hashTexto("sha512", args, p, func(b []byte) []byte { s := sha512.Sum512(b); return s[:] })
	}},
	{"hmac_sha256", "hmac_sha256", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("hmac_sha256", args, 2, 2, p); err != nil {
			return nil, err
		}
		clave, err := needStr("hmac_sha256", args[0], p)
		if err != nil {
			return nil, err
		}
		texto, err := needStr("hmac_sha256", args[1], p)
		if err != nil {
			return nil, err
		}
		mac := hmac.New(sha256.New, []byte(clave))
		mac.Write([]byte(texto))
		return hex.EncodeToString(mac.Sum(nil)), nil
	}},
	{"base64", "base64", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("base64", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := needStr("base64", args[0], p)
		if err != nil {
			return nil, err
		}
		return base64.StdEncoding.EncodeToString([]byte(texto)), nil
	}},
	{"de_base64", "from_base64", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("de_base64/from_base64", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := needStr("de_base64/from_base64", args[0], p)
		if err != nil {
			return nil, err
		}
		bytes, err := base64.StdEncoding.DecodeString(texto)
		if err != nil {
			return nil, errAt(p, "base64 inválido", "invalid base64")
		}
		return string(bytes), nil
	}},
	{"igual_seguro", "secure_equal", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("igual_seguro/secure_equal", args, 2, 2, p); err != nil {
			return nil, err
		}
		a, err := needStr("igual_seguro/secure_equal", args[0], p)
		if err != nil {
			return nil, err
		}
		b, err := needStr("igual_seguro/secure_equal", args[1], p)
		if err != nil {
			return nil, err
		}
		return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1, nil
	}},
}

// ---------- fechas con zona horaria ----------

// zonaHoraria: Puerto Rico primero (AST fijo, sin horario de verano,
// no depende de tzdata del sistema); las demás zonas usan la base del
// sistema si existe y si no, error claro.
func zonaHoraria(name, zona string, p pos) (*time.Location, error) {
	switch normWord(zona) {
	case "america/puerto_rico", "puerto rico", "ast", "pr":
		return time.FixedZone("AST", -4*60*60), nil
	case "utc", "gmt", "z":
		return time.UTC, nil
	}
	loc, err := time.LoadLocation(zona)
	if err != nil {
		return nil, errfAt(p, "zona horaria desconocida: %q (ej. \"America/Puerto_Rico\")", "unknown time zone: %q (e.g. \"America/Puerto_Rico\")", zona)
	}
	return loc, nil
}

var libZonaFuncs = []libFunc{
	{"en_zona", "in_zone", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("en_zona/in_zone", args, 2, 2, p); err != nil {
			return nil, err
		}
		iso, err := needStr("en_zona/in_zone", args[0], p)
		if err != nil {
			return nil, err
		}
		zona, err := needStr("en_zona/in_zone", args[1], p)
		if err != nil {
			return nil, err
		}
		t, err := time.Parse(time.RFC3339, iso)
		if err != nil {
			return nil, errfAt(p, "fecha/hora ISO inválida: %q (ej. \"2026-12-29T17:51:18Z\")", "invalid ISO date/time: %q (e.g. \"2026-12-29T17:51:18Z\")", iso)
		}
		loc, err := zonaHoraria("en_zona/in_zone", zona, p)
		if err != nil {
			return nil, err
		}
		return t.In(loc).Format("2006-01-02T15:04:05.000-07:00"), nil
	}},
	{"ahora_en", "now_in", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("ahora_en/now_in", args, 1, 1, p); err != nil {
			return nil, err
		}
		zona, err := needStr("ahora_en/now_in", args[0], p)
		if err != nil {
			return nil, err
		}
		loc, err := zonaHoraria("ahora_en/now_in", zona, p)
		if err != nil {
			return nil, err
		}
		return time.Now().In(loc).Format("2006-01-02T15:04:05.000-07:00"), nil
	}},
}

