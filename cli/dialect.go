// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE).
// Nota: traductor legado de la etapa derivada de Blood; avisos de terceros en ../NOTICE.md.
package main

import (
	"bytes"
	"fmt"
	"strings"
	"unicode/utf8"
)

var aliases = map[string]string{
	"funcion":     "fn",
	"sea":         "let",
	"si":          "if",
	"sino":        "else",
	"retorna":     "return",
	"verdadero":   "true",
	"falso":       "false",
	"prueba":      "test",
	"afirma":      "assert",
	"publico":     "pub",
	"privado":     "priv",
	"constante":   "const",
	"estructura":  "struct",
	"enumeracion": "enum",
	"mientras":    "while",
	"para":        "for",
	"en":          "in",
	"segun":       "match",
	"cuando":      "case",
	"caso":        "case",
	"defecto":     "default",
	"romper":      "break",
	"continua":    "continue",
	"mutable":     "mut",
	"mueve":       "move",
	"bucle":       "loop",
	"falla":       "fail",
	"intenta":     "try",
	"captura":     "catch",
	"asincrono":   "async",
	"esperar":     "await",
	"lanzar":      "spawn",
}

func wordStart(b byte) bool { return b == '_' || ('a' <= b && b <= 'z') || ('A' <= b && b <= 'Z') }
func word(b byte) bool      { return wordStart(b) || ('0' <= b && b <= '9') }
func spanish(s string) bool {
	for _, mark := range []string{"// brakvo:es", "// razelang:es", "// raze:es"} {
		if strings.HasPrefix(s, mark) && (len(s) == len(mark) || s[len(mark)] == '\n' || s[len(mark)] == '\r') {
			return true
		}
	}
	return false
}

func syntax(s string, i int, message string) error {
	at := s[:i]
	return fmt.Errorf(lang("línea %d, columna %d: %s", "line %d, column %d: %s"), 1+strings.Count(at, "\n"), 1+utf8.RuneCountInString(at[strings.LastIndexByte(at, '\n')+1:]), message)
}

// quoteEnd skips a full literal or escaped identifier. The official Blood
// backend still validates actual literal contents and parser semantics.
func quoteEnd(s string, i, depth int) (int, error) {
	start := i
	if depth >= 64 {
		return 0, syntax(s, i, lang("hay demasiados niveles de interpolación", "interpolation is nested too deeply"))
	}
	switch s[i] {
	case 'r':
		j := i + 1
		for j < len(s) && s[j] == '#' {
			j++
		}
		if j < len(s) && s[j] == '"' {
			closer := `"` + s[i+1:j]
			n := strings.Index(s[j+1:], closer)
			if n < 0 {
				return 0, syntax(s, i, lang("falta cerrar una cadena sin escapes", "a raw string is missing its closing delimiter"))
			}
			return j + 1 + n + len(closer), nil
		}
		if j == i+2 && j < len(s) && wordStart(s[j]) {
			for j < len(s) && word(s[j]) {
				j++
			}
			return j, nil
		}
		return i, nil
	case 'b', 'c':
		if i+1 == len(s) || s[i+1] != '"' {
			return i, nil
		}
		i++
	case '"', '\'':
	default:
		return i, nil
	}
	q := s[i]
	interpolated := q == '"' && start == i
	block := interpolated && strings.HasPrefix(s[i:], `"""`)
	closeWidth := 1
	if block {
		closeWidth = 3
	}
	for j := i + closeWidth; j < len(s); {
		switch {
		case s[j] == '\\':
			j += 2
		case interpolated && strings.HasPrefix(s[j:], "$$"):
			j += 2
		case interpolated && strings.HasPrefix(s[j:], "${"):
			k, err := holeEnd(s, j, depth+1)
			if err != nil {
				return 0, err
			}
			j = k
		case !block && s[j] == q:
			return j + 1, nil
		case block && strings.HasPrefix(s[j:], `"""`):
			return j + 3, nil
		default:
			j++
		}
	}
	return 0, syntax(s, start, lang("falta cerrar una cadena o un carácter", "a string or character is missing its closing quote"))
}

func holeEnd(s string, i, depth int) (int, error) {
	braces := 1
	for j := i + 2; j < len(s); {
		if s[j] == '{' {
			braces++
			j++
			continue
		}
		if s[j] == '}' {
			braces--
			if braces == 0 {
				return j + 1, nil
			}
			j++
			continue
		}
		if strings.HasPrefix(s[j:], "//") || strings.HasPrefix(s[j:], "/*") {
			return 0, syntax(s, j, lang("no se permiten comentarios dentro de una interpolación", "comments are not allowed inside interpolation"))
		}
		if s[j] == '\\' {
			return 0, syntax(s, j, lang("barra invertida fuera de una cadena en la interpolación", "backslash outside a string in interpolation"))
		}
		k, err := quoteEnd(s, j, depth)
		if err != nil {
			return 0, err
		}
		if k > j {
			j = k
			continue
		}
		if word(s[j]) {
			for j < len(s) && word(s[j]) {
				j++
			}
			continue
		}
		j++
	}
	return 0, syntax(s, i, lang("falta cerrar la interpolación con `}`", "interpolation is missing its closing `}`"))
}

func toBlood(raw []byte) ([]byte, error) {
	if !utf8.Valid(raw) {
		return nil, fmt.Errorf(lang("el archivo no está codificado en UTF-8 válido", "the file is not valid UTF-8"))
	}
	s := string(raw)
	if !spanish(s) {
		return raw, nil
	}
	out := bytes.Clone(raw)
	for i := 0; i < len(s); {
		if strings.HasPrefix(s[i:], "//") {
			n := strings.IndexAny(s[i:], "\r\n")
			if n < 0 {
				break
			}
			i += n
			continue
		}
		if s[i] >= 128 {
			return nil, syntax(s, i, lang("usa letras sin tilde ni ñ en los nombres; puedes usarlas en textos y comentarios", "use ASCII identifiers; Unicode is allowed in strings and comments"))
		}
		j, err := quoteEnd(s, i, 0)
		if err != nil {
			return nil, err
		}
		if j > i {
			i = j
			continue
		}
		if word(s[i]) {
			j = i + 1
			for j < len(s) && word(s[j]) {
				j++
			}
			if v, ok := aliases[s[i:j]]; ok {
				// Widths match the original byte offsets in compiler diagnostics.
				copy(out[i:j], v)
				for k := i + len(v); k < j; k++ {
					out[k] = ' '
				}
			}
			i = j
		} else {
			i++
		}
	}
	return out, nil
}
