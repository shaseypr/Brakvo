// Brakvo — paquetes de la comunidad creados en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Paquetes de la comunidad ($0, sin servidores): el almacén es GitHub.
//
//	brakvo instalar usuario/paquete[@version]   baja el repo público y lo deja listo
//	brakvo quitar usuario/paquete               lo borra del proyecto
//	brakvo listar                               qué hay instalado aquí
//	brakvo buscar [texto]                       busca en el índice central
//	brakvo publicar [carpeta]                   prepara (y envía) tu paquete al índice
//
// Un paquete es un repo público de GitHub con un archivo brakvo-paquete.json
// y sus .brakvo. Se instala en ./brakvo_paquetes/<usuario>/<paquete>/ dentro
// del proyecto (confina como los módulos locales) y se anota en
// ./brakvo-paquetes.json. En el programa:
//
//	usar "usuario/paquete"                    (paquete instalado)
//	usar "./brakvo_paquetes/usuario/paquete/principal.brakvo"  (la ruta directa)
//
// Nada se ejecuta al instalar: solo se descarga, se verifica y se copia.
// Solo https y solo hosts conocidos; nada de zip-slip ni symlinks.

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

const (
	bloqueoPaquetes     = "brakvo-paquetes.json"
	versionFormatoIndex = 1
	maxDescargaPaquete  = 32 << 20 // 32 MiB por tarball
	maxBytesExtraidos   = 64 << 20 // 64 MiB por paquete ya descomprimido
	maxArchivosPaquete  = 600      // archivos por paquete
	maxArchivoPaquete   = 4 << 20  // 4 MiB por archivo
)

// indicePorDefecto: el índice central vive en GitHub (raw, gratis y cacheado).
const indicePorDefecto = "https://raw.githubusercontent.com/shaseypr/brakvo-paquetes/main/indice.json"

// repoIndicePorDefecto: dónde se piden las altas de paquetes (issue público).
const repoIndicePorDefecto = "shaseypr/brakvo-paquetes"

// descargaBasePorDefecto: codeload sirve el tarball de cualquier repo público.
const descargaBasePorDefecto = "https://codeload.github.com"

// manifiesto es el brakvo-paquete.json de cada paquete.
type manifiesto struct {
	Nombre      string   `json:"nombre"`
	Usuario     string   `json:"usuario"`
	Version     string   `json:"version"`
	Descripcion string   `json:"descripcion"`
	Description string   `json:"description"`
	Principal   string   `json:"principal"`
	Licencia    string   `json:"licencia"`
	Brakvo      string   `json:"brakvo"`
	Palabras    []string `json:"palabras"`
	Autor       string   `json:"autor"`
	Repo        string   `json:"repo"`
}

// entradaIndice es una fila del índice central.
type entradaIndice struct {
	Usuario     string   `json:"usuario"`
	Nombre      string   `json:"nombre"`
	Version     string   `json:"version"`
	Descripcion string   `json:"descripcion"`
	Description string   `json:"description"`
	Licencia    string   `json:"licencia"`
	Principal   string   `json:"principal"`
	Brakvo      string   `json:"brakvo"`
	Palabras    []string `json:"palabras"`
	Sha256      string   `json:"sha256"`
	Repo        string   `json:"repo"`
	Autor       string   `json:"autor"`
}

type indice struct {
	Registro       string          `json:"registro"`
	VersionFormato int             `json:"version_formato"`
	Actualizado    string          `json:"actualizado"`
	Paquetes       []entradaIndice `json:"paquetes"`
}

// bloqueo es el brakvo-paquetes.json del proyecto (qué versión está puesta).
type bloqueo struct {
	VersionFormato int                       `json:"version_formato"`
	Paquetes       map[string]entradaBloqueo `json:"paquetes"`
}

type entradaBloqueo struct {
	Version   string `json:"version"`
	Sha256    string `json:"sha256"`
	Principal string `json:"principal"`
	Licencia  string `json:"licencia"`
	Repo      string `json:"repo"`
}

var reNombrePaquete = regexp.MustCompile(`^[a-z0-9][a-z0-9._-]{0,63}$`)
var reVersionPaquete = regexp.MustCompile(`^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$`)

// ---------- especificaciones ----------

// partirEspecificacion acepta "usuario/paquete", "usuario/paquete@1.2.3" y
// también un enlace pegado de GitHub (https://github.com/usuario/paquete).
func partirEspecificacion(spec string) (usuario, paquete, version string, err error) {
	s := strings.TrimSpace(spec)
	s = strings.TrimSuffix(s, "/")
	s = strings.TrimSuffix(s, ".git")
	for _, pre := range []string{"https://github.com/", "http://github.com/", "github.com/", "https://www.github.com/"} {
		if strings.HasPrefix(strings.ToLower(s), pre) {
			s = s[len(pre):]
			break
		}
	}
	if i := strings.IndexAny(s, "#?"); i >= 0 {
		s = s[:i]
	}
	if i := strings.LastIndex(s, "@"); i > 0 {
		version = s[i+1:]
		s = s[:i]
	}
	partes := strings.Split(s, "/")
	if len(partes) != 2 {
		return "", "", "", fmt.Errorf("%s", langf(
			"paquete inválido %q; usa usuario/paquete (ej. shaseypr/juego-espacial)",
			"invalid package %q; use owner/package (e.g. shaseypr/space-game)", spec))
	}
	usuario, paquete = strings.ToLower(partes[0]), strings.ToLower(partes[1])
	if !reNombrePaquete.MatchString(usuario) || !reNombrePaquete.MatchString(paquete) {
		return "", "", "", fmt.Errorf("%s", langf(
			"nombre de paquete inválido %q: minúsculas, números, punto, guion y guion bajo",
			"invalid package name %q: lowercase letters, digits, dot, dash and underscore", spec))
	}
	if version != "" && !reVersionPaquete.MatchString(version) {
		return "", "", "", fmt.Errorf("%s", langf(
			"versión inválida %q; usa 1.2.3 o 1.2.3-beta", "invalid version %q; use 1.2.3 or 1.2.3-beta", version))
	}
	return usuario, paquete, version, nil
}

// langf es lang() con formato: traduce y luego rellena los %s/%q.
func langf(es, en string, args ...any) string {
	return fmt.Sprintf(lang(es, en), args...)
}

// ---------- comandos ----------

func runPaquetes(op string, args []string) int {
	switch op {
	case "instalar":
		return paqueteInstalar(args)
	case "quitar":
		return paqueteQuitar(args)
	case "listar":
		return paqueteListar(args)
	case "buscar":
		return paqueteBuscar(args)
	case "publicar":
		return paquetePublicar(args)
	}
	return fail("%s", langf("comando de paquetes desconocido %q", "unknown package command %q", op))
}

type opcionesInstalar struct {
	carpeta    string
	indice     string
	token      string
	version    string
	archivo    string
	sinBloqueo bool
	forzar     bool
	callado    bool
}

func indiceConfigurado(o opcionesInstalar) string {
	if o.indice != "" {
		return o.indice
	}
	if v := strings.TrimSpace(os.Getenv("BRAKVO_INDICE")); v != "" {
		return v
	}
	return indicePorDefecto
}

func descargaBase() string {
	if v := strings.TrimSpace(os.Getenv("BRAKVO_PAQUETES_DESCARGA")); v != "" {
		return strings.TrimSuffix(v, "/")
	}
	return descargaBasePorDefecto
}

func urlsDescarga(base, usuario, paquete, version string) []string {
	rama := base + "/" + usuario + "/" + paquete + "/tar.gz/HEAD"
	if version == "" {
		return []string{rama}
	}
	// Etiqueta primero (lo correcto); si el autor no etiquetó, la rama sirve
	// igual: después se exige que el manifiesto diga esa misma versión.
	return []string{
		base + "/" + usuario + "/" + paquete + "/tar.gz/refs/tags/v" + version,
		base + "/" + usuario + "/" + paquete + "/tar.gz/refs/tags/" + version,
		rama,
	}
}

// leerIndice baja y valida el índice central. Sin red devuelve error claro.
func leerIndice(urlIndice, token string) (*indice, error) {
	datos, err := descargar(urlIndice, token, hostsPermitidos(hostDe(urlIndice)))
	if err != nil {
		return nil, err
	}
	var ix indice
	if err := json.Unmarshal(datos, &ix); err != nil {
		return nil, fmt.Errorf("%s", lang("el índice central no es JSON válido", "the central index is not valid JSON"))
	}
	return &ix, nil
}

func (ix *indice) buscar(usuario, paquete string) *entradaIndice {
	for i := range ix.Paquetes {
		e := &ix.Paquetes[i]
		if strings.EqualFold(e.Usuario, usuario) && strings.EqualFold(e.Nombre, paquete) {
			return e
		}
	}
	return nil
}

func paqueteInstalar(args []string) int {
	o := opcionesInstalar{carpeta: "."}
	var specs []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		tomar := func(destino *string) bool {
			if i+1 >= len(args) {
				fail("%s", langf("falta el valor de %s", "missing the value of %s", a))
				return false
			}
			i++
			*destino = args[i]
			return true
		}
		switch {
		case a == "--indice" || a == "--index":
			if !tomar(&o.indice) {
				return 2
			}
		case strings.HasPrefix(a, "--indice="):
			o.indice = strings.TrimPrefix(a, "--indice=")
		case a == "--token":
			if !tomar(&o.token) {
				return 2
			}
		case strings.HasPrefix(a, "--token="):
			o.token = strings.TrimPrefix(a, "--token=")
		case a == "--version":
			if !tomar(&o.version) {
				return 2
			}
		case strings.HasPrefix(a, "--version="):
			o.version = strings.TrimPrefix(a, "--version=")
		case a == "--carpeta" || a == "--dir":
			if !tomar(&o.carpeta) {
				return 2
			}
		case a == "--archivo" || a == "--file":
			if !tomar(&o.archivo) {
				return 2
			}
		case a == "--sin-bloqueo" || a == "--no-lock":
			o.sinBloqueo = true
		case a == "--forzar" || a == "--force":
			o.forzar = true
		case a == "--callado" || a == "--quiet":
			o.callado = true
		case strings.HasPrefix(a, "-"):
			return fail("%s", langf("opción de instalar desconocida %q", "unknown install option %q", a))
		default:
			specs = append(specs, a)
		}
	}
	if o.token == "" {
		o.token = strings.TrimSpace(os.Getenv("GITHUB_TOKEN"))
	}
	if len(specs) == 0 {
		return instalarDesdeBloqueo(o)
	}
	for _, spec := range specs {
		if err := instalarPaquete(spec, o); err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %v\n", err)
			return 1
		}
	}
	return 0
}

// instalarDesdeBloqueo: `brakvo instalar` sin argumentos reinstala lo que
// dice brakvo-paquetes.json (para cuando bajas el proyecto en otra máquina).
func instalarDesdeBloqueo(o opcionesInstalar) int {
	proy, err := filepath.Abs(o.carpeta)
	if err != nil {
		return fail("%s", lang("carpeta de proyecto inválida", "invalid project folder"))
	}
	bl, err := leerBloqueo(proy)
	if err != nil {
		return fail("%v", err)
	}
	if len(bl.Paquetes) == 0 {
		fmt.Println(lang("Brakvo: no hay paquetes anotados aquí. Instala uno con: brakvo instalar usuario/paquete",
			"Brakvo: no packages recorded here. Install one with: brakvo install owner/package"))
		return 0
	}
	claves := make([]string, 0, len(bl.Paquetes))
	for k := range bl.Paquetes {
		claves = append(claves, k)
	}
	sort.Strings(claves)
	for _, clave := range claves {
		e := bl.Paquetes[clave]
		o2 := o
		if e.Version != "" {
			o2.version = e.Version
		}
		if err := instalarPaquete(clave, o2); err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %v\n", err)
			return 1
		}
	}
	return 0
}

// instalarPaquete baja, verifica y deja el paquete en ./brakvo_paquetes/.
func instalarPaquete(spec string, o opcionesInstalar) (err error) {
	usuario, paquete, version, err := partirEspecificacion(spec)
	if err != nil {
		return err
	}
	if o.version != "" {
		version = o.version
	}
	proy, err := filepath.Abs(o.carpeta)
	if err != nil {
		return fmt.Errorf("%s", lang("carpeta de proyecto inválida", "invalid project folder"))
	}
	// Si algo falla, no dejo carpetas vacías de paquetes en el proyecto.
	defer func() {
		if err != nil {
			podarCarpetasVacias(proy)
		}
	}()
	urlIndice := indiceConfigurado(o)
	hosts := hostsPermitidos(hostDe(urlIndice), hostDe(descargaBase()))

	esperado := ""
	if version == "" {
		// Sin versión pedida: si el índice conoce el paquete, se pinea su última.
		if ix, err := leerIndice(urlIndice, o.token); err == nil {
			if e := ix.buscar(usuario, paquete); e != nil && e.Version != "" {
				version = e.Version
				esperado = e.Sha256
			}
		}
	} else {
		if ix, err := leerIndice(urlIndice, o.token); err == nil {
			if e := ix.buscar(usuario, paquete); e != nil && e.Version == version {
				esperado = e.Sha256
			}
		}
	}

	var datos []byte
	var ultimo error
	for _, u := range urlsDescarga(descargaBase(), usuario, paquete, version) {
		datos, ultimo = descargar(u, o.token, hosts)
		if ultimo == nil {
			break
		}
	}
	if ultimo != nil {
		return fmt.Errorf("%s (%s/%s): %v", lang("no pude bajar el paquete", "could not download the package"), usuario, paquete, ultimo)
	}

	base := filepath.Join(proy, carpetaPaquetes, usuario)
	if err := os.MkdirAll(base, 0o755); err != nil {
		return fmt.Errorf("%s", lang("no pude crear la carpeta de paquetes", "could not create the packages folder"))
	}
	tmp, err := os.MkdirTemp(base, ".tmp-"+paquete+"-")
	if err != nil {
		return fmt.Errorf("%s", lang("no pude crear la carpeta temporal del paquete", "could not create the package's temp folder"))
	}
	defer os.RemoveAll(tmp)
	if _, err := extraerTarGz(datos, tmp); err != nil {
		return err
	}
	m, rawMan, err := leerManifiesto(tmp)
	if err != nil {
		return fmt.Errorf("%s/%s: %w", usuario, paquete, err)
	}
	if err := validarManifiesto(m, usuario, paquete, false); err != nil {
		return fmt.Errorf("%s/%s: %w", usuario, paquete, err)
	}
	if version != "" && m.Version != version && !o.forzar {
		return fmt.Errorf("%s", langf("pediste %s pero el paquete dice %s (usa --forzar si es a propósito)",
			"you asked for %s but the package says %s (use --force if that is on purpose)", version, m.Version))
	}
	sha, err := sha256Canonico(rawMan)
	if err != nil {
		return fmt.Errorf("%s", lang("no pude calcular la huella del paquete", "could not hash the package"))
	}
	if esperado != "" && sha != esperado && !o.forzar {
		return fmt.Errorf("%s", langf("el paquete no coincide con el índice (esperaba %s, llegó %s); no lo instalé. Si confías en el repo, usa --forzar",
			"the package does not match the index (expected %s, got %s); I did not install it. If you trust the repo, use --force", esperado, sha))
	}

	final := filepath.Join(base, paquete)
	if info, err := os.Lstat(final); err == nil {
		if info.Mode()&os.ModeSymlink != 0 {
			_ = os.Remove(final)
		} else if err := os.RemoveAll(final); err != nil {
			return fmt.Errorf("%s", lang("no pude reemplazar la versión anterior", "could not replace the previous version"))
		}
	}
	if err := os.Rename(tmp, final); err != nil {
		return fmt.Errorf("%s", lang("no pude dejar el paquete en su carpeta", "could not place the package in its folder"))
	}
	principal := m.Principal
	if principal == "" {
		principal = "principal.brakvo"
	}
	if !o.sinBloqueo {
		if err := anotarEnBloqueo(proy, usuario+"/"+paquete, entradaBloqueo{
			Version: m.Version, Sha256: sha, Principal: principal, Licencia: m.Licencia, Repo: m.Repo,
		}); err != nil {
			return err
		}
	}
	if !o.callado {
		rel, _ := filepath.Rel(proy, final)
		fmt.Printf(langf("Brakvo: ✓ instalado %s/%s %s (%s) en %s\n", "Brakvo: ✓ installed %s/%s %s (%s) in %s\n",
			usuario, paquete, m.Version, m.Licencia, filepath.ToSlash(rel)))
		fmt.Printf(langf("  Úsalo: usar \"%s/%s\"   (o usar \"./%s/%s\")\n",
			"  Use it: use \"%s/%s\"   (or use \"./%s/%s\")\n",
			usuario, paquete, carpetaPaquetes+"/"+usuario+"/"+paquete, principal))
	}
	return nil
}

// podarCarpetasVacias borra ./brakvo_paquetes/<usuario> y ./brakvo_paquetes
// si quedaron vacías después de un intento fallido.
func podarCarpetasVacias(proy string) {
	raiz := filepath.Join(proy, carpetaPaquetes)
	entradas, err := os.ReadDir(raiz)
	if err != nil {
		return
	}
	for _, e := range entradas {
		if !e.IsDir() {
			continue
		}
		ruta := filepath.Join(raiz, e.Name())
		if hijos, err := os.ReadDir(ruta); err == nil && len(hijos) == 0 {
			_ = os.Remove(ruta)
		}
	}
	if hijos, err := os.ReadDir(raiz); err == nil && len(hijos) == 0 {
		_ = os.Remove(raiz)
	}
}

func leerBloqueo(proy string) (*bloqueo, error) {
	bl := &bloqueo{VersionFormato: versionFormatoIndex, Paquetes: map[string]entradaBloqueo{}}
	raw, err := os.ReadFile(filepath.Join(proy, bloqueoPaquetes))
	if err != nil {
		if os.IsNotExist(err) {
			return bl, nil
		}
		return nil, fmt.Errorf("%s", lang("no pude leer "+bloqueoPaquetes, "could not read "+bloqueoPaquetes))
	}
	if len(bytes.TrimSpace(raw)) == 0 {
		return bl, nil
	}
	if err := json.Unmarshal(raw, bl); err != nil {
		return nil, fmt.Errorf("%s: %v", lang("el "+bloqueoPaquetes+" está dañado", "the "+bloqueoPaquetes+" is damaged"), err)
	}
	if bl.VersionFormato != versionFormatoIndex {
		return nil, fmt.Errorf("%s", langf("el %s usa un formato que no conozco (%d)", "the %s uses a format I do not know (%d)", bloqueoPaquetes, bl.VersionFormato))
	}
	if bl.Paquetes == nil {
		bl.Paquetes = map[string]entradaBloqueo{}
	}
	return bl, nil
}

func escribirBloqueo(proy string, bl *bloqueo) error {
	datos, err := json.MarshalIndent(bl, "", "  ")
	if err != nil {
		return fmt.Errorf("%s", lang("no pude preparar el registro de paquetes", "could not prepare the package record"))
	}
	datos = append(datos, '\n')
	tmp, err := os.CreateTemp(proy, ".brakvo-paquetes-*")
	if err != nil {
		return fmt.Errorf("%s", lang("no pude escribir el registro de paquetes", "could not write the package record"))
	}
	nombreTmp := tmp.Name()
	if _, err := tmp.Write(datos); err != nil {
		tmp.Close()
		os.Remove(nombreTmp)
		return fmt.Errorf("%s", lang("no pude escribir el registro de paquetes", "could not write the package record"))
	}
	tmp.Close()
	if err := os.Rename(nombreTmp, filepath.Join(proy, bloqueoPaquetes)); err != nil {
		os.Remove(nombreTmp)
		return fmt.Errorf("%s", lang("no pude escribir el registro de paquetes", "could not write the package record"))
	}
	return nil
}

func anotarEnBloqueo(proy, clave string, e entradaBloqueo) error {
	bl, err := leerBloqueo(proy)
	if err != nil {
		return err
	}
	bl.Paquetes[clave] = e
	return escribirBloqueo(proy, bl)
}

func paqueteQuitar(args []string) int {
	carpeta := "."
	var specs []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "--carpeta" || a == "--dir":
			if i+1 >= len(args) {
				return fail("%s", lang("falta la carpeta tras --carpeta", "missing the folder after --carpeta"))
			}
			i++
			carpeta = args[i]
		case strings.HasPrefix(a, "-"):
			return fail("%s", langf("opción de quitar desconocida %q", "unknown remove option %q", a))
		default:
			specs = append(specs, a)
		}
	}
	if len(specs) == 0 {
		return fail("%s", lang("falta el paquete: brakvo quitar usuario/paquete", "missing the package: brakvo remove owner/package"))
	}
	proy, err := filepath.Abs(carpeta)
	if err != nil {
		return fail("%s", lang("carpeta de proyecto inválida", "invalid project folder"))
	}
	bl, err := leerBloqueo(proy)
	if err != nil {
		return fail("%v", err)
	}
	codigo := 0
	for _, spec := range specs {
		usuario, paquete, _, err := partirEspecificacion(spec)
		if err != nil {
			fmt.Fprintf(os.Stderr, "Brakvo: %v\n", err)
			codigo = 1
			continue
		}
		dir := filepath.Join(proy, carpetaPaquetes, usuario, paquete)
		if _, err := os.Lstat(dir); err == nil {
			if err := os.RemoveAll(dir); err != nil {
				fmt.Fprintf(os.Stderr, "Brakvo: %s\n", lang("no pude borrar el paquete del disco", "could not delete the package from disk"))
				codigo = 1
				continue
			}
		}
		// Carpeta del usuario vacía: se va también (si quedó vacía).
		if restos, err := os.ReadDir(filepath.Join(proy, carpetaPaquetes, usuario)); err == nil && len(restos) == 0 {
			_ = os.Remove(filepath.Join(proy, carpetaPaquetes, usuario))
		}
		if _, estaba := bl.Paquetes[usuario+"/"+paquete]; estaba {
			delete(bl.Paquetes, usuario+"/"+paquete)
			if err := escribirBloqueo(proy, bl); err != nil {
				fmt.Fprintf(os.Stderr, "Brakvo: %v\n", err)
				codigo = 1
			}
		}
		fmt.Printf(langf("Brakvo: ✓ quité %s/%s\n", "Brakvo: ✓ removed %s/%s\n", usuario, paquete))
	}
	return codigo
}

func paqueteListar(args []string) int {
	carpeta := "."
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "--carpeta" || a == "--dir":
			if i+1 >= len(args) {
				return fail("%s", lang("falta la carpeta tras --carpeta", "missing the folder after --carpeta"))
			}
			i++
			carpeta = args[i]
		default:
			return fail("%s", langf("opción de listar desconocida %q", "unknown list option %q", a))
		}
	}
	proy, err := filepath.Abs(carpeta)
	if err != nil {
		return fail("%s", lang("carpeta de proyecto inválida", "invalid project folder"))
	}
	bl, err := leerBloqueo(proy)
	if err != nil {
		return fail("%v", err)
	}
	if len(bl.Paquetes) == 0 {
		fmt.Println(lang("Brakvo: este proyecto no tiene paquetes instalados. Busca uno con: brakvo buscar",
			"Brakvo: this project has no installed packages. Find one with: brakvo search"))
		return 0
	}
	claves := make([]string, 0, len(bl.Paquetes))
	for k := range bl.Paquetes {
		claves = append(claves, k)
	}
	sort.Strings(claves)
	fmt.Printf(langf("%-34s %-12s %-10s %s\n", "%-34s %-12s %-10s %s\n",
		lang("PAQUETE", "PACKAGE"), lang("VERSIÓN", "VERSION"), lang("LICENCIA", "LICENSE"), lang("ESTADO", "STATE")))
	for _, clave := range claves {
		e := bl.Paquetes[clave]
		principal := e.Principal
		if principal == "" {
			principal = "principal.brakvo"
		}
		estado := lang("listo", "ready")
		if _, err := os.Stat(filepath.Join(proy, carpetaPaquetes, filepath.FromSlash(clave), filepath.FromSlash(principal))); err != nil {
			estado = lang("falta en disco (corre: brakvo instalar)", "missing on disk (run: brakvo install)")
		}
		lic := e.Licencia
		if lic == "" {
			lic = "-"
		}
		fmt.Printf("%-34s %-12s %-10s %s\n", clave, e.Version, lic, estado)
	}
	return 0
}

func paqueteBuscar(args []string) int {
	o := opcionesInstalar{}
	var texto []string
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "--indice" || a == "--index":
			if i+1 >= len(args) {
				return fail("%s", lang("falta la dirección del índice", "missing the index address"))
			}
			i++
			o.indice = args[i]
		case a == "--token":
			if i+1 >= len(args) {
				return fail("%s", lang("falta el token", "missing the token"))
			}
			i++
			o.token = args[i]
		case strings.HasPrefix(a, "-"):
			return fail("%s", langf("opción de buscar desconocida %q", "unknown search option %q", a))
		default:
			texto = append(texto, a)
		}
	}
	if o.token == "" {
		o.token = strings.TrimSpace(os.Getenv("GITHUB_TOKEN"))
	}
	urlIndice := indiceConfigurado(o)
	ix, err := leerIndice(urlIndice, o.token)
	if err != nil {
		return fail("%s: %v", lang("no pude leer el índice de paquetes", "could not read the package index"), err)
	}
	filtro := strings.ToLower(strings.Join(texto, " "))
	n := 0
	for _, e := range ix.Paquetes {
		if filtro != "" {
			pajar := strings.ToLower(strings.Join([]string{e.Usuario, e.Nombre, e.Descripcion, e.Description, strings.Join(e.Palabras, " ")}, " "))
			if !strings.Contains(pajar, filtro) {
				continue
			}
		}
		n++
		desc := e.Descripcion
		if desc == "" {
			desc = e.Description
		}
		fmt.Printf("%s/%s  %s  (%s)\n  %s\n", e.Usuario, e.Nombre, e.Version, e.Licencia, desc)
	}
	if n == 0 {
		if filtro == "" {
			fmt.Println(lang("Brakvo: el índice está vacío todavía.", "Brakvo: the index is still empty."))
		} else {
			fmt.Println(langf("Brakvo: no encontré paquetes con %q.", "Brakvo: I found no packages matching %q.", filtro))
		}
		return 0
	}
	fmt.Println(langf("\n%d paquete(s). Instala con: brakvo instalar usuario/paquete", "\n%d package(s). Install with: brakvo install owner/package", n))
	return 0
}

// listarArchivosPaquete enumera lo que se publicaría: .brakvo, el manifiesto
// y los archivos de apoyo (sin .git ni carpetas de paquetes instalados).
func listarArchivosPaquete(dir string) ([]string, error) {
	var out []string
	err := filepath.Walk(dir, func(ruta string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(dir, ruta)
		if err != nil {
			return err
		}
		rel = filepath.ToSlash(rel)
		if info.IsDir() {
			base := path.Base(rel)
			if rel == "." {
				return nil
			}
			if base == ".git" || base == "node_modules" || base == carpetaPaquetes || strings.HasPrefix(base, ".tmp-") {
				return filepath.SkipDir
			}
			return nil
		}
		if info.Mode()&os.ModeSymlink != 0 {
			return fmt.Errorf("%s", langf("el paquete tiene un enlace simbólico (%s); los paquetes no llevan enlaces", "the package has a symlink (%s); packages carry no links", rel))
		}
		if info.Size() > maxArchivoPaquete {
			return fmt.Errorf("%s", langf("el archivo %s supera 4 MiB", "file %s exceeds 4 MiB", rel))
		}
		out = append(out, rel)
		return nil
	})
	if err != nil {
		return nil, err
	}
	sort.Strings(out)
	if len(out) > maxArchivosPaquete {
		return nil, fmt.Errorf("%s", langf("el paquete tiene %d archivos y el máximo es %d", "the package has %d files and the maximum is %d", len(out), maxArchivosPaquete))
	}
	return out, nil
}

func peticionJSON(metodo, destino, token string, cuerpo any) ([]byte, string, error) {
	if token == "" {
		return nil, "", fmt.Errorf("%s", lang("necesito un token de GitHub para enviar (--token o GITHUB_TOKEN)", "I need a GitHub token to submit (--token or GITHUB_TOKEN)"))
	}
	var buf io.Reader
	if cuerpo != nil {
		datos, err := json.Marshal(cuerpo)
		if err != nil {
			return nil, "", err
		}
		buf = bytes.NewReader(datos)
	}
	u, err := url.Parse(destino)
	if err != nil {
		return nil, "", fmt.Errorf("%s", lang("dirección inválida", "invalid address"))
	}
	if u.Scheme != "https" {
		return nil, "", fmt.Errorf("%s", lang("solo hablo por https", "I only talk over https"))
	}
	req, err := http.NewRequest(metodo, u.String(), buf)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "brakvo-cli/"+versionCorta())
	if cuerpo != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	cliente := &http.Client{Timeout: 60 * time.Second}
	resp, err := cliente.Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("%s: %v", lang("no pude conectar con GitHub", "could not reach GitHub"), err)
	}
	defer resp.Body.Close()
	datos, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode < 200 || resp.StatusCode > 299 {
		return datos, u.Hostname(), fmt.Errorf("%s (%d): %s", lang("GitHub rechazó la petición", "GitHub rejected the request"), resp.StatusCode, recortar(string(datos), 300))
	}
	return datos, u.Hostname(), nil
}

func recortar(s string, n int) string {
	s = strings.TrimSpace(strings.ReplaceAll(s, "\n", " "))
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}

func paquetePublicar(args []string) int {
	carpeta := "."
	var token, repoIndice, salida string
	enviar := false
	for i := 0; i < len(args); i++ {
		a := args[i]
		switch {
		case a == "--carpeta" || a == "--dir":
			if i+1 >= len(args) {
				return fail("%s", lang("falta la carpeta del paquete", "missing the package folder"))
			}
			i++
			carpeta = args[i]
		case a == "--token":
			if i+1 >= len(args) {
				return fail("%s", lang("falta el token", "missing the token"))
			}
			i++
			token = args[i]
		case a == "--indice-repo" || a == "--index-repo":
			if i+1 >= len(args) {
				return fail("%s", lang("falta el repo del índice", "missing the index repo"))
			}
			i++
			repoIndice = args[i]
		case a == "--salida" || a == "--out":
			if i+1 >= len(args) {
				return fail("%s", lang("falta la ruta de salida", "missing the output path"))
			}
			i++
			salida = args[i]
		case a == "--enviar" || a == "--submit":
			enviar = true
		case strings.HasPrefix(a, "-"):
			return fail("%s", langf("opción de publicar desconocida %q", "unknown publish option %q", a))
		default:
			carpeta = a
		}
	}
	if token == "" {
		token = strings.TrimSpace(os.Getenv("GITHUB_TOKEN"))
	}
	if repoIndice == "" {
		repoIndice = repoIndicePorDefecto
	}
	proy, err := filepath.Abs(carpeta)
	if err != nil {
		return fail("%s", lang("carpeta de paquete inválida", "invalid package folder"))
	}
	m, rawMan, err := leerManifiesto(proy)
	if err != nil {
		return fail("%v", err)
	}
	if m.Usuario == "" || m.Nombre == "" {
		return fail("%s", lang("para publicar, el "+manifiestoPaquete+" necesita \"usuario\" y \"nombre\" (ej. shaseypr y juego-espacial)",
			"to publish, "+manifiestoPaquete+" needs \"usuario\" and \"nombre\" (e.g. shaseypr and space-game)"))
	}
	usuario := strings.ToLower(m.Usuario)
	paquete := strings.ToLower(m.Nombre)
	if err := validarManifiesto(m, usuario, paquete, true); err != nil {
		return fail("%v", err)
	}
	principal := m.Principal
	if principal == "" {
		principal = "principal.brakvo"
	}
	archivos, err := listarArchivosPaquete(proy)
	if err != nil {
		return fail("%v", err)
	}
	hayBravo, hayPrincipal := false, false
	for _, a := range archivos {
		if strings.HasSuffix(strings.ToLower(a), ".brakvo") {
			hayBravo = true
		}
		if a == principal {
			hayPrincipal = true
		}
	}
	if !hayBravo {
		return fail("%s", lang("el paquete no tiene ningún archivo .brakvo", "the package has no .brakvo file"))
	}
	if !hayPrincipal {
		return fail("%s", langf("no encontré el principal %q dentro del paquete", "I did not find the entry file %q inside the package", principal))
	}
	sha, err := sha256Canonico(rawMan)
	if err != nil {
		return fail("%s", lang("no pude calcular la huella del paquete", "could not hash the package"))
	}
	entrada := entradaIndice{
		Usuario: usuario, Nombre: paquete, Version: m.Version,
		Descripcion: m.Descripcion, Description: m.Description, Licencia: m.Licencia,
		Principal: principal, Brakvo: m.Brakvo, Palabras: m.Palabras,
		Sha256: sha, Repo: m.Repo, Autor: m.Autor,
	}
	if salida == "" {
		salida = filepath.Join(proy, "publicacion.json")
	}
	datos, err := json.MarshalIndent(entrada, "", "  ")
	if err != nil {
		return fail("%s", lang("no pude preparar la entrada del índice", "could not prepare the index entry"))
	}
	datos = append(datos, '\n')
	if err := os.WriteFile(salida, datos, 0o644); err != nil {
		return fail("%s", lang("no pude escribir publicacion.json", "could not write publicacion.json"))
	}
	fmt.Printf(langf("Brakvo: ✓ paquete válido: %s/%s %s (%d archivos, sha256 %s)\n",
		"Brakvo: ✓ valid package: %s/%s %s (%d files, sha256 %s)\n",
		usuario, paquete, m.Version, len(archivos), sha[:12]))
	fmt.Printf(langf("  Entrada del índice escrita en %s\n", "  Index entry written to %s\n", salida))
	if !enviar {
		fmt.Println(lang(
			"  Siguiente paso: sube el repo a GitHub (público, con brakvo-paquete.json) y envía la entrada al índice:\n"+
				"    brakvo publicar --enviar --token TU_TOKEN      (abre un issue público con la entrada)\n"+
				"  O abre un PR en el índice agregando la entrada a indice.json.",
			"  Next step: push the repo to GitHub (public, with brakvo-paquete.json) and send the entry to the index:\n"+
				"    brakvo publish --submit --token YOUR_TOKEN      (opens a public issue with the entry)\n"+
				"  Or open a PR on the index adding the entry to indice.json."))
		return 0
	}
	cuerpo := map[string]any{
		"title": fmt.Sprintf("Paquete nuevo: %s/%s %s", usuario, paquete, m.Version),
		"body": "Alta de paquete para el índice de Brakvo.\n\nRepo: " + m.Repo + "\n\n```json\n" + string(datos) + "```\n\n" +
			"Generado con `brakvo publicar`. El mantenedor valida el manifiesto y agrega la entrada a `indice.json`.",
	}
	resp, _, err := peticionJSON("POST", "https://api.github.com/repos/"+repoIndice+"/issues", token, cuerpo)
	if err != nil {
		return fail("%v", err)
	}
	var issue struct {
		HTMLURL string `json:"html_url"`
		Number  int    `json:"number"`
	}
	_ = json.Unmarshal(resp, &issue)
	if issue.HTMLURL != "" {
		fmt.Printf(langf("Brakvo: ✓ enviado al índice: %s\n", "Brakvo: ✓ submitted to the index: %s\n", issue.HTMLURL))
	} else {
		fmt.Println(lang("Brakvo: ✓ enviado al índice.", "Brakvo: ✓ submitted to the index."))
	}
	return 0
}
