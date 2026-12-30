// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Exportar: un solo lenguaje matemático domina los demás.
//   brakvo exportar programa.brakvo --a=go  -o programa.go    código Go real (transpilador AST)
//   brakvo exportar programa.brakvo --a=web -o programa.html  página que corre con el motor Brakvo
// Python/JavaScript equivalentes de un sitio: exportar_python/exportar_js
// en la librería compatibilidad (docs/compatibilidad.js).

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

func exportarGo(src []byte) (string, string) {
	return transpileProgram(string(src))
}

func exportarWeb(nombre string, src []byte) string {
	codigo, _ := json.Marshal(string(src))
	return "<!DOCTYPE html><html lang=\"es\"><meta charset=\"utf-8\">" +
		"<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
		"<title>" + nombre + " — creado con Brakvo</title>" +
		"<body style=\"font-family:system-ui;background:#07131f;color:#fff;padding:24px\">" +
		"<h1>" + nombre + "</h1><pre id=\"s\"></pre>" +
		"<script src=\"https://brakvo.pages.dev/brakvo-engine.js\"></script>" +
		"<script>var r=BrakvoPlayground.runBrakvo(" + string(codigo) + ");" +
		"document.getElementById(\"s\").textContent=r.error||r.output;</script>" +
		"<footer>Creado con Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. " +
		"Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.</footer></body></html>\n"
}

func runExportar(src string, rest []string) int {
	destino, out := "web", ""
	for i := 0; i < len(rest); i++ {
		a := rest[i]
		switch {
		case strings.HasPrefix(a, "--a="):
			destino = strings.TrimPrefix(a, "--a=")
		case strings.HasPrefix(a, "--to="):
			destino = strings.TrimPrefix(a, "--to=")
		case a == "-o" || a == "--salida" || a == "--output":
			if i+1 >= len(rest) {
				return fail("%s", lang("falta la ruta tras -o", "missing path after -o"))
			}
			i++
			out = rest[i]
		case strings.HasPrefix(a, "-o="):
			out = strings.TrimPrefix(a, "-o=")
		default:
			return fail(lang("opción de exportar desconocida %q; usa --a=go|web", "unknown export option %q; use --to=go|web"), a)
		}
	}
	raw, err := readSource(src)
	if err != nil {
		return fail("%v", err)
	}
	base := strings.TrimSuffix(filepath.Base(src), ".brakvo")
	var contenido string
	switch destino {
	case "go":
		goSrc, reason := exportarGo(raw)
		if reason != "" {
			return fail(lang("este programa no transpila directo a Go (%s); usa brakvo compilar (ruta embebida con sandbox)", "this program does not transpile directly to Go (%s); use brakvo build (embedded sandbox route)"), reason)
		}
		contenido = goSrc
		if out == "" {
			out = base + ".go"
		}
	case "web", "html":
		contenido = exportarWeb(base, raw)
		if out == "" {
			out = base + ".html"
		}
	default:
		return fail(lang("destino desconocido %q; usa --a=go o --a=web (Python/JS: exportar_python/exportar_js en compatibilidad)", "unknown target %q; use --to=go or --to=web"), destino)
	}
	if err := os.WriteFile(out, []byte(contenido), 0o644); err != nil {
		return fail("%v", err)
	}
	fmt.Printf(lang("Brakvo: exportado %s -> %s (%s, %d bytes).\n", "Brakvo: exported %s -> %s (%s, %d bytes).\n"), filepath.Base(src), out, destino, len(contenido))
	return 0
}
