package main

// Consola interactiva de Brakvo: la pantalla negra de escribir comandos.
// Funciona igual en CMD y PowerShell (Windows), Terminal (macOS y Linux)
// y Termux (Android). Sin shell del sistema: cada línea corre en el
// sandbox de Brakvo, sin archivos, red ni entorno por defecto.

import (
	"bufio"
	"bytes"
	"fmt"
	"io"
	"os"
	"runtime"
	"strings"
)

// nombreSistema devuelve el nombre claro del sistema operativo actual.
func nombreSistema() string {
	switch runtime.GOOS {
	case "windows":
		return "Windows"
	case "darwin":
		return "macOS"
	case "linux":
		return "Linux"
	case "android":
		return "Android"
	default:
		return runtime.GOOS
	}
}

// terminalesSistema nombra la pantalla negra de cada sistema.
func terminalesSistema() string {
	switch runtime.GOOS {
	case "windows":
		return "CMD y PowerShell"
	case "darwin":
		return "Terminal de macOS"
	case "android":
		return "Termux"
	default:
		return "Terminal de Linux"
	}
}

// imprimirSistema deja claro dónde corre Brakvo y cómo se usa en terminal.
func imprimirSistema(out io.Writer) {
	if english {
		fmt.Fprintf(out, "Brakvo runs on %s (%s) — terminal: %s.\n", nombreSistema(), runtime.GOARCH, terminalesSistema())
		fmt.Fprintln(out, "Also on Windows (CMD/PowerShell), macOS and Linux (Terminal), Android (Termux) and the browser.")
		fmt.Fprintln(out, "  brakvo console            write Brakvo line by line")
		fmt.Fprintln(out, "  brakvo run file.brakvo    run a program")
		fmt.Fprintln(out, "  brakvo build file.brakvo --all   Windows/Mac/Linux/Android/WASM")
		return
	}
	fmt.Fprintf(out, "Brakvo corre en %s (%s) — terminal: %s.\n", nombreSistema(), runtime.GOARCH, terminalesSistema())
	fmt.Fprintln(out, "También en Windows (CMD/PowerShell), macOS y Linux (Terminal), Android (Termux) y el navegador.")
	fmt.Fprintln(out, "  brakvo consola             escribe Brakvo línea a línea")
	fmt.Fprintln(out, "  brakvo ejecutar archivo.brakvo   corre un programa")
	fmt.Fprintln(out, "  brakvo compilar archivo.brakvo --todo   Windows/Mac/Linux/Android/WASM")
}

// esExpresionSuelta decide si la línea es una expresión (se imprime sola)
// o una orden completa (se ejecuta tal cual).
func esExpresionSuelta(linea string) bool {
	t := strings.TrimSpace(linea)
	for _, kw := range []string{
		"sea ", "let ", "constante ", "const ", "imprimir", "print",
		"si ", "if ", "para ", "for ", "mientras ", "while ",
		"funcion ", "fn ", "usar ", "use ", "importar ", "retorna", "return",
		"publico ", "privado ", "pub ", "prueba ", "test ",
	} {
		if strings.HasPrefix(t, kw) {
			return false
		}
	}
	// Asignación simple: nombre = valor (sin ==, <=, >=, !=)
	if i := strings.Index(t, "="); i > 0 {
		antes := strings.TrimSpace(t[:i])
		if !strings.ContainsAny(antes, " <>!+-*/%()[]{},.") && i+1 < len(t) && t[i+1] != '=' {
			return false
		}
	}
	return true
}

// llavesAbiertas cuenta { sin cerrar fuera de textos, pa' líneas múltiples.
func llavesAbiertas(s string) int {
	n := 0
	enTexto := false
	for i := 0; i < len(s); i++ {
		c := s[i]
		if enTexto {
			if c == '\\' {
				i++
			} else if c == '"' {
				enTexto = false
			}
			continue
		}
		switch c {
		case '"':
			enTexto = true
		case '{':
			n++
		case '}':
			n--
		}
	}
	return n
}

// sesionConsola guarda lo escrito pa' que las variables vivan entre líneas:
// se re-ejecuta el historial en el sandbox y solo se enseña lo nuevo.
type sesionConsola struct {
	historial []string
	salida    string
}

func (s *sesionConsola) ejecutar(entrada string) (string, error) {
	linea := strings.TrimSpace(entrada)
	if esExpresionSuelta(linea) {
		linea = "imprimir(" + linea + ")"
	}
	intento := append(append([]string{}, s.historial...), linea)
	src := "// brakvo:es\n" + strings.Join(intento, "\n") + "\n"
	var buf, errBuf bytes.Buffer
	if _, err := runSource(src, &buf, &errBuf, nil); err != nil {
		return "", err
	}
	total := buf.String()
	nuevo := strings.TrimPrefix(total, s.salida)
	s.historial = intento
	s.salida = total
	return nuevo, nil
}

// correrConsola es el bucle interactivo: lee líneas hasta salir/EOF.
func correrConsola(in io.Reader, out io.Writer) int {
	if english {
		fmt.Fprintf(out, "Brakvo console — %s (%s). Type Brakvo and press Enter. 'exit' to leave, 'system' for info.\n", nombreSistema(), terminalesSistema())
	} else {
		fmt.Fprintf(out, "Consola Brakvo — %s (%s). Escribe Brakvo y dale Enter. 'salir' pa' salir, 'sistema' pa' info.\n", nombreSistema(), terminalesSistema())
	}
	sesion := &sesionConsola{}
	lector := bufio.NewReader(in)
	var pendiente strings.Builder
	for {
		if pendiente.Len() == 0 {
			fmt.Fprint(out, "brakvo> ")
		} else {
			fmt.Fprint(out, "......> ")
		}
		linea, err := lector.ReadString('\n')
		linea = strings.TrimRight(linea, "\r\n")
		trim := strings.TrimSpace(linea)
		if pendiente.Len() == 0 {
			switch strings.ToLower(trim) {
			case "salir", "exit", "quit":
				return 0
			case "sistema", "system":
				imprimirSistema(out)
				continue
			case "ayuda", "help":
				fmt.Fprint(out, lang(help, helpEN))
				continue
			case "":
				if err != nil {
					return 0
				}
				continue
			}
		}
		if pendiente.Len() > 0 {
			pendiente.WriteString("\n")
		}
		pendiente.WriteString(linea)
		if llavesAbiertas(pendiente.String()) > 0 && err == nil {
			continue
		}
		entrada := pendiente.String()
		pendiente.Reset()
		if strings.TrimSpace(entrada) != "" {
			nuevo, e := sesion.ejecutar(entrada)
			if e != nil {
				fmt.Fprintf(out, "Brakvo: %v\n", e)
			} else if nuevo != "" {
				fmt.Fprint(out, nuevo)
			}
		}
		if err != nil {
			return 0
		}
	}
}

func runConsola() int {
	return correrConsola(os.Stdin, os.Stdout)
}
