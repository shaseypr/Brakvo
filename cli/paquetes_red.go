// Brakvo — descarga, verificación y descompresión de paquetes.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Solo https y solo hosts conocidos; nada de zip-slip, symlinks ni bombas.
// Nada se ejecuta al instalar: se descarga, se verifica y se copia.

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

func hostsPermitidos(extras ...string) map[string]bool {
	h := map[string]bool{
		"codeload.github.com":           true,
		"raw.githubusercontent.com":     true,
		"api.github.com":                true,
		"github.com":                    true,
		"objects.githubusercontent.com": true,
	}
	for _, e := range extras {
		if e = strings.ToLower(strings.TrimSpace(e)); e != "" {
			h[e] = true
		}
	}
	return h
}

func hostDe(rawURL string) string {
	u, err := url.Parse(rawURL)
	if err != nil {
		return ""
	}
	return strings.ToLower(u.Hostname())
}

// descargar baja una URL verificando esquema y host en cada salto.
func descargar(destino, token string, hosts map[string]bool) ([]byte, error) {
	u, err := url.Parse(destino)
	if err != nil {
		return nil, fmt.Errorf("%s", lang("dirección inválida", "invalid address"))
	}
	revisar := func(x *url.URL) error {
		esLocal := x.Hostname() == "127.0.0.1" || x.Hostname() == "localhost" || x.Hostname() == "::1"
		if x.Scheme != "https" && !(esLocal && x.Scheme == "http") {
			return fmt.Errorf("%s", langf("solo descargo por https: %s", "I only download over https: %s", x.Redacted()))
		}
		if !hosts[strings.ToLower(x.Hostname())] {
			return fmt.Errorf("%s", langf("host no permitido: %s", "host not allowed: %s", x.Hostname()))
		}
		return nil
	}
	if err := revisar(u); err != nil {
		return nil, err
	}
	cliente := &http.Client{
		Timeout: 90 * time.Second,
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			if len(via) >= 5 {
				return fmt.Errorf("%s", lang("demasiadas redirecciones", "too many redirects"))
			}
			return revisar(req.URL)
		},
	}
	req, err := http.NewRequest("GET", u.String(), nil)
	if err != nil {
		return nil, fmt.Errorf("%s", lang("no pude preparar la descarga", "could not prepare the download"))
	}
	req.Header.Set("User-Agent", "brakvo-cli/"+versionCorta())
	req.Header.Set("Accept", "application/vnd.github+json, application/octet-stream, */*")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := cliente.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%s: %v", lang("no pude conectar con el almacén", "could not reach the store"), err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%s (%s %d)", lang("el almacén respondió con error", "the store answered with an error"), u.Hostname(), resp.StatusCode)
	}
	datos, err := io.ReadAll(io.LimitReader(resp.Body, maxDescargaPaquete+1))
	if err != nil {
		return nil, fmt.Errorf("%s", lang("la descarga se cortó", "the download was cut off"))
	}
	if len(datos) > maxDescargaPaquete {
		return nil, fmt.Errorf("%s", lang("el paquete supera el límite de 32 MiB", "the package exceeds the 32 MiB limit"))
	}
	return datos, nil
}

// versionCorta saca "0.4.0-dev.7" del texto de versión del CLI.
func versionCorta() string {
	campos := strings.Fields(version)
	if len(campos) >= 2 {
		return campos[1]
	}
	return "0.0.0"
}

// extraerTarGz descomprime un .tar.gz de GitHub dentro de destino.
// Rechaza rutas absolutas, "..", symlinks, hardlinks y dispositivos.
func extraerTarGz(datos []byte, destino string) ([]string, error) {
	gz, err := gzip.NewReader(bytes.NewReader(datos))
	if err != nil {
		return nil, fmt.Errorf("%s", lang("el paquete no es un .tar.gz válido", "the package is not a valid .tar.gz"))
	}
	defer gz.Close()
	tr := tar.NewReader(gz)
	var archivos []string
	var total int64
	for {
		h, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			return nil, fmt.Errorf("%s", lang("el paquete está dañado", "the package is damaged"))
		}
		nombre := path.Clean(strings.ReplaceAll(h.Name, "\\", "/"))
		if nombre == "." || nombre == "/" || strings.HasPrefix(nombre, "../") || strings.HasPrefix(nombre, "/") {
			return nil, fmt.Errorf("%s", langf("el paquete trae una ruta insegura: %q", "the package carries an unsafe path: %q", h.Name))
		}
		// GitHub mete todo bajo una carpeta raíz "repo-sha/": se quita.
		if i := strings.Index(nombre, "/"); i >= 0 {
			nombre = nombre[i+1:]
		} else {
			continue // la carpeta raíz misma
		}
		if nombre == "" || !rutaInternaSegura(nombre) {
			return nil, fmt.Errorf("%s", langf("el paquete trae una ruta insegura: %q", "the package carries an unsafe path: %q", h.Name))
		}
		ruta := filepath.Join(destino, filepath.FromSlash(nombre))
		switch h.Typeflag {
		case tar.TypeDir:
			if err := os.MkdirAll(ruta, 0o755); err != nil {
				return nil, fmt.Errorf("%s", lang("no pude crear la carpeta del paquete", "could not create the package folder"))
			}
		case tar.TypeReg:
			if h.Size > maxArchivoPaquete {
				return nil, fmt.Errorf("%s", langf("el archivo %q supera 4 MiB", "file %q exceeds 4 MiB", nombre))
			}
			total += h.Size
			if total > maxBytesExtraidos {
				return nil, fmt.Errorf("%s", lang("el paquete supera 64 MiB descomprimido", "the package exceeds 64 MiB unpacked"))
			}
			if len(archivos) >= maxArchivosPaquete {
				return nil, fmt.Errorf("%s", lang("el paquete trae más de 600 archivos", "the package carries more than 600 files"))
			}
			if err := os.MkdirAll(filepath.Dir(ruta), 0o755); err != nil {
				return nil, fmt.Errorf("%s", lang("no pude crear la carpeta del paquete", "could not create the package folder"))
			}
			f, err := os.OpenFile(ruta, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o644)
			if err != nil {
				return nil, fmt.Errorf("%s", lang("no pude escribir el paquete", "could not write the package"))
			}
			if _, err := io.CopyN(f, tr, h.Size); err != nil {
				f.Close()
				return nil, fmt.Errorf("%s", lang("el paquete está dañado", "the package is damaged"))
			}
			f.Close()
			archivos = append(archivos, nombre)
		default:
			return nil, fmt.Errorf("%s", langf(
				"el paquete trae una entrada no permitida (%q): solo archivos y carpetas, sin symlinks",
				"the package carries a forbidden entry (%q): files and folders only, no symlinks", nombre))
		}
	}
	if len(archivos) == 0 {
		return nil, fmt.Errorf("%s", lang("el paquete vino vacío", "the package came empty"))
	}
	sort.Strings(archivos)
	return archivos, nil
}

func leerManifiesto(dir string) (*manifiesto, []byte, error) {
	raw, err := os.ReadFile(filepath.Join(dir, manifiestoPaquete))
	if err != nil {
		return nil, nil, fmt.Errorf("%s", langf(
			"no trae %s; un paquete necesita ese archivo (nombre, version, descripcion, principal, licencia)",
			"it has no %s; a package needs that file (nombre, version, descripcion, principal, licencia)", manifiestoPaquete))
	}
	var m manifiesto
	if err := json.Unmarshal(raw, &m); err != nil {
		return nil, nil, fmt.Errorf("%s: %v", lang("el "+manifiestoPaquete+" no es JSON válido", "the "+manifiestoPaquete+" is not valid JSON"), err)
	}
	return &m, raw, nil
}

// validarManifiesto revisa el manifiesto contra el nombre con que se instala.
func validarManifiesto(m *manifiesto, usuario, paquete string, estricto bool) error {
	if m.Nombre != "" && strings.ToLower(m.Nombre) != paquete {
		return fmt.Errorf("%s", langf("el manifiesto dice nombre %q pero el paquete es %q", "the manifest says nombre %q but the package is %q", m.Nombre, paquete))
	}
	if m.Usuario != "" && strings.ToLower(m.Usuario) != usuario {
		return fmt.Errorf("%s", langf("el manifiesto dice usuario %q pero el repo es de %q", "the manifest says usuario %q but the repo belongs to %q", m.Usuario, usuario))
	}
	if !reVersionPaquete.MatchString(m.Version) {
		return fmt.Errorf("%s", langf("versión inválida en el manifiesto: %q (usa 1.2.3)", "invalid version in the manifest: %q (use 1.2.3)", m.Version))
	}
	principal := m.Principal
	if principal == "" {
		principal = "principal.brakvo"
	}
	if !rutaInternaSegura(principal) || !strings.HasSuffix(strings.ToLower(principal), ".brakvo") {
		return fmt.Errorf("%s", langf("el principal debe ser un .brakvo dentro del paquete: %q", "the entry file must be a .brakvo inside the package: %q", principal))
	}
	if estricto {
		if strings.TrimSpace(m.Descripcion) == "" {
			return fmt.Errorf("%s", lang("falta la descripcion (una línea, en español)", "missing descripcion (one line, in Spanish)"))
		}
		if strings.TrimSpace(m.Licencia) == "" {
			return fmt.Errorf("%s", lang("falta la licencia (ej. MIT)", "missing licencia (e.g. MIT)"))
		}
	}
	if m.Brakvo != "" {
		if ok, err := brakvoSuficiente(m.Brakvo); err != nil {
			return err
		} else if !ok {
			return fmt.Errorf("%s", langf("el paquete pide Brakvo %s y este es %s", "the package needs Brakvo %s and this is %s", m.Brakvo, versionCorta()))
		}
	}
	return nil
}

// brakvoSuficiente compara el mínimo pedido (1.2.3) con la versión del CLI.
func brakvoSuficiente(minimo string) (bool, error) {
	minimo = strings.TrimPrefix(strings.TrimSpace(minimo), ">=")
	minimo = strings.TrimPrefix(minimo, "v")
	if !reVersionPaquete.MatchString(minimo) {
		return false, fmt.Errorf("%s", langf("el campo brakvo del manifiesto no es una versión: %q", "the brakvo field of the manifest is not a version: %q", minimo))
	}
	actual := strings.TrimPrefix(versionCorta(), "v")
	if !reVersionPaquete.MatchString(actual) {
		return true, nil
	}
	return compararVersion(actual, minimo) >= 0, nil
}

func compararVersion(a, b string) int {
	nucleo := func(v string) []int {
		base, _, _ := strings.Cut(v, "-")
		var nums []int
		for _, c := range strings.Split(base, ".") {
			n := 0
			fmt.Sscanf(c, "%d", &n)
			nums = append(nums, n)
		}
		return nums
	}
	na, nb := nucleo(a), nucleo(b)
	for i := 0; i < 3; i++ {
		x, y := 0, 0
		if i < len(na) {
			x = na[i]
		}
		if i < len(nb) {
			y = nb[i]
		}
		if x != y {
			if x > y {
				return 1
			}
			return -1
		}
	}
	// Mismo número base: alcanza (un 0.4.0-dev.7 sí cumple "brakvo 0.4.0";
	// el canal -dev es la misma versión en construcción).
	return 0
}

// sha256Canonico: huella estable del manifiesto (JSON con claves ordenadas).
func sha256Canonico(raw []byte) (string, error) {
	var m map[string]any
	if err := json.Unmarshal(raw, &m); err != nil {
		return "", err
	}
	canon, err := json.Marshal(m)
	if err != nil {
		return "", err
	}
	suma := sha256.Sum256(canon)
	return hex.EncodeToString(suma[:]), nil
}
