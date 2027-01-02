package main

import (
	"strings"
	"testing"
)

// TestTuboYCaraParidadWeb: el tubo de malla y la cara pintada del binario
// dibujan exactamente las mismas caras que el motor web (docs/brakvo-engine.js)
// con los mismos datos. Los números salen de node con el motor web.
func TestTuboYCaraParidadWeb(t *testing.T) {
	casos := []struct {
		nombre string
		ancho  string
		alto   string
		codigo string
		caras  int
	}{
		{"tubo", "412", "640", "usar \"tresd\"\ntresd.tubo(0,0,0,0,1,0,0.2,0.1,\"#4c8bf5\",12)", 6},
		{"tubo con pivote", "412", "640", "usar \"tresd\"\ntresd.tubo(0,0,0,0,1,0,0.2,0.1,\"#4c8bf5\",12,30,0,0,0,1,0)", 18},
		{"cara pintada", "520", "520", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6, 900)\ntresd.mirar(0,0,0)\ntresd.cara(0,0,0,0.95,\"#d9a06b\",\"#241a12\",\"#7a3a34\",64)", 1024},
		{"tubo con tela", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tela(7,0.18,6,0.08)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 69},
		{"tubo con contorno", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tela(7,0.18,6,0.08)\ntresd.contorno(0.5,\"#8fb8ff\")\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 69},
		{"tubo con oclusor", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tela(7,0.18,6,0.08)\ntresd.oclusor(0,0.5,0,0.2,0.6)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 69},
		{"tubo con tono", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tono(0.6)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"tubo con detalle", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tela(7,0.18,6,0.08)\ntresd.detalle(0.8)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 130},
		{"tubo de metal", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.metal(0.9)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#9aa6b4\",24)", 12},
		{"tubo con rayones", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.metal(0.8)\ntresd.rayon(0.6,22)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#9aa6b4\",24)", 12},
		{"tubo con grano", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.grano(0.5,28)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"tubo arrugado", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.arruga(6,0.6)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"tubo con desgaste", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.gaste(0,-0.2,0,0.3,0.8)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"tubo con raya", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.raya(0,-0.2,0,0,0.2,0,0.12,0.7)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"cara orbitada", "520", "520", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6, 900)\ntresd.mirar(0,0,0)\ntresd.orbitar(55)\ntresd.cara(0,0,0,0.95,\"#d9a06b\",\"#241a12\",\"#7a3a34\",64)", 1009},
		{"pelo", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.pelo(0,0.8,0,0.15,6,0.13,\"#241a12\",0.028,10)", 266},
		{"pelo largo", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.pelo(0,0.8,0,0.15,12,0.13,\"#241a12\",0.028,10)", 534},
		{"pelo con lados", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.pelo(0,0.8,0,0.15,8,0.2,\"#241a12\",0.03,16)", 574},
		{"pelo con grosor de fabrica", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.pelo(0,0.8,0,0.15,5,0.13,\"#241a12\")", 403},
		{"tubo tejido", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tejido(0.6,40)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"pelo tejido", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.tejido(0.4,70)\ntresd.pelo(0,0.8,0,0.15,6,0.13,\"#241a12\",0.028,10)", 266},
		{"tubo de cuero", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.cuero(0.7,14)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#2a1c12\",24)", 12},
		{"pelo de cuero", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.cuero(0.5,22)\ntresd.pelo(0,0.8,0,0.15,6,0.13,\"#241a12\",0.028,10)", 266},
		{"cremallera", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.cremallera(0,-0.5,0.2,0,0.5,0.2,10,0.06)", 24},
		{"cremallera corta", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.cremallera(0,-0.5,0.2,0,0.5,0.2,4,0.10)", 12},
		{"cremallera de metal", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.metal(0.8)\ntresd.cremallera(0,-0.5,0.2,0,0.5,0.2,12,0.05,\"#9aa6b4\")", 28},
		{"bolsillo", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.bolsillo(0,0,0.2,0.4,0.3,0.06)", 3},
		{"bolsillo girado", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.bolsillo(-0.2,0,0.2,0.2,0.5,0.1,25,\"#3a5a86\")", 6},
		{"ojal", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.ojal(0,0,0.2,0.12,0.02)", 21},
		{"ojal girado", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.ojal(0.1,0,0.2,0.1,0.03,30,\"#2b1d13\")", 21},
		{"tubo con pliegues", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.pliegues(0,0,0.2,0.5,7,0.5)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"costura sola", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.costura(-0.2,0,0.2,0.2,0,0.2,8,0.10)", 0},
		{"costura con tubo", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.costura(-0.2,-0.2,0.2,0.2,-0.2,0.2,10,0.08,0.8)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"remaches", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.remaches(-0.2,0,0.2,0.2,0,0.2,4,0.03)", 64},
		{"boton", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.boton(0,0,0.2,0.05)", 92},
		{"tubo con rebote", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.rebote(0.12,0.5)\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},
		{"boton con rebote", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.rebote(0.2,0.7)\ntresd.boton(0,0,0.2,0.05)", 92},
		{"tubo con perfil", "412", "640", "usar \"tresd\"\ntresd.calidad(3)\ntresd.camara(4.6,900)\ntresd.perfil(0.5,\"#9dc4ff\")\ntresd.tubo(-0.2,0,0,0.2,0,0,0.2,0.2,\"#4a6fa8\",24)", 12},


	}
	for _, c := range casos {
		t.Run(c.nombre, func(t *testing.T) {
			t.Setenv("BRAKVO_LIENZO_ANCHO", c.ancho)
			t.Setenv("BRAKVO_LIENZO_ALTO", c.alto)
			salida := correrTresd(t, c.codigo)
			caras := strings.Count(salida, "@DIBUJO|P|")
			if caras != c.caras {
				t.Fatalf("%s: binario %d caras, web %d", c.nombre, caras, c.caras)
			}
		})
	}
}

func TestTuboYCaraErrores(t *testing.T) {
	casos := []struct{ codigo, mensaje string }{
		{"usar \"tresd\"\ntresd.tubo(0,0,0,0,1,0,25,0.1,\"#fff\",12)", "los radios van de 0 a 20"},
		{"usar \"tresd\"\ntresd.tubo(0,0,0,0,1,0,0.2,0.1,\"#fff\",2)", "los lados van de 4 a 40"},
		{"usar \"tresd\"\ntresd.cara(0,0,0,0)", "el radio va de 0 a 20"},
		{"usar \"tresd\"\ntresd.cara(0,0,0,1,\"#d9a06b\",\"#241a12\",\"#7a3a34\",200)", "los segmentos van de 8 a 176"},
		{"usar \"tresd\"\ntresd.orbitar(200)", "los grados van de -180 a 180"},
		{"usar \"tresd\"\ntresd.tela(1,0.1)", "los pliegues van de 2 a 24"},
		{"usar \"tresd\"\ntresd.tela(6,0.9)", "la amplitud va de 0 a 0.5"},
		{"usar \"tresd\"\ntresd.contorno(1.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.oclusor(0,0,0,30)", "el radio va de 0 a 20"},
		{"usar \"tresd\"\ntresd.tono(1.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.detalle(1.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.pelo(0,0,0,0.15,1,0.13,\"#fff\")", "los mechones van de 2 a 40"},
		{"usar \"tresd\"\ntresd.pelo(0,0,0,0.15,6,0.13,\"#fff\",0.02,2)", "los lados van de 4 a 40"},
		{"usar \"tresd\"\ntresd.tejido(1.5,40)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.tejido(0.5,300)", "la escala va de 2 a 200"},
		{"usar \"tresd\"\ntresd.cuero(1.5,14)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.cuero(0.5,200)", "la escala va de 2 a 120"},
		{"usar \"tresd\"\ntresd.cremallera(0,0,0,0,1,0,1,0.05)", "los dientes van de 2 a 40"},
		{"usar \"tresd\"\ntresd.cremallera(0,0,0,0,1,0,10,9)", "el ancho va de 0 a 5"},
		{"usar \"tresd\"\ntresd.bolsillo(0,0,0,0,0.3,0.06)", "el ancho va de 0 a 20"},
		{"usar \"tresd\"\ntresd.bolsillo(0,0,0,0.4,0.3,0)", "el fondo va de 0 a 20"},
		{"usar \"tresd\"\ntresd.costura(-0.2,0,0.2,0.2,0,0.2,1,0.1)", "las puntadas van de 2 a 24"},
		{"usar \"tresd\"\ntresd.costura(-0.2,0,0.2,0.2,0,0.2,8,9)", "el ancho va de 0 a 5"},
		{"usar \"tresd\"\ntresd.remaches(-0.2,0,0.2,0.2,0,0.2,1,0.03)", "la cantidad va de 2 a 40"},
		{"usar \"tresd\"\ntresd.remaches(-0.2,0,0.2,0.2,0,0.2,4,9)", "el radio va de 0 a 2"},
		{"usar \"tresd\"\ntresd.boton(0,0,0.2,9)", "el radio va de 0 a 2"},
		{"usar \"tresd\"\ntresd.rebote(1.5,0.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.rebote(0.2,9)", "el tono va de 0 a 1"},
		{"usar \"tresd\"\ntresd.perfil(1.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.ojal(0,0,0,0,0.02)", "el largo va de 0 a 5"},
		{"usar \"tresd\"\ntresd.ojal(0,0,0,0.1,9)", "el ancho va de 0 a 5"},
		{"usar \"tresd\"\ntresd.pliegues(0,0,0,0,7)", "el radio va de 0 a 20"},
		{"usar \"tresd\"\ntresd.pliegues(0,0,0,0.5,7,9)", "la amplitud va de 0 a 1"},
		{"usar \"tresd\"\ntresd.metal(1.5)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.raya(0,0,0,1,0,0,9)", "el ancho va de 0 a 5"},
		{"usar \"tresd\"\ntresd.raya(0,0,0,1,0,0,0.1,1.4)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.oclusor(0,0,0,0.2,1.4)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.gaste(0,0,0,25,0.5)", "el radio va de 0 a 20"},
		{"usar \"tresd\"\ntresd.gaste(0,0,0,0.3,1.4)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.arruga(30,0.5)", "las veces van de 1 a 24"},
		{"usar \"tresd\"\ntresd.arruga(6,1.5)", "la amplitud va de 0 a 1"},
		{"usar \"tresd\"\ntresd.grano(1.5,20)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.grano(0.5,80)", "la escala va de 1 a 60"},
		{"usar \"tresd\"\ntresd.rayon(1.5,20)", "la fuerza va de 0 a 1"},
		{"usar \"tresd\"\ntresd.rayon(0.5,80)", "la escala va de 1 a 60"},
	}
	for _, c := range casos {
		var out strings.Builder
		_, err := runSourceCaps(c.codigo, &out, &out, nil, capabilities{})
		if err == nil || !strings.Contains(err.Error(), c.mensaje) {
			t.Fatalf("%s: esperaba %q, dio %v", c.codigo, c.mensaje, err)
		}
	}
}
