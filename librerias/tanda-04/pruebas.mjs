/* Pruebas tanda-04: 25 librerías escritas en Brakvo puro
   (librerias/tanda-04/*.brakvo), embebidas en web/CLI/compilado.
   Verifica catálogo (375 módulos), que cada módulo importa en ES y EN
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

assert.equal(Brakvo.modules.length, 1275, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-04');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
 "presupuestos": [
  "imprimir(presupuestos.alerta(100, 90))",
  "print(budgets.alert(100, 90))"
 ],
 "citas": [
  "imprimir(citas.hay_choque([{\"inicio\": 9, \"fin\": 10}], {\"inicio\": 9.5, \"fin\": 11}))",
  "print(appointments.has_conflict([{\"inicio\": 9, \"fin\": 10}], {\"inicio\": 9.5, \"fin\": 11}))"
 ],
 "envios": [
  "imprimir(envios.dias(\"pr\"))",
  "print(shipping.days(\"pr\"))"
 ],
 "inventario": [
  "imprimir(inventario.valor([{\"nombre\": \"a\", \"cantidad\": 2, \"precio\": 3, \"minimo\": 1}]))",
  "print(inventory.value([{\"nombre\": \"a\", \"cantidad\": 2, \"precio\": 3, \"minimo\": 1}]))"
 ],
 "animacion": [
  "imprimir(animacion.interpolar(0, 100, 0.25))",
  "print(animation.lerp(0, 100, 0.25))"
 ],
 "particulas": [
  "sea p = particulas.crear(0, 0, 10, 0, 2)\nimprimir(particulas.paso(p, 0.5, 0)[\"x\"])",
  "let p = particles.create(0, 0, 10, 0, 2)\nprint(particles.step(p, 0.5, 0)[\"x\"])"
 ],
 "camara": [
  "imprimir(camara.zoom(20, 2))",
  "print(camera.zoom(20, 2))"
 ],
 "iluminacion": [
  "imprimir(iluminacion.intensidad(1, 1))",
  "print(lighting.intensity(1, 1))"
 ],
 "materiales": [
  "imprimir(materiales.brillo(0.5))",
  "print(materials.shininess(0.5))"
 ],
 "texturas": [
  "imprimir(texturas.damero(10, 0, 10))",
  "print(textures.checker(10, 0, 10))"
 ],
 "curvas": [
  "imprimir(curvas.bezier([0, 0], [1, 0], [2, 0], [3, 0], 0.5))",
  "print(curves.bezier([0, 0], [1, 0], [2, 0], [3, 0], 0.5))"
 ],
 "iconos": [
  "imprimir(iconos.circulo(50, 50, 20, \"red\"))",
  "print(icons.circle(50, 50, 20, \"red\"))"
 ],
 "degradados": [
  "imprimir(degradados.mezclar(\"#000000\", \"#FFFFFF\", 0.5))",
  "print(gradients.blend(\"#000000\", \"#FFFFFF\", 0.5))"
 ],
 "ruido": [
  "imprimir(ruido.valor(1, 0))",
  "print(noise.value(1, 0))"
 ],
 "colisiones": [
  "imprimir(colisiones.circulos(0, 0, 5, 8, 0, 5))",
  "print(collisions.circles(0, 0, 5, 8, 0, 5))"
 ],
 "niveles": [
  "imprimir(niveles.nivel(400))",
  "print(levels.level_from_xp(400))"
 ],
 "enemigos": [
  "imprimir(enemigos.crear(\"goblin\", 5)[\"vida\"])",
  "print(enemies.create(\"goblin\", 5)[\"vida\"])"
 ],
 "misiones": [
  "sea m = misiones.crear(\"slimes\", 10, 250)\nmisiones.avanzar(m, 4)\nimprimir(misiones.porcentaje(m))",
  "let m = quests.create(\"slimes\", 10, 250)\nquests.advance(m, 4)\nprint(quests.percent(m))"
 ],
 "puntuacion": [
  "sea e = puntuacion.crear()\npuntuacion.sumar(e, 100)\nimprimir(e[\"puntos\"])",
  "let e = scoring.create()\nscoring.add(e, 100)\nprint(e[\"puntos\"])"
 ],
 "controles": [
  "imprimir(controles.direccion([\"derecha\"])[\"dx\"])",
  "print(controls.direction([\"derecha\"])[\"dx\"])"
 ],
 "guardado": [
  "imprimir(guardado.cargar(guardado.guardar(\"nivel=3\", 1)))",
  "print(save_game.load(save_game.save(\"nivel=3\", 1)))"
 ],
 "dialogos": [
  "sea d = dialogos.crear([\"hola\", \"adios\"])\nimprimir(dialogos.siguiente(d))",
  "let d = dialogues.create([\"hola\", \"adios\"])\nprint(dialogues.next(d))"
 ],
 "mochila": [
  "sea m = mochila.crear(10)\nmochila.agregar_item(m, \"pocion\", 2, 1)\nimprimir(mochila.cantidad(m, \"pocion\"))",
  "let m = backpack.create(10)\nbackpack.add(m, \"pocion\", 2, 1)\nprint(backpack.count(m, \"pocion\"))"
 ],
 "cuestionarios": [
  "imprimir(cuestionarios.nota(85))",
  "print(quizzes.letter(85))"
 ],
 "tarjetas-estudio": [
  "sea t = tarjetas_estudio.crear(\"hola\", \"hello\")\ntarjetas_estudio.acertar(t)\ntarjetas_estudio.acertar(t)\nimprimir(tarjetas_estudio.dias(t))",
  "let t = flashcards.create(\"hola\", \"hello\")\nflashcards.mark_pass(t)\nflashcards.mark_pass(t)\nprint(flashcards.days_until_review(t))"
 ],
 "idiomas": [
  "imprimir(idiomas.traducir(\"hola\", \"en\"))",
  "print(languages.translate(\"hola\", \"en\"))"
 ],
 "geografia": [
  "imprimir(geografia.distancia(0, 0, 3, 4))",
  "print(geography.distance(0, 0, 3, 4))"
 ],
 "musica": [
  "imprimir(musica.escala_mayor(\"C\"))",
  "print(music_theory.major_scale(\"C\"))"
 ],
 "despliegue": [
  "imprimir(despliegue.siguiente_version(\"1.2.3\", \"menor\"))",
  "print(deployment.next_version(\"1.2.3\", \"menor\"))"
 ],
 "monitoreo": [
  "imprimir(monitoreo.salud([100, 120], 0, 100))",
  "print(monitoring.health([100, 120], 0, 100))"
 ],
 "registros": [
  "imprimir(registros.linea(\"error\", \"2026-12-30\", \"fallo\"))",
  "print(logging.line(\"error\", \"2026-12-30\", \"fallo\"))"
 ],
 "limites": [
  "sea e = limites.crear(1, 60)\nlimites.permitir(e, 0)\nimprimir(limites.restante(e, 1))",
  "let e = rate_limits.create(1, 60)\nrate_limits.allow(e, 0)\nprint(rate_limits.remaining(e, 1))"
 ],
 "copias": [
  "imprimir(copias.nombre(\"brakvo\", \"2026-12-30\"))",
  "print(backups.name(\"brakvo\", \"2026-12-30\"))"
 ],
 "numeros-primos": [
  "imprimir(numeros_primos.hasta(10))",
  "print(prime_numbers.up_to(10))"
 ],
 "combinatoria": [
  "imprimir(combinatoria.combinaciones(10, 3))",
  "print(combinatorics.combinations(10, 3))"
 ],
 "probabilidad": [
  "imprimir(probabilidad.esperanza([0, 10], [0.5, 0.5]))",
  "print(probability.expected_value([0, 10], [0.5, 0.5]))"
 ],
 "numeros-complejos": [
  "imprimir(numeros_complejos.magnitud([3, 4]))",
  "print(complex_numbers.magnitude([3, 4]))"
 ],
 "polinomios": [
  "imprimir(polinomios.evaluar([1, 2, 3], 2))",
  "print(polynomials.evaluate([1, 2, 3], 2))"
 ],
 "interpolacion": [
  "imprimir(interpolacion.lineal(0, 10, 0.5))",
  "print(interpolation.linear(0, 10, 0.5))"
 ],
 "ecuaciones": [
  "imprimir(ecuaciones.cuadratica(1, -5, 6))",
  "print(equations.quadratic(1, -5, 6))"
 ],
 "logaritmos": [
  "imprimir(logaritmos.digitos(12345))",
  "print(logarithms.digits(12345))"
 ],
 "trigonometria": [
  "imprimir(trigonometria.seno_grados(90))",
  "print(trigonometry.sin_deg(90))"
 ],
 "aritmetica-modular": [
  "imprimir(aritmetica_modular.potencia_mod(2, 10, 1000))",
  "print(modular_arithmetic.pow_mod(2, 10, 1000))"
 ],
 "palindromos": [
  "imprimir(palindromos.es_palindromo(\"reconocer\"))",
  "print(palindromes.is_palindrome(\"reconocer\"))"
 ],
 "anagramas": [
  "imprimir(anagramas.es_anagrama(\"roma\", \"amor\"))",
  "print(anagrams.is_anagram(\"roma\", \"amor\"))"
 ],
 "distancia-texto": [
  "imprimir(distancia_texto.levenshtein(\"casa\", \"caza\"))",
  "print(text_distance.levenshtein(\"casa\", \"caza\"))"
 ],
 "slug": [
  "imprimir(slug.crear(\"Hola Pana\"))",
  "print(slugs.make(\"Hola Pana\"))"
 ],
 "plantillas-texto": [
  "imprimir(plantillas_texto.rellenar(\"Hola {{nombre}}\", {\"nombre\": \"Israel\"}))",
  "print(text_templates.fill(\"Hola {{nombre}}\", {\"nombre\": \"Israel\"}))"
 ],
 "fechas-relativas": [
  "imprimir(fechas_relativas.sumar_dias(\"2026-12-30\", 2))",
  "print(relative_dates.add_days(\"2026-12-30\", 2))"
 ],
 "calendarios": [
  "imprimir(calendarios.dias_en_mes(2024, 2))",
  "print(calendars.days_in_month(2024, 2))"
 ],
 "aleatorio-semilla": [
  "sea a = aleatorio_semilla.crear(42)\nimprimir(aleatorio_semilla.entero(a, 1, 100))",
  "let a = seeded_random.create(42)\nprint(seeded_random.int(a, 1, 100))"
 ],
 "arboles": [
  "imprimir(arboles.recorrer(arboles.nodo(\"raiz\", [arboles.nodo(\"a\", [])])))",
  "print(trees.traverse(trees.node(\"raiz\", [trees.node(\"a\", [])])))"
 ],
 "barajar": [
  "imprimir(barajar.entrelazar([1, 3], [2, 4]))",
  "print(shuffling.interleave([1, 3], [2, 4]))"
 ],
 "bits": [
  "imprimir(bits.contar_unos(10))",
  "print(bitwise.count_ones(10))"
 ],
 "bytes": [
  "imprimir(bytes.a_hex(bytes.desde_texto(\"AB\")))",
  "print(byte_utils.to_hex(byte_utils.from_text(\"AB\")))"
 ],
 "comparadores": [
  "imprimir(comparadores.numero(2, 5))",
  "print(comparators.number(2, 5))"
 ],
 "contrasenas": [
  "imprimir(contrasenas.fuerza(\"Abcdefg1!\"))",
  "print(password_tools.strength(\"Abcdefg1!\"))"
 ],
 "cronometros": [
  "imprimir(cronometros.formato(3723))",
  "print(stopwatches.format(3723))"
 ],
 "eventos": [
  "sea e = eventos.crear()\nsea caja = {\"total\": 0}\nfuncion suma(v) { caja[\"total\"] = caja[\"total\"] + v }\neventos.escuchar(e, \"dato\", suma)\neventos.emitir(e, \"dato\", 5)\nimprimir(caja[\"total\"])",
  "let e = events.create()\nlet caja = {\"total\": 0}\nfn suma(v) { caja[\"total\"] = caja[\"total\"] + v }\nevents.on(e, \"dato\", suma)\nevents.emit(e, \"dato\", 5)\nprint(caja[\"total\"])"
 ],
 "identificadores": [
  "imprimir(identificadores.a_camel(\"hola_pana\"))",
  "print(identifiers.to_camel(\"hola_pana\"))"
 ],
 "inmutables": [
  "imprimir(inmutables.poner({\"nombre\": \"Ana\"}, \"nombre\", \"Luis\")[\"nombre\"])",
  "print(immutables.set_in({\"nombre\": \"Ana\"}, \"nombre\", \"Luis\")[\"nombre\"])"
 ],
 "intervalos": [
  "imprimir(intervalos.interseccion([1, 5], [4, 9]))",
  "print(intervals.intersection([1, 5], [4, 9]))"
 ],
 "limitadores": [
  "sea l = limitadores.crear(3, 1, 0)\nlimitadores.tomar(l, 0)\nimprimir(limitadores.disponibles(l, 0))",
  "let l = throttlers.create(3, 1, 0)\nthrottlers.take(l, 0)\nprint(throttlers.available(l, 0))"
 ],
 "listas-enlazadas": [
  "imprimir(listas_enlazadas.a_lista(listas_enlazadas.desde_lista([1, 2, 3])))",
  "print(linked_lists.to_array(linked_lists.from_array([1, 2, 3])))"
 ],
 "memoizacion": [
  "sea m = memoizacion.memoizar()\nmemoizacion.aplicar_memo(m, 5, 25)\nimprimir(memoizacion.aplicar_memo(m, 5, 999))",
  "let m = memoization.memoize()\nmemoization.apply(m, 5, 25)\nprint(memoization.apply(m, 5, 999))"
 ],
 "monticulos": [
  "sea m = monticulos.crear()\nmonticulos.insertar(m, 5)\nmonticulos.insertar(m, 1)\nimprimir(monticulos.cima(m))",
  "let m = heaps.create()\nheaps.insert(m, 5)\nheaps.insert(m, 1)\nprint(heaps.peek(m))"
 ],
 "muestreo": [
  "imprimir(muestreo.cada_n([1, 2, 3, 4, 5, 6], 2))",
  "print(sampling.every_nth([1, 2, 3, 4, 5, 6], 2))"
 ],
 "observadores": [
  "sea o = observadores.crear(10)\nobservadores.poner(o, 20)\nimprimir(observadores.obtener(o))",
  "let o = observers.create(10)\nobservers.set(o, 20)\nprint(observers.get(o))"
 ],
 "ordenamiento": [
  "imprimir(ordenamiento.rapido([5, 2, 9, 1]))",
  "print(sorting.quick_sort([5, 2, 9, 1]))"
 ],
 "rangos": [
  "imprimir(rangos.crear(1, 5, 1))",
  "print(ranges.create(1, 5, 1))"
 ],
 "reintentos": [
  "imprimir(reintentos.plan(3, 50))",
  "print(retries.plan(3, 50))"
 ],
 "tamanos": [
  "imprimir(tamanos.formatear(1536))",
  "print(sizes.format(1536))"
 ],
 "temporizadores": [
  "sea t = temporizadores.crear(60, 100)\nimprimir(temporizadores.restante(t, 130))",
  "let t = timers.create(60, 100)\nprint(timers.remaining(t, 130))"
 ],
 "uuid": [
  "imprimir(uuid.es_valido(uuid.generar(42)))",
  "print(uuid_tools.is_valid(uuid_tools.generate(42)))"
 ],
 "zonas-horarias": [
  "imprimir(zonas_horarias.convertir_hora(12, -4, 1))",
  "print(time_zones.convert_hour(12, -4, 1))"
 ],
 "permutaciones": [
  "imprimir(permutaciones.contar([1, 2, 3, 4]))",
  "print(permutations.count([1, 2, 3, 4]))"
 ],
 "subconjuntos": [
  "imprimir(subconjuntos.contar([1, 2, 3]))",
  "print(subsets.count([1, 2, 3]))"
 ],
 "logica": [
  "imprimir(logica.implica(verdadero, falso))",
  "print(logic.implies(true, false))"
 ],
 "booleanos": [
  "imprimir(booleanos.mayoria([verdadero, verdadero, falso]))",
  "print(booleans.majority([true, true, false]))"
 ],
 "tipos": [
  "imprimir(tipos.tipo([1, 2]))",
  "print(type_checks.type_of([1, 2]))"
 ],
 "errores": [
  "imprimir(errores.mensaje(errores.crear(\"fallo\")))",
  "print(error_tools.message(error_tools.create(\"fallo\")))"
 ],
 "resultados": [
  "imprimir(resultados.valor_o(resultados.ok(20), 0))",
  "print(results.value_or(results.ok(20), 0))"
 ],
 "opciones": [
  "imprimir(opciones.valor_o(opciones.ninguna(), 42))",
  "print(options.value_or(options.none(), 42))"
 ],
 "yaml": [
  "imprimir(yaml.leer(\"edad: 30\")[\"edad\"])",
  "print(yaml_tools.parse(\"edad: 30\")[\"edad\"])"
 ],
 "toml": [
  "imprimir(toml.leer(\"[app]\\npuerto = 8080\")[\"app\"][\"puerto\"])",
  "print(toml_tools.parse(\"[app]\\npuerto = 8080\")[\"app\"][\"puerto\"])"
 ],
 "ini": [
  "imprimir(ini.obtener(ini.leer(\"[app]\\nnombre=Brakvo\"), \"app\", \"nombre\", \"\"))",
  "print(ini_tools.get(ini_tools.parse(\"[app]\\nnombre=Brakvo\"), \"app\", \"nombre\", \"\"))"
 ],
 "env-datos": [
  "imprimir(env_datos.leer(\"PUERTO=8080\")[\"PUERTO\"])",
  "print(env_files.parse(\"PUERTO=8080\")[\"PUERTO\"])"
 ],
 "tsv": [
  "imprimir(tsv.mapas(\"nombre\\tedad\\nAna\\t20\")[0][\"nombre\"])",
  "print(tsv_tools.to_maps(\"nombre\\tedad\\nAna\\t20\")[0][\"nombre\"])"
 ],
 "json-lineas": [
  "imprimir(json_lineas.contar(\"{\\\"a\\\": 1}\\n{\\\"a\\\": 2}\"))",
  "print(json_lines.count(\"{\\\"a\\\": 1}\\n{\\\"a\\\": 2}\"))"
 ],
 "binario": [
  "imprimir(binario.a_binario(5))",
  "print(binary_data.to_binary(5))"
 ],
 "flotantes": [
  "imprimir(flotantes.redondear(1.567, 2))",
  "print(floats.round(1.567, 2))"
 ],
 "enteros": [
  "imprimir(enteros.suma_digitos(123))",
  "print(integers.digit_sum(123))"
 ],
 "fechas-iso": [
  "imprimir(fechas_iso.dia_semana(\"2026-12-30\"))",
  "print(iso_dates.weekday(\"2026-12-30\"))"
 ],
 "duraciones-iso": [
  "imprimir(duraciones_iso.leer(\"P1DT2H\")[\"total_segundos\"])",
  "print(iso_durations.parse(\"P1DT2H\")[\"total_segundos\"])"
 ],
 "monedas-datos": [
  "imprimir(monedas_datos.formatear(\"USD\", 1234.5))",
  "print(currency_data.format(\"USD\", 1234.5))"
 ],
 "paises": [
  "imprimir(paises.nombre(\"PR\"))",
  "print(countries.name(\"PR\"))"
 ],
 "idiomas-datos": [
  "imprimir(idiomas_datos.direccion(\"ar\"))",
  "print(language_data.direction(\"ar\"))"
 ],
 "codigos-postales-pr": [
  "imprimir(codigos_postales_pr.region(\"00777\"))",
  "print(pr_zip_codes.region(\"00777\"))"
 ],
 "telefonos-datos": [
  "imprimir(telefonos_datos.formatear(\"7879148153\"))",
  "print(phone_data.format(\"7879148153\"))"
 ],
 "correos-datos": [
  "imprimir(correos_datos.dominio(\"ana@ejemplo.com\"))",
  "print(email_data.domain(\"ana@ejemplo.com\"))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-04');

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
console.log('100/100 librerías tanda-04 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1275');
