// Brakvo — paquetes instalados vistos como módulos.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Este archivo va TAMBIÉN dentro de los programas compilados (compile.go),
// así que solo usa lo mínimo: os, json, path, filepath, strings, regexp.
//
// Convierte la forma corta "usuario/paquete" (de usar/use) en la ruta del
// archivo principal del paquete instalado en ./brakvo_paquetes/, sin salirse
// nunca de la carpeta del programa.

import (
	"encoding/json"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

const (
	manifiestoPaquete = "brakvo-paquete.json"
	carpetaPaquetes   = "brakvo_paquetes"
)

var reNombrePaqueteModulo = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{0,63}$`)

// partirSpecPaquete reconoce "usuario/paquete" y le deja su caso a las rutas
// locales (./, .brakvo, .., \ y las versiones con @).
func partirSpecPaquete(spec string) (string, string, bool) {
	if strings.HasSuffix(strings.ToLower(spec), ".brakvo") || strings.HasPrefix(spec, ".") ||
		strings.Contains(spec, "\\") || strings.Contains(spec, "..") || strings.Contains(spec, "@") {
		return "", "", false
	}
	partes := strings.Split(spec, "/")
	if len(partes) != 2 {
		return "", "", false
	}
	if !reNombrePaqueteModulo.MatchString(partes[0]) || !reNombrePaqueteModulo.MatchString(partes[1]) {
		return "", "", false
	}
	return partes[0], partes[1], true
}

// principalDePaquete lee el "principal" del manifiesto del paquete instalado.
func principalDePaquete(baseDir, usuario, paquete string) (string, bool) {
	if baseDir == "" {
		baseDir, _ = os.Getwd()
	}
	dir := filepath.Join(baseDir, carpetaPaquetes, usuario, paquete)
	raw, err := os.ReadFile(filepath.Join(dir, manifiestoPaquete))
	if err != nil {
		return "", false
	}
	var m struct {
		Principal string `json:"principal"`
	}
	if err := json.Unmarshal(raw, &m); err != nil {
		return "", false
	}
	principal := m.Principal
	if principal == "" {
		principal = "principal.brakvo"
	}
	if !rutaInternaSegura(principal) {
		return "", false
	}
	return filepath.Join(dir, filepath.FromSlash(principal)), true
}

// specPaqueteRelativa traduce "usuario/paquete" a una ruta relativa a fromDir
// que apunta al principal instalado (para reusar el cargador de módulos).
func specPaqueteRelativa(spec, baseDir, fromDir string) (string, bool) {
	usuario, paquete, ok := partirSpecPaquete(spec)
	if !ok {
		return "", false
	}
	abs, instalado := principalDePaquete(baseDir, usuario, paquete)
	if !instalado {
		return "", false
	}
	if fromDir == "" {
		fromDir = baseDir
	}
	rel, err := filepath.Rel(fromDir, abs)
	if err != nil {
		return "", false
	}
	return "./" + filepath.ToSlash(rel), true
}

// resolverSpecPaquete devuelve la spec a cargar; si es un paquete y no está
// instalado, da el error claro con el comando que lo arregla.
func resolverSpecPaquete(spec, baseDir, fromDir string, p pos) (string, error) {
	usuario, paquete, esPaquete := partirSpecPaquete(spec)
	if !esPaquete {
		return spec, nil
	}
	if nueva, ok := specPaqueteRelativa(spec, baseDir, fromDir); ok {
		return nueva, nil
	}
	return "", errfAt(p,
		"el paquete %q no está instalado en este proyecto; instálalo con: brakvo instalar %s/%s",
		"package %q is not installed in this project; install it with: brakvo install %s/%s",
		spec, usuario, paquete)
}

// rutaInternaSegura: ruta relativa, sin escapes, dentro del paquete.
func rutaInternaSegura(p string) bool {
	if p == "" || len(p) > 240 || strings.ContainsRune(p, 0) {
		return false
	}
	if strings.Contains(p, "\\") || strings.HasPrefix(p, "/") || filepath.IsAbs(p) || filepath.VolumeName(p) != "" {
		return false
	}
	clean := path.Clean(p)
	if clean == "." || clean == ".." || strings.HasPrefix(clean, "../") {
		return false
	}
	return true
}

// specPaqueteEnBundle traduce "usuario/paquete" a la clave empaquetada del
// principal dentro de un programa compilado (sin tocar el disco).
func specPaqueteEnBundle(spec string, bundle map[string]string, fromRel string) (string, bool) {
	usuario, paquete, ok := partirSpecPaquete(spec)
	if !ok {
		return "", false
	}
	prefijo := carpetaPaquetes + "/" + usuario + "/" + paquete + "/"
	principal := "principal.brakvo"
	if raw, hay := bundle[prefijo+manifiestoPaquete]; hay {
		var m struct {
			Principal string `json:"principal"`
		}
		if json.Unmarshal([]byte(raw), &m) == nil && m.Principal != "" && rutaInternaSegura(m.Principal) {
			principal = m.Principal
		}
	}
	if _, hay := bundle[prefijo+principal]; hay {
		return relativoABase(prefijo+principal, fromRel), true
	}
	var candidatos []string
	for clave := range bundle {
		if strings.HasPrefix(clave, prefijo) && strings.HasSuffix(strings.ToLower(clave), ".brakvo") {
			candidatos = append(candidatos, clave)
		}
	}
	if len(candidatos) == 1 {
		return relativoABase(candidatos[0], fromRel), true
	}
	sort.Strings(candidatos)
	return "", false
}

// relativoABase: ruta relativa a fromRel para una clave del bundle.
func relativoABase(clave, fromRel string) string {
	limpio := path.Clean(fromRel)
	if limpio == "" || limpio == "." {
		return "./" + clave
	}
	profundidad := len(strings.Split(limpio, "/"))
	return strings.Repeat("../", profundidad) + clave
}
