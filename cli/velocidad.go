// © 2026 Israel Requena Arzuaga. Licencia MIT (ver ../LICENSE).
package main

import (
	"math"
	"strconv"
	"strings"
)

// Etapa 5 — Velocidad y potencia (ideas de C/Rust, hechas en Brakvo, sin
// puentes ni FFI). Dos piezas que no tocan el camino caliente de lo demás:
//
//  1. Tipos con tamaño fijo como conversión comprobada: entero8/16/32/64 y
//     decimal32/64. Si el valor no cabe, error claro (nunca desborda en
//     silencio). El valor sigue siendo entero/decimal normal pa' que todo
//     lo demás (operaciones, formato, paridad) se comporte igual.
//  2. arreglo(lista): arreglo contiguo de enteros o decimales ([]int64 /
//     []float64 de Go, memoria seguida, sin boxing por elemento). Se lee
//     con índice, largo(), para/for, suma() y se imprime como lista.
//     suma() sobre arreglo corre en Go directo sin pasos del intérprete
//     por elemento: esa es la ganancia medible.
//
// Sintaxis ES/EN: entero8/int8, entero16/int16, entero32/int32,
// entero64/int64, decimal32/float32, decimal64/float64, arreglo/array.

type arregloVal struct {
	enteros   []int64   // no nil si es arreglo de enteros
	decimales []float64 // no nil si es arreglo de decimales
}

func (a *arregloVal) largo() int {
	if a.enteros != nil {
		return len(a.enteros)
	}
	return len(a.decimales)
}

func (a *arregloVal) en(i int64) any {
	if a.enteros != nil {
		return a.enteros[i]
	}
	return a.decimales[i]
}

// sumaArreglo: suma contigua con chequeo de desbordamiento en enteros.
func (a *arregloVal) suma(p pos) (any, error) {
	if a.enteros != nil {
		var total int64
		for _, n := range a.enteros {
			if (n > 0 && total > math.MaxInt64-n) || (n < 0 && total < math.MinInt64-n) {
				return nil, errAt(p, "desbordamiento de entero: el resultado no cabe en un entero de 64 bits", "integer overflow: result does not fit in a 64-bit integer")
			}
			total += n
		}
		return total, nil
	}
	total := 0.0
	for _, n := range a.decimales {
		total += n
	}
	return total, nil
}

func (a *arregloVal) formato() string {
	var sb strings.Builder
	sb.WriteByte('[')
	if a.enteros != nil {
		for i, n := range a.enteros {
			if i > 0 {
				sb.WriteString(", ")
			}
			sb.WriteString(strconv.FormatInt(n, 10))
		}
	} else {
		for i, n := range a.decimales {
			if i > 0 {
				sb.WriteString(", ")
			}
			sb.WriteString(formatValue(n))
		}
	}
	sb.WriteByte(']')
	return sb.String()
}

func enteroFijo(nombre string, min, max int64) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if len(args) != 1 {
			return nil, errfAt(p, "%s(x) recibe 1 argumento", "%s(x) takes 1 argument", nombre)
		}
		var n int64
		switch x := args[0].(type) {
		case int64:
			n = x
		case float64:
			if x != math.Trunc(x) || x < float64(min) || x > float64(max) {
				return nil, errfAt(p, "%v no cabe en %s (rango %d a %d)", "%v does not fit in %s (range %d to %d)", x, nombre, min, max)
			}
			n = int64(x)
		default:
			return nil, errfAt(p, "%s espera un número, no %s", "%s expects a number, not %s", nombre, typeName(args[0]))
		}
		if n < min || n > max {
			return nil, errfAt(p, "%d no cabe en %s (rango %d a %d); usa un tipo más grande", "%d does not fit in %s (range %d to %d); use a bigger type", n, nombre, min, max)
		}
		return n, nil
	}
}

func decimalFijo(nombre string, bits int) builtin {
	return func(in *interp, args []any, p pos) (any, error) {
		if len(args) != 1 {
			return nil, errfAt(p, "%s(x) recibe 1 argumento", "%s(x) takes 1 argument", nombre)
		}
		switch x := args[0].(type) {
		case int64:
			if bits == 32 {
				return float64(float32(x)), nil
			}
			return float64(x), nil
		case float64:
			if bits == 32 {
				if math.Abs(x) > math.MaxFloat32 {
					return nil, errfAt(p, "%v no cabe en %s", "%v does not fit in %s", x, nombre)
				}
				return float64(float32(x)), nil
			}
			return x, nil
		}
		return nil, errfAt(p, "%s espera un número, no %s", "%s expects a number, not %s", nombre, typeName(args[0]))
	}
}

func arregloBuiltin(in *interp, args []any, p pos) (any, error) {
	if len(args) != 1 {
		return nil, errAt(p, "arreglo(lista) recibe 1 argumento", "array(list) takes 1 argument")
	}
	if a, ok := args[0].(*arregloVal); ok {
		return a, nil
	}
	lista, ok := args[0].([]any)
	if !ok {
		return nil, errfAt(p, "arreglo espera una lista de números, no %s", "array expects a list of numbers, not %s", typeName(args[0]))
	}
	// Enteros si todos son enteros; si hay decimales, arreglo decimal.
	enteros := make([]int64, len(lista))
	for i, v := range lista {
		n, ok := v.(int64)
		if !ok {
			decimales := make([]float64, len(lista))
			for j, w := range lista {
				switch x := w.(type) {
				case int64:
					decimales[j] = float64(x)
				case float64:
					decimales[j] = x
				default:
					return nil, errfAt(p, "arreglo solo guarda números; el elemento %d es %s", "array only holds numbers; element %d is %s", j, typeName(w))
				}
			}
			return &arregloVal{decimales: decimales}, nil
		}
		enteros[i] = n
	}
	return &arregloVal{enteros: enteros}, nil
}

func instalarVelocidad(g *env) {
	poner := func(nombres []string, fn builtin) {
		for _, n := range nombres {
			g.vars[n] = fn
		}
	}
	poner([]string{"entero8", "int8"}, enteroFijo("entero8", math.MinInt8, math.MaxInt8))
	poner([]string{"entero16", "int16"}, enteroFijo("entero16", math.MinInt16, math.MaxInt16))
	poner([]string{"entero32", "int32"}, enteroFijo("entero32", math.MinInt32, math.MaxInt32))
	poner([]string{"entero64", "int64"}, enteroFijo("entero64", math.MinInt64, math.MaxInt64))
	poner([]string{"decimal32", "float32"}, decimalFijo("decimal32", 32))
	poner([]string{"decimal64", "float64"}, decimalFijo("decimal64", 64))
	poner([]string{"arreglo", "array"}, arregloBuiltin)
}
