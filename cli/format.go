// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Formateador básico e idempotente: reindenta por llaves, normaliza espacios
// fuera de textos/comentarios y deja una línea en blanco máximo. No toca el
// contenido de strings ni comentarios. formatear(formatear(x)) == formatear(x).

import (
	"regexp"
	"strings"
)

var (
	reSpaces    = regexp.MustCompile(`[ \t]+`)
	reBraceOpen = regexp.MustCompile(`([^\s{])\{`)
	reBraceWord = regexp.MustCompile(`\}([A-Za-z_])`)
	reComma     = regexp.MustCompile(`,([^\s\]])`)
	reArrow     = regexp.MustCompile(`\s*->\s*`)
	reFatArrow  = regexp.MustCompile(`\s*=>\s*`)
	reOps       = regexp.MustCompile(`\s*(==|!=|<=|>=|&&|\|\||\+=|-=|\*=|/=|%=)\s*`)
	reAssign    = regexp.MustCompile(`([^<>=!+\-*/%])\s*=\s*([^=])`)
	reArith     = regexp.MustCompile(`([A-Za-z0-9_\)\]])\s*([+\-*/%<>])\s*([A-Za-z0-9_\(\[])`)
)

// splitCodeComment separa una línea en código y comentario // respetando strings.
func splitCodeComment(line string) (code, comment string) {
	inStr := false
	for i := 0; i < len(line); i++ {
		c := line[i]
		if inStr {
			if c == '\\' {
				i++
			} else if c == '"' {
				inStr = false
			}
			continue
		}
		if c == '"' {
			inStr = true
			continue
		}
		if c == '/' && i+1 < len(line) && line[i+1] == '/' {
			return line[:i], line[i:]
		}
	}
	return line, ""
}

// mapCodeSegments aplica fn solo a los segmentos fuera de strings.
func mapCodeSegments(code string, fn func(string) string) string {
	var out strings.Builder
	start := 0
	inStr := false
	for i := 0; i < len(code); i++ {
		c := code[i]
		if inStr {
			if c == '\\' {
				i++
			} else if c == '"' {
				inStr = false
				out.WriteString(code[start : i+1])
				start = i + 1
			}
			continue
		}
		if c == '"' {
			out.WriteString(fn(code[start:i]))
			start = i
			inStr = true
		}
	}
	if start < len(code) {
		if inStr {
			out.WriteString(code[start:])
		} else {
			out.WriteString(fn(code[start:]))
		}
	}
	return out.String()
}

func normalizeCodeSegment(seg string) string {
	seg = strings.ReplaceAll(seg, "..=", "\x00RANGEINC\x00")
	seg = strings.ReplaceAll(seg, "..", "\x00RANGE\x00")
	defer func() {}()
	seg = reSpaces.ReplaceAllString(seg, " ")
	seg = reArrow.ReplaceAllString(seg, " -> ")
	seg = reFatArrow.ReplaceAllString(seg, " => ")
	seg = reOps.ReplaceAllString(seg, " $1 ")
	seg = reAssign.ReplaceAllString(seg, "$1 = $2")
	// Aritmética: repetir hasta estabilizar (ej. a+b+c) para idempotencia.
	for {
		next := reArith.ReplaceAllString(seg, "$1 $2 $3")
		if next == seg {
			break
		}
		seg = next
	}
	seg = reComma.ReplaceAllString(seg, ", $1")
	seg = reBraceOpen.ReplaceAllString(seg, "$1 {")
	seg = reBraceWord.ReplaceAllString(seg, "} $1")
	seg = strings.ReplaceAll(seg, "\x00RANGEINC\x00", "..=")
	seg = strings.ReplaceAll(seg, "\x00RANGE\x00", "..")
	return seg
}

func braceDelta(code string) (opens, closes int) {
	mapCodeSegments(code, func(seg string) string {
		opens += strings.Count(seg, "{")
		closes += strings.Count(seg, "}")
		return seg
	})
	return opens, closes
}

// splitBlockLines separa bloques de una línea: `si x { a() } sino { b() }`
// pasa a varias líneas. No toca mapas/estructuras literales ni strings.
func splitBlockLines(lines []string) []string {
	var out []string
	for _, raw := range lines {
		code, comment := splitCodeComment(raw)
		trimmed := strings.TrimSpace(code)
		isBlock := strings.Contains(trimmed, "funcion ") || strings.Contains(trimmed, "fn ") ||
			strings.HasPrefix(trimmed, "si ") || strings.HasPrefix(trimmed, "if ") ||
			strings.Contains(trimmed, " sino") || strings.Contains(trimmed, " else") ||
			strings.HasPrefix(trimmed, "mientras ") || strings.HasPrefix(trimmed, "while ") ||
			strings.HasPrefix(trimmed, "para ") || strings.HasPrefix(trimmed, "for ") ||
			strings.HasPrefix(trimmed, "segun ") || strings.HasPrefix(trimmed, "match ") ||
			strings.HasPrefix(trimmed, "cuando ") || strings.HasPrefix(trimmed, "case ") ||
			strings.HasPrefix(trimmed, "intenta") || strings.HasPrefix(trimmed, "try") ||
			strings.HasPrefix(trimmed, "bucle") || strings.HasPrefix(trimmed, "loop") ||
			strings.HasPrefix(trimmed, "estructura ") || strings.HasPrefix(trimmed, "struct ") ||
			strings.HasPrefix(trimmed, "prueba ") || strings.HasPrefix(trimmed, "test ")
		if !isBlock {
			out = append(out, raw)
			continue
		}
		// Reconstrucción segura carácter a carácter respetando strings:
		// salto tras { con código detrás y antes de } con código delante.
		var rebuilt strings.Builder
		inStr := false
		for i := 0; i < len(code); i++ {
			c := code[i]
			if !inStr && c == '}' {
				prev := strings.TrimSpace(rebuilt.String())
				if prev != "" && !strings.HasSuffix(prev, "{") {
					rebuilt.WriteByte('\n')
				}
			}
			rebuilt.WriteByte(c)
			if inStr {
				if c == '\\' && i+1 < len(code) {
					i++
					rebuilt.WriteByte(code[i])
				} else if c == '"' {
					inStr = false
				}
				continue
			}
			if c == '"' {
				inStr = true
				continue
			}
			if c == '{' && strings.TrimSpace(code[i+1:]) != "" {
				rebuilt.WriteByte('\n')
			}
			if c == '}' {
				rest := strings.TrimSpace(code[i+1:])
				if rest != "" && !strings.HasPrefix(rest, "sino") && !strings.HasPrefix(rest, "else") && !strings.HasPrefix(rest, "captura") && !strings.HasPrefix(rest, "catch") {
					rebuilt.WriteByte('\n')
				}
			}
		}
		text := rebuilt.String()
		if comment != "" {
			text += " " + comment
		}
		out = append(out, strings.Split(text, "\n")...)
	}
	return out
}

func formatSource(src string) string {
	src = strings.ReplaceAll(src, "\r\n", "\n")
	lines := splitBlockLines(strings.Split(src, "\n"))
	var out []string
	depth := 0
	blankRun := 0
	for _, raw := range lines {
		code, comment := splitCodeComment(raw)
		code = strings.TrimSpace(mapCodeSegments(strings.TrimSpace(code), normalizeCodeSegment))
		comment = strings.TrimSpace(comment)
		if code == "" && comment == "" {
			blankRun++
			if blankRun <= 1 && len(out) > 0 {
				out = append(out, "")
			}
			continue
		}
		blankRun = 0
		opens, closes := braceDelta(code)
		indent := depth
		if strings.HasPrefix(code, "}") && indent > 0 {
			indent--
		}
		line := strings.Repeat("    ", indent)
		if code != "" {
			line += code
		}
		if comment != "" {
			if code != "" {
				line += "  "
			}
			line += comment
		}
		out = append(out, strings.TrimRight(line, " \t"))
		depth += opens - closes
		if depth < 0 {
			depth = 0
		}
	}
	for len(out) > 0 && out[len(out)-1] == "" {
		out = out[:len(out)-1]
	}
	cleaned := out[:0]
	for i, line := range out {
		if line == "" && i+1 < len(out) && strings.HasPrefix(strings.TrimSpace(out[i+1]), "}") {
			continue
		}
		cleaned = append(cleaned, line)
	}
	out = cleaned
	return strings.Join(out, "\n") + "\n"
}
