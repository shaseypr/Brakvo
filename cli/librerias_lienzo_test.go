package main

// Etapa A del port del 3D: módulo lienzo en el binario.
// Misma API que el motor web; cada dibujo sale como línea @DIBUJO|...

import (
	"bytes"
	"strings"
	"testing"
)

func correrLienzo(t *testing.T, codigo string) string {
	t.Helper()
	var out bytes.Buffer
	if _, err := runSourceCaps(codigo, &out, &out, nil, capabilities{}); err != nil {
		t.Fatalf("error al correr: %v\nsalida: %s", err, out.String())
	}
	return out.String()
}

func TestLienzoComandos(t *testing.T) {
	registerLibs()
	casos := []struct{ nombre, codigo, esperado string }{
		{"rect_lleno ES", "usar \"lienzo\"\nlienzo.rect_lleno(10, 20, 30, 40, \"rojo\")", "@DIBUJO|R|10|20|30|40|#e03131"},
		{"rect_lleno EN", "use \"canvas\"\ncanvas.fill_rect(10, 20, 30, 40, \"#ff0000\")", "@DIBUJO|R|10|20|30|40|#ff0000"},
		{"circulo_lleno", "usar \"lienzo\"\nlienzo.circulo_lleno(5, 6, 7, \"oro\")", "@DIBUJO|C|5|6|7|#d4af37"},
		{"linea con grosor", "usar \"lienzo\"\nlienzo.linea(1, 2, 3, 4, \"blanco\", 3)", "@DIBUJO|l|1|2|3|4|#ffffff|3"},
		{"texto centrado", "usar \"lienzo\"\nlienzo.texto(5, 5, \"Hola\", \"cian\", 20, \"centro\")", "@DIBUJO|t|5|5|Hola|#15aabf|20|center"},
		{"poligono", "usar \"lienzo\"\nlienzo.poligono([[0, 0], [4, 0], [2, 3]], \"#010203\")", "@DIBUJO|P|0,0;4,0;2,3|#010203"},
		{"pixel", "usar \"lienzo\"\nlienzo.pixel(1, 2, \"negro\")", "@DIBUJO|p|1|2|#000000"},
		{"elipse llena", "usar \"lienzo\"\nlienzo.elipse_llena(1, 2, 3, 4, \"gris\")", "@DIBUJO|E|1|2|3|4|#868e96"},
		{"alfa conservado", "usar \"lienzo\"\nlienzo.rect_lleno(0, 0, 1, 1, \"#ff000080\")", "@DIBUJO|R|0|0|1|1|#ff000080"},
		{"alfa en circulo", "usar \"lienzo\"\nlienzo.circulo_lleno(1, 2, 3, \"#00FF00AA\")", "@DIBUJO|C|1|2|3|#00ff00aa"},
	}
	for _, c := range casos {
		salida := correrLienzo(t, c.codigo)
		if !strings.Contains(salida, c.esperado) {
			t.Errorf("%s: quiero %q, salió %q", c.nombre, c.esperado, salida)
		}
	}
}

func TestLienzoConsultas(t *testing.T) {
	salida := correrLienzo(t, "usar \"lienzo\"\nlienzo.rect_lleno(0, 0, 1, 1, \"rojo\")\nlienzo.rect_lleno(0, 0, 1, 1, \"rojo\")\nimprimir(lienzo.cuantos(), lienzo.ancho(), lienzo.alto(), lienzo.color(255, 128, 0))")
	if !strings.Contains(salida, "2 320 240 #ff8000") {
		t.Fatalf("consultas: salió %q", salida)
	}
	// limpiar reinicia la cuenta, como en el motor web
	salida = correrLienzo(t, "usar \"lienzo\"\nlienzo.rect_lleno(0, 0, 1, 1, \"rojo\")\nlienzo.limpiar(\"#101010\")\nimprimir(lienzo.cuantos())")
	if !strings.Contains(salida, "@DIBUJO|LIMPIAR|#101010") || !strings.Contains(salida, "0") {
		t.Fatalf("limpiar: salió %q", salida)
	}
}

func TestLienzoSprites(t *testing.T) {
	salida := correrLienzo(t, "usar \"lienzo\"\nlienzo.sprite(\"nave\", [\"0.0\", \".0.\", \"0.0\"], [\"rojo\"])\nlienzo.dibujar_sprite(\"nave\", 10, 20, 2, falso)\nimprimir(lienzo.cuantos())")
	if !strings.Contains(salida, "@SPRITE|nave|3|3|#e03131|0.0,.0.,0.0") {
		t.Fatalf("sprite: falta la definición, salió %q", salida)
	}
	if !strings.Contains(salida, "@DIBUJO|S|nave|10|20|2|0") {
		t.Fatalf("dibujar_sprite: salió %q", salida)
	}
	if !strings.Contains(salida, "@DIBUJO|D|nave|3|3|#e03131|0.0,.0.,0.0") {
		t.Fatalf("sprite: falta la definición en el flujo @DIBUJO, salió %q", salida)
	}
}

func TestLienzoCuadro(t *testing.T) {
	t.Setenv("BRAKVO_LIENZO_CUADRO", "37")
	salida := correrLienzo(t, "usar \"lienzo\"\nimprimir(lienzo.cuadro())")
	if !strings.Contains(salida, "37") {
		t.Fatalf("cuadro desde el ambiente: salió %q", salida)
	}
	t.Setenv("BRAKVO_LIENZO_CUADRO", "0")
	caps, extra, err := parseCaps([]string{"--cuadro", "12"})
	if err != nil || len(extra) != 0 {
		t.Fatalf("parseCaps --cuadro: extra=%v err=%v", extra, err)
	}
	var out bytes.Buffer
	if _, err := runSourceCaps("usar \"lienzo\"\nimprimir(lienzo.cuadro())", &out, &out, nil, caps); err != nil {
		t.Fatalf("cuadro con --cuadro: %v", err)
	}
	if !strings.Contains(out.String(), "12") {
		t.Fatalf("cuadro con --cuadro: salió %q", out.String())
	}
}

func TestLienzoErrores(t *testing.T) {
	casos := []struct{ nombre, codigo, esperado string }{
		{"color malo", "usar \"lienzo\"\nlienzo.rect_lleno(0, 0, 1, 1, \"azulado\")", "no es un color"},
		{"poligono corto", "usar \"lienzo\"\nlienzo.poligono([[0, 0], [1, 1]], \"rojo\")", "al menos 3 puntos"},
		{"sprite sin declarar", "usar \"lienzo\"\nlienzo.dibujar_sprite(\"x\", 0, 0)", "no existe el sprite"},
		{"texto tamano", "usar \"lienzo\"\nlienzo.texto(0, 0, \"a\", \"rojo\", 500)", "tamaño va de 4 a 200"},
		{"sprite filas desiguales", "usar \"lienzo\"\nlienzo.sprite(\"s\", [\"00\", \"0\"], [\"rojo\"])", "todas las filas miden lo mismo"},
	}
	for _, c := range casos {
		var out bytes.Buffer
		_, err := runSourceCaps(c.codigo, &out, &out, nil, capabilities{})
		if err == nil {
			t.Errorf("%s: esperaba error y no hubo", c.nombre)
			continue
		}
		if !strings.Contains(err.Error(), c.esperado) {
			t.Errorf("%s: error %q no menciona %q", c.nombre, err.Error(), c.esperado)
		}
	}
}
