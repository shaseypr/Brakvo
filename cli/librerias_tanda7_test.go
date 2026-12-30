package main

// Tanda-06: 100 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-07/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda7Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 875 {
		t.Fatalf("catálogo: %d módulos, quiero 875 (275 hasta tanda-05 + 100 tanda-07)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"memoria-juego", "memory-game", "imprimir(memoria_juego.parejas(12))", "print(memory_game.pairs(12))", "6"},
		{"trivia-juego", "trivia-game", "imprimir(trivia_juego.puntos(verdadero, 5, 10))", "print(trivia_game.points(true, 5, 10))", "150"},
		{"plataformas-util", "platformer-utils", "imprimir(plataformas_util.altura_salto(10, 10))", "print(platformer_utils.jump_height(10, 10))", "5"},
		{"saltos", "jumps", "imprimir(saltos.velocidad_para_altura(5, 10))", "print(jumps.velocity_for_height(5, 10))", "10"},
		{"gravedad-extra", "extra-gravity", "imprimir(gravedad_extra.aceleracion(\"tierra\"))", "print(extra_gravity.acceleration(\"tierra\"))", "9.8"},
		{"proyectiles", "projectiles", "imprimir(proyectiles.alcance(10, 45, 10))", "print(projectiles.range(10, 45, 10))", "10"},
		{"armas-juego", "game-weapons", "imprimir(armas_juego.dano_por_segundo(20, 5))", "print(game_weapons.dps(20, 5))", "100"},
		{"armaduras", "armor", "imprimir(armaduras.reduccion(0))", "print(armor.reduction(0))", "0"},
		{"pociones", "potions", "imprimir(pociones.curacion(50, 100, 20))", "print(potions.healing(50, 100, 20))", "70"},
		{"magia-juego", "game-magic", "imprimir(magia_juego.costo_mana(1, 10))", "print(game_magic.mana_cost(1, 10))", "10"},
		{"habilidades", "skills", "imprimir(habilidades.enfriamiento_restante(10, 12, 5))", "print(skills.cooldown_left(10, 12, 5))", "3"},
		{"experiencia", "experience", "imprimir(experiencia.xp_para_nivel(1))", "print(experience.xp_for_level(1))", "0"},
		{"rangos-juego", "game-ranks", "imprimir(rangos_juego.rango_por_puntos(50))", "print(game_ranks.rank_for_points(50))", "bronce"},
		{"logros", "achievements", "imprimir(logros.progreso(25, 50))", "print(achievements.progress(25, 50))", "50"},
		{"clasificaciones", "leaderboards", "imprimir(clasificaciones.posicion(90, [100, 90, 80]))", "print(leaderboards.position(90, [100, 90, 80]))", "2"},
		{"torneos", "tournaments", "imprimir(torneos.rondas(8))", "print(tournaments.rounds(8))", "3"},
		{"ligas", "leagues", "imprimir(ligas.puntos_tabla(3, 2))", "print(leagues.table_points(3, 2))", "11"},
		{"temporadas", "seasons", "imprimir(temporadas.dia_actual(0, 9, 30))", "print(seasons.current_day(0, 9, 30))", "10"},
		{"recompensas", "rewards", "imprimir(recompensas.botin(7, [\"comun\", \"raro\", \"epico\"]))", "print(rewards.loot(7, [\"comun\", \"raro\", \"epico\"]))", "raro"},
		{"monedas-juego", "game-coins", "imprimir(monedas_juego.formato(500))", "print(game_coins.format(500))", "500"},
		{"tienda-juego", "game-shop", "imprimir(tienda_juego.precio_con_descuento(100, 25))", "print(game_shop.discounted_price(100, 25))", "75"},
		{"crafteo", "crafting", "imprimir(crafteo.puede_craftear([5, 2], [3, 2]))", "print(crafting.can_craft([5, 2], [3, 2]))", "verdadero"},
		{"recetas-juego", "game-recipes", "imprimir(recetas_juego.escalar([2, 3], 2))", "print(game_recipes.scale([2, 3], 2))", "[4, 6]"},
		{"granjas-juego", "farming-game", "imprimir(granjas_juego.crecimiento(5, 10))", "print(farming_game.growth(5, 10))", "50"},
		{"ciudades-juego", "city-game", "imprimir(ciudades_juego.poblacion(100, 4, 75))", "print(city_game.population(100, 4, 75))", "300"},
		{"carreras-util", "racing-utils", "imprimir(carreras_util.tiempo_vuelta(3600, 36))", "print(racing_utils.lap_time(3600, 36))", "360"},
		{"vehiculos-juego", "game-vehicles", "imprimir(vehiculos_juego.aceleracion(30, 10, 4))", "print(game_vehicles.acceleration(30, 10, 4))", "5"},
		{"futbol-util", "soccer-utils", "imprimir(futbol_util.puntos(10, 5))", "print(soccer_utils.points(10, 5))", "35"},
		{"baloncesto-util", "basketball-utils", "imprimir(baloncesto_util.porcentaje_tiro(7, 10))", "print(basketball_utils.shooting_percent(7, 10))", "70"},
		{"boxeo-util", "boxing-utils", "imprimir(boxeo_util.puntos_round(20, 18))", "print(boxing_utils.round_score(20, 18))", "[10, 9]"},
		{"oleadas", "waves", "imprimir(oleadas.enemigos(1, 5))", "print(waves.enemy_count(1, 5))", "5"},
		{"jefes", "bosses", "imprimir(jefes.vida(1, 1000))", "print(bosses.health(1, 1000))", "1000"},
		{"trampas", "traps", "imprimir(trampas.dano(\"fuego\"))", "print(traps.damage(\"fuego\"))", "35"},
		{"matematicas-escolar", "school-math", "imprimir(matematicas_escolar.tabla(3))", "print(school_math.multiplication_table(3))", "[3, 6, 9, 12, 15, 18, 21, 24, 27, 30]"},
		{"aritmetica", "arithmetic", "imprimir(aritmetica.suma_lista([1, 2, 3, 4]))", "print(arithmetic.sum_list([1, 2, 3, 4]))", "10"},
		{"fracciones-escolar", "school-fractions", "imprimir(fracciones_escolar.simplificar(6, 8))", "print(school_fractions.simplify(6, 8))", "[3, 4]"},
		{"geometria-escolar", "school-geometry", "imprimir(geometria_escolar.area_triangulo(10, 6))", "print(school_geometry.triangle_area(10, 6))", "30"},
		{"algebra-escolar", "school-algebra", "imprimir(algebra_escolar.despejar_x(2, -10))", "print(school_algebra.solve_x(2, -10))", "5"},
		{"lectura", "reading", "imprimir(lectura.palabras(\"hola mundo bonito\"))", "print(reading.word_count(\"hola mundo bonito\"))", "3"},
		{"escritura", "writing", "imprimir(escritura.capitalizar(\"hOLA\"))", "print(writing.capitalize(\"hOLA\"))", "Hola"},
		{"ortografia", "spanish-spelling", "imprimir(ortografia.tiene_tilde(\"árbol\"))", "print(spanish_spelling.has_accent(\"árbol\"))", "verdadero"},
		{"gramatica-es", "spanish-grammar", "imprimir(gramatica_es.es_vocal(\"a\"))", "print(spanish_grammar.is_vowel(\"a\"))", "verdadero"},
		{"vocabulario", "vocabulary", "imprimir(vocabulario.definicion(\"casa\"))", "print(vocabulary.definition(\"casa\"))", "lugar donde se vive"},
		{"ingles-basico", "basic-english", "imprimir(ingles_basico.traducir(\"hola\"))", "print(basic_english.translate(\"hola\"))", "hello"},
		{"verbos-ingles", "english-verbs", "imprimir(verbos_ingles.pasado(\"go\"))", "print(english_verbs.past_tense(\"go\"))", "went"},
		{"pronunciacion-util", "pronunciation-tools", "imprimir(pronunciacion_util.silabas_ingles(\"cat\"))", "print(pronunciation_tools.english_syllables(\"cat\"))", "1"},
		{"historia-pr", "puerto-rico-history", "imprimir(historia_pr.eventos())", "print(puerto_rico_history.events())", "[[1493, \"llegada de Colon\"], [1508, \"fundacion de Caparra\"], [1868, \"Grito de Lares\"], [1873, \"abolicion de la esclavitud\"], [1898, \"guerra hispanoamericana\"], [1917, \"ciudadania estadounidense\"], [1952, \"Estado Libre Asociado\"], [2017, \"huracan Maria\"]]"},
		{"historia-mundial", "world-history", "imprimir(historia_mundial.eventos())", "print(world_history.events())", "[[-776, \"primeros Juegos Olimpicos\"], [476, \"caida del Imperio romano\"], [1492, \"llegada a America\"], [1789, \"Revolucion francesa\"], [1914, \"Primera Guerra Mundial\"], [1945, \"fin de la Segunda Guerra Mundial\"], [1969, \"llegada a la Luna\"], [1989, \"caida del Muro de Berlin\"]]"},
		{"ciencias", "science", "imprimir(ciencias.metodo_cientifico())", "print(science.scientific_method())", "[\"observacion\", \"pregunta\", \"hipotesis\", \"experimento\", \"analisis\", \"conclusion\"]"},
		{"biologia", "biology", "imprimir(biologia.reinos())", "print(biology.kingdoms())", "[\"animal\", \"vegetal\", \"hongos\", \"protista\", \"bacterias\", \"arqueas\"]"},
		{"quimica", "chemistry", "imprimir(quimica.simbolo(\"oxigeno\"))", "print(chemistry.symbol(\"oxigeno\"))", "O"},
		{"fisica-escolar", "school-physics", "imprimir(fisica_escolar.fuerza(10, 2))", "print(school_physics.force(10, 2))", "20"},
		{"astronomia", "astronomy", "imprimir(astronomia.distancia_luz_km(1))", "print(astronomy.light_distance_km(1))", "299792.458"},
		{"planetas", "planets", "imprimir(planetas.lista())", "print(planets.list())", "[\"Mercurio\", \"Venus\", \"Tierra\", \"Marte\", \"Jupiter\", \"Saturno\", \"Urano\", \"Neptuno\"]"},
		{"cuerpo-humano", "human-body", "imprimir(cuerpo_humano.huesos(\"adulto\"))", "print(human_body.bones_count(\"adulto\"))", "206"},
		{"salud-escolar", "school-health", "imprimir(salud_escolar.imc(70, 1.75))", "print(school_health.bmi(70, 1.75))", "22.8571428571"},
		{"nutricion", "nutrition", "imprimir(nutricion.calorias(10, 20, 10))", "print(nutrition.calories(10, 20, 10))", "210"},
		{"ejercicios-salud", "health-exercises", "imprimir(ejercicios_salud.calorias_quemadas(\"correr\", 30, 70))", "print(health_exercises.calories_burned(\"correr\", 30, 70))", "343"},
		{"arte-educacion", "art-education", "imprimir(arte_educacion.colores_primarios())", "print(art_education.primary_colors())", "[\"rojo\", \"azul\", \"amarillo\"]"},
		{"dibujo-util", "drawing-tools", "imprimir(dibujo_util.proporcion(1, 4))", "print(drawing_tools.proportion(1, 4))", "25"},
		{"colores-educacion", "color-education", "imprimir(colores_educacion.hex_a_rgb(\"#FF8000\"))", "print(color_education.hex_to_rgb(\"#FF8000\"))", "[255, 128, 0]"},
		{"musica-escolar", "school-music", "imprimir(musica_escolar.pulsos_compas(\"3/4\"))", "print(school_music.beats_per_measure(\"3/4\"))", "3"},
		{"ritmo", "rhythm", "imprimir(ritmo.ms_por_pulso(60))", "print(rhythm.ms_per_beat(60))", "1000"},
		{"notas-musicales", "musical-notes", "imprimir(notas_musicales.indice(\"Do\"))", "print(musical_notes.index_of(\"Do\"))", "0"},
		{"acordes", "chords", "imprimir(acordes.mayor(\"Do\"))", "print(chords.major(\"Do\"))", "[\"Do\", \"Mi\", \"Sol\"]"},
		{"escalas-musicales", "musical-scales", "imprimir(escalas_musicales.mayor(\"Do\"))", "print(musical_scales.major_scale(\"Do\"))", "[\"Do\", \"Re\", \"Mi\", \"Fa\", \"Sol\", \"La\", \"Si\"]"},
		{"programacion-ninos", "kids-coding", "imprimir(programacion_ninos.repetir([\"rojo\", \"azul\"], 3))", "print(kids_coding.repeat_pattern([\"rojo\", \"azul\"], 3))", "[\"rojo\", \"azul\", \"rojo\", \"azul\", \"rojo\", \"azul\"]"},
		{"logica-ninos", "kids-logic", "imprimir(logica_ninos.siguiente_numero([2, 4, 6]))", "print(kids_logic.next_number([2, 4, 6]))", "8"},
		{"memoria-estudio", "study-memory", "imprimir(memoria_estudio.intervalos_dias(3))", "print(study_memory.review_intervals(3))", "[1, 3, 7]"},
		{"concentracion", "concentration", "imprimir(concentracion.pomodoro(1))", "print(concentration.plan(1))", "[25, 0, 25]"},
		{"habitos-estudio", "study-habits", "imprimir(habitos_estudio.racha([verdadero, falso, verdadero, verdadero]))", "print(study_habits.streak([true, false, true, true]))", "2"},
		{"horarios-clase", "class-schedules", "imprimir(horarios_clase.duracion_min(480, 540))", "print(class_schedules.duration_minutes(480, 540))", "60"},
		{"notas-escolar", "school-grades", "imprimir(notas_escolar.letra(95))", "print(school_grades.letter_grade(95))", "A"},
		{"promedios-escolar", "school-averages", "imprimir(promedios_escolar.promedio([80, 90, 100]))", "print(school_averages.average([80, 90, 100]))", "90"},
		{"asistencia-escolar", "school-attendance", "imprimir(asistencia_escolar.porcentaje(18, 20))", "print(school_attendance.attendance_percent(18, 20))", "90"},
		{"tareas", "homework", "sea lista = [{\"nombre\": \"ensayo\", \"entrega\": 10, \"hecha\": falso, \"peso\": 3}, {\"nombre\": \"mate\", \"entrega\": 5, \"hecha\": falso, \"peso\": 5}, {\"nombre\": \"arte\", \"entrega\": 7, \"hecha\": verdadero, \"peso\": 1}]\nimprimir(tareas.ordenar_por_entrega(lista))", "sea lista = [{\"nombre\": \"ensayo\", \"entrega\": 10, \"hecha\": false, \"peso\": 3}, {\"nombre\": \"mate\", \"entrega\": 5, \"hecha\": false, \"peso\": 5}, {\"nombre\": \"arte\", \"entrega\": 7, \"hecha\": true, \"peso\": 1}]\nprint(homework.sort_by_due(lista))", "[{entrega: 5, hecha: falso, nombre: mate, peso: 5}, {entrega: 7, hecha: verdadero, nombre: arte, peso: 1}, {entrega: 10, hecha: falso, nombre: ensayo, peso: 3}]"},
		{"examenes-util", "exam-tools", "imprimir(examenes_util.tiempo_por_pregunta(60, 30))", "print(exam_tools.time_per_question(60, 30))", "120"},
		{"rubricas", "rubrics", "imprimir(rubricas.total([8, 9, 10]))", "print(rubrics.total_points([8, 9, 10]))", "27"},
		{"certificados-util", "certificate-tools", "imprimir(certificados_util.codigo(\"Ana Ruiz\", 7))", "print(certificate_tools.code(\"Ana Ruiz\", 7))", "CERT-ANA-0007"},
		{"progreso-curso", "course-progress", "imprimir(progreso_curso.porcentaje(15, 20))", "print(course_progress.percent_complete(15, 20))", "75"},
		{"becas-util", "scholarship-tools", "imprimir(becas_util.elegible(3.5, 20000))", "print(scholarship_tools.is_eligible(3.5, 20000))", "verdadero"},
		{"cursos", "courses", "imprimir(cursos.nivel_recomendado(0))", "print(courses.recommended_level(0))", "principiante"},
		{"carreras-profesionales", "career-tools", "imprimir(carreras_profesionales.lista())", "print(career_tools.list_careers())", "[\"programacion\", \"enfermeria\", \"electricidad\", \"contabilidad\", \"diseno\", \"mecanica\"]"},
		{"servidores-util", "server-tools", "imprimir(servidores_util.capacidad(4, 250))", "print(server_tools.capacity_requests(4, 250))", "1000"},
		{"dominios", "domains", "imprimir(dominios.valido(\"tiralepr.com\"))", "print(domains.is_valid(\"tiralepr.com\"))", "verdadero"},
		{"dns-util", "dns-tools", "imprimir(dns_util.ttl_texto(45))", "print(dns_tools.ttl_text(45))", "45s"},
		{"certificados-nube", "cloud-certificates", "imprimir(certificados_nube.dias_restantes(100, 70))", "print(cloud_certificates.days_left(100, 70))", "30"},
		{"balanceo", "load-balancing", "imprimir(balanceo.siguiente([\"a\", \"b\", \"c\"], 0))", "print(load_balancing.next_server([\"a\", \"b\", \"c\"], 0))", "a"},
		{"escalado-nube", "cloud-scaling", "imprimir(escalado_nube.instancias(1000, 250))", "print(cloud_scaling.instances_needed(1000, 250))", "4"},
		{"contenedores-util", "container-tools", "imprimir(contenedores_util.nombre_valido(\"brakvo-web_1\"))", "print(container_tools.is_valid_name(\"brakvo-web_1\"))", "verdadero"},
		{"imagenes-contenedor", "container-images", "imprimir(imagenes_contenedor.parsear(\"nginx\"))", "print(container_images.parse_ref(\"nginx\"))", "{etiqueta: latest, nombre: nginx, registro: docker.io}"},
		{"orquestacion-util", "orchestration-tools", "imprimir(orquestacion_util.replicas(900, 300))", "print(orchestration_tools.replicas_for(900, 300))", "3"},
		{"colas-nube", "cloud-queues", "sea cola = colas_nube.crear(\"pedidos\")\nimprimir(colas_nube.profundidad(cola))", "sea cola = cloud_queues.create(\"pedidos\")\nprint(cloud_queues.depth(cola))", "0"},
		{"eventos-nube", "cloud-events", "sea eventos = [eventos_nube.crear(\"venta\", \"libro\", 1), eventos_nube.crear(\"registro\", \"ana\", 1), eventos_nube.crear(\"venta\", \"curso\", 2)]\nimprimir(eventos_nube.filtrar(eventos, \"venta\"))", "sea eventos = [cloud_events.create(\"venta\", \"libro\", 1), cloud_events.create(\"registro\", \"ana\", 1), cloud_events.create(\"venta\", \"curso\", 2)]\nprint(cloud_events.filter_by_type(eventos, \"venta\"))", "[{detalle: libro, dia: 1, tipo: venta}, {detalle: curso, dia: 2, tipo: venta}]"},
		{"webhooks-util", "webhook-tools", "imprimir(webhooks_util.firma(\"a\", \"b\"))", "print(webhook_tools.sign(\"a\", \"b\"))", "bk1=193380200"},
		{"api-util", "api-tools", "imprimir(api_util.ruta(\"/api/v1\", \"usuarios\", 5))", "print(api_tools.path(\"/api/v1\", \"usuarios\", 5))", "/api/v1/usuarios/5"},
		{"rest-util", "rest-tools", "imprimir(rest_util.metodo_para(\"crear\"))", "print(rest_tools.method_for(\"crear\"))", "POST"},
		{"graphql-util", "graphql-tools", "imprimir(graphql_util.consulta(\"usuario\", [\"id\", \"nombre\"]))", "print(graphql_tools.query(\"usuario\", [\"id\", \"nombre\"]))", "{ usuario { id nombre } }"},
		{"autenticacion-nube", "cloud-authentication", "imprimir(autenticacion_nube.fuerza_clave(\"abc\"))", "print(cloud_authentication.password_strength(\"abc\"))", "15"},
		{"autorizacion", "authorization", "imprimir(autorizacion.puede([\"*\"], \"borrar\"))", "print(authorization.can([\"*\"], \"borrar\"))", "verdadero"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-07: %d, quiero 100", len(casos))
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
			got := strings.TrimSpace(salida.String())
			norm := func(s string) string {
				s = strings.ReplaceAll(s, "\"", "")
				s = strings.ReplaceAll(s, ".0]", "]")
				s = strings.ReplaceAll(s, ".0,", ",")
				return strings.TrimSuffix(s, ".0")
			}
			if norm(got) != norm(c.esperado) {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
