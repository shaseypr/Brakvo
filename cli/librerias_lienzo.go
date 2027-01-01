// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Módulo lienzo en el binario (Etapa A del port del 3D).
//
// El motor web dibuja en un canvas del navegador. El binario no tiene
// pantalla, así que hace lo mismo que la carcasa del APK: emite cada
// dibujo como una línea de comando con el formato @DIBUJO|... y deja que
// el host (terminal, APK, una página) lo pinte. Los nombres, el orden de
// los argumentos y los errores son los mismos del motor web, así que un
// programa escrito para el navegador corre igual aquí.
//
// Tamaño del lienzo: el host lo fija con BRAKVO_LIENZO_ANCHO y
// BRAKVO_LIENZO_ALTO (por defecto 320x240), igual que en la web lo fija
// la página.

import (
	"fmt"
	"io"
	"math"
	"os"
	"strconv"
	"strings"
)

type lienzoSprite struct {
	filas   []string
	colores []string
	ancho   int
	alto    int
}

type lienzoEstado struct {
	ancho   int
	alto    int
	fondo   string
	sprites map[string]*lienzoSprite
	cuadro  int
}

var lienzoColores = map[string]string{
	"negro": "#000000", "black": "#000000",
	"blanco": "#ffffff", "white": "#ffffff",
	"rojo": "#e03131", "red": "#e03131",
	"verde": "#2f9e44", "green": "#2f9e44",
	"azul": "#1971c2", "blue": "#1971c2",
	"amarillo": "#f2c94c", "yellow": "#f2c94c",
	"naranja": "#f08c00", "orange": "#f08c00",
	"morado": "#7048e8", "purple": "#7048e8",
	"cian": "#15aabf", "cyan": "#15aabf",
	"rosa": "#e64980", "pink": "#e64980",
	"gris": "#868e96", "gray": "#868e96", "grey": "#868e96",
	"oro": "#d4af37", "gold": "#d4af37",
}

func lienzoEnteroAmbiente(nombre string, porDefecto int) int {
	v := strings.TrimSpace(os.Getenv(nombre))
	if v == "" {
		return porDefecto
	}
	n, err := strconv.Atoi(v)
	if err != nil || n < 16 || n > 8192 {
		return porDefecto
	}
	return n
}

// lienzoCuadroAmbiente lee el número de cuadro que el host pasa al binario
// para las animaciones (BRAKVO_LIENZO_CUADRO o la bandera --cuadro N).
// Sin host, es 0, como antes.
func lienzoCuadroAmbiente() int {
	v := strings.TrimSpace(os.Getenv("BRAKVO_LIENZO_CUADRO"))
	if v == "" {
		return 0
	}
	n, err := strconv.Atoi(v)
	if err != nil || n < 0 {
		return 0
	}
	return n
}

func lienzoNumero(v float64) string {
	return strconv.FormatFloat(v, 'f', -1, 64)
}

// lienzoColor normaliza un color a #rrggbb o #rrggbbaa (con alfa), igual
// que el motor web: el alfa no se pierde.
func lienzoColor(nombre string, valor any, p pos) (string, error) {
	texto, err := needStr(nombre, valor, p)
	if err != nil {
		return "", err
	}
	t := strings.ToLower(strings.TrimSpace(texto))
	if c, ok := lienzoColores[t]; ok {
		return c, nil
	}
	if strings.HasPrefix(t, "#") {
		cuerpo := t[1:]
		valido := true
		for _, ch := range cuerpo {
			if !strings.ContainsRune("0123456789abcdef", ch) {
				valido = false
				break
			}
		}
		switch len(cuerpo) {
		case 3:
			if valido {
				return "#" + string([]byte{cuerpo[0], cuerpo[0], cuerpo[1], cuerpo[1], cuerpo[2], cuerpo[2]}), nil
			}
		case 6, 8:
			if valido {
				return "#" + cuerpo, nil
			}
		}
	}
	return "", errfAt(p, "color: '%s' no es un color. Usa un nombre (rojo, azul, oro...) o #rrggbb o #rrggbbaa",
		"color: '%s' is not a color. Use a name (red, blue, gold...) or #rrggbb or #rrggbbaa", texto)
}

func makeLienzoModule() *moduleNS {
	est := &lienzoEstado{
		ancho:   lienzoEnteroAmbiente("BRAKVO_LIENZO_ANCHO", 320),
		alto:    lienzoEnteroAmbiente("BRAKVO_LIENZO_ALTO", 240),
		fondo:   "#000000",
		sprites: map[string]*lienzoSprite{},
		cuadro:  lienzoCuadroAmbiente(),
	}

	// emitir escribe una línea de comando y cuenta el dibujo.
	emitir := func(in *interp, partes ...string) error {
		in.dibujos++
		_, err := io.WriteString(in.out, "@DIBUJO|"+strings.Join(partes, "|")+"\n")
		return err
	}

	funcs := []libFunc{
		{"limpiar", "clear", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("limpiar/clear", args, 0, 1, p); err != nil {
				return nil, err
			}
			fondo := "#000000"
			if len(args) == 1 {
				c, err := lienzoColor("limpiar/clear", args[0], p)
				if err != nil {
					return nil, err
				}
				fondo = c
			}
			est.fondo = fondo
			in.dibujos = 0
			if _, err := io.WriteString(in.out, "@DIBUJO|LIMPIAR|"+fondo+"\n"); err != nil {
				return nil, err
			}
			return nil, nil
		}},
		{"fondo", "background", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("fondo/background", args, 1, 1, p); err != nil {
				return nil, err
			}
			c, err := lienzoColor("fondo/background", args[0], p)
			if err != nil {
				return nil, err
			}
			est.fondo = c
			if _, err := io.WriteString(in.out, "@DIBUJO|FONDO|"+c+"\n"); err != nil {
				return nil, err
			}
			return nil, nil
		}},
		{"pixel", "pixel", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("pixel", args, 3, 3, p); err != nil {
				return nil, err
			}
			x, err := needNum("pixel", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("pixel", args[1], p)
			if err != nil {
				return nil, err
			}
			c, err := lienzoColor("pixel", args[2], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "p", lienzoNumero(x), lienzoNumero(y), c)
		}},
		{"linea", "line", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("linea/line", args, 5, 6, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("linea/line", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("linea/line", args[4], p)
			if err != nil {
				return nil, err
			}
			grosor := 1.0
			if len(args) == 6 {
				v, err := needNum("linea/line", args[5], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			return nil, emitir(in, "l", lienzoNumero(nums[0]), lienzoNumero(nums[1]),
				lienzoNumero(nums[2]), lienzoNumero(nums[3]), c, lienzoNumero(grosor))
		}},
		{"rect", "rect", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rect", args, 5, 6, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("rect", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("rect", args[4], p)
			if err != nil {
				return nil, err
			}
			grosor := 1.0
			if len(args) == 6 {
				v, err := needNum("rect", args[5], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			return nil, emitir(in, "r", lienzoNumero(nums[0]), lienzoNumero(nums[1]),
				lienzoNumero(nums[2]), lienzoNumero(nums[3]), c, lienzoNumero(grosor))
		}},
		{"rect_lleno", "fill_rect", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rect_lleno/fill_rect", args, 5, 5, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("rect_lleno/fill_rect", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("rect_lleno/fill_rect", args[4], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "R", lienzoNumero(nums[0]), lienzoNumero(nums[1]),
				lienzoNumero(nums[2]), lienzoNumero(nums[3]), c)
		}},
		{"marco", "frame_round", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("marco/frame", args, 6, 7, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 5)
			for i := 0; i < 5; i++ {
				v, err := needNum("marco/frame", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("marco/frame", args[5], p)
			if err != nil {
				return nil, err
			}
			grosor := 1.0
			if len(args) == 7 {
				v, err := needNum("marco/frame", args[6], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			return nil, emitir(in, "m", lienzoNumero(nums[0]), lienzoNumero(nums[1]),
				lienzoNumero(nums[2]), lienzoNumero(nums[3]), lienzoNumero(nums[4]), c, lienzoNumero(grosor))
		}},
		{"circulo", "circle", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("circulo/circle", args, 4, 5, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 3)
			for i := 0; i < 3; i++ {
				v, err := needNum("circulo/circle", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("circulo/circle", args[3], p)
			if err != nil {
				return nil, err
			}
			grosor := 1.0
			if len(args) == 5 {
				v, err := needNum("circulo/circle", args[4], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			return nil, emitir(in, "c", lienzoNumero(nums[0]), lienzoNumero(nums[1]), lienzoNumero(nums[2]), c, lienzoNumero(grosor))
		}},
		{"circulo_lleno", "fill_circle", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("circulo_lleno/fill_circle", args, 4, 4, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 3)
			for i := 0; i < 3; i++ {
				v, err := needNum("circulo_lleno/fill_circle", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("circulo_lleno/fill_circle", args[3], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "C", lienzoNumero(nums[0]), lienzoNumero(nums[1]), lienzoNumero(nums[2]), c)
		}},
		{"texto", "text", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("texto/text", args, 4, 6, p); err != nil {
				return nil, err
			}
			x, err := needNum("texto/text", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("texto/text", args[1], p)
			if err != nil {
				return nil, err
			}
			contenido, err := needStr("texto/text", args[2], p)
			if err != nil {
				return nil, err
			}
			c, err := lienzoColor("texto/text", args[3], p)
			if err != nil {
				return nil, err
			}
			tamano := 16.0
			if len(args) > 4 {
				v, err := needNum("texto/text", args[4], p)
				if err != nil {
					return nil, err
				}
				if v < 4 || v > 200 {
					return nil, errAt(p, "texto: el tamaño va de 4 a 200", "text: size goes from 4 to 200")
				}
				tamano = v
			}
			partes := []string{"t", lienzoNumero(x), lienzoNumero(y), contenido, c, lienzoNumero(tamano)}
			if len(args) > 5 {
				alineado, err := needStr("texto/text", args[5], p)
				if err != nil {
					return nil, err
				}
				switch normWord(alineado) {
				case "centro", "center":
					partes = append(partes, "center")
				case "derecha", "right":
					partes = append(partes, "right")
				case "izquierda", "left":
					partes = append(partes, "left")
				default:
					return nil, errAt(p, "texto: la alineación es \"izquierda\", \"centro\" o \"derecha\"",
						"text: alignment is \"left\", \"center\" or \"right\"")
				}
			}
			return nil, emitir(in, partes...)
		}},
		{"poligono", "polygon", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("poligono/polygon", args, 2, 2, p); err != nil {
				return nil, err
			}
			puntos, err := needList("poligono/polygon", args[0], p)
			if err != nil {
				return nil, err
			}
			if len(puntos) < 3 {
				return nil, errAt(p, "poligono: hacen falta al menos 3 puntos", "polygon: at least 3 points are needed")
			}
			if len(puntos) > 256 {
				return nil, errAt(p, "poligono: máximo 256 puntos", "polygon: max 256 points")
			}
			partes := make([]string, 0, len(puntos))
			for _, punto := range puntos {
				par, err := needList("poligono/polygon", punto, p)
				if err != nil || len(par) < 2 {
					return nil, errAt(p, "poligono: cada punto es una lista [x, y]", "polygon: each point is a list [x, y]")
				}
				px, err := needNum("poligono/polygon", par[0], p)
				if err != nil {
					return nil, err
				}
				py, err := needNum("poligono/polygon", par[1], p)
				if err != nil {
					return nil, err
				}
				partes = append(partes, lienzoNumero(px)+","+lienzoNumero(py))
			}
			c, err := lienzoColor("poligono/polygon", args[1], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "P", strings.Join(partes, ";"), c)
		}},
		{"elipse", "ellipse", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("elipse/ellipse", args, 5, 6, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("elipse/ellipse", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("elipse/ellipse", args[4], p)
			if err != nil {
				return nil, err
			}
			grosor := 1.0
			if len(args) == 6 {
				v, err := needNum("elipse/ellipse", args[5], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			return nil, emitir(in, "e", lienzoNumero(nums[0]), lienzoNumero(nums[1]), lienzoNumero(nums[2]), lienzoNumero(nums[3]), c, lienzoNumero(grosor))
		}},
		{"elipse_llena", "fill_ellipse", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("elipse_llena/fill_ellipse", args, 5, 5, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("elipse_llena/fill_ellipse", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("elipse_llena/fill_ellipse", args[4], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "E", lienzoNumero(nums[0]), lienzoNumero(nums[1]), lienzoNumero(nums[2]), lienzoNumero(nums[3]), c)
		}},
		{"rect_redondo_lleno", "fill_round_rect", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rect_redondo_lleno/fill_round_rect", args, 6, 6, p); err != nil {
				return nil, err
			}
			nums := make([]float64, 5)
			for i := 0; i < 5; i++ {
				v, err := needNum("rect_redondo_lleno/fill_round_rect", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i] = v
			}
			c, err := lienzoColor("rect_redondo_lleno/fill_round_rect", args[5], p)
			if err != nil {
				return nil, err
			}
			return nil, emitir(in, "Q", lienzoNumero(nums[0]), lienzoNumero(nums[1]), lienzoNumero(nums[2]), lienzoNumero(nums[3]), lienzoNumero(nums[4]), c)
		}},
		{"sprite", "sprite", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("sprite", args, 3, 3, p); err != nil {
				return nil, err
			}
			nombre, err := needStr("sprite", args[0], p)
			if err != nil {
				return nil, err
			}
			nombre = strings.TrimSpace(nombre)
			if nombre == "" {
				return nil, errAt(p, "sprite: el nombre no puede ir vacío", "sprite: name cannot be empty")
			}
			filas, err := needList("sprite", args[1], p)
			if err != nil {
				return nil, err
			}
			if len(filas) == 0 {
				return nil, errAt(p, "sprite: hacen falta filas", "sprite: rows are needed")
			}
			if len(filas) > 128 {
				return nil, errAt(p, "sprite: máximo 128 filas", "sprite: max 128 rows")
			}
			paleta, err := needList("sprite", args[2], p)
			if err != nil {
				return nil, err
			}
			if len(paleta) == 0 {
				return nil, errAt(p, "sprite: hace falta la paleta de colores", "sprite: palette is needed")
			}
			colores := make([]string, len(paleta))
			for i, v := range paleta {
				c, err := lienzoColor("sprite", v, p)
				if err != nil {
					return nil, err
				}
				colores[i] = c
			}
			limpias := make([]string, len(filas))
			for i, v := range filas {
				f, err := needStr("sprite", v, p)
				if err != nil {
					return nil, err
				}
				limpias[i] = f
			}
			ancho := len(limpias[0])
			for _, f := range limpias {
				if len(f) != ancho {
					return nil, errfAt(p, "sprite: todas las filas miden lo mismo (la primera mide %d)",
						"sprite: every row has the same width (first row is %d)", ancho)
				}
				for _, ch := range f {
					if ch == '.' {
						continue
					}
					idx := strings.IndexByte("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", strings.ToUpper(string(ch))[0])
					if idx < 0 || idx >= len(colores) {
						return nil, errfAt(p, "sprite: la letra \"%s\" no está en la paleta (usa 0-9 y A-Z, o \".\" para transparente)",
							"sprite: letter \"%s\" is not in the palette (use 0-9 and A-Z, or \".\" for transparent)", string(ch))
					}
				}
			}
			est.sprites[nombre] = &lienzoSprite{filas: limpias, colores: colores, ancho: ancho, alto: len(limpias)}
			definicion := nombre + "|" + strconv.Itoa(ancho) + "|" + strconv.Itoa(len(limpias)) + "|" + strings.Join(colores, ",") + "|" + strings.Join(limpias, ",")
			// @SPRITE se conserva para hosts viejos; @DIBUJO|D lleva la misma
			// definición dentro del flujo de dibujo para que el pintor oficial
			// la vea junto a los @DIBUJO|S que la usan.
			if _, err := io.WriteString(in.out, "@SPRITE|"+definicion+"\n@DIBUJO|D|"+definicion+"\n"); err != nil {
				return nil, err
			}
			return nil, nil
		}},
		{"dibujar_sprite", "draw_sprite", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("dibujar_sprite/draw_sprite", args, 3, 5, p); err != nil {
				return nil, err
			}
			nombre, err := needStr("dibujar_sprite", args[0], p)
			if err != nil {
				return nil, err
			}
			nombre = strings.TrimSpace(nombre)
			if _, ok := est.sprites[nombre]; !ok {
				return nil, errfAt(p, "dibujar_sprite: no existe el sprite \"%s\". Decláralo antes con lienzo.sprite(\"%s\", filas, paleta)",
					"draw_sprite: there is no sprite \"%s\". Declare it first with canvas.sprite(\"%s\", rows, palette)", nombre, nombre)
			}
			x, err := needNum("dibujar_sprite", args[1], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("dibujar_sprite", args[2], p)
			if err != nil {
				return nil, err
			}
			escala := 1.0
			if len(args) > 3 {
				v, err := needNum("dibujar_sprite", args[3], p)
				if err != nil {
					return nil, err
				}
				if v <= 0 || v > 40 {
					return nil, errAt(p, "dibujar_sprite: la escala va de 0 a 40", "draw_sprite: scale goes from 0 to 40")
				}
				escala = v
			}
			voltear := "0"
			if len(args) > 4 {
				voltear = "0"
				if b, ok := args[4].(bool); ok && b {
					voltear = "1"
				}
			}
			return nil, emitir(in, "S", nombre, lienzoNumero(x), lienzoNumero(y), lienzoNumero(escala), voltear)
		}},
		{"cuadro", "frame_number", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("cuadro/frame", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(float64(est.cuadro)), nil
		}},
		{"ancho", "width", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("ancho/width", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(float64(est.ancho)), nil
		}},
		{"alto", "height", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("alto/height", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(float64(est.alto)), nil
		}},
		{"cuantos", "count", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("cuantos/count", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(float64(in.dibujos)), nil
		}},
		{"color", "color", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("color", args, 3, 3, p); err != nil {
				return nil, err
			}
			partes := make([]string, 3)
			for i := 0; i < 3; i++ {
				v, err := needNum("color", args[i], p)
				if err != nil {
					return nil, err
				}
				n := math.Round(v)
				if n < 0 || n > 255 {
					return nil, errAt(p, "color: cada valor va de 0 a 255", "color: each value goes from 0 to 255")
				}
				partes[i] = fmt.Sprintf("%02x", int(n))
			}
			return "#" + strings.Join(partes, ""), nil
		}},
	}

	ns := &moduleNS{es: "lienzo", en: "canvas", members: map[string]any{}}
	for _, f := range funcs {
		for _, k := range []string{f.es, f.en} {
			if _, ok := ns.members[k]; !ok {
				ns.order = append(ns.order, k)
			}
			ns.members[k] = f.fn
		}
	}
	// Constantes de color, igual que en la web: lienzo.rojo, lienzo.oro...
	for nombre, valor := range lienzoColores {
		if _, ok := ns.members[nombre]; ok {
			continue
		}
		ns.members[nombre] = valor
		ns.order = append(ns.order, nombre)
	}
	return ns
}
