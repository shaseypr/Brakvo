package main

// Etapa D del port: el sonido de juego que antes solo existía en el motor web
// (efectos, música, secuencias, notas) tiene que dar en el binario exactamente
// lo mismo que da la web. El patrón lo escribe el motor web con
// `node pruebas-sonido-paridad.mjs --actualizar`; aquí se corre cada programa
// en el intérprete de Go y se compara la salida letra por letra.

import (
	"bytes"
	"encoding/json"
	"os"
	"strings"
	"testing"
)

type casoParidadSonido struct {
	Nombre string `json:"nombre"`
	Codigo string `json:"codigo"`
	Salida string `json:"salida"`
}

type patronParidadSonido struct {
	Nota  string              `json:"nota"`
	Casos []casoParidadSonido `json:"casos"`
}

func leerPatronSonido(t *testing.T) patronParidadSonido {
	t.Helper()
	datos, err := os.ReadFile("testdata/sonido-paridad.json")
	if err != nil {
		t.Fatalf("falta el patrón de paridad: %v", err)
	}
	var p patronParidadSonido
	if err := json.Unmarshal(datos, &p); err != nil {
		t.Fatalf("patrón de paridad ilegible: %v", err)
	}
	if len(p.Casos) < 8 {
		t.Fatalf("patrón de paridad con %d casos, quiero al menos 8", len(p.Casos))
	}
	return p
}

func TestSonidoParidadConWeb(t *testing.T) {
	patron := leerPatronSonido(t)
	for _, caso := range patron.Casos {
		var salida, errores bytes.Buffer
		codigo, err := runSource(caso.Codigo, &salida, &errores, nil)
		if err != nil || codigo != 0 {
			t.Errorf("%s: código=%d err=%v salida=%q errores=%q", caso.Nombre, codigo, err, salida.String(), errores.String())
			continue
		}
		if got := strings.TrimSpace(salida.String()); got != caso.Salida {
			t.Errorf("%s:\n binario: %s\n web:     %s", caso.Nombre, got, caso.Salida)
		}
	}
}

// El binario tiene que traer todo el módulo, no solo las cinco puras.
func TestSonidoModuloCompletoEnBinario(t *testing.T) {
	esperadas := []string{
		"frecuencia_nota", "envolvente", "melodia_semilla", "ritmo", "efecto",
		"nota", "tono", "efecto_sonido", "secuencia", "silencio", "volumen",
		"parar", "cuantos_sonidos", "duracion_sonido", "frecuencia", "midi",
		"musica", "musica_parar", "efectos", "comandos_sonido",
	}
	def := moduleByName("sonido")
	if def == nil {
		t.Fatal("no existe el módulo sonido")
	}
	prog, _ := parseProgram("// brakvo:es\n")
	in := newInterp(prog, &bytes.Buffer{}, &bytes.Buffer{})
	ns, err := in.buildFuente(def, pos{1, 1})
	if err != nil {
		t.Fatalf("sonido: %v", err)
	}
	for _, nombre := range esperadas {
		if _, ok := ns.lookupRaw(nombre); !ok {
			t.Errorf("el binario no tiene sonido.%s", nombre)
		}
	}
	// Y los nombres en inglés, que es la misma lista.
	for _, nombre := range []string{"note", "tone", "play_effect", "sequence", "silence", "volume", "stop", "sound_count", "sound_duration", "frequency", "to_midi", "music", "music_stop", "effects", "sound_commands"} {
		if _, ok := ns.lookupRaw(nombre); !ok {
			t.Errorf("el binario no tiene el par inglés sonido.%s", nombre)
		}
	}
}

// Errores claros y con el mismo criterio que la web.
func TestSonidoErroresClarosEnBinario(t *testing.T) {
	casos := []struct{ codigo, patron string }{
		{"usar \"sonido\"\nsonido.nota(200, 100)", "va de 0 a 127"},
		{"usar \"sonido\"\nsonido.nota(60, 100, 0.5, \"flauta\")", "forma no válida"},
		{"usar \"sonido\"\nsonido.efecto_sonido(\"explosion\")", "no existe el efecto"},
		{"usar \"sonido\"\nsonido.midi(\"do9x\")", "no entiendo la nota"},
		{"usar \"sonido\"\nsonido.secuencia([\"do4\", \"zz\"])", "cada nota es un número MIDI"},
		{"usar \"sonido\"\nsonido.musica(0.5, 400)", "va de 40 a 200"},
	}
	for _, c := range casos {
		var salida, errores bytes.Buffer
		_, err := runSource(c.codigo, &salida, &errores, nil)
		if err == nil {
			t.Errorf("%q debió fallar", c.codigo)
			continue
		}
		if !strings.Contains(err.Error(), c.patron) {
			t.Errorf("%q: error %q no trae %q", c.codigo, err.Error(), c.patron)
		}
	}
}

// El tope de la web (4000 comandos) también en el binario.
func TestSonidoTopeDeComandos(t *testing.T) {
	var salida, errores bytes.Buffer
	_, err := runSource("usar \"sonido\"\npara i en 0..4001 {\n    sonido.nota(60, 10)\n}", &salida, &errores, nil)
	if err == nil || !strings.Contains(err.Error(), "Demasiados sonidos") {
		t.Fatalf("el tope no corta: err=%v", err)
	}
}
