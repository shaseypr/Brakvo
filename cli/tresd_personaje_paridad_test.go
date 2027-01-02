package main

import (
	"bytes"
	"strings"
	"testing"
)

// TestPersonajeParidadWeb: el personaje del binario dibuja exactamente las
// mismas caras que el motor web (docs/brakvo-engine.js) con los mismos datos.
// Los números salen de node con docs/brakvo-engine.js a 412x640.
func TestPersonajeMelenaFueraDeRango(t *testing.T) {
	var out bytes.Buffer
	_, err := runSourceCaps("usar \"tresd\"\ntresd.personaje(0,0,0,1,\"#a34a6b\",0,\"#d9a06b\",\"#3b2a1e\",2)", &out, &out, nil, capabilities{})
	if err == nil || !strings.Contains(err.Error(), "el pelo largo va de 0 a 1") {
		t.Fatalf("esperaba error de melena, dio %v", err)
	}
}

func TestPersonajeParidadWeb(t *testing.T) {
	t.Setenv("BRAKVO_LIENZO_ANCHO", "412")
	t.Setenv("BRAKVO_LIENZO_ALTO", "640")
	casos := []struct {
		nombre string
		codigo string
		caras  int
		lineas int
	}{
		{"quieto", "usar \"tresd\"\ntresd.personaje(0,0,0,1,\"#4c8bf5\",0)", 376, 1504},
		{"paso", "usar \"tresd\"\ntresd.personaje(0,0,0,1,\"#4c8bf5\",90)", 388, 1540},
		{"pelo", "usar \"tresd\"\ntresd.personaje(0,0,0,1,\"#4c8bf5\",0,\"#d9a06b\",\"#3b2a1e\")", 376, 1504},
		{"melena", "usar \"tresd\"\ntresd.personaje(0,0,0,1,\"#a34a6b\",0,\"#d9a06b\",\"#3b2a1e\",1)", 412, 1648},
		{"escala2", "usar \"tresd\"\ntresd.personaje(0,0,0,2,\"#a34a6b\",45,\"#e8b98a\",\"#3b2a1e\",0.5)", 424, 1684},
	}
	for _, c := range casos {
		salida := correrTresd(t, c.codigo)
		caras := strings.Count(salida, "@DIBUJO|P|")
		lineas := strings.Count(salida, "@DIBUJO|l|")
		if caras != c.caras || lineas != c.lineas {
			t.Fatalf("%s: binario %d caras / %d líneas, web %d / %d", c.nombre, caras, lineas, c.caras, c.lineas)
		}
	}
}
