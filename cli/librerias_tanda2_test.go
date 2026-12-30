package main

// Tanda-02: 25 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-02/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda2Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 275 {
		t.Fatalf("catálogo: %d módulos, quiero 275 (25 tanda-01 + 25 tanda-02 + 25 tanda-03)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"graficas-matematicas", "math-graphics", "imprimir(graficas_matematicas.altura_terreno(0, 0, 0))", "print(math_graphics.terrain_height(0, 0, 0))", "2"},
		{"motor-juegos", "game-engine", "imprimir(motor_juegos.plantilla_nivel(42)[\"monedas\"])", "print(game_engine.level_template(42)[\"monedas\"])", "18"},
		{"ultra", "ultra", "imprimir(ultra.niebla(2, 0.5))", "print(ultra.fog(2, 0.5))", "0.5"},
		{"fisica", "physics", "imprimir(fisica.impulso(2, 3))", "print(physics.momentum(2, 3))", "6"},
		{"sonido", "sound", "imprimir(sonido.frecuencia_nota(69))", "print(sound.note_frequency(69))", "440"},
		{"formularios", "forms", "imprimir(formularios.resumen_errores([]))", "print(forms.error_summary([]))", "Sin errores"},
		{"base-datos", "database", "sea t = base_datos.insertar(base_datos.tabla_nueva(\"c\"), {\"id\": 1})\nimprimir(base_datos.contar(t))", "let t = database.insert(database.new_table(\"c\"), {\"id\": 1})\nprint(database.count_rows(t))", "1"},
		{"mapas-lugares", "places", "imprimir(mapas_lugares.punto_medio(18, -66, 19, -65)[\"lat\"])", "print(places.midpoint(18, -66, 19, -65)[\"lat\"])", "18.5"},
		{"nube-funciones", "cloud-functions", "imprimir(nube_funciones.reintento_espera(3))", "print(cloud_functions.retry_wait(3))", "8"},
		{"malla-continua", "continuous-mesh", "imprimir(largo(malla_continua.huesos()))", "print(largo(continuous_mesh.bones()))", "17"},
		{"animacion-huesos", "bone-animation", "imprimir(animacion_huesos.pose_apuntar(0)[\"hombro\"])", "print(bone_animation.aim_pose(0)[\"hombro\"])", "0"},
		{"ik", "inverse-kinematics", "imprimir(ik.resolver_dos_huesos(1, 0, 1, 1)[\"mano\"][\"x\"])", "print(inverse_kinematics.solve_two_bones(1, 0, 1, 1)[\"mano\"][\"x\"])", "1"},
		{"cara-viva", "living-face", "imprimir(cara_viva.parpadeo(1, 7)[\"apertura\"])", "print(living_face.blink(1, 7)[\"apertura\"])", "1"},
		{"fisica-secundaria", "secondary-physics", "imprimir(fisica_secundaria.rebote_ropa(2, 0.5)[\"velocidad\"])", "print(secondary_physics.cloth_bounce(2, 0.5)[\"velocidad\"])", "1.6"},
		{"exportar", "export", "imprimir(exportar.nombre_archivo(\"Mi Juego\", \"apk\"))", "print(export.file_name(\"Mi Juego\", \"apk\"))", "mi-juego.apk"},
		{"conjuntos", "sets", "imprimir(conjuntos.union([1, 2], [2, 3]))", "print(sets.union([1, 2], [2, 3]))", "[1, 2, 3]"},
		{"colas", "queues", "sea c = colas.encolar(colas.cola_nueva(), 7)\nimprimir(colas.frente(c))", "let c = queues.enqueue(queues.new_queue(), 7)\nprint(queues.front(c))", "7"},
		{"pilas", "stacks", "sea p = pilas.apilar(pilas.pila_nueva(), 9)\nimprimir(pilas.cima(p))", "let p = stacks.push(stacks.new_stack(), 9)\nprint(stacks.top(p))", "9"},
		{"grafos", "graphs", "sea g = grafos.grafo_nuevo()\ngrafos.agregar_arista(g, \"a\", \"b\")\nimprimir(grafos.grado(g, \"a\"))", "let g = graphs.new_graph()\ngraphs.add_edge(g, \"a\", \"b\")\nprint(graphs.degree(g, \"a\"))", "1"},
		{"busqueda", "searching", "imprimir(busqueda.binaria([1, 3, 5], 3))", "print(searching.binary_search([1, 3, 5], 3))", "1"},
		{"geometria", "geometry", "imprimir(geometria.hipotenusa(3, 4))", "print(geometry.hypotenuse(3, 4))", "5"},
		{"matrices", "matrix", "imprimir(matrices.identidad(2)[1][1])", "print(matrix.identity(2)[1][1])", "1"},
		{"fracciones", "fractions", "imprimir(fracciones.simplificar(6, 8)[\"numerador\"])", "print(fractions.simplify(6, 8)[\"numerador\"])", "3"},
		{"unidades", "units", "imprimir(unidades.celsius_a_fahrenheit(100))", "print(units.celsius_to_fahrenheit(100))", "212"},
		{"duracion", "duration", "imprimir(duracion.formato_reloj(3723))", "print(duration.clock_format(3723))", "01:02:03"},
	}
	if len(casos) != 25 {
		t.Fatalf("sondas tanda-02: %d, quiero 25", len(casos))
	}
	for _, c := range casos {
		for _, ruta := range []struct{ nombre, src string }{
			{"ES", "// brakvo:es\nusar \"" + c.es + "\"\n" + c.codigoES},
			{"EN", "use \"" + c.en + "\"\n" + c.codigoEN},
		} {
			var salida, errores bytes.Buffer
			codigo, err := runSource(ruta.src, &salida, &errores, nil)
			if err != nil || codigo != 0 {
				t.Errorf("%s %s: codigo=%d err=%v salida=%q", c.es, ruta.nombre, codigo, err, salida.String())
				continue
			}
			if got := strings.TrimSpace(salida.String()); got != c.esperado {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
