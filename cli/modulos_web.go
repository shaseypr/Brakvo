// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Paridad CLI/compilado de los módulos que solo vivían en el motor JS
// (docs/brakvo-engine.js, LIB_CREACION extra + LIB_ASSETS, LIB_JUEGOS3D,
// LIB_APPS, LIB_VOZ, LIB_PAGOS, LIB_NUBE y LIB_COMUNIDAD): 43 funciones
// con la misma semántica ES/EN, misma semilla = mismo resultado.
// Todo puro: recetas de números, sin red, archivos ni DOM. El binario
// compilado embebe este mismo archivo (ver compile.go), así que la
// paridad cubre intérprete y compilado por la ruta embebida.

import (
	"fmt"
	"math"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf16"
)

// jsRound es Math.round de JS: mitad hacia +infinito (math.Round de Go
// redondea mitad alejándose de cero y difiere en negativos, ej.
// reparto(0): neto -0.3, creador Math.round(-25.5) = -25, no -26).
func jsRound(x float64) float64 { return math.Floor(x + 0.5) }

// redondeo2: Math.round(v*100)/100 del JS, entero si sale integral.
func redondeo2(v float64) any { return numResult(jsRound(v*100) / 100) }

func listaTexto(items []string) []any {
	out := make([]any, len(items))
	for i, s := range items {
		out[i] = s
	}
	return out
}

// jsString replica String(x) de JS para los argumentos que el motor
// convierte sin validar (plataforma, pagina_viva, app_viva, arte,
// persona_humana): texto tal cual, número sin ".0", booleano
// true/false, nulo "null", lista unida con comas, mapa "[object Object]".
func jsString(v any) string {
	switch x := v.(type) {
	case nil:
		return "null"
	case string:
		return x
	case bool:
		if x {
			return "true"
		}
		return "false"
	case int64:
		return strconv.FormatInt(x, 10)
	case float64:
		if x == math.Trunc(x) && !math.IsInf(x, 0) && math.Abs(x) < 1e21 {
			return strconv.FormatFloat(x, 'f', 0, 64)
		}
		return strconv.FormatFloat(x, 'g', -1, 64)
	case []any:
		partes := make([]string, len(x))
		for i, e := range x {
			if e != nil {
				partes[i] = jsString(e)
			}
		}
		return strings.Join(partes, ",")
	case map[string]any, *structVal, *moduleNS:
		return "[object Object]"
	default:
		return formatValue(v)
	}
}

// textoOpcional: args[idx] convertido con String(...) o el defecto.
func textoOpcional(args []any, idx int, defecto string) string {
	if len(args) > idx {
		return jsString(args[idx])
	}
	return defecto
}

// numDe / textoDe: mismos ayudantes del JS (numDe/textoDe).
func numDe(nombre string, args []any, p pos, idx int, defecto float64) (float64, error) {
	if len(args) > idx {
		return needNum(nombre, args[idx], p)
	}
	return defecto, nil
}

func textoDe(nombre string, args []any, p pos, idx int, defecto string) (string, error) {
	if len(args) <= idx {
		return defecto, nil
	}
	s, ok := args[idx].(string)
	if !ok {
		return "", errfAt(p, "%s espera texto", "%s expects text", nombre)
	}
	return s, nil
}

// comoLista acepta lista y arreglo (en JS el arreglo es Array y pasa
// needList/Array.isArray igual que una lista).
func comoLista(v any) ([]any, bool) {
	switch x := v.(type) {
	case []any:
		return x, true
	case *arregloVal:
		out := make([]any, x.largo())
		for i := range out {
			out[i] = x.en(int64(i))
		}
		return out, true
	}
	return nil, false
}

// ---------- creacion extra / creation extra ----------

var libCreacionExtraFuncs = []libFunc{
	{"plataforma", "platform", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("plataforma/platform", args, 0, 2, p); err != nil {
			return nil, err
		}
		nombre := textoOpcional(args, 0, "Mi Plataforma")
		estilo := textoOpcional(args, 1, "neon")
		if english {
			return map[string]any{"name": nombre, "style": estilo,
				"sections":    listaTexto([]string{"hero-art", "stats", "publish", "filters", "search", "feed", "likes", "comments", "trending", "profile", "mobile-nav"}),
				"interactive": true, "assets": int64(0)}, nil
		}
		return map[string]any{"nombre": nombre, "estilo": estilo,
			"secciones":   listaTexto([]string{"hero-arte", "estadisticas", "publicar", "filtros", "busqueda", "feed", "likes", "comentarios", "tendencias", "perfil", "nav-movil"}),
			"interactiva": true, "assets": int64(0)}, nil
	}},
	{"pagina_viva", "live_page", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("pagina_viva/live_page", args, 0, 2, p); err != nil {
			return nil, err
		}
		nombre := textoOpcional(args, 0, "Mi Negocio")
		estilo := textoOpcional(args, 1, "oro")
		if english {
			return map[string]any{"name": nombre, "style": estilo,
				"sections":    listaTexto([]string{"hero-art", "stats", "search", "services", "pricing", "reviews", "contact"}),
				"interactive": true, "assets": int64(0)}, nil
		}
		return map[string]any{"nombre": nombre, "estilo": estilo,
			"secciones":   listaTexto([]string{"hero-arte", "estadisticas", "busqueda", "servicios", "precios", "opiniones", "contacto"}),
			"interactiva": true, "assets": int64(0)}, nil
	}},
	{"app_viva", "live_app", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("app_viva/live_app", args, 0, 2, p); err != nil {
			return nil, err
		}
		nombre := textoOpcional(args, 0, "Mi App")
		estilo := textoOpcional(args, 1, "aurora")
		if english {
			return map[string]any{"name": nombre, "style": estilo,
				"sections":    listaTexto([]string{"dashboard", "stats", "tabs", "chart", "tasks", "progress", "settings", "mobile-nav"}),
				"interactive": true, "assets": int64(0)}, nil
		}
		return map[string]any{"nombre": nombre, "estilo": estilo,
			"secciones":   listaTexto([]string{"panel", "estadisticas", "pestanas", "grafica", "tareas", "progreso", "ajustes", "nav-movil"}),
			"interactiva": true, "assets": int64(0)}, nil
	}},
	{"juego_vivo", "live_game", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("juego_vivo/live_game", args, p, 1)
		if err != nil {
			return nil, err
		}
		if english {
			return map[string]any{"seed": numResult(seed), "world": nombreDeSemilla(seed),
				"levels": int64(5), "boss": nombreDeSemilla(seed + 7),
				"features": listaTexto([]string{"parallax", "particles", "enemies", "coins", "boss", "formula-sound", "touch-controls"}),
				"assets":   int64(0)}, nil
		}
		return map[string]any{"semilla": numResult(seed), "mundo": nombreDeSemilla(seed),
			"niveles": int64(5), "jefe": nombreDeSemilla(seed + 7),
			"rasgos": listaTexto([]string{"parallax", "particulas", "enemigos", "monedas", "jefe", "sonido-formula", "controles-tactiles"}),
			"assets": int64(0)}, nil
	}},
	{"arte", "art", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("arte/art", args, 0, 2, p); err != nil {
			return nil, err
		}
		motivo := textoOpcional(args, 0, "montañas")
		estilo := textoOpcional(args, 1, "neon")
		if english {
			return map[string]any{"motif": motivo, "style": estilo, "madeOf": "numbers", "assets": int64(0)}, nil
		}
		return map[string]any{"motivo": motivo, "estilo": estilo, "hechoDe": "números", "assets": int64(0)}, nil
	}},
	{"persona_humana", "human_person", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("persona_humana/human_person", args, 0, 1, p); err != nil {
			return nil, err
		}
		descripcion := textoOpcional(args, 0,
			"persona trigueña, ojos marrones, cabello negro corto, sonrisa leve, 35 años")
		d := normWord(descripcion)
		tiene := func(ws ...string) bool {
			for _, w := range ws {
				if strings.Contains(d, w) {
					return true
				}
			}
			return false
		}
		edad := int64(35)
		if m := regexp.MustCompile(`(\d{1,3})\s*(anos|years|year)`).FindStringSubmatch(d); m != nil {
			n, _ := strconv.ParseInt(m[1], 10, 64)
			edad = max(int64(5), min(int64(95), n))
		}
		piel := "trigueña"
		switch {
		case tiene("piel oscura", "moreno oscuro", "dark skin"):
			piel = "oscura"
		case tiene("triguen", "moreno", "morena", "canela", "brown skin", "tan"):
			piel = "trigueña"
		case tiene("piel clara", "blanco", "blanca", "fair", "light skin"):
			piel = "clara"
		}
		ojos := "marrones"
		switch {
		case tiene("ojos verdes", "green eyes"):
			ojos = "verdes"
		case tiene("ojos azules", "blue eyes"):
			ojos = "azules"
		case tiene("ojos grises", "gray eyes", "grey eyes"):
			ojos = "grises"
		case tiene("ojos miel", "hazel"):
			ojos = "miel"
		}
		cabelloColor := "negro"
		switch {
		case tiene("cabello rubio", "pelo rubio", "blond", "blonde"):
			cabelloColor = "rubio"
		case tiene("cabello castano", "pelo castano", "brown hair"):
			cabelloColor = "castaño"
		case tiene("cabello rojo", "pelirroj", "red hair", "rojo", "roja", "red"):
			cabelloColor = "rojo"
		case tiene("cabello gris", "canoso", "canosa", "gray hair", "grey hair"):
			cabelloColor = "gris"
		}
		cabelloLargo := "corto"
		switch {
		case tiene("cabello largo", "pelo largo", "long hair", "largo", "larga", "long"):
			cabelloLargo = "largo"
		case tiene("cabello mediano", "pelo mediano", "medium hair", "mediano", "mediana", "medium"):
			cabelloLargo = "mediano"
		case tiene("calvo", "calva", "bald"):
			cabelloLargo = "calvo"
		}
		cabelloTipo := "lacio"
		switch {
		case tiene("rizado", "rizada", "curly", "afro"):
			cabelloTipo = "rizado"
		case tiene("ondulado", "ondulada", "wavy"):
			cabelloTipo = "ondulado"
		}
		// Como en el JS: piel/ojos/cabello/quijada y rasgos quedan en
		// español también en inglés; solo cambian claves y algunos valores.
		rasgos := listaTexto([]string{"venas", "poros", "cabello hebra a hebra", "ojos con iris y pestañas",
			"nariz modelada", "boca con volumen", "orejas", "quijada marcada", "cejas perfectas",
			"pelo natural", "cuello con manzana de Adán", "piel con luz y sombra"})
		esMujer := tiene("mujer", "woman", "female")
		barba := tiene("barba", "beard") && !tiene("sin barba", "no beard")
		cabello := cabelloColor + " " + cabelloLargo + " " + cabelloTipo
		if english {
			genero, sonrisa := "man", "slight"
			if esMujer {
				genero = "woman"
			}
			switch {
			case tiene("sonrisa amplia", "big smile"):
				sonrisa = "wide"
			case tiene("serio", "seria", "serious"):
				sonrisa = "serious"
			}
			return map[string]any{"description": descripcion, "gender": genero, "age": edad,
				"skin": piel, "eyes": ojos, "hair": cabello, "beard": barba, "smile": sonrisa,
				"freckles": tiene("pecas", "freckles"), "jaw": "marcada", "adamApple": !esMujer,
				"details": rasgos, "madeOf": "numbers", "assets": int64(0)}, nil
		}
		genero, sonrisa := "hombre", "leve"
		if esMujer {
			genero = "mujer"
		}
		switch {
		case tiene("sonrisa amplia", "big smile"):
			sonrisa = "amplia"
		case tiene("serio", "seria", "serious"):
			sonrisa = "seria"
		}
		return map[string]any{"descripcion": descripcion, "genero": genero, "edad": edad,
			"piel": piel, "ojos": ojos, "cabello": cabello, "barba": barba, "sonrisa": sonrisa,
			"pecas": tiene("pecas", "freckles"), "quijada": "marcada", "manzana_adam": !esMujer,
			"rasgos": rasgos, "hechoDe": "números", "assets": int64(0)}, nil
	}},
}

// ---------- assets / assets ----------

func assetEntero(nombre string, v any, p pos, min, max int64) (int64, error) {
	f, err := needNum(nombre, v, p)
	if err != nil {
		return 0, err
	}
	n := int64(math.Trunc(f))
	if n < min || n > max {
		return 0, errfAt(p, "%s pide un número entre %d y %d",
			"%s asks for a number between %d and %d", nombre, min, max)
	}
	return n, nil
}

func assetNumeros(nombre string, v any, p pos) ([]int64, error) {
	lista, ok := comoLista(v)
	if !ok {
		return nil, errfAt(p, "%s espera una lista pero recibió %s",
			"%s expects a list but got %s", nombre, typeName(v))
	}
	out := make([]int64, len(lista))
	for i, x := range lista {
		f, err := needNum(nombre, x, p)
		if err != nil {
			return nil, err
		}
		out[i] = int64(math.Trunc(f))
	}
	return out, nil
}

// spriteDatos: la receta del sprite (paleta RGBA en números y corridas
// RLE por fila), idéntica al JS incluido el orden de consumo del rng.
func spriteDatos(seed float64, ancho, alto int64) (paleta, corridas []any, pixeles int64) {
	rng := newSeededRng(seed)
	tono := float64(int(rng.next() * 360))
	colorNum := func(hex string) int64 {
		n, _ := strconv.ParseInt(hex[1:], 16, 64)
		return n*256 + 255
	}
	paleta = []any{int64(0),
		colorNum(hslAHex(tono, 70, 45)),
		colorNum(hslAHex(tono+137.508, 75, 55)),
		colorNum(hslAHex(tono+275.016, 65, 35)),
		colorNum(hslAHex(tono, 85, 75)),
		int64(0x1a1a2eff)}
	mitad := (ancho + 1) / 2 // Math.ceil(ancho/2)
	celdas := make([][]int64, alto)
	for y := int64(0); y < alto; y++ {
		fila := make([]int64, 0, ancho)
		for x := int64(0); x < mitad; x++ {
			borde := x == 0 || y == 0 || y == alto-1
			switch {
			case borde:
				fila = append(fila, 0)
			case rng.next() < 0.42:
				fila = append(fila, 0)
			default:
				fila = append(fila, 1+int64(rng.next()*4))
			}
		}
		for x := ancho - mitad - 1; x >= 0; x-- {
			fila = append(fila, fila[x])
		}
		celdas[y] = fila
	}
	oy := int64(float64(alto) * 0.38)
	ox := max(int64(1), int64(float64(ancho)*0.3))
	if oy >= 0 && oy < alto {
		celdas[oy][ox] = 5
		celdas[oy][ancho-1-ox] = 5
	}
	corridas = []any{}
	for _, fila := range celdas {
		var actual, cuenta int64 = -1, 0
		for _, c := range fila {
			if c != 0 {
				pixeles++
			}
			if c == actual {
				cuenta++
			} else {
				if cuenta > 0 {
					corridas = append(corridas, cuenta, actual)
				}
				actual, cuenta = c, 1
			}
		}
		if cuenta > 0 {
			corridas = append(corridas, cuenta, actual)
		}
	}
	return paleta, corridas, pixeles
}

var libAssetsFuncs = []libFunc{
	{"sprite", "sprite", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("sprite", args, p, 3)
		if err != nil {
			return nil, err
		}
		ancho, alto := int64(24), int64(24)
		if len(args) >= 2 {
			if ancho, err = assetEntero("sprite", args[1], p, 4, 128); err != nil {
				return nil, err
			}
		}
		if len(args) >= 3 {
			if alto, err = assetEntero("sprite", args[2], p, 4, 128); err != nil {
				return nil, err
			}
		}
		paleta, corridas, pixeles := spriteDatos(seed, ancho, alto)
		if english {
			return map[string]any{"seed": numResult(seed), "width": ancho, "height": alto,
				"colors": int64(len(paleta)), "pixels": pixeles, "palette": paleta, "runs": corridas}, nil
		}
		return map[string]any{"semilla": numResult(seed), "ancho": ancho, "alto": alto,
			"colores": int64(len(paleta)), "pixeles": pixeles, "paleta": paleta, "corridas": corridas}, nil
	}},
	{"sprite_desde_numeros", "sprite_from_numbers", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("sprite_desde_numeros/sprite_from_numbers", args, 5, 7, p); err != nil {
			return nil, err
		}
		ancho, err := assetEntero("sprite_desde_numeros", args[0], p, 1, 8192)
		if err != nil {
			return nil, err
		}
		alto, err := assetEntero("sprite_desde_numeros", args[1], p, 1, 8192)
		if err != nil {
			return nil, err
		}
		modo, err := assetEntero("sprite_desde_numeros", args[2], p, 0, 1)
		if err != nil {
			return nil, err
		}
		paleta, err := assetNumeros("sprite_desde_numeros", args[3], p)
		if err != nil {
			return nil, err
		}
		corridas, err := assetNumeros("sprite_desde_numeros", args[4], p)
		if err != nil {
			return nil, err
		}
		if len(paleta) == 0 || len(corridas)%2 != 0 {
			return nil, errAt(p, "sprite_desde_numeros: paleta vacía o corridas incompletas",
				"sprite_from_numbers: empty palette or incomplete runs")
		}
		var pixeles int64
		if modo == 0 {
			for i := 0; i < len(corridas); i += 2 {
				pixeles += corridas[i]
			}
		} else {
			var largosArg, ordenArg any
			if len(args) > 5 {
				largosArg = args[5]
			}
			if len(args) > 6 {
				ordenArg = args[6]
			}
			largos, err := assetNumeros("sprite_desde_numeros", largosArg, p)
			if err != nil {
				return nil, err
			}
			orden, err := assetNumeros("sprite_desde_numeros", ordenArg, p)
			if err != nil {
				return nil, err
			}
			anchos := make([]int64, 0, len(largos))
			c := 0
			for _, largo := range largos {
				var suma int64
				for j := int64(0); j < largo; j++ {
					if c < len(corridas) {
						suma += corridas[c]
					}
					c += 2
				}
				anchos = append(anchos, suma)
			}
			for _, id := range orden {
				if id >= 0 && id < int64(len(anchos)) {
					pixeles += anchos[id]
				}
			}
		}
		if pixeles != ancho*alto {
			return nil, errfAt(p, "sprite_desde_numeros: los números dan %d pixeles, no %d",
				"sprite_from_numbers: numbers give %d pixels, not %d", pixeles, ancho*alto)
		}
		if english {
			return map[string]any{"width": ancho, "height": alto, "colors": int64(len(paleta)),
				"pixels": pixeles, "identical": true}, nil
		}
		return map[string]any{"ancho": ancho, "alto": alto, "colores": int64(len(paleta)),
			"pixeles": pixeles, "identico": true}, nil
	}},
	{"malla_desde_numeros", "mesh_from_numbers", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("malla_desde_numeros/mesh_from_numbers", args, 4, 4, p); err != nil {
			return nil, err
		}
		escala, err := assetEntero("malla_desde_numeros", args[0], p, 1, 1000000)
		if err != nil {
			return nil, err
		}
		lados, err := assetEntero("malla_desde_numeros", args[1], p, 3, 64)
		if err != nil {
			return nil, err
		}
		puntos, err := assetNumeros("malla_desde_numeros", args[2], p)
		if err != nil {
			return nil, err
		}
		indices, err := assetNumeros("malla_desde_numeros", args[3], p)
		if err != nil {
			return nil, err
		}
		if len(puntos)%3 != 0 || int64(len(indices))%lados != 0 {
			return nil, errAt(p, "malla_desde_numeros: puntos o caras incompletos",
				"mesh_from_numbers: incomplete points or faces")
		}
		vertices := int64(len(puntos) / 3)
		caras := int64(len(indices)) / lados
		if english {
			return map[string]any{"scale": escala, "sides": lados, "vertices": vertices,
				"faces": caras, "identical": true}, nil
		}
		return map[string]any{"escala": escala, "lados": lados, "vertices": vertices,
			"caras": caras, "identico": true}, nil
	}},
	{"malla", "mesh", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("malla/mesh", args, p, 2)
		if err != nil {
			return nil, err
		}
		lados := int64(12)
		if len(args) >= 2 {
			if lados, err = assetEntero("malla/mesh", args[1], p, 3, 64); err != nil {
				return nil, err
			}
		}
		rng := newSeededRng(seed + 707)
		puntos := []any{}
		indices := []any{}
		for i := int64(0); i < lados; i++ {
			a := float64(i) / float64(lados) * math.Pi * 2
			r := 0.7 + rng.next()*0.5
			puntos = append(puntos,
				int64(jsRound(math.Cos(a)*r*1000)),
				int64(jsRound(math.Sin(a)*r*1000)),
				int64(jsRound((rng.next()-0.5)*600)))
		}
		puntos = append(puntos, int64(0), int64(0), int64(1000), int64(0), int64(0), int64(-1000))
		for i := int64(0); i < lados; i++ {
			j := (i + 1) % lados
			indices = append(indices, lados, i, j, lados+1, j, i)
		}
		if english {
			return map[string]any{"seed": numResult(seed), "sides": lados, "vertices": lados + 2,
				"faces": lados * 2, "points": puntos, "indices": indices}, nil
		}
		return map[string]any{"semilla": numResult(seed), "lados": lados, "vertices": lados + 2,
			"caras": lados * 2, "puntos": puntos, "indices": indices}, nil
	}},
	{"codigo_sprite", "sprite_code", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("codigo_sprite/sprite_code", args, p, 1)
		if err != nil {
			return nil, err
		}
		paleta, corridas, _ := spriteDatos(seed, 24, 24)
		unir := func(xs []any) string {
			partes := make([]string, len(xs))
			for i, x := range xs {
				partes[i] = strconv.FormatInt(x.(int64), 10)
			}
			return strings.Join(partes, ",")
		}
		return "// brakvo:es\nusar \"assets\"\nsea sprite_ancho = 24\nsea sprite_alto = 24\n" +
			"sea sprite_modo = 0\nsea sprite_paleta = [" + unir(paleta) + "]\n" +
			"sea sprite_corridas = [" + unir(corridas) + "]\n" +
			"sea mi_sprite = assets.sprite_desde_numeros(sprite_ancho, sprite_alto, sprite_modo, sprite_paleta, sprite_corridas)", nil
	}},
}

// ---------- juegos3d / games3d ----------

func numerosDe(nombre string, args []any, p pos) ([]float64, error) {
	out := make([]float64, len(args))
	for i, a := range args {
		f, err := needNum(nombre, a, p)
		if err != nil {
			return nil, err
		}
		out[i] = f
	}
	return out, nil
}

var libJuegos3DFuncs = []libFunc{
	{"camara", "camera", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("camara/camera", args, p, 1)
		if err != nil {
			return nil, err
		}
		rng := newSeededRng(seed + 404)
		distancia := int64(6 + int(rng.next()*10))
		angulo := int64(rng.next() * 360)
		altura := int64(2 + int(rng.next()*6))
		if english {
			return map[string]any{"distance": distancia, "angle": angulo, "height": altura, "fov": int64(60)}, nil
		}
		return map[string]any{"distancia": distancia, "angulo": angulo, "altura": altura, "fov": int64(60)}, nil
	}},
	{"distancia3d", "distance3d", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("distancia3d/distance3d", args, 6, 6, p); err != nil {
			return nil, err
		}
		v, err := numerosDe("distancia3d/distance3d", args, p)
		if err != nil {
			return nil, err
		}
		return numResult(math.Hypot(math.Hypot(v[3]-v[0], v[4]-v[1]), v[5]-v[2])), nil
	}},
	{"colision", "collision", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("colision/collision", args, 8, 8, p); err != nil {
			return nil, err
		}
		v, err := numerosDe("colision/collision", args, p)
		if err != nil {
			return nil, err
		}
		d := math.Hypot(math.Hypot(v[4]-v[0], v[5]-v[1]), v[6]-v[2])
		return d <= v[3]+v[7], nil
	}},
	{"salto", "jump", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("salto/jump", args, 0, 2, p); err != nil {
			return nil, err
		}
		fuerza, err := numDe("salto/jump", args, p, 0, 8)
		if err != nil {
			return nil, err
		}
		gravedad, err := numDe("salto/jump", args, p, 1, 20)
		if err != nil {
			return nil, err
		}
		altura := fuerza * fuerza / (2 * gravedad)
		tiempo := 2 * fuerza / gravedad
		if english {
			return map[string]any{"height": numResult(altura), "air_time": numResult(tiempo)}, nil
		}
		return map[string]any{"altura": numResult(altura), "tiempo_aire": numResult(tiempo)}, nil
	}},
	{"nivel", "level", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("nivel/level", args, p, 1)
		if err != nil {
			return nil, err
		}
		rng := newSeededRng(seed + 505)
		plataformas := []any{}
		var x, y int64
		for i := 0; i < 8; i++ {
			plataformas = append(plataformas, []any{x, y, int64(rng.next() * 5)})
			x += 3 + int64(rng.next()*4)
			y = max(int64(0), y+int64(rng.next()*5)-2)
		}
		nombre := nombreDeSemilla(seed)
		meta := []any{x, y, int64(0)}
		if english {
			return map[string]any{"name": nombre, "platforms": plataformas, "goal": meta}, nil
		}
		return map[string]any{"nombre": nombre, "plataformas": plataformas, "meta": meta}, nil
	}},
	{"luz", "light", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("luz/light", args, p, 1)
		if err != nil {
			return nil, err
		}
		color := paletaDeSemilla(seed, 1)[0]
		rng := newSeededRng(seed + 606)
		intensidad := numResult(jsRound((0.6+rng.next()*0.8)*100) / 100)
		if english {
			return map[string]any{"color": color, "intensity": intensidad, "shadows": true}, nil
		}
		return map[string]any{"color": color, "intensidad": intensidad, "sombras": true}, nil
	}},
}

// ---------- apps / apps ----------

var libAppsFuncs = []libFunc{
	{"tema", "theme", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("tema/theme", args, p, 1)
		if err != nil {
			return nil, err
		}
		pal := paletaDeSemilla(seed, 4)
		if english {
			return map[string]any{"primary": pal[0], "accent": pal[1], "background": pal[2],
				"text": pal[3], "radius": int64(14)}, nil
		}
		return map[string]any{"primario": pal[0], "acento": pal[1], "fondo": pal[2],
			"texto": pal[3], "radio": int64(14)}, nil
	}},
	{"pantalla", "screen", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("pantalla/screen", args, 0, 2, p); err != nil {
			return nil, err
		}
		titulo, err := textoDe("pantalla/screen", args, p, 0, lang("Mi app", "My app"))
		if err != nil {
			return nil, err
		}
		seed, err := numDe("pantalla/screen", args, p, 1, 7)
		if err != nil {
			return nil, err
		}
		tema := paletaDeSemilla(seed, 2)
		if english {
			return map[string]any{"title": titulo, "buttons": listaTexto([]string{"Start", "My account", "Help"}),
				"primary": tema[0], "accent": tema[1]}, nil
		}
		return map[string]any{"titulo": titulo, "botones": listaTexto([]string{"Empezar", "Mi cuenta", "Ayuda"}),
			"primario": tema[0], "acento": tema[1]}, nil
	}},
	{"formulario", "form", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("formulario/form", args, 0, 1, p); err != nil {
			return nil, err
		}
		tipo, err := textoDe("formulario/form", args, p, 0, "registro")
		if err != nil {
			return nil, err
		}
		esVenta := strings.Contains(tipo, "venta") || strings.Contains(tipo, "sale")
		if english {
			campos := []string{"name", "email", "password"}
			if esVenta {
				campos = []string{"name", "email", "price"}
			}
			return map[string]any{"type": tipo, "fields": listaTexto(campos), "button": "Send"}, nil
		}
		campos := []string{"nombre", "correo", "clave"}
		if esVenta {
			campos = []string{"nombre", "correo", "precio"}
		}
		return map[string]any{"tipo": tipo, "campos": listaTexto(campos), "boton": "Enviar"}, nil
	}},
	{"navegacion", "navigation", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("navegacion/navigation", args, 0, 0, p); err != nil {
			return nil, err
		}
		if english {
			return listaTexto([]string{"Home", "Create", "Store", "Community", "Profile"}), nil
		}
		return listaTexto([]string{"Inicio", "Crear", "Tienda", "Comunidad", "Perfil"}), nil
	}},
	{"boton", "button", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("boton/button", args, 0, 2, p); err != nil {
			return nil, err
		}
		texto, err := textoDe("boton/button", args, p, 0, lang("Empezar", "Start"))
		if err != nil {
			return nil, err
		}
		seed, err := numDe("boton/button", args, p, 1, 7)
		if err != nil {
			return nil, err
		}
		color := paletaDeSemilla(seed, 1)[0]
		if english {
			return map[string]any{"text": texto, "color": color, "radius": int64(12)}, nil
		}
		return map[string]any{"texto": texto, "color": color, "radio": int64(12)}, nil
	}},
	{"lista", "list_screen", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("lista/list_screen", args, 1, 1, p); err != nil {
			return nil, err
		}
		items, ok := comoLista(args[0])
		if !ok {
			return nil, errAt(p, "lista espera una lista", "list_screen expects a list")
		}
		if english {
			return map[string]any{"items": items, "count": int64(len(items))}, nil
		}
		return map[string]any{"elementos": items, "cantidad": int64(len(items))}, nil
	}},
}

// ---------- voz / voice ----------

var vozEscala = []float64{261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25}

var libVozFuncs = []libFunc{
	{"melodia", "melody", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("melodia/melody", args, p, 1)
		if err != nil {
			return nil, err
		}
		rng := newSeededRng(seed + 707)
		notas := make([]any, 8)
		for i := range notas {
			notas[i] = numResult(vozEscala[int(rng.next()*float64(len(vozEscala)))])
		}
		return notas, nil
	}},
	{"ritmo", "rhythm", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("ritmo/rhythm", args, 0, 1, p); err != nil {
			return nil, err
		}
		bpm, err := numDe("ritmo/rhythm", args, p, 0, 100)
		if err != nil {
			return nil, err
		}
		if bpm < 30 || bpm > 240 {
			return nil, errAt(p, "ritmo pide 30 a 240 bpm", "rhythm asks for 30 to 240 bpm")
		}
		golpe := int64(jsRound(60000 / bpm))
		if english {
			return map[string]any{"bpm": numResult(bpm), "beat_ms": golpe, "bar_ms": golpe * 4}, nil
		}
		return map[string]any{"bpm": numResult(bpm), "golpe_ms": golpe, "compas_ms": golpe * 4}, nil
	}},
	{"duracion_texto", "text_duration", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("duracion_texto/text_duration", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := textoDe("duracion_texto/text_duration", args, p, 0, "")
		if err != nil {
			return nil, err
		}
		palabras := len(strings.Fields(texto))
		return numResult(jsRound(float64(palabras)/2.5*10) / 10), nil
	}},
	{"tono", "tone", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("tono/tone", args, p, 1)
		if err != nil {
			return nil, err
		}
		rng := newSeededRng(seed + 808)
		base := int64(110 + int(rng.next()*110))
		calidez := numResult(jsRound(rng.next()*100) / 100)
		if english {
			return map[string]any{"base_hz": base, "warmth": calidez}, nil
		}
		return map[string]any{"base_hz": base, "calidez": calidez}, nil
	}},
	{"nota", "note", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("nota/note", args, 0, 1, p); err != nil {
			return nil, err
		}
		f, err := numDe("nota/note", args, p, 0, 0)
		if err != nil {
			return nil, err
		}
		paso := int64(math.Trunc(f))
		return numResult(vozEscala[((paso%8)+8)%8]), nil
	}},
}

// ---------- pagos / payments ----------

var libPagosFuncs = []libFunc{
	{"reparto", "split", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("reparto/split", args, 1, 1, p); err != nil {
			return nil, err
		}
		precio, err := needNum("reparto/split", args[0], p)
		if err != nil {
			return nil, err
		}
		if precio < 0 || precio > 500 {
			return nil, errAt(p, "reparto pide precio de $0 a $500", "split asks for a price from $0 to $500")
		}
		fee := jsRound((precio*0.029+0.30)*100) / 100
		neto := jsRound((precio-fee)*100) / 100
		creador := jsRound(neto*0.85*100) / 100
		plataforma := jsRound((neto-creador)*100) / 100
		if english {
			return map[string]any{"price": numResult(precio), "paypal_fee": numResult(fee),
				"net": numResult(neto), "creator_85": numResult(creador),
				"platform_15": numResult(plataforma), "claim_minimum": int64(10)}, nil
		}
		return map[string]any{"precio": numResult(precio), "fee_paypal": numResult(fee),
			"neto": numResult(neto), "creador_85": numResult(creador),
			"plataforma_15": numResult(plataforma), "reclamo_minimo": int64(10)}, nil
	}},
	{"puede_reclamar", "can_claim", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("puede_reclamar/can_claim", args, 1, 1, p); err != nil {
			return nil, err
		}
		monto, err := needNum("puede_reclamar/can_claim", args[0], p)
		if err != nil {
			return nil, err
		}
		return monto >= 10, nil
	}},
	{"con_ivu", "with_tax", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("con_ivu/with_tax", args, 1, 1, p); err != nil {
			return nil, err
		}
		precio, err := needNum("con_ivu/with_tax", args[0], p)
		if err != nil {
			return nil, err
		}
		return redondeo2(precio * 1.115), nil
	}},
	{"cuotas", "installments", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("cuotas/installments", args, 1, 2, p); err != nil {
			return nil, err
		}
		precio, err := needNum("cuotas/installments", args[0], p)
		if err != nil {
			return nil, err
		}
		f, err := numDe("cuotas/installments", args, p, 1, 4)
		if err != nil {
			return nil, err
		}
		n := math.Trunc(f)
		if n < 1 || n > 24 {
			return nil, errAt(p, "cuotas pide 1 a 24 pagos", "installments asks for 1 to 24 payments")
		}
		return redondeo2(precio / n), nil
	}},
	{"descuento", "discount", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("descuento/discount", args, 2, 2, p); err != nil {
			return nil, err
		}
		precio, err := needNum("descuento/discount", args[0], p)
		if err != nil {
			return nil, err
		}
		porciento, err := needNum("descuento/discount", args[1], p)
		if err != nil {
			return nil, err
		}
		if porciento < 0 || porciento > 100 {
			return nil, errAt(p, "descuento pide 0 a 100", "discount asks for 0 to 100")
		}
		return redondeo2(precio * (1 - porciento/100)), nil
	}},
}

// ---------- nube / cloud ----------

var libNubeFuncs = []libFunc{
	{"plan", "plan", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("plan/plan", args, 1, 1, p); err != nil {
			return nil, err
		}
		ejecuciones, err := needNum("plan/plan", args[0], p)
		if err != nil {
			return nil, err
		}
		nombreES, nombreEN, precio := "Crecimiento", "Growth", int64(50)
		switch {
		case ejecuciones <= 600:
			nombreES, nombreEN, precio = "Gratis", "Free", 0
		case ejecuciones <= 10000:
			nombreES, nombreEN, precio = "Inicial", "Starter", 10
		}
		if english {
			return map[string]any{"plan": nombreEN, "price": precio, "executions": numResult(ejecuciones)}, nil
		}
		return map[string]any{"plan": nombreES, "precio": precio, "ejecuciones": numResult(ejecuciones)}, nil
	}},
	{"huella", "fingerprint", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("huella/fingerprint", args, 1, 1, p); err != nil {
			return nil, err
		}
		texto, err := textoDe("huella/fingerprint", args, p, 0, "")
		if err != nil {
			return nil, err
		}
		// FNV-1a sobre unidades UTF-16, como charCodeAt/Math.imul del JS.
		var h uint32 = 2166136261
		for _, u := range utf16.Encode([]rune(texto)) {
			h ^= uint32(u)
			h *= 16777619
		}
		return fmt.Sprintf("%08x", h), nil
	}},
	{"ruta", "route", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("ruta/route", args, 1, 1, p); err != nil {
			return nil, err
		}
		nombre, err := textoDe("ruta/route", args, p, 0, "")
		if err != nil {
			return nil, err
		}
		var sb strings.Builder
		guion := false
		for _, r := range normWord(nombre) {
			if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
				sb.WriteRune(r)
				guion = false
			} else if !guion {
				sb.WriteByte('-')
				guion = true
			}
		}
		return "/" + strings.Trim(sb.String(), "-") + ".html", nil
	}},
	{"respaldo", "backup_name", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("respaldo/backup_name", args, 1, 2, p); err != nil {
			return nil, err
		}
		nombre, err := textoDe("respaldo/backup_name", args, p, 0, "datos")
		if err != nil {
			return nil, err
		}
		fecha, err := textoDe("respaldo/backup_name", args, p, 1, "hoy")
		if err != nil {
			return nil, err
		}
		return nombre + "-" + fecha + ".bak", nil
	}},
	{"restantes", "remaining", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("restantes/remaining", args, 2, 2, p); err != nil {
			return nil, err
		}
		limite, err := needNum("restantes/remaining", args[0], p)
		if err != nil {
			return nil, err
		}
		usadas, err := needNum("restantes/remaining", args[1], p)
		if err != nil {
			return nil, err
		}
		return numResult(math.Max(0, limite-usadas)), nil
	}},
}

// ---------- comunidad / community ----------

func nivelComunidad(puntos float64) int64 {
	return 1 + int64(math.Floor(math.Sqrt(math.Max(0, puntos)/100)))
}

var libComunidadFuncs = []libFunc{
	{"nivel", "level", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("nivel/level", args, 1, 1, p); err != nil {
			return nil, err
		}
		puntos, err := needNum("nivel/level", args[0], p)
		if err != nil {
			return nil, err
		}
		return nivelComunidad(puntos), nil
	}},
	{"insignia", "badge", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("insignia/badge", args, 1, 1, p); err != nil {
			return nil, err
		}
		puntos, err := needNum("insignia/badge", args[0], p)
		if err != nil {
			return nil, err
		}
		switch {
		case puntos >= 10000:
			return lang("leyenda", "legend"), nil
		case puntos >= 2500:
			return lang("maestro", "master"), nil
		case puntos >= 500:
			return lang("creador", "creator"), nil
		case puntos >= 100:
			return lang("activo", "active"), nil
		default:
			return lang("nuevo", "new"), nil
		}
	}},
	{"reto", "challenge", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("reto/challenge", args, p, 1)
		if err != nil {
			return nil, err
		}
		rng := newSeededRng(seed + 909)
		return elegirTexto(rng,
			[]string{"crea un personaje con una semilla", "haz un juego en 3 líneas", "publica una librería", "crea la página de una tienda", "compón una melodía de 8 notas"},
			[]string{"create a character with one seed", "build a 3-line game", "publish a library", "make a store page", "compose an 8-note melody"}), nil
	}},
	{"perfil", "profile", func(in *interp, args []any, p pos) (any, error) {
		seed, err := semillaDe("perfil/profile", args, p, 1)
		if err != nil {
			return nil, err
		}
		nombre := nombreDeSemilla(seed)
		color := paletaDeSemilla(seed, 1)[0]
		if english {
			return map[string]any{"name": nombre, "color": color, "level": int64(1), "badge": "new"}, nil
		}
		return map[string]any{"nombre": nombre, "color": color, "nivel": int64(1), "insignia": "nuevo"}, nil
	}},
	{"siguiente_nivel", "next_level", func(in *interp, args []any, p pos) (any, error) {
		if err := needArgs("siguiente_nivel/next_level", args, 1, 1, p); err != nil {
			return nil, err
		}
		puntos, err := needNum("siguiente_nivel/next_level", args[0], p)
		if err != nil {
			return nil, err
		}
		puntos = math.Max(0, puntos)
		nivel := nivelComunidad(puntos)
		return numResult(float64(nivel*nivel*100) - puntos), nil
	}},
}
