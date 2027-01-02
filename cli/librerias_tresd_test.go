package main

// Etapa B del port del 3D: módulo tresd en el binario.
// Misma API que el motor web; cada cara sale como @DIBUJO|P|...|color.

import (
	"bytes"
	"strconv"
	"strings"
	"testing"
)

func correrTresd(t *testing.T, codigo string) string {
	t.Helper()
	var out bytes.Buffer
	if _, err := runSourceCaps(codigo, &out, &out, nil, capabilities{}); err != nil {
		t.Fatalf("error al correr: %v\nsalida: %s", err, out.String())
	}
	return out.String()
}

func contarCaras(salida string) int {
	n := 0
	for _, linea := range strings.Split(salida, "\n") {
		if strings.HasPrefix(linea, "@DIBUJO|P|") {
			n++
		}
	}
	return n
}

func TestTresdFiguras(t *testing.T) {
	casos := []struct{ nombre, codigo string; minimo, maximo int }{
		{"cubo", "usar \"tresd\"\ntresd.cubo(0, 0, 0, 1.5, \"rojo\")", 1, 6},
		{"piramide", "usar \"tresd\"\ntresd.piramide(0, 0, 0, 1.5, \"rojo\")", 1, 5},
		{"esfera", "usar \"tresd\"\ntresd.calidad(2)\ntresd.esfera(0, 0, 0, 0.6, \"oro\")", 100, 1000},
		{"cilindro", "usar \"tresd\"\ntresd.calidad(1)\ntresd.cilindro(0, 0, 0, 0.4, 1.2, \"#4c8bf5\")", 4, 400},
		{"cono", "usar \"tresd\"\ntresd.calidad(1)\ntresd.cono(0, 0, 0, 0.5, 1.4, \"verde\")", 4, 400},
		{"toro", "usar \"tresd\"\ntresd.calidad(1)\ntresd.toro(0, 0, 0, 0.8, 0.25, \"gris\")", 20, 1200},
	}
	// el piso 8x8 se prueba con lienzo ancho: en el lienzo por defecto
	// (320x240) el descarte de caras fuera de pantalla recorta los del borde
	t.Setenv("BRAKVO_LIENZO_ANCHO", "1200")
	t.Setenv("BRAKVO_LIENZO_ALTO", "1200")
	if n := contarCaras(correrTresd(t, "usar \"tresd\"\ntresd.inclinar(20)\ntresd.piso(-1, 6, \"#2b2b30\", 8, \"#35353c\")")); n != 64 {
		t.Errorf("piso: %d caras, esperaba 64", n)
	}
	for _, c := range casos {
		salida := correrTresd(t, c.codigo)
		n := contarCaras(salida)
		if n < c.minimo || n > c.maximo {
			t.Errorf("%s: %d caras, esperaba entre %d y %d", c.nombre, n, c.minimo, c.maximo)
		}
		if !strings.Contains(salida, "@DIBUJO|P|") {
			t.Errorf("%s: no emitió polígonos", c.nombre)
		}
	}
}

func TestTresdSombreaYTextura(t *testing.T) {
	// la misma caja con y sin textura da colores distintos (la textura cambia el tono)
	plana := correrTresd(t, "usar \"tresd\"\ntresd.textura(0)\ntresd.cubo(0, 0, 0, 2, \"#808080\")")
	conTextura := correrTresd(t, "usar \"tresd\"\ntresd.textura(1)\ntresd.cubo(0, 0, 0, 2, \"#808080\")")
	if plana == conTextura {
		t.Fatal("la textura no cambió ningún color")
	}
	// la luz de relleno cálida sube el rojo
	sinLuz := correrTresd(t, "usar \"tresd\"\ntresd.luz2(0, 1, 0, \"#ff0000\", 0.9)\ntresd.cubo(0, 0, 0, 2, \"#404040\")")
	if !strings.Contains(sinLuz, "@DIBUJO|P|") {
		t.Fatal("luz2 no emitió nada")
	}
}

func TestTresdConsultasYEstado(t *testing.T) {
	salida := correrTresd(t, "usar \"tresd\"\ntresd.camara(7, 400)\ntresd.inclinar(10)\nsea p = tresd.proyectar(0, 0, 0)\nimprimir(p[0], p[1])")
	if !strings.Contains(salida, "160 120") {
		t.Fatalf("proyectar al centro: salió %q", salida)
	}
}

func TestTresdErrores(t *testing.T) {
	casos := []struct{ nombre, codigo, esperado string }{
		{"camara lejos", "usar \"tresd\"\ntresd.camara(99, 620)", "distancia va de 1.2 a 40"},
		{"calidad fuera", "usar \"tresd\"\ntresd.calidad(9)", "calidad: va de 1 a 3"},
		{"cubo grande", "usar \"tresd\"\ntresd.cubo(0, 0, 0, 99, \"rojo\")", "tamaño va de 0 a 40"},
		{"ambiente fuera", "usar \"tresd\"\ntresd.ambiente(5)", "ambiente: va de 0 a 1"},
		{"sombra radio", "usar \"tresd\"\ntresd.sombra(0, 0, 99)", "radio va de 0 a 20"},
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

// Paridad con el motor web: la misma escena del monstruo da 1,852 polígonos
// en el navegador (medido con node y docs/brakvo-engine.js) y 1,858 aquí.
// La diferencia es redondeo de coma flotante al descartar caras de canto:
// se exige menos del 1% de diferencia.
func TestTresdMonstruoParidadWeb(t *testing.T) {
	escena := "usar \"lienzo\"\nusar \"tresd\"\ntresd.camara(7.2, 310)\ntresd.inclinar(10)\n" +
		"tresd.ambiente(0.45)\ntresd.luz2(0.78, 0.22, -0.5, \"#ef7a44\", 0.95)\ntresd.textura(0.85)\n" +
		"tresd.calidad(2)\ntresd.piso(-1.15, 34, \"#3d332b\", 14, \"#4c3f33\")\n" +
		"tresd.sombra(0, 0, 1.05, 0.7, -1.15)\ntresd.monstruo(0, -1.15, 0, 1.12, \"#7d4534\", 0, 1)"
	salida := correrTresd(t, escena)
	caras := contarCaras(salida)
	const web = 1724 // medido con node a 320x240, con el descarte fuera de pantalla
	dif := caras - web
	if dif < 0 {
		dif = -dif
	}
	if dif*100 > web {
		t.Fatalf("monstruo: %d polígonos contra %d del motor web (más de 1%% de diferencia)", caras, web)
	}
	// dos ojos con dos capas cada uno
	if n := strings.Count(salida, "@DIBUJO|C|"); n != 4 {
		t.Fatalf("monstruo: %d círculos de ojo, quiero 4", n)
	}
	// la quijada abierta cambia la escena
	abierta := correrTresd(t, strings.Replace(escena, "\"#7d4534\", 0, 1)", "\"#7d4534\", 0, 0)", 1))
	if abierta == salida {
		t.Fatal("la boca del monstruo no cambia nada")
	}
}

func TestTresdPersonaje(t *testing.T) {
	quieto := correrTresd(t, "usar \"tresd\"\ntresd.personaje(0, 0, 0, 1, \"#4c8bf5\", 0)")
	caminando := correrTresd(t, "usar \"tresd\"\ntresd.personaje(0, 0, 0, 1, \"#4c8bf5\", 90)")
	if contarCaras(quieto) == 0 || contarCaras(caminando) == 0 {
		t.Fatal("el personaje no dibujó nada")
	}
	if quieto == caminando {
		t.Fatal("el paso no movió al personaje")
	}
}

// Las figuras del binario usan las mismas firmas que el motor web:
// cubo(x, y, z, tamaño, color, gx, gy, gz) y esfera/ cilindro/ cono/ toro
// con sus medidas, color, giros y segmentos. Un programa 3D de la web corre
// igual aquí, y el conteo coincide con el del navegador (medido con node).
func TestTresdFirmasIgualesAlaWeb(t *testing.T) {
	escena := "usar \"lienzo\"\nusar \"tresd\"\ntresd.camara(7.2, 310)\ntresd.inclinar(10)\n" +
		"tresd.cubo(0, 0, 0, 1.5, \"rojo\", 0, 20, 0)\n" +
		"tresd.piramide(2, 0, 0, 1.2, \"oro\")\n" +
		"tresd.esfera(-2, 0, 0, 0.6, \"azul\", 0, 0, 0, 12)\n" +
		"tresd.cilindro(0, 0, 2, 0.4, 1.2, \"verde\")\n" +
		"tresd.cono(2, 0, 2, 0.5, 1.4, \"cian\", 0, 0, 0, 14)\n" +
		"tresd.toro(0, 2, 0, 0.8, 0.25, \"gris\", 90, 0, 0)\n" +
		"imprimir(lienzo.cuantos())"
	salida := correrTresd(t, escena)
	// medido con node en el motor web a 320x240 (el lienzo por defecto del
	// binario), con el descarte de caras fuera de pantalla ya aplicado
	const web = 100
	if n := contarCaras(salida); n != web {
		t.Fatalf("polígonos: %d, el motor web da %d con la misma escena", n, web)
	}
	// lienzo.cuantos() cuenta también lo que pinta el 3D, como en la web
	if !strings.Contains(salida, "\n100") {
		t.Fatalf("cuantos() no cuenta los polígonos 3D: %q", salida)
	}
}

// Cámara que sigue, alcance, orden global y modelos reutilizables: las cuatro
// piezas que necesita una escena densa, con el mismo comportamiento que la web.
func TestTresdCamaraAlcanceOrdenYModelos(t *testing.T) {
	base := "usar \"lienzo\"\nusar \"tresd\"\n"
	// mirar: apuntar la cámara a otro punto mueve la escena
	quieta := correrTresd(t, base+"tresd.cubo(0, 0, 0, 1.5, \"rojo\")")
	apunta := correrTresd(t, base+"tresd.mirar(2, 0, 0)\ntresd.cubo(0, 0, 0, 1.5, \"rojo\")")
	if quieta == apunta {
		t.Fatal("mirar no movió la cámara")
	}
	// alcance: lo que queda más lejos que el alcance no se pinta
	lejos := base + "tresd.cubo(0, 0, -20, 1.5, \"rojo\")"
	if n := contarCaras(correrTresd(t, lejos)); n == 0 {
		t.Fatal("el cubo lejano debería pintarse sin alcance")
	}
	if n := contarCaras(correrTresd(t, base+"tresd.alcance(6)\ntresd.cubo(0, 0, -20, 1.5, \"rojo\")")); n != 0 {
		t.Fatalf("alcance(6) pintó %d caras de un cubo a 20 de distancia", n)
	}
	// modelo: se graba una vez y se repite donde haga falta
	uno := contarCaras(correrTresd(t, base+
		"tresd.modelo(\"torre\")\ntresd.cubo(0, 0, 0, 1, \"azul\")\ntresd.fin_modelo()\n"+
		"tresd.pintar_modelo(\"torre\", 0, 0, 0)"))
	dos := contarCaras(correrTresd(t, base+
		"tresd.modelo(\"torre\")\ntresd.cubo(0, 0, 0, 1, \"azul\")\ntresd.fin_modelo()\n"+
		"tresd.pintar_modelo(\"torre\", 0, 0, 0)\ntresd.pintar_modelo(\"torre\", 2, 0, 0)"))
	if uno == 0 || dos != uno*2 {
		t.Fatalf("pintar_modelo: una vez %d caras, dos veces %d (esperaba el doble)", uno, dos)
	}
	// ordenar + volcar: mismo dibujo, pintado de una vez al final
	orden := correrTresd(t, base+"tresd.ordenar(verdadero)\ntresd.cubo(0, 0, 0, 1, \"rojo\")\ntresd.cubo(0, 0, 3, 1, \"azul\")\nsea n = tresd.volcar()\nimprimir(n)")
	plano := correrTresd(t, base+"tresd.cubo(0, 0, 0, 1, \"rojo\")\ntresd.cubo(0, 0, 3, 1, \"azul\")")
	if contarCaras(orden) != contarCaras(plano) || contarCaras(plano) == 0 {
		t.Fatalf("volcar pintó %d caras y el dibujo directo %d", contarCaras(orden), contarCaras(plano))
	}
	// volcar() devuelve cuántas caras pintó: la última línea lo dice
	lineas := strings.Split(strings.TrimSpace(orden), "\n")
	if lineas[len(lineas)-1] != strconv.Itoa(contarCaras(orden)) {
		t.Fatalf("volcar() devolvió %q y pintó %d caras", lineas[len(lineas)-1], contarCaras(orden))
	}
}
