/* Pruebas tanda-07: 100 librerías escritas en Brakvo puro
   (librerias/tanda-07/*.brakvo), embebidas en web/CLI/compilado.
   Verifica catálogo (975 módulos), que cada módulo importa en ES y EN
   y que una sonda real da el mismo resultado en ambos idiomas.
   Las pruebas de cada librería viven en su .brakvo: brakvo probar. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;

assert.equal(Brakvo.modules.length, 1275, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-07');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
 "memoria-juego": [
  "imprimir(memoria_juego.parejas(12))",
  "print(memory_game.pairs(12))"
 ],
 "trivia-juego": [
  "imprimir(trivia_juego.puntos(verdadero, 5, 10))",
  "print(trivia_game.points(true, 5, 10))"
 ],
 "plataformas-util": [
  "imprimir(plataformas_util.altura_salto(10, 10))",
  "print(platformer_utils.jump_height(10, 10))"
 ],
 "saltos": [
  "imprimir(saltos.velocidad_para_altura(5, 10))",
  "print(jumps.velocity_for_height(5, 10))"
 ],
 "gravedad-extra": [
  "imprimir(gravedad_extra.aceleracion(\"tierra\"))",
  "print(extra_gravity.acceleration(\"tierra\"))"
 ],
 "proyectiles": [
  "imprimir(proyectiles.alcance(10, 45, 10))",
  "print(projectiles.range(10, 45, 10))"
 ],
 "armas-juego": [
  "imprimir(armas_juego.dano_por_segundo(20, 5))",
  "print(game_weapons.dps(20, 5))"
 ],
 "armaduras": [
  "imprimir(armaduras.reduccion(0))",
  "print(armor.reduction(0))"
 ],
 "pociones": [
  "imprimir(pociones.curacion(50, 100, 20))",
  "print(potions.healing(50, 100, 20))"
 ],
 "magia-juego": [
  "imprimir(magia_juego.costo_mana(1, 10))",
  "print(game_magic.mana_cost(1, 10))"
 ],
 "habilidades": [
  "imprimir(habilidades.enfriamiento_restante(10, 12, 5))",
  "print(skills.cooldown_left(10, 12, 5))"
 ],
 "experiencia": [
  "imprimir(experiencia.xp_para_nivel(1))",
  "print(experience.xp_for_level(1))"
 ],
 "rangos-juego": [
  "imprimir(rangos_juego.rango_por_puntos(50))",
  "print(game_ranks.rank_for_points(50))"
 ],
 "logros": [
  "imprimir(logros.progreso(25, 50))",
  "print(achievements.progress(25, 50))"
 ],
 "clasificaciones": [
  "imprimir(clasificaciones.posicion(90, [100, 90, 80]))",
  "print(leaderboards.position(90, [100, 90, 80]))"
 ],
 "torneos": [
  "imprimir(torneos.rondas(8))",
  "print(tournaments.rounds(8))"
 ],
 "ligas": [
  "imprimir(ligas.puntos_tabla(3, 2))",
  "print(leagues.table_points(3, 2))"
 ],
 "temporadas": [
  "imprimir(temporadas.dia_actual(0, 9, 30))",
  "print(seasons.current_day(0, 9, 30))"
 ],
 "recompensas": [
  "imprimir(recompensas.botin(7, [\"comun\", \"raro\", \"epico\"]))",
  "print(rewards.loot(7, [\"comun\", \"raro\", \"epico\"]))"
 ],
 "monedas-juego": [
  "imprimir(monedas_juego.formato(500))",
  "print(game_coins.format(500))"
 ],
 "tienda-juego": [
  "imprimir(tienda_juego.precio_con_descuento(100, 25))",
  "print(game_shop.discounted_price(100, 25))"
 ],
 "crafteo": [
  "imprimir(crafteo.puede_craftear([5, 2], [3, 2]))",
  "print(crafting.can_craft([5, 2], [3, 2]))"
 ],
 "recetas-juego": [
  "imprimir(recetas_juego.escalar([2, 3], 2))",
  "print(game_recipes.scale([2, 3], 2))"
 ],
 "granjas-juego": [
  "imprimir(granjas_juego.crecimiento(5, 10))",
  "print(farming_game.growth(5, 10))"
 ],
 "ciudades-juego": [
  "imprimir(ciudades_juego.poblacion(100, 4, 75))",
  "print(city_game.population(100, 4, 75))"
 ],
 "carreras-util": [
  "imprimir(carreras_util.tiempo_vuelta(3600, 36))",
  "print(racing_utils.lap_time(3600, 36))"
 ],
 "vehiculos-juego": [
  "imprimir(vehiculos_juego.aceleracion(30, 10, 4))",
  "print(game_vehicles.acceleration(30, 10, 4))"
 ],
 "futbol-util": [
  "imprimir(futbol_util.puntos(10, 5))",
  "print(soccer_utils.points(10, 5))"
 ],
 "baloncesto-util": [
  "imprimir(baloncesto_util.porcentaje_tiro(7, 10))",
  "print(basketball_utils.shooting_percent(7, 10))"
 ],
 "boxeo-util": [
  "imprimir(boxeo_util.puntos_round(20, 18))",
  "print(boxing_utils.round_score(20, 18))"
 ],
 "oleadas": [
  "imprimir(oleadas.enemigos(1, 5))",
  "print(waves.enemy_count(1, 5))"
 ],
 "jefes": [
  "imprimir(jefes.vida(1, 1000))",
  "print(bosses.health(1, 1000))"
 ],
 "trampas": [
  "imprimir(trampas.dano(\"fuego\"))",
  "print(traps.damage(\"fuego\"))"
 ],
 "matematicas-escolar": [
  "imprimir(matematicas_escolar.tabla(3))",
  "print(school_math.multiplication_table(3))"
 ],
 "aritmetica": [
  "imprimir(aritmetica.suma_lista([1, 2, 3, 4]))",
  "print(arithmetic.sum_list([1, 2, 3, 4]))"
 ],
 "fracciones-escolar": [
  "imprimir(fracciones_escolar.simplificar(6, 8))",
  "print(school_fractions.simplify(6, 8))"
 ],
 "geometria-escolar": [
  "imprimir(geometria_escolar.area_triangulo(10, 6))",
  "print(school_geometry.triangle_area(10, 6))"
 ],
 "algebra-escolar": [
  "imprimir(algebra_escolar.despejar_x(2, -10))",
  "print(school_algebra.solve_x(2, -10))"
 ],
 "lectura": [
  "imprimir(lectura.palabras(\"hola mundo bonito\"))",
  "print(reading.word_count(\"hola mundo bonito\"))"
 ],
 "escritura": [
  "imprimir(escritura.capitalizar(\"hOLA\"))",
  "print(writing.capitalize(\"hOLA\"))"
 ],
 "ortografia": [
  "imprimir(ortografia.tiene_tilde(\"árbol\"))",
  "print(spanish_spelling.has_accent(\"árbol\"))"
 ],
 "gramatica-es": [
  "imprimir(gramatica_es.es_vocal(\"a\"))",
  "print(spanish_grammar.is_vowel(\"a\"))"
 ],
 "vocabulario": [
  "imprimir(vocabulario.definicion(\"casa\"))",
  "print(vocabulary.definition(\"casa\"))"
 ],
 "ingles-basico": [
  "imprimir(ingles_basico.traducir(\"hola\"))",
  "print(basic_english.translate(\"hola\"))"
 ],
 "verbos-ingles": [
  "imprimir(verbos_ingles.pasado(\"go\"))",
  "print(english_verbs.past_tense(\"go\"))"
 ],
 "pronunciacion-util": [
  "imprimir(pronunciacion_util.silabas_ingles(\"cat\"))",
  "print(pronunciation_tools.english_syllables(\"cat\"))"
 ],
 "historia-pr": [
  "imprimir(historia_pr.eventos())",
  "print(puerto_rico_history.events())"
 ],
 "historia-mundial": [
  "imprimir(historia_mundial.eventos())",
  "print(world_history.events())"
 ],
 "ciencias": [
  "imprimir(ciencias.metodo_cientifico())",
  "print(science.scientific_method())"
 ],
 "biologia": [
  "imprimir(biologia.reinos())",
  "print(biology.kingdoms())"
 ],
 "quimica": [
  "imprimir(quimica.simbolo(\"oxigeno\"))",
  "print(chemistry.symbol(\"oxigeno\"))"
 ],
 "fisica-escolar": [
  "imprimir(fisica_escolar.fuerza(10, 2))",
  "print(school_physics.force(10, 2))"
 ],
 "astronomia": [
  "imprimir(astronomia.distancia_luz_km(1))",
  "print(astronomy.light_distance_km(1))"
 ],
 "planetas": [
  "imprimir(planetas.lista())",
  "print(planets.list())"
 ],
 "cuerpo-humano": [
  "imprimir(cuerpo_humano.huesos(\"adulto\"))",
  "print(human_body.bones_count(\"adulto\"))"
 ],
 "salud-escolar": [
  "imprimir(salud_escolar.imc(70, 1.75))",
  "print(school_health.bmi(70, 1.75))"
 ],
 "nutricion": [
  "imprimir(nutricion.calorias(10, 20, 10))",
  "print(nutrition.calories(10, 20, 10))"
 ],
 "ejercicios-salud": [
  "imprimir(ejercicios_salud.calorias_quemadas(\"correr\", 30, 70))",
  "print(health_exercises.calories_burned(\"correr\", 30, 70))"
 ],
 "arte-educacion": [
  "imprimir(arte_educacion.colores_primarios())",
  "print(art_education.primary_colors())"
 ],
 "dibujo-util": [
  "imprimir(dibujo_util.proporcion(1, 4))",
  "print(drawing_tools.proportion(1, 4))"
 ],
 "colores-educacion": [
  "imprimir(colores_educacion.hex_a_rgb(\"#FF8000\"))",
  "print(color_education.hex_to_rgb(\"#FF8000\"))"
 ],
 "musica-escolar": [
  "imprimir(musica_escolar.pulsos_compas(\"3/4\"))",
  "print(school_music.beats_per_measure(\"3/4\"))"
 ],
 "ritmo": [
  "imprimir(ritmo.ms_por_pulso(60))",
  "print(rhythm.ms_per_beat(60))"
 ],
 "notas-musicales": [
  "imprimir(notas_musicales.indice(\"Do\"))",
  "print(musical_notes.index_of(\"Do\"))"
 ],
 "acordes": [
  "imprimir(acordes.mayor(\"Do\"))",
  "print(chords.major(\"Do\"))"
 ],
 "escalas-musicales": [
  "imprimir(escalas_musicales.mayor(\"Do\"))",
  "print(musical_scales.major_scale(\"Do\"))"
 ],
 "programacion-ninos": [
  "imprimir(programacion_ninos.repetir([\"rojo\", \"azul\"], 3))",
  "print(kids_coding.repeat_pattern([\"rojo\", \"azul\"], 3))"
 ],
 "logica-ninos": [
  "imprimir(logica_ninos.siguiente_numero([2, 4, 6]))",
  "print(kids_logic.next_number([2, 4, 6]))"
 ],
 "memoria-estudio": [
  "imprimir(memoria_estudio.intervalos_dias(3))",
  "print(study_memory.review_intervals(3))"
 ],
 "concentracion": [
  "imprimir(concentracion.pomodoro(1))",
  "print(concentration.plan(1))"
 ],
 "habitos-estudio": [
  "imprimir(habitos_estudio.racha([verdadero, falso, verdadero, verdadero]))",
  "print(study_habits.streak([true, false, true, true]))"
 ],
 "horarios-clase": [
  "imprimir(horarios_clase.duracion_min(480, 540))",
  "print(class_schedules.duration_minutes(480, 540))"
 ],
 "notas-escolar": [
  "imprimir(notas_escolar.letra(95))",
  "print(school_grades.letter_grade(95))"
 ],
 "promedios-escolar": [
  "imprimir(promedios_escolar.promedio([80, 90, 100]))",
  "print(school_averages.average([80, 90, 100]))"
 ],
 "asistencia-escolar": [
  "imprimir(asistencia_escolar.porcentaje(18, 20))",
  "print(school_attendance.attendance_percent(18, 20))"
 ],
 "tareas": [
  "sea lista = [{\"nombre\": \"ensayo\", \"entrega\": 10, \"hecha\": falso, \"peso\": 3}, {\"nombre\": \"mate\", \"entrega\": 5, \"hecha\": falso, \"peso\": 5}, {\"nombre\": \"arte\", \"entrega\": 7, \"hecha\": verdadero, \"peso\": 1}]\nimprimir(tareas.ordenar_por_entrega(lista))",
  "sea lista = [{\"nombre\": \"ensayo\", \"entrega\": 10, \"hecha\": false, \"peso\": 3}, {\"nombre\": \"mate\", \"entrega\": 5, \"hecha\": false, \"peso\": 5}, {\"nombre\": \"arte\", \"entrega\": 7, \"hecha\": true, \"peso\": 1}]\nprint(homework.sort_by_due(lista))"
 ],
 "examenes-util": [
  "imprimir(examenes_util.tiempo_por_pregunta(60, 30))",
  "print(exam_tools.time_per_question(60, 30))"
 ],
 "rubricas": [
  "imprimir(rubricas.total([8, 9, 10]))",
  "print(rubrics.total_points([8, 9, 10]))"
 ],
 "certificados-util": [
  "imprimir(certificados_util.codigo(\"Ana Ruiz\", 7))",
  "print(certificate_tools.code(\"Ana Ruiz\", 7))"
 ],
 "progreso-curso": [
  "imprimir(progreso_curso.porcentaje(15, 20))",
  "print(course_progress.percent_complete(15, 20))"
 ],
 "becas-util": [
  "imprimir(becas_util.elegible(3.5, 20000))",
  "print(scholarship_tools.is_eligible(3.5, 20000))"
 ],
 "cursos": [
  "imprimir(cursos.nivel_recomendado(0))",
  "print(courses.recommended_level(0))"
 ],
 "carreras-profesionales": [
  "imprimir(carreras_profesionales.lista())",
  "print(career_tools.list_careers())"
 ],
 "servidores-util": [
  "imprimir(servidores_util.capacidad(4, 250))",
  "print(server_tools.capacity_requests(4, 250))"
 ],
 "dominios": [
  "imprimir(dominios.valido(\"tiralepr.com\"))",
  "print(domains.is_valid(\"tiralepr.com\"))"
 ],
 "dns-util": [
  "imprimir(dns_util.ttl_texto(45))",
  "print(dns_tools.ttl_text(45))"
 ],
 "certificados-nube": [
  "imprimir(certificados_nube.dias_restantes(100, 70))",
  "print(cloud_certificates.days_left(100, 70))"
 ],
 "balanceo": [
  "imprimir(balanceo.siguiente([\"a\", \"b\", \"c\"], 0))",
  "print(load_balancing.next_server([\"a\", \"b\", \"c\"], 0))"
 ],
 "escalado-nube": [
  "imprimir(escalado_nube.instancias(1000, 250))",
  "print(cloud_scaling.instances_needed(1000, 250))"
 ],
 "contenedores-util": [
  "imprimir(contenedores_util.nombre_valido(\"brakvo-web_1\"))",
  "print(container_tools.is_valid_name(\"brakvo-web_1\"))"
 ],
 "imagenes-contenedor": [
  "imprimir(imagenes_contenedor.parsear(\"nginx\"))",
  "print(container_images.parse_ref(\"nginx\"))"
 ],
 "orquestacion-util": [
  "imprimir(orquestacion_util.replicas(900, 300))",
  "print(orchestration_tools.replicas_for(900, 300))"
 ],
 "colas-nube": [
  "sea cola = colas_nube.crear(\"pedidos\")\nimprimir(colas_nube.profundidad(cola))",
  "sea cola = cloud_queues.create(\"pedidos\")\nprint(cloud_queues.depth(cola))"
 ],
 "eventos-nube": [
  "sea eventos = [eventos_nube.crear(\"venta\", \"libro\", 1), eventos_nube.crear(\"registro\", \"ana\", 1), eventos_nube.crear(\"venta\", \"curso\", 2)]\nimprimir(eventos_nube.filtrar(eventos, \"venta\"))",
  "sea eventos = [cloud_events.create(\"venta\", \"libro\", 1), cloud_events.create(\"registro\", \"ana\", 1), cloud_events.create(\"venta\", \"curso\", 2)]\nprint(cloud_events.filter_by_type(eventos, \"venta\"))"
 ],
 "webhooks-util": [
  "imprimir(webhooks_util.firma(\"a\", \"b\"))",
  "print(webhook_tools.sign(\"a\", \"b\"))"
 ],
 "api-util": [
  "imprimir(api_util.ruta(\"/api/v1\", \"usuarios\", 5))",
  "print(api_tools.path(\"/api/v1\", \"usuarios\", 5))"
 ],
 "rest-util": [
  "imprimir(rest_util.metodo_para(\"crear\"))",
  "print(rest_tools.method_for(\"crear\"))"
 ],
 "graphql-util": [
  "imprimir(graphql_util.consulta(\"usuario\", [\"id\", \"nombre\"]))",
  "print(graphql_tools.query(\"usuario\", [\"id\", \"nombre\"]))"
 ],
 "autenticacion-nube": [
  "imprimir(autenticacion_nube.fuerza_clave(\"abc\"))",
  "print(cloud_authentication.password_strength(\"abc\"))"
 ],
 "autorizacion": [
  "imprimir(autorizacion.puede([\"*\"], \"borrar\"))",
  "print(authorization.can([\"*\"], \"borrar\"))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-07');

let funciones = 0;
for (const archivo of archivos) {
  const fuente = readFileSync(join(aqui, archivo), 'utf8');
  const m = fuente.match(/\/\/ modulo:\s*(\S+)\s*\|\s*(\S+)\s*\|\s*funciones:\s*(.+)/);
  assert.ok(m, archivo + ': encabezado modulo');
  const [, es, en, lista] = m;
  const pares = lista.split(',').map(x => x.trim().split('=').map(y => y.trim()));
  funciones += pares.length;
  const def = Brakvo.modules.find(x => x.es === es);
  assert.ok(def, es + ' en catálogo web');
  assert.equal(def.en, en, es + ' nombre EN');
  assert.deepEqual(def.funciones, pares.map(p => p[0]), es + ' funciones ES en catálogo');
  assert.deepEqual(def.functions, pares.map(p => p[1]), es + ' funciones EN en catálogo');
  assert.ok(SONDAS[es], es + ' tiene sonda');
  const rEs = Brakvo.runBrakvo('// brakvo:es\nusar "' + es + '"\n' + SONDAS[es][0]);
  assert.equal(rEs.error, null, es + ' ES: ' + rEs.error);
  const rEn = Brakvo.runBrakvo('use "' + en + '"\n' + SONDAS[es][1]);
  assert.equal(rEn.error, null, es + ' EN: ' + rEn.error);
  assert.equal(rEn.output, rEs.output, es + ' paridad ES/EN: ' + rEs.output + ' vs ' + rEn.output);
  assert.ok(rEs.output.trim().length > 0, es + ' sonda con salida');
  console.log('OK ' + es + ' / ' + en + ' -> ' + rEs.output.trim());
}
console.log('100/100 librerías tanda-07 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1275');
