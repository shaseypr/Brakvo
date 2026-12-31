package main

// Sonido de juego en el binario (etapa D del port, 31 dic 2026).
//
// Hasta hoy el módulo "sonido" del binario solo traía las cinco funciones
// puras escritas en Brakvo (librerias/tanda-02/sonido.brakvo): frecuencia,
// envolvente, melodía sembrada, ritmo y parámetros de efecto. Todo lo que
// hace sonar un juego (nota, tono, efecto_sonido, secuencia, silencio,
// volumen, parar, cuantos_sonidos, duracion_sonido, frecuencia, midi,
// musica, musica_parar, efectos) vivía solo en el motor web.
//
// Aquí se portan esas funciones a Go, sin quitar ni cambiar las cinco
// puras. El contrato es el mismo de la web: el programa no toca audio,
// empuja comandos a una lista y el host los toca con docs/brakvo-sonido.js.
// Misma corrida, mismos comandos: eso lo prueba sonido_juego_test.go contra
// el motor web usando cli/testdata/sonido-paridad.json.
//
// Comandos (los produce el motor, no se escriben a mano):
//
//	['n', midi, ms, vol, forma, inicio?]  nota por número MIDI
//	['t', hz, ms, vol, forma, inicio?]    tono por frecuencia
//	['s', ms]                             silencio (avanza el cursor)
//	['v', vol]                            volumen maestro
//	['x']                                 parar todo
//	['m', vol, bpm]                       música de fondo
//	['mx']                                parar la música

import (
	"math"
	"regexp"
	"strconv"
	"strings"
)

const maxSonidos = 4000

// estadoSonido: comandos acumulados en la corrida y cursor en ms (dónde cae
// el próximo comando). Igual que ctx.sonido en el motor web.
type estadoSonido struct {
	comandos []any
	cursor   float64
}

func (in *interp) sonidoDe() *estadoSonido {
	if in.sonido == nil {
		in.sonido = &estadoSonido{}
	}
	return in.sonido
}

// sonidoCoger devuelve el instante (ms) donde cae el próximo comando y
// avanza el cursor.
func sonidoCoger(s *estadoSonido, ms float64) float64 {
	inicio := s.cursor
	s.cursor = inicio + ms
	return inicio
}

var formasSonido = map[string]string{
	"cuadrada": "square", "square": "square", "pulso": "square",
	"triangular": "triangle", "triangulo": "triangle", "triangle": "triangle",
	"seno": "sine", "sine": "sine", "suave": "sine",
	"sierra": "sawtooth", "sawtooth": "sawtooth", "diente": "sawtooth",
	"ruido": "noise", "noise": "noise", "percusion": "noise",
}

var nombresNota = map[string]int{"do": 0, "re": 2, "mi": 4, "fa": 5, "sol": 7, "la": 9, "si": 11, "c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}

var reNotaMIDI = regexp.MustCompile(`^(do|re|mi|fa|sol|la|si|[a-g])([#b]?)(-?\d)$`)

// efectoPreset: un efecto de juego es una lista de pasos; cada paso es
// [comando, valor, ms, volumen, forma, inicio relativo ms].
type efectoPreset struct {
	nombre string
	pasos  [][]any
}

// efectosSonido en el mismo orden que la web (efectos() los devuelve así).
var efectosSonido = []efectoPreset{
	{"moneda", [][]any{
		{"t", 988.0, 70.0, 0.35, "square", 0},
		{"t", 1319.0, 110.0, 0.35, "square", 70},
	}},
	{"punto", [][]any{
		{"t", 880.0, 45.0, 0.3, "square", 0},
	}},
	{"salto", [][]any{
		{"t", 392.0, 70.0, 0.3, "triangle", 0},
		{"t", 587.0, 90.0, 0.3, "triangle", 60},
	}},
	{"golpe", [][]any{
		{"t", 120.0, 140.0, 0.5, "noise", 0},
	}},
	{"repartir", [][]any{
		{"t", 320.0, 40.0, 0.22, "noise", 0},
	}},
	{"carta", [][]any{
		{"t", 440.0, 55.0, 0.3, "triangle", 0},
	}},
	{"nivel", [][]any{
		{"t", 523.0, 80.0, 0.3, "triangle", 0},
		{"t", 659.0, 80.0, 0.3, "triangle", 80},
		{"t", 784.0, 120.0, 0.3, "triangle", 160},
	}},
	{"error", [][]any{
		{"t", 220.0, 130.0, 0.4, "sawtooth", 0},
		{"t", 165.0, 160.0, 0.4, "sawtooth", 130},
	}},
	{"victoria", [][]any{
		{"t", 523.0, 90.0, 0.35, "square", 0},
		{"t", 659.0, 90.0, 0.35, "square", 90},
		{"t", 784.0, 90.0, 0.35, "square", 180},
		{"t", 1047.0, 200.0, 0.35, "square", 270},
	}},
	{"derrota", [][]any{
		{"t", 392.0, 140.0, 0.35, "sawtooth", 0},
		{"t", 330.0, 140.0, 0.35, "sawtooth", 140},
		{"t", 262.0, 220.0, 0.35, "sawtooth", 280},
	}},
	{"ficha", [][]any{
		{"t", 240.0, 30.0, 0.3, "noise", 0},
		{"t", 1200.0, 25.0, 0.18, "square", 18},
	}},
	{"doblar", [][]any{
		{"t", 523.0, 70.0, 0.32, "square", 0},
		{"t", 784.0, 70.0, 0.32, "square", 70},
		{"t", 1047.0, 120.0, 0.32, "square", 140},
	}},
	{"fuego", [][]any{
		{"t", 180.0, 60.0, 0.25, "noise", 0},
		{"t", 720.0, 90.0, 0.2, "sawtooth", 60},
	}},
}

// efectoPorNombre busca el preset por nombre normalizado (sin acentos,
// minúsculas), como normWord en la web.
func efectoPorNombre(nombre string) *efectoPreset {
	clave := normWord(nombre)
	for i := range efectosSonido {
		if efectosSonido[i].nombre == clave {
			return &efectosSonido[i]
		}
	}
	return nil
}

func nombresEfectos() []string {
	out := make([]string, len(efectosSonido))
	for i, e := range efectosSonido {
		out[i] = e.nombre
	}
	return out
}

// sonidoNum valida un número dentro del rango, con el mensaje de la web.
func sonidoNum(nombre string, v any, p pos, minimo, maximo float64) (float64, error) {
	n, err := needNum(nombre, v, p)
	if err != nil {
		return 0, err
	}
	if math.IsNaN(n) || math.IsInf(n, 0) {
		return 0, errfAt(p, "%s: el número no es válido", "%s: invalid number", nombre, nombre)
	}
	if n < minimo || n > maximo {
		return 0, errfAt(p, "%s: el valor va de %s a %s (dio %s)",
			"%s: value goes from %s to %s (got %s)",
			nombre, numeroTexto(minimo), numeroTexto(maximo), numeroTexto(n))
	}
	return n, nil
}

func numeroTexto(f float64) string {
	return formatValue(numResult(f))
}

// formaSonido traduce el nombre de la forma a la que entiende el reproductor.
func formaSonido(nombre string, v any, p pos) (string, error) {
	s, err := needStr(nombre, v, p)
	if err != nil {
		return "", err
	}
	clave := normWord(strings.TrimSpace(s))
	forma, ok := formasSonido[clave]
	if !ok {
		return "", errfAt(p, "%s: forma no válida %q. Usa cuadrada, triangular, seno, sierra o ruido",
			"%s: invalid shape %q. Use square, triangle, sine, sawtooth or noise", nombre, clave)
	}
	return forma, nil
}

// sonidoEmpujar agrega un comando a la lista, con el tope de la web.
func sonidoEmpujar(in *interp, cmd []any, p pos) (any, error) {
	s := in.sonidoDe()
	if len(s.comandos) >= maxSonidos {
		return nil, errfAt(p, "Demasiados sonidos (máximo %d por corrida). Toca menos notas o usa una secuencia.",
			"Too many sounds (max %d per run). Play fewer notes or use a sequence.", maxSonidos)
	}
	s.comandos = append(s.comandos, cmd)
	return nil, nil
}

// midiDeNota lee "do4", "la#3", "c4" y devuelve su número MIDI.
func midiDeNota(nombre string) (int, bool) {
	s := strings.ToLower(stripAccents(strings.TrimSpace(nombre)))
	m := reNotaMIDI.FindStringSubmatch(s)
	if m == nil {
		return 0, false
	}
	base := nombresNota[m[1]]
	switch m[2] {
	case "#":
		base++
	case "b":
		base--
	}
	octava, err := strconv.Atoi(m[3])
	if err != nil {
		return 0, false
	}
	return (octava+1)*12 + base, true
}

// sonidoDuracion: fin más lejano de la lista. Un silencio siempre empuja el
// final, porque es tiempo que suena en silencio.
func sonidoDuracion(comandos []any) float64 {
	fin, cursor := 0.0, 0.0
	for _, c := range comandos {
		cmd, ok := c.([]any)
		if !ok || len(cmd) == 0 {
			continue
		}
		tipo, _ := cmd[0].(string)
		switch tipo {
		case "n", "t":
			if len(cmd) < 3 {
				continue
			}
			ms, ok := toFloat(cmd[2])
			if !ok {
				continue
			}
			inicio := cursor
			if len(cmd) > 5 {
				if v, ok := toFloat(cmd[5]); ok {
					inicio = v
				}
			}
			if inicio+ms > fin {
				fin = inicio + ms
			}
			if len(cmd) <= 5 {
				cursor = inicio + ms
			}
		case "s":
			if len(cmd) < 2 {
				continue
			}
			ms, ok := toFloat(cmd[1])
			if !ok {
				continue
			}
			fin += ms
			cursor = fin
		}
	}
	return fin
}

// argumento opcional: valor por defecto cuando no viene.
func sonidoOpcNum(args []any, i int, porDefecto float64, nombre string, p pos, minimo, maximo float64) (float64, error) {
	if len(args) <= i {
		return porDefecto, nil
	}
	return sonidoNum(nombre, args[i], p, minimo, maximo)
}

var libSonidoJuegoFuncs []libFunc

func init() {
	libSonidoJuegoFuncs = []libFunc{
		{"nota", "note", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("nota/note", args, 1, 5, p); err != nil {
				return nil, err
			}
			midi, err := sonidoNum("nota: el número MIDI", args[0], p, 0, 127)
			if err != nil {
				return nil, err
			}
			ms, err := sonidoOpcNum(args, 1, 200, "nota: la duración en ms", p, 1, 10000)
			if err != nil {
				return nil, err
			}
			vol, err := sonidoOpcNum(args, 2, 0.35, "nota: el volumen", p, 0, 1)
			if err != nil {
				return nil, err
			}
			forma := "square"
			if len(args) > 3 {
				if forma, err = formaSonido("nota/note", args[3], p); err != nil {
					return nil, err
				}
			}
			s := in.sonidoDe()
			cmd := []any{"n", numResult(midi), numResult(ms), numResult(vol), forma}
			if len(args) > 4 {
				inicio, err := sonidoNum("nota: el inicio en ms", args[4], p, 0, 600000)
				if err != nil {
					return nil, err
				}
				cmd = append(cmd, numResult(inicio))
				if inicio+ms > s.cursor {
					s.cursor = inicio + ms
				}
			} else {
				cmd = append(cmd, numResult(sonidoCoger(s, ms)))
			}
			return sonidoEmpujar(in, cmd, p)
		}},
		{"tono", "tone", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tono/tone", args, 1, 5, p); err != nil {
				return nil, err
			}
			hz, err := sonidoNum("tono: la frecuencia", args[0], p, 20, 20000)
			if err != nil {
				return nil, err
			}
			ms, err := sonidoOpcNum(args, 1, 200, "tono: la duración en ms", p, 1, 10000)
			if err != nil {
				return nil, err
			}
			vol, err := sonidoOpcNum(args, 2, 0.35, "tono: el volumen", p, 0, 1)
			if err != nil {
				return nil, err
			}
			forma := "square"
			if len(args) > 3 {
				if forma, err = formaSonido("tono/tone", args[3], p); err != nil {
					return nil, err
				}
			}
			s := in.sonidoDe()
			cmd := []any{"t", numResult(hz), numResult(ms), numResult(vol), forma}
			if len(args) > 4 {
				inicio, err := sonidoNum("tono: el inicio en ms", args[4], p, 0, 600000)
				if err != nil {
					return nil, err
				}
				cmd = append(cmd, numResult(inicio))
				if inicio+ms > s.cursor {
					s.cursor = inicio + ms
				}
			} else {
				cmd = append(cmd, numResult(sonidoCoger(s, ms)))
			}
			return sonidoEmpujar(in, cmd, p)
		}},
		{"efecto_sonido", "play_effect", func(in *interp, args []any, p pos) (any, error) {
			// Presets de juego: moneda, punto, salto, golpe, repartir, carta,
			// nivel, error, victoria, derrota, ficha, doblar, fuego.
			if err := needArgs("efecto_sonido/play_effect", args, 1, 2, p); err != nil {
				return nil, err
			}
			texto, err := needStr("efecto_sonido/play_effect", args[0], p)
			if err != nil {
				return nil, err
			}
			preset := efectoPorNombre(texto)
			if preset == nil {
				return nil, errfAt(p, "efecto_sonido: no existe el efecto %q. Hay: %s",
					"play_effect: no such effect %q. Available: %s",
					normWord(strings.TrimSpace(texto)), strings.Join(nombresEfectos(), ", "))
			}
			vol, err := sonidoOpcNum(args, 1, 1, "efecto_sonido: el volumen", p, 0, 1)
			if err != nil {
				return nil, err
			}
			s := in.sonidoDe()
			base := s.cursor
			fin := base
			for _, paso := range preset.pasos {
				ms := toFloatOr(paso[2], 0)
				v := toFloatOr(paso[3], 1)
				inicioRel := toFloatOr(paso[5], 0)
				cmd := []any{paso[0], numResult(toFloatOr(paso[1], 0)), numResult(ms),
					numResult(math.Round(v*vol*1000) / 1000), paso[4], numResult(base + inicioRel)}
				if base+inicioRel+ms > fin {
					fin = base + inicioRel + ms
				}
				if _, err := sonidoEmpujar(in, cmd, p); err != nil {
					return nil, err
				}
			}
			s.cursor = fin
			return nil, nil
		}},
		{"secuencia", "sequence", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("secuencia/sequence", args, 1, 4, p); err != nil {
				return nil, err
			}
			notas, err := needList("secuencia/sequence", args[0], p)
			if err != nil {
				return nil, err
			}
			if len(notas) > 512 {
				return nil, errfAt(p, "secuencia: máximo 512 notas", "sequence: max 512 notes")
			}
			bpm, err := sonidoOpcNum(args, 1, 120, "secuencia: los bpm", p, 20, 400)
			if err != nil {
				return nil, err
			}
			vol, err := sonidoOpcNum(args, 2, 0.3, "secuencia: el volumen", p, 0, 1)
			if err != nil {
				return nil, err
			}
			forma := "square"
			if len(args) > 3 {
				if forma, err = formaSonido("secuencia/sequence", args[3], p); err != nil {
					return nil, err
				}
			}
			paso := math.Round(60000 / bpm)
			s := in.sonidoDe()
			inicio := s.cursor
			ms := math.Max(1, math.Round(paso*0.9))
			for _, nota := range notas {
				var midi int
				ok := false
				switch n := nota.(type) {
				case string:
					midi, ok = midiDeNota(n)
				default:
					if f, esNum := toFloat(nota); esNum {
						midi, ok = int(f), true
						if f < 0 || f > 127 {
							ok = false
						}
					}
				}
				if !ok || midi < 0 || midi > 127 {
					return nil, errfAt(p, "secuencia: cada nota es un número MIDI (0 a 127) o un nombre como \"do4\"",
						"sequence: each note is a MIDI number (0 to 127) or a name like \"c4\"")
				}
				if _, err := sonidoEmpujar(in, []any{"n", numResult(float64(midi)), numResult(ms), numResult(vol), forma, numResult(inicio)}, p); err != nil {
					return nil, err
				}
				inicio += paso
			}
			// el cursor queda al final de la última nota, no en la rejilla
			s.cursor = inicio - paso + ms
			return nil, nil
		}},
		{"silencio", "silence", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("silencio/silence", args, 1, 1, p); err != nil {
				return nil, err
			}
			ms, err := sonidoNum("silencio: la duración en ms", args[0], p, 1, 600000)
			if err != nil {
				return nil, err
			}
			sonidoCoger(in.sonidoDe(), ms)
			return sonidoEmpujar(in, []any{"s", numResult(ms)}, p)
		}},
		{"volumen", "volume", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("volumen/volume", args, 1, 1, p); err != nil {
				return nil, err
			}
			v, err := sonidoNum("volumen", args[0], p, 0, 1)
			if err != nil {
				return nil, err
			}
			return sonidoEmpujar(in, []any{"v", numResult(v)}, p)
		}},
		{"parar", "stop", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("parar/stop", args, 0, 0, p); err != nil {
				return nil, err
			}
			return sonidoEmpujar(in, []any{"x"}, p)
		}},
		{"cuantos_sonidos", "sound_count", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("cuantos_sonidos/sound_count", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(float64(len(in.sonidoDe().comandos))), nil
		}},
		{"duracion_sonido", "sound_duration", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("duracion_sonido/sound_duration", args, 0, 0, p); err != nil {
				return nil, err
			}
			return numResult(sonidoDuracion(in.sonidoDe().comandos)), nil
		}},
		{"frecuencia", "frequency", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("frecuencia/frequency", args, 1, 1, p); err != nil {
				return nil, err
			}
			midi, err := sonidoNum("frecuencia: el número MIDI", args[0], p, 0, 127)
			if err != nil {
				return nil, err
			}
			return numResult(math.Round(440*math.Pow(2, (midi-69)/12)*100) / 100), nil
		}},
		{"midi", "to_midi", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("midi/to_midi", args, 1, 1, p); err != nil {
				return nil, err
			}
			nombre, err := needStr("midi/to_midi", args[0], p)
			if err != nil {
				return nil, err
			}
			midi, ok := midiDeNota(nombre)
			if !ok {
				return nil, errfAt(p, "midi: no entiendo la nota %q. Usa \"do4\", \"la#3\" o \"c4\"",
					"to_midi: cannot read the note %q. Use \"c4\", \"a#3\" or \"do4\"", nombre)
			}
			return numResult(float64(midi)), nil
		}},
		{"musica", "music", func(in *interp, args []any, p pos) (any, error) {
			// Música de fondo por código: el programa solo dice a qué volumen
			// y a qué ritmo; el host la mantiene sonando entre corridas.
			if err := needArgs("musica/music", args, 0, 2, p); err != nil {
				return nil, err
			}
			vol, err := sonidoOpcNum(args, 0, 0.1, "musica: el volumen", p, 0, 1)
			if err != nil {
				return nil, err
			}
			bpm, err := sonidoOpcNum(args, 1, 92, "musica: los bpm", p, 40, 200)
			if err != nil {
				return nil, err
			}
			return sonidoEmpujar(in, []any{"m", numResult(vol), numResult(bpm)}, p)
		}},
		{"musica_parar", "music_stop", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("musica_parar/music_stop", args, 0, 0, p); err != nil {
				return nil, err
			}
			return sonidoEmpujar(in, []any{"mx"}, p)
		}},
		{"efectos", "effects", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("efectos/effects", args, 0, 0, p); err != nil {
				return nil, err
			}
			nombres := nombresEfectos()
			out := make([]any, len(nombres))
			for i, n := range nombres {
				out[i] = n
			}
			return out, nil
		}},
		{"comandos_sonido", "sound_commands", func(in *interp, args []any, p pos) (any, error) {
			// La lista que el host toca. En la web el host la recibe al
			// terminar la corrida; en el binario el programa puede pedirla.
			if err := needArgs("comandos_sonido/sound_commands", args, 0, 0, p); err != nil {
				return nil, err
			}
			comandos := in.sonidoDe().comandos
			out := make([]any, len(comandos))
			for i, c := range comandos {
				if cmd, ok := c.([]any); ok {
					out[i] = append([]any{}, cmd...)
					continue
				}
				out[i] = c
			}
			return out, nil
		}},
	}
}

// anexarSonidoJuego suma las funciones de sonido de juego al módulo
// "sonido" del binario, sin tocar las cinco puras que trae sonido.brakvo.
// Se llama desde registerLibs antes de armar el índice por nombre.
func anexarSonidoJuego() {
	for _, def := range libDefs {
		if def.es == "sonido" {
			def.funcs = append(def.funcs, libSonidoJuegoFuncs...)
			return
		}
	}
}

func toFloatOr(v any, porDefecto float64) float64 {
	// Los pasos de los efectos se escriben como constantes de Go (int sin
	// tipo) además de float64; toFloat solo conoce int64 y float64.
	if n, ok := v.(int); ok {
		return float64(n)
	}
	if f, ok := toFloat(v); ok {
		return f
	}
	return porDefecto
}
