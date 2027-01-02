// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Baterías con capacidades explícitas (Brakvo 0.4). Todo apagado por defecto:
//   --permitir-archivos=RUTA_BASE   archivos.* y bd.* confinados a esa carpeta
//   --permitir-red                  http.* cliente (sin IPs privadas/locales)
//   --permitir-red-local            además localhost/red privada y servidores
//   --permitir-ui                   ui.* servidor local de página segura
// Sin el flag, cada llamada falla con error claro. No hay shell ni entorno.

import (
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"html"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type capabilities struct {
	filesBase    string
	allowNetwork bool
	allowLocal   bool
	allowUI      bool
	// Módulos locales (no es un flag): carpeta/archivo del programa
	// principal que confina usar "./x.brakvo", y bundle de módulos
	// empaquetados al compilar (si no es nil, no se lee disco).
	baseDir  string
	baseFile string
	bundle   map[string]string
}

func parseCaps(args []string) (capabilities, []string, error) {
	var caps capabilities
	var rest []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		if a == "--" {
			rest = append(rest, args[i+1:]...)
			break
		}
		switch {
		case strings.HasPrefix(a, "--permitir-archivos="):
			caps.filesBase = strings.TrimPrefix(a, "--permitir-archivos=")
		case strings.HasPrefix(a, "--allow-files="):
			caps.filesBase = strings.TrimPrefix(a, "--allow-files=")
		case a == "--permitir-archivos" || a == "--allow-files":
			if i+1 >= len(args) {
				return caps, nil, fmt.Errorf("%s", lang("falta la ruta base tras --permitir-archivos", "missing base path after --allow-files"))
			}
			i++
			caps.filesBase = args[i]
		case a == "--permitir-red" || a == "--allow-network":
			caps.allowNetwork = true
		case a == "--permitir-red-local" || a == "--allow-local-network":
			caps.allowNetwork = true
			caps.allowLocal = true
		case a == "--permitir-ui" || a == "--allow-ui":
			caps.allowUI = true
			caps.allowLocal = true
		case a == "--cuadro" || a == "--frame":
			if i+1 >= len(args) {
				return caps, nil, fmt.Errorf("%s", lang("falta el número tras --cuadro", "missing number after --frame"))
			}
			i++
			os.Setenv("BRAKVO_LIENZO_CUADRO", args[i])
		case strings.HasPrefix(a, "--cuadro="):
			os.Setenv("BRAKVO_LIENZO_CUADRO", strings.TrimPrefix(a, "--cuadro="))
		case strings.HasPrefix(a, "--frame="):
			os.Setenv("BRAKVO_LIENZO_CUADRO", strings.TrimPrefix(a, "--frame="))
		case a == "--max-pasos" || a == "--max-steps":
			if i+1 >= len(args) {
				return caps, nil, fmt.Errorf("%s", lang("falta el número tras --max-pasos", "missing number after --max-steps"))
			}
			i++
			os.Setenv("BRAKVO_MAX_PASOS", args[i])
		case strings.HasPrefix(a, "--max-pasos="):
			os.Setenv("BRAKVO_MAX_PASOS", strings.TrimPrefix(a, "--max-pasos="))
		case strings.HasPrefix(a, "--max-steps="):
			os.Setenv("BRAKVO_MAX_PASOS", strings.TrimPrefix(a, "--max-steps="))
		default:
			rest = append(rest, a)
		}
	}
	return caps, rest, nil
}

func denied(p pos, es, en string) error { return errAt(p, es, en) }

func (in *interp) needFiles(p pos) (string, error) {
	if in.caps.filesBase == "" {
		return "", denied(p, "capacidad de archivos no permitida: corre con --permitir-archivos=RUTA_BASE", "file capability not granted: run with --allow-files=BASE_PATH")
	}
	base, err := filepath.Abs(in.caps.filesBase)
	if err != nil {
		return "", denied(p, "ruta base de archivos inválida", "invalid file base path")
	}
	if resolved, err := filepath.EvalSymlinks(base); err == nil {
		base = resolved
	}
	return base, nil
}

func resolveInBase(base, ruta string, p pos) (string, error) {
	if ruta == "" || strings.ContainsRune(ruta, 0) {
		return "", errAt(p, "ruta inválida", "invalid path")
	}
	if filepath.IsAbs(ruta) {
		return "", errAt(p, "la ruta debe ser relativa a la carpeta permitida", "path must be relative to the allowed folder")
	}
	full := filepath.Join(base, filepath.Clean(ruta))
	rel, err := filepath.Rel(base, full)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", errAt(p, "la ruta sale de la carpeta permitida", "path escapes the allowed folder")
	}
	check := full
	for {
		if _, err := os.Lstat(check); err == nil {
			resolved, err := filepath.EvalSymlinks(check)
			if err != nil {
				return "", errAt(p, "enlace simbólico inválido", "invalid symlink")
			}
			effBase := base
			if rb, err := filepath.EvalSymlinks(base); err == nil {
				effBase = rb
			}
			rrel, err := filepath.Rel(effBase, resolved)
			if err != nil || rrel == ".." || strings.HasPrefix(rrel, ".."+string(filepath.Separator)) {
				return "", errAt(p, "un enlace simbólico sale de la carpeta permitida", "a symlink escapes the allowed folder")
			}
			if check == full {
				return resolved, nil
			}
			suffix, _ := filepath.Rel(check, full)
			return filepath.Join(resolved, suffix), nil
		}
		if check == base {
			return full, nil
		}
		parent := filepath.Dir(check)
		if parent == check {
			return full, nil
		}
		check = parent
	}
}

func strArg(args []any, i int, p pos, what string) (string, error) {
	if i >= len(args) {
		return "", errfAt(p, "falta el argumento %s", "missing argument %s", what)
	}
	s, ok := args[i].(string)
	if !ok {
		return "", errfAt(p, "%s debe ser texto", "%s must be a string", what)
	}
	return s, nil
}

func intArg(args []any, i int, p pos, what string) (int64, error) {
	if i >= len(args) {
		return 0, errfAt(p, "falta el argumento %s", "missing argument %s", what)
	}
	n, ok := args[i].(int64)
	if !ok {
		return 0, errfAt(p, "%s debe ser entero", "%s must be an integer", what)
	}
	return n, nil
}

const maxBatteryBytes = 4 << 20

func installBatteries(in *interp, g *env) {
	files := map[string]any{
		"leer": builtin(func(in *interp, args []any, p pos) (any, error) {
			base, err := in.needFiles(p)
			if err != nil {
				return nil, err
			}
			ruta, err := strArg(args, 0, p, "ruta")
			if err != nil {
				return nil, err
			}
			full, err := resolveInBase(base, ruta, p)
			if err != nil {
				return nil, err
			}
			f, err := os.Open(full)
			if err != nil {
				return nil, errAt(p, "no pude leer el archivo indicado", "could not read the given file")
			}
			defer f.Close()
			raw, err := io.ReadAll(io.LimitReader(f, maxBatteryBytes+1))
			if err != nil || len(raw) > maxBatteryBytes {
				return nil, errAt(p, "archivo demasiado grande o ilegible (máx 4 MiB)", "file too large or unreadable (max 4 MiB)")
			}
			return string(raw), nil
		}),
		"escribir": builtin(func(in *interp, args []any, p pos) (any, error) {
			base, err := in.needFiles(p)
			if err != nil {
				return nil, err
			}
			ruta, err := strArg(args, 0, p, "ruta")
			if err != nil {
				return nil, err
			}
			contenido, err := strArg(args, 1, p, "contenido")
			if err != nil {
				return nil, err
			}
			if len(contenido) > maxBatteryBytes {
				return nil, errAt(p, "contenido demasiado grande (máx 4 MiB)", "content too large (max 4 MiB)")
			}
			full, err := resolveInBase(base, ruta, p)
			if err != nil {
				return nil, err
			}
			if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
				return nil, errAt(p, "no pude crear la carpeta destino", "could not create destination folder")
			}
			if _, err := resolveInBase(base, ruta, p); err != nil {
				return nil, err
			}
			if err := os.WriteFile(full, []byte(contenido), 0o644); err != nil {
				return nil, errAt(p, "no pude escribir el archivo", "could not write the file")
			}
			return true, nil
		}),
		"existe": builtin(func(in *interp, args []any, p pos) (any, error) {
			base, err := in.needFiles(p)
			if err != nil {
				return nil, err
			}
			ruta, err := strArg(args, 0, p, "ruta")
			if err != nil {
				return nil, err
			}
			full, err := resolveInBase(base, ruta, p)
			if err != nil {
				return nil, err
			}
			_, err = os.Stat(full)
			return err == nil, nil
		}),
		"listar": builtin(func(in *interp, args []any, p pos) (any, error) {
			base, err := in.needFiles(p)
			if err != nil {
				return nil, err
			}
			ruta := "."
			if len(args) > 0 {
				ruta, err = strArg(args, 0, p, "ruta")
				if err != nil {
					return nil, err
				}
			}
			full, err := resolveInBase(base, ruta, p)
			if err != nil {
				return nil, err
			}
			entries, err := os.ReadDir(full)
			if err != nil {
				return nil, errAt(p, "no pude listar la carpeta indicada", "could not list the given folder")
			}
			names := make([]any, 0, len(entries))
			for _, e := range entries {
				names = append(names, e.Name())
			}
			sort.Slice(names, func(i, j int) bool { return names[i].(string) < names[j].(string) })
			return names, nil
		}),
	}
	files["read"] = files["leer"]
	files["write"] = files["escribir"]
	files["exists"] = files["existe"]
	files["list"] = files["listar"]
	g.vars["archivos"] = files
	g.vars["files"] = files

	httpMap := map[string]any{
		"obtener":  builtin(func(in *interp, args []any, p pos) (any, error) { return in.httpRequest("GET", args, p) }),
		"publicar": builtin(func(in *interp, args []any, p pos) (any, error) { return in.httpRequest("POST", args, p) }),
		"servidor": builtin(func(in *interp, args []any, p pos) (any, error) { return in.httpServe(args, p, 0) }),
		"escuchar": builtin(func(in *interp, args []any, p pos) (any, error) {
			n, err := intArg(args, 2, p, "peticiones")
			if err != nil {
				return nil, err
			}
			return in.httpServe(args, p, int(n))
		}),
	}
	httpMap["get"] = httpMap["obtener"]
	httpMap["post"] = httpMap["publicar"]
	httpMap["server"] = httpMap["servidor"]
	httpMap["listen"] = httpMap["escuchar"]
	g.vars["http"] = httpMap

	bd := map[string]any{
		"abrir":   builtin(func(in *interp, args []any, p pos) (any, error) { return in.dbOpen(args, p) }),
		"poner":   builtin(func(in *interp, args []any, p pos) (any, error) { return in.dbPut(args, p) }),
		"obtener": builtin(func(in *interp, args []any, p pos) (any, error) { return in.dbGet(args, p) }),
		"borrar":  builtin(func(in *interp, args []any, p pos) (any, error) { return in.dbDelete(args, p) }),
		"claves":  builtin(func(in *interp, args []any, p pos) (any, error) { return in.dbKeys(p) }),
		"cerrar": builtin(func(in *interp, args []any, p pos) (any, error) {
			in.db = nil
			return true, nil
		}),
	}
	bd["open"] = bd["abrir"]
	bd["put"] = bd["poner"]
	bd["get"] = bd["obtener"]
	bd["delete"] = bd["borrar"]
	bd["keys"] = bd["claves"]
	bd["close"] = bd["cerrar"]
	g.vars["bd"] = bd
	g.vars["db"] = bd

	ui := map[string]any{
		"pagina": builtin(func(in *interp, args []any, p pos) (any, error) {
			titulo, err := strArg(args, 0, p, "titulo")
			if err != nil {
				return nil, err
			}
			texto, err := strArg(args, 1, p, "texto")
			if err != nil {
				return nil, err
			}
			boton := "Enviar"
			if len(args) > 2 {
				boton, _ = strArg(args, 2, p, "boton")
			}
			return uiPage(titulo, texto, boton, ""), nil
		}),
		"servir": builtin(func(in *interp, args []any, p pos) (any, error) { return in.uiServe(args, p, 0) }),
		"escuchar": builtin(func(in *interp, args []any, p pos) (any, error) {
			n, err := intArg(args, 3, p, "peticiones")
			if err != nil {
				return nil, err
			}
			return in.uiServe(args, p, int(n))
		}),
	}
	ui["page"] = ui["pagina"]
	ui["serve"] = ui["servir"]
	ui["listen"] = ui["escuchar"]
	g.vars["ui"] = ui
}

func isPrivateIP(ip net.IP) bool {
	if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() ||
		ip.IsLinkLocalMulticast() || ip.IsUnspecified() || ip.IsMulticast() {
		return true
	}
	if ip4 := ip.To4(); ip4 != nil {
		// 100.64.0.0/10 (CGNAT) y 198.18.0.0/15 (benchmarking)
		if ip4[0] == 100 && ip4[1]&0xc0 == 64 {
			return true
		}
		if ip4[0] == 198 && (ip4[1] == 18 || ip4[1] == 19) {
			return true
		}
	}
	return false
}

func (in *interp) httpClient(p pos) (*http.Client, error) {
	if !in.caps.allowNetwork {
		return nil, denied(p, "capacidad de red no permitida: corre con --permitir-red (y --permitir-red-local solo si necesitas localhost)", "network capability not granted: run with --allow-network (and --allow-local-network only if you need localhost)")
	}
	allowLocal := in.caps.allowLocal
	dialer := &net.Dialer{Timeout: 5 * time.Second}
	transport := &http.Transport{
		TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12},
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, port, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}
			ips, err := net.DefaultResolver.LookupIP(ctx, "ip", host)
			if err != nil || len(ips) == 0 {
				return nil, fmt.Errorf("no pude resolver el destino")
			}
			var lastErr error
			for _, ip := range ips {
				if isPrivateIP(ip) && !allowLocal {
					return nil, fmt.Errorf("destino privado/local bloqueado; usa --permitir-red-local si es intencional")
				}
				conn, err := dialer.DialContext(ctx, network, net.JoinHostPort(ip.String(), port))
				if err == nil {
					return conn, nil
				}
				lastErr = err
			}
			return nil, lastErr
		},
	}
	return &http.Client{
		Timeout:   10 * time.Second,
		Transport: transport,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 5 {
				return fmt.Errorf("demasiadas redirecciones")
			}
			if req.URL.Scheme != "http" && req.URL.Scheme != "https" {
				return fmt.Errorf("redirección a esquema no permitido")
			}
			return nil
		},
	}, nil
}

func (in *interp) httpRequest(method string, args []any, p pos) (any, error) {
	client, err := in.httpClient(p)
	if err != nil {
		return nil, err
	}
	rawURL, err := strArg(args, 0, p, "url")
	if err != nil {
		return nil, err
	}
	u, err := url.Parse(rawURL)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return nil, errAt(p, "URL inválida: usa http:// o https:// con destino", "invalid URL: use http:// or https:// with a host")
	}
	var body io.Reader
	if method == "POST" {
		contenido, err := strArg(args, 1, p, "cuerpo")
		if err != nil {
			return nil, err
		}
		if len(contenido) > 1<<20 {
			return nil, errAt(p, "cuerpo demasiado grande (máx 1 MiB)", "body too large (max 1 MiB)")
		}
		body = strings.NewReader(contenido)
	}
	req, err := http.NewRequest(method, rawURL, body)
	if err != nil {
		return nil, errAt(p, "URL inválida", "invalid URL")
	}
	req.Header.Set("User-Agent", "Brakvo/0.4")
	if method == "POST" {
		req.Header.Set("Content-Type", "text/plain; charset=utf-8")
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, errfAt(p, "la petición HTTP falló: %s", "HTTP request failed: %s", safeNetErr(err))
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, (1<<20)+1))
	if err != nil || len(raw) > 1<<20 {
		return nil, errAt(p, "respuesta demasiado grande (máx 1 MiB)", "response too large (max 1 MiB)")
	}
	return map[string]any{
		"estado": int64(resp.StatusCode), "status": int64(resp.StatusCode),
		"cuerpo": string(raw), "body": string(raw),
	}, nil
}

func safeNetErr(err error) string {
	msg := err.Error()
	if strings.Contains(msg, "privado/local bloqueado") {
		return "destino privado/local bloqueado (SSRF); usa --permitir-red-local si es intencional"
	}
	if len(msg) > 200 {
		msg = msg[:200]
	}
	return msg
}

func serveLocal(port int64, handler http.Handler, maxRequests int, p pos, announce ...bool) (any, error) {
	if port < 0 || port > 65535 {
		return nil, errAt(p, "puerto inválido (0-65535)", "invalid port (0-65535)")
	}
	ln, err := net.Listen("tcp", net.JoinHostPort("127.0.0.1", strconv.FormatInt(port, 10)))
	if err != nil {
		return nil, errAt(p, "no pude abrir el puerto local indicado", "could not open the given local port")
	}
	if len(announce) > 0 && announce[0] {
		fmt.Printf("Sirviendo página en http://127.0.0.1:%d/ (Ctrl+C para parar)\n", port)
	}
	var count int64
	var mu sync.Mutex
	done := make(chan struct{})
	var once sync.Once
	srv := &http.Server{
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			handler.ServeHTTP(w, r)
			if maxRequests > 0 {
				mu.Lock()
				count++
				reached := count >= int64(maxRequests)
				mu.Unlock()
				if reached {
					once.Do(func() { close(done) })
				}
			}
		}),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       30 * time.Second,
		MaxHeaderBytes:    1 << 20,
	}
	errCh := make(chan error, 1)
	go func() { errCh <- srv.Serve(ln) }()
	if maxRequests > 0 {
		select {
		case <-done:
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()
			_ = srv.Shutdown(ctx)
			return int64(maxRequests), nil
		case err := <-errCh:
			if err != nil && err != http.ErrServerClosed {
				return nil, errAt(p, "el servidor local falló", "local server failed")
			}
			return count, nil
		}
	}
	err = <-errCh
	if err != nil && err != http.ErrServerClosed {
		return nil, errAt(p, "el servidor local falló", "local server failed")
	}
	return true, nil
}

func (in *interp) needServer(p pos, ui bool) error {
	if ui {
		if !in.caps.allowUI && !in.caps.allowLocal {
			return denied(p, "capacidad UI no permitida: corre el comando completo, ej. brakvo ejecutar ejemplos/inventario.brakvo --permitir-archivos=./datos --permitir-ui", "UI capability not granted: run the full command, e.g. brakvo run examples/inventory.brakvo --allow-files=./data --allow-ui")
		}
		return nil
	}
	if !in.caps.allowNetwork && !in.caps.allowLocal {
		return denied(p, "servidor no permitido: corre con --permitir-red-local (escucha solo en 127.0.0.1)", "server not granted: run with --allow-local-network (listens on 127.0.0.1 only)")
	}
	return nil
}

func (in *interp) httpServe(args []any, p pos, maxRequests int) (any, error) {
	if err := in.needServer(p, false); err != nil {
		return nil, err
	}
	port, err := intArg(args, 0, p, "puerto")
	if err != nil {
		return nil, err
	}
	if len(args) < 2 {
		return nil, errAt(p, "http.servidor(puerto, funcion) necesita una función manejadora", "http.server(port, fn) needs a handler function")
	}
	handlerFn := args[1]
	var mu sync.Mutex
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		raw, _ := io.ReadAll(io.LimitReader(r.Body, (1<<20)+1))
		if len(raw) > 1<<20 {
			http.Error(w, "cuerpo demasiado grande", http.StatusRequestEntityTooLarge)
			return
		}
		req := map[string]any{
			"metodo": r.Method, "method": r.Method,
			"ruta": r.URL.Path, "path": r.URL.Path,
			"consulta": r.URL.RawQuery, "query": r.URL.RawQuery,
			"cuerpo": string(raw), "body": string(raw),
		}
		mu.Lock()
		result, err := in.call(handlerFn, []any{req}, p)
		mu.Unlock()
		if err != nil {
			http.Error(w, "error del programa Brakvo", http.StatusInternalServerError)
			return
		}
		status := http.StatusOK
		contentType := "text/plain; charset=utf-8"
		body := formatValue(result)
		if m, ok := result.(map[string]any); ok {
			if v, ok := m["estado"].(int64); ok {
				status = int(v)
			} else if v, ok := m["status"].(int64); ok {
				status = int(v)
			}
			if v, ok := m["cuerpo"].(string); ok {
				body = v
			} else if v, ok := m["body"].(string); ok {
				body = v
			}
			if v, ok := m["tipo"].(string); ok && (strings.HasPrefix(v, "text/") || v == "application/json") {
				contentType = v
			}
		}
		if status < 100 || status > 599 {
			status = http.StatusOK
		}
		w.Header().Set("Content-Type", contentType)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.WriteHeader(status)
		_, _ = io.WriteString(w, body)
	})
	return serveLocal(port, handler, maxRequests, p)
}

func uiPage(titulo, texto, boton, recibido string) string {
	var extra string
	if recibido != "" {
		extra = "<p class=\"ok\">Recibido: " + html.EscapeString(recibido) + "</p>"
	}
	return "<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\">" +
		"<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
		"<title>" + html.EscapeString(titulo) + "</title>" +
		"<style>body{font-family:system-ui,sans-serif;margin:2rem;background:#11151b;color:#f5f7fa}" +
		"main{max-width:640px;margin:auto;background:#191f27;border:1px solid #35404c;border-radius:12px;padding:24px}" +
		"input{width:100%;padding:10px;margin:8px 0;box-sizing:border-box}button{padding:10px 16px;font-weight:700}.ok{color:#afff59}</style></head>" +
		"<body><main><h1>" + html.EscapeString(titulo) + "</h1><p>" + html.EscapeString(texto) + "</p>" + extra +
		"<form method=\"get\"><label>Entrada<input name=\"entrada\" maxlength=\"500\"></label>" +
		"<button type=\"submit\">" + html.EscapeString(boton) + "</button></form>" +
		"<footer><small>Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.</small></footer>" +
		"</main></body></html>"
}

func (in *interp) uiServe(args []any, p pos, maxRequests int) (any, error) {
	if err := in.needServer(p, true); err != nil {
		return nil, err
	}
	port, err := intArg(args, 0, p, "puerto")
	if err != nil {
		return nil, err
	}
	titulo, err := strArg(args, 1, p, "titulo")
	if err != nil {
		return nil, err
	}
	texto, err := strArg(args, 2, p, "texto")
	if err != nil {
		return nil, err
	}
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		recibido := r.URL.Query().Get("entrada")
		if len(recibido) > 500 {
			recibido = recibido[:500]
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		_, _ = io.WriteString(w, uiPage(titulo, texto, "Enviar", recibido))
	})
	return serveLocal(port, handler, maxRequests, p, true)
}

// BD embebida propia de Brakvo (clave-valor JSON persistente). NO es SQLite.

type brakvoDB struct {
	path string
	data map[string]any
}

func (in *interp) dbOpen(args []any, p pos) (any, error) {
	base, err := in.needFiles(p)
	if err != nil {
		return nil, err
	}
	nombre, err := strArg(args, 0, p, "nombre")
	if err != nil {
		return nil, err
	}
	if nombre == "" || len(nombre) > 64 {
		return nil, errAt(p, "nombre de bd inválido (1-64 letras, números, - o _)", "invalid db name (1-64 letters, digits, - or _)")
	}
	for _, r := range nombre {
		if !(r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z' || r >= '0' && r <= '9' || r == '-' || r == '_') {
			return nil, errAt(p, "nombre de bd inválido (1-64 letras, números, - o _)", "invalid db name (1-64 letters, digits, - or _)")
		}
	}
	if err := os.MkdirAll(base, 0o755); err != nil {
		return nil, errAt(p, "no pude crear la carpeta permitida", "could not create the allowed folder")
	}
	full, err := resolveInBase(base, nombre+".brakvodb.json", p)
	if err != nil {
		return nil, err
	}
	db := &brakvoDB{path: full, data: map[string]any{}}
	raw, err := os.ReadFile(full)
	if err == nil {
		if len(raw) > 16<<20 {
			return nil, errAt(p, "la bd supera el límite de 16 MiB", "db exceeds the 16 MiB limit")
		}
		dec := json.NewDecoder(strings.NewReader(string(raw)))
		dec.UseNumber()
		var stored map[string]any
		if err := dec.Decode(&stored); err != nil {
			return nil, errAt(p, "la bd está corrupta (JSON inválido)", "db is corrupt (invalid JSON)")
		}
		for k, v := range stored {
			db.data[k] = fromJSONValue(v)
		}
	} else if !os.IsNotExist(err) {
		return nil, errAt(p, "no pude abrir la bd", "could not open the db")
	}
	in.db = db
	return true, nil
}

func fromJSONValue(v any) any {
	switch x := v.(type) {
	case json.Number:
		if n, err := x.Int64(); err == nil {
			return n
		}
		f, _ := x.Float64()
		return f
	case []any:
		for i, e := range x {
			x[i] = fromJSONValue(e)
		}
		return x
	case map[string]any:
		for k, e := range x {
			x[k] = fromJSONValue(e)
		}
		return x
	default:
		return v
	}
}

func toJSONValue(v any, p pos) (any, error) {
	switch x := v.(type) {
	case nil, bool, int64, float64, string:
		return x, nil
	case []any:
		out := make([]any, len(x))
		for i, e := range x {
			cv, err := toJSONValue(e, p)
			if err != nil {
				return nil, err
			}
			out[i] = cv
		}
		return out, nil
	case map[string]any:
		out := map[string]any{}
		for k, e := range x {
			cv, err := toJSONValue(e, p)
			if err != nil {
				return nil, err
			}
			out[k] = cv
		}
		return out, nil
	case *structVal:
		out := map[string]any{"_tipo": x.typeName}
		for k, e := range x.fields {
			cv, err := toJSONValue(e, p)
			if err != nil {
				return nil, err
			}
			out[k] = cv
		}
		return out, nil
	default:
		return nil, errfAt(p, "no se puede guardar %s en la bd", "cannot store %s in the db", typeName(v))
	}
}

func (db *brakvoDB) save(p pos) error {
	raw, err := json.MarshalIndent(db.data, "", "  ")
	if err != nil || len(raw) > 16<<20 {
		return errAt(p, "la bd supera el límite de 16 MiB", "db exceeds the 16 MiB limit")
	}
	tmp := db.path + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o644); err != nil {
		return errAt(p, "no pude guardar la bd", "could not save the db")
	}
	if err := os.Rename(tmp, db.path); err != nil {
		_ = os.Remove(tmp)
		return errAt(p, "no pude guardar la bd", "could not save the db")
	}
	return nil
}

func (in *interp) needDB(p pos) (*brakvoDB, error) {
	if in.caps.filesBase == "" {
		return nil, denied(p, "bd.* necesita --permitir-archivos=RUTA_BASE", "bd.* needs --allow-files=BASE_PATH")
	}
	if in.db == nil {
		return nil, errAt(p, "primero abre la bd con bd.abrir(\"nombre\")", "open the db first with bd.abrir(\"name\")")
	}
	return in.db, nil
}

func (in *interp) dbPut(args []any, p pos) (any, error) {
	db, err := in.needDB(p)
	if err != nil {
		return nil, err
	}
	clave, err := strArg(args, 0, p, "clave")
	if err != nil {
		return nil, err
	}
	if len(args) < 2 {
		return nil, errAt(p, "bd.poner(clave, valor) necesita el valor", "bd.put(key, value) needs the value")
	}
	v, err := toJSONValue(args[1], p)
	if err != nil {
		return nil, err
	}
	db.data[clave] = v
	if err := db.save(p); err != nil {
		return nil, err
	}
	return true, nil
}

func (in *interp) dbGet(args []any, p pos) (any, error) {
	db, err := in.needDB(p)
	if err != nil {
		return nil, err
	}
	clave, err := strArg(args, 0, p, "clave")
	if err != nil {
		return nil, err
	}
	if v, ok := db.data[clave]; ok {
		return fromJSONValue(v), nil
	}
	return nil, nil
}

func (in *interp) dbDelete(args []any, p pos) (any, error) {
	db, err := in.needDB(p)
	if err != nil {
		return nil, err
	}
	clave, err := strArg(args, 0, p, "clave")
	if err != nil {
		return nil, err
	}
	_, existed := db.data[clave]
	delete(db.data, clave)
	if err := db.save(p); err != nil {
		return nil, err
	}
	return existed, nil
}

func (in *interp) dbKeys(p pos) (any, error) {
	db, err := in.needDB(p)
	if err != nil {
		return nil, err
	}
	keys := make([]string, 0, len(db.data))
	for k := range db.data {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	out := make([]any, len(keys))
	for i, k := range keys {
		out[i] = k
	}
	return out, nil
}
