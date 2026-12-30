package main

// Tanda-04: 100 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-04/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda4Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 275 {
		t.Fatalf("catálogo: %d módulos, quiero 275 (175 hasta tanda-04 + 100 tanda-05)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"presupuestos", "budgets", "imprimir(presupuestos.alerta(100, 90))", "print(budgets.alert(100, 90))", "cuidado"},
		{"citas", "appointments", "imprimir(citas.hay_choque([{\"inicio\": 9, \"fin\": 10}], {\"inicio\": 9.5, \"fin\": 11}))", "print(appointments.has_conflict([{\"inicio\": 9, \"fin\": 10}], {\"inicio\": 9.5, \"fin\": 11}))", "verdadero"},
		{"envios", "shipping", "imprimir(envios.dias(\"pr\"))", "print(shipping.days(\"pr\"))", "3"},
		{"inventario", "inventory", "imprimir(inventario.valor([{\"nombre\": \"a\", \"cantidad\": 2, \"precio\": 3, \"minimo\": 1}]))", "print(inventory.value([{\"nombre\": \"a\", \"cantidad\": 2, \"precio\": 3, \"minimo\": 1}]))", "6"},
		{"animacion", "animation", "imprimir(animacion.interpolar(0, 100, 0.25))", "print(animation.lerp(0, 100, 0.25))", "25"},
		{"particulas", "particles", "sea p = particulas.crear(0, 0, 10, 0, 2)\nimprimir(particulas.paso(p, 0.5, 0)[\"x\"])", "let p = particles.create(0, 0, 10, 0, 2)\nprint(particles.step(p, 0.5, 0)[\"x\"])", "5"},
		{"camara", "camera", "imprimir(camara.zoom(20, 2))", "print(camera.zoom(20, 2))", "10"},
		{"iluminacion", "lighting", "imprimir(iluminacion.intensidad(1, 1))", "print(lighting.intensity(1, 1))", "0.5"},
		{"materiales", "materials", "imprimir(materiales.brillo(0.5))", "print(materials.shininess(0.5))", "64"},
		{"texturas", "textures", "imprimir(texturas.damero(10, 0, 10))", "print(textures.checker(10, 0, 10))", "falso"},
		{"curvas", "curves", "imprimir(curvas.bezier([0, 0], [1, 0], [2, 0], [3, 0], 0.5))", "print(curves.bezier([0, 0], [1, 0], [2, 0], [3, 0], 0.5))", "[1.5, 0]"},
		{"iconos", "icons", "imprimir(iconos.circulo(50, 50, 20, \"red\"))", "print(icons.circle(50, 50, 20, \"red\"))", "<circle cx=\"50\" cy=\"50\" r=\"20\" fill=\"red\"/>"},
		{"degradados", "gradients", "imprimir(degradados.mezclar(\"#000000\", \"#FFFFFF\", 0.5))", "print(gradients.blend(\"#000000\", \"#FFFFFF\", 0.5))", "#808080"},
		{"ruido", "noise", "imprimir(ruido.valor(1, 0))", "print(noise.value(1, 0))", "0.073"},
		{"colisiones", "collisions", "imprimir(colisiones.circulos(0, 0, 5, 8, 0, 5))", "print(collisions.circles(0, 0, 5, 8, 0, 5))", "verdadero"},
		{"niveles", "levels", "imprimir(niveles.nivel(400))", "print(levels.level_from_xp(400))", "3"},
		{"enemigos", "enemies", "imprimir(enemigos.crear(\"goblin\", 5)[\"vida\"])", "print(enemies.create(\"goblin\", 5)[\"vida\"])", "150"},
		{"misiones", "quests", "sea m = misiones.crear(\"slimes\", 10, 250)\nmisiones.avanzar(m, 4)\nimprimir(misiones.porcentaje(m))", "let m = quests.create(\"slimes\", 10, 250)\nquests.advance(m, 4)\nprint(quests.percent(m))", "40"},
		{"puntuacion", "scoring", "sea e = puntuacion.crear()\npuntuacion.sumar(e, 100)\nimprimir(e[\"puntos\"])", "let e = scoring.create()\nscoring.add(e, 100)\nprint(e[\"puntos\"])", "100"},
		{"controles", "controls", "imprimir(controles.direccion([\"derecha\"])[\"dx\"])", "print(controls.direction([\"derecha\"])[\"dx\"])", "1"},
		{"guardado", "save-game", "imprimir(guardado.cargar(guardado.guardar(\"nivel=3\", 1)))", "print(save_game.load(save_game.save(\"nivel=3\", 1)))", "nivel=3"},
		{"dialogos", "dialogues", "sea d = dialogos.crear([\"hola\", \"adios\"])\nimprimir(dialogos.siguiente(d))", "let d = dialogues.create([\"hola\", \"adios\"])\nprint(dialogues.next(d))", "adios"},
		{"mochila", "backpack", "sea m = mochila.crear(10)\nmochila.agregar_item(m, \"pocion\", 2, 1)\nimprimir(mochila.cantidad(m, \"pocion\"))", "let m = backpack.create(10)\nbackpack.add(m, \"pocion\", 2, 1)\nprint(backpack.count(m, \"pocion\"))", "2"},
		{"cuestionarios", "quizzes", "imprimir(cuestionarios.nota(85))", "print(quizzes.letter(85))", "B"},
		{"tarjetas-estudio", "flashcards", "sea t = tarjetas_estudio.crear(\"hola\", \"hello\")\ntarjetas_estudio.acertar(t)\ntarjetas_estudio.acertar(t)\nimprimir(tarjetas_estudio.dias(t))", "let t = flashcards.create(\"hola\", \"hello\")\nflashcards.mark_pass(t)\nflashcards.mark_pass(t)\nprint(flashcards.days_until_review(t))", "2"},
		{"idiomas", "languages", "imprimir(idiomas.traducir(\"hola\", \"en\"))", "print(languages.translate(\"hola\", \"en\"))", "hello"},
		{"geografia", "geography", "imprimir(geografia.distancia(0, 0, 3, 4))", "print(geography.distance(0, 0, 3, 4))", "5"},
		{"musica", "music-theory", "imprimir(musica.escala_mayor(\"C\"))", "print(music_theory.major_scale(\"C\"))", "[\"C\", \"D\", \"E\", \"F\", \"G\", \"A\", \"B\"]"},
		{"despliegue", "deployment", "imprimir(despliegue.siguiente_version(\"1.2.3\", \"menor\"))", "print(deployment.next_version(\"1.2.3\", \"menor\"))", "1.3.0"},
		{"monitoreo", "monitoring", "imprimir(monitoreo.salud([100, 120], 0, 100))", "print(monitoring.health([100, 120], 0, 100))", "bien"},
		{"registros", "logging", "imprimir(registros.linea(\"error\", \"2026-12-30\", \"fallo\"))", "print(logging.line(\"error\", \"2026-12-30\", \"fallo\"))", "[ERROR] 2026-12-30 fallo"},
		{"limites", "rate-limits", "sea e = limites.crear(1, 60)\nlimites.permitir(e, 0)\nimprimir(limites.restante(e, 1))", "let e = rate_limits.create(1, 60)\nrate_limits.allow(e, 0)\nprint(rate_limits.remaining(e, 1))", "0"},
		{"copias", "backups", "imprimir(copias.nombre(\"brakvo\", \"2026-12-30\"))", "print(backups.name(\"brakvo\", \"2026-12-30\"))", "brakvo-2026-12-30.bak"},
		{"numeros-primos", "prime-numbers", "imprimir(numeros_primos.hasta(10))", "print(prime_numbers.up_to(10))", "[2, 3, 5, 7]"},
		{"combinatoria", "combinatorics", "imprimir(combinatoria.combinaciones(10, 3))", "print(combinatorics.combinations(10, 3))", "120"},
		{"probabilidad", "probability", "imprimir(probabilidad.esperanza([0, 10], [0.5, 0.5]))", "print(probability.expected_value([0, 10], [0.5, 0.5]))", "5"},
		{"numeros-complejos", "complex-numbers", "imprimir(numeros_complejos.magnitud([3, 4]))", "print(complex_numbers.magnitude([3, 4]))", "5"},
		{"polinomios", "polynomials", "imprimir(polinomios.evaluar([1, 2, 3], 2))", "print(polynomials.evaluate([1, 2, 3], 2))", "17"},
		{"interpolacion", "interpolation", "imprimir(interpolacion.lineal(0, 10, 0.5))", "print(interpolation.linear(0, 10, 0.5))", "5"},
		{"ecuaciones", "equations", "imprimir(ecuaciones.cuadratica(1, -5, 6))", "print(equations.quadratic(1, -5, 6))", "[2, 3]"},
		{"logaritmos", "logarithms", "imprimir(logaritmos.digitos(12345))", "print(logarithms.digits(12345))", "5"},
		{"trigonometria", "trigonometry", "imprimir(trigonometria.seno_grados(90))", "print(trigonometry.sin_deg(90))", "1"},
		{"aritmetica-modular", "modular-arithmetic", "imprimir(aritmetica_modular.potencia_mod(2, 10, 1000))", "print(modular_arithmetic.pow_mod(2, 10, 1000))", "24"},
		{"palindromos", "palindromes", "imprimir(palindromos.es_palindromo(\"reconocer\"))", "print(palindromes.is_palindrome(\"reconocer\"))", "verdadero"},
		{"anagramas", "anagrams", "imprimir(anagramas.es_anagrama(\"roma\", \"amor\"))", "print(anagrams.is_anagram(\"roma\", \"amor\"))", "verdadero"},
		{"distancia-texto", "text-distance", "imprimir(distancia_texto.levenshtein(\"casa\", \"caza\"))", "print(text_distance.levenshtein(\"casa\", \"caza\"))", "1"},
		{"slug", "slugs", "imprimir(slug.crear(\"Hola Pana\"))", "print(slugs.make(\"Hola Pana\"))", "hola-pana"},
		{"plantillas-texto", "text-templates", "imprimir(plantillas_texto.rellenar(\"Hola {{nombre}}\", {\"nombre\": \"Israel\"}))", "print(text_templates.fill(\"Hola {{nombre}}\", {\"nombre\": \"Israel\"}))", "Hola Israel"},
		{"fechas-relativas", "relative-dates", "imprimir(fechas_relativas.sumar_dias(\"2026-12-30\", 2))", "print(relative_dates.add_days(\"2026-12-30\", 2))", "2027-01-01"},
		{"calendarios", "calendars", "imprimir(calendarios.dias_en_mes(2024, 2))", "print(calendars.days_in_month(2024, 2))", "29"},
		{"zonas-horarias", "time-zones", "imprimir(zonas_horarias.convertir_hora(12, -4, 1))", "print(time_zones.convert_hour(12, -4, 1))", "17"},
		{"cronometros", "stopwatches", "imprimir(cronometros.formato(3723))", "print(stopwatches.format(3723))", "1:02:03"},
		{"temporizadores", "timers", "sea t = temporizadores.crear(60, 100)\nimprimir(temporizadores.restante(t, 130))", "let t = timers.create(60, 100)\nprint(timers.remaining(t, 130))", "30"},
		{"eventos", "events", "sea e = eventos.crear()\nsea caja = {\"total\": 0}\nfuncion suma(v) { caja[\"total\"] = caja[\"total\"] + v }\neventos.escuchar(e, \"dato\", suma)\neventos.emitir(e, \"dato\", 5)\nimprimir(caja[\"total\"])", "let e = events.create()\nlet caja = {\"total\": 0}\nfn suma(v) { caja[\"total\"] = caja[\"total\"] + v }\nevents.on(e, \"dato\", suma)\nevents.emit(e, \"dato\", 5)\nprint(caja[\"total\"])", "5"},
		{"observadores", "observers", "sea o = observadores.crear(10)\nobservadores.poner(o, 20)\nimprimir(observadores.obtener(o))", "let o = observers.create(10)\nobservers.set(o, 20)\nprint(observers.get(o))", "20"},
		{"reintentos", "retries", "imprimir(reintentos.plan(3, 50))", "print(retries.plan(3, 50))", "[50, 100, 200]"},
		{"limitadores", "throttlers", "sea l = limitadores.crear(3, 1, 0)\nlimitadores.tomar(l, 0)\nimprimir(limitadores.disponibles(l, 0))", "let l = throttlers.create(3, 1, 0)\nthrottlers.take(l, 0)\nprint(throttlers.available(l, 0))", "2"},
		{"memoizacion", "memoization", "sea m = memoizacion.memoizar()\nmemoizacion.aplicar_memo(m, 5, 25)\nimprimir(memoizacion.aplicar_memo(m, 5, 999))", "let m = memoization.memoize()\nmemoization.apply(m, 5, 25)\nprint(memoization.apply(m, 5, 999))", "25"},
		{"inmutables", "immutables", "imprimir(inmutables.poner({\"nombre\": \"Ana\"}, \"nombre\", \"Luis\")[\"nombre\"])", "print(immutables.set_in({\"nombre\": \"Ana\"}, \"nombre\", \"Luis\")[\"nombre\"])", "Luis"},
		{"comparadores", "comparators", "imprimir(comparadores.numero(2, 5))", "print(comparators.number(2, 5))", "-1"},
		{"ordenamiento", "sorting", "imprimir(ordenamiento.rapido([5, 2, 9, 1]))", "print(sorting.quick_sort([5, 2, 9, 1]))", "[1, 2, 5, 9]"},
		{"rangos", "ranges", "imprimir(rangos.crear(1, 5, 1))", "print(ranges.create(1, 5, 1))", "[1, 2, 3, 4, 5]"},
		{"intervalos", "intervals", "imprimir(intervalos.interseccion([1, 5], [4, 9]))", "print(intervals.intersection([1, 5], [4, 9]))", "[4, 5]"},
		{"arboles", "trees", "imprimir(arboles.recorrer(arboles.nodo(\"raiz\", [arboles.nodo(\"a\", [])])))", "print(trees.traverse(trees.node(\"raiz\", [trees.node(\"a\", [])])))", "[\"raiz\", \"a\"]"},
		{"monticulos", "heaps", "sea m = monticulos.crear()\nmonticulos.insertar(m, 5)\nmonticulos.insertar(m, 1)\nimprimir(monticulos.cima(m))", "let m = heaps.create()\nheaps.insert(m, 5)\nheaps.insert(m, 1)\nprint(heaps.peek(m))", "1"},
		{"listas-enlazadas", "linked-lists", "imprimir(listas_enlazadas.a_lista(listas_enlazadas.desde_lista([1, 2, 3])))", "print(linked_lists.to_array(linked_lists.from_array([1, 2, 3])))", "[1, 2, 3]"},
		{"bits", "bitwise", "imprimir(bits.contar_unos(10))", "print(bitwise.count_ones(10))", "2"},
		{"bytes", "byte-utils", "imprimir(bytes.a_hex(bytes.desde_texto(\"AB\")))", "print(byte_utils.to_hex(byte_utils.from_text(\"AB\")))", "4142"},
		{"tamanos", "sizes", "imprimir(tamanos.formatear(1536))", "print(sizes.format(1536))", "1.5 KB"},
		{"identificadores", "identifiers", "imprimir(identificadores.a_camel(\"hola_pana\"))", "print(identifiers.to_camel(\"hola_pana\"))", "holaPana"},
		{"uuid", "uuid-tools", "imprimir(uuid.es_valido(uuid.generar(42)))", "print(uuid_tools.is_valid(uuid_tools.generate(42)))", "verdadero"},
		{"contrasenas", "password-tools", "imprimir(contrasenas.fuerza(\"Abcdefg1!\"))", "print(password_tools.strength(\"Abcdefg1!\"))", "4"},
		{"aleatorio-semilla", "seeded-random", "sea a = aleatorio_semilla.crear(42)\nimprimir(aleatorio_semilla.entero(a, 1, 100))", "let a = seeded_random.create(42)\nprint(seeded_random.int(a, 1, 100))", "83"},
		{"barajar", "shuffling", "imprimir(barajar.entrelazar([1, 3], [2, 4]))", "print(shuffling.interleave([1, 3], [2, 4]))", "[1, 2, 3, 4]"},
		{"muestreo", "sampling", "imprimir(muestreo.cada_n([1, 2, 3, 4, 5, 6], 2))", "print(sampling.every_nth([1, 2, 3, 4, 5, 6], 2))", "[1, 3, 5]"},
		{"permutaciones", "permutations", "imprimir(permutaciones.contar([1, 2, 3, 4]))", "print(permutations.count([1, 2, 3, 4]))", "24"},
		{"subconjuntos", "subsets", "imprimir(subconjuntos.contar([1, 2, 3]))", "print(subsets.count([1, 2, 3]))", "8"},
		{"logica", "logic", "imprimir(logica.implica(verdadero, falso))", "print(logic.implies(true, false))", "falso"},
		{"booleanos", "booleans", "imprimir(booleanos.mayoria([verdadero, verdadero, falso]))", "print(booleans.majority([true, true, false]))", "verdadero"},
		{"tipos", "type-checks", "imprimir(tipos.tipo([1, 2]))", "print(type_checks.type_of([1, 2]))", "lista"},
		{"errores", "error-tools", "imprimir(errores.mensaje(errores.crear(\"fallo\")))", "print(error_tools.message(error_tools.create(\"fallo\")))", "fallo"},
		{"resultados", "results", "imprimir(resultados.valor_o(resultados.ok(20), 0))", "print(results.value_or(results.ok(20), 0))", "20"},
		{"opciones", "options", "imprimir(opciones.valor_o(opciones.ninguna(), 42))", "print(options.value_or(options.none(), 42))", "42"},
		{"yaml", "yaml-tools", "imprimir(yaml.leer(\"edad: 30\")[\"edad\"])", "print(yaml_tools.parse(\"edad: 30\")[\"edad\"])", "30"},
		{"toml", "toml-tools", "imprimir(toml.leer(\"[app]\\npuerto = 8080\")[\"app\"][\"puerto\"])", "print(toml_tools.parse(\"[app]\\npuerto = 8080\")[\"app\"][\"puerto\"])", "8080"},
		{"ini", "ini-tools", "imprimir(ini.obtener(ini.leer(\"[app]\\nnombre=Brakvo\"), \"app\", \"nombre\", \"\"))", "print(ini_tools.get(ini_tools.parse(\"[app]\\nnombre=Brakvo\"), \"app\", \"nombre\", \"\"))", "Brakvo"},
		{"env-datos", "env-files", "imprimir(env_datos.leer(\"PUERTO=8080\")[\"PUERTO\"])", "print(env_files.parse(\"PUERTO=8080\")[\"PUERTO\"])", "8080"},
		{"tsv", "tsv-tools", "imprimir(tsv.mapas(\"nombre\\tedad\\nAna\\t20\")[0][\"nombre\"])", "print(tsv_tools.to_maps(\"nombre\\tedad\\nAna\\t20\")[0][\"nombre\"])", "Ana"},
		{"json-lineas", "json-lines", "imprimir(json_lineas.contar(\"{\\\"a\\\": 1}\\n{\\\"a\\\": 2}\"))", "print(json_lines.count(\"{\\\"a\\\": 1}\\n{\\\"a\\\": 2}\"))", "2"},
		{"binario", "binary-data", "imprimir(binario.a_binario(5))", "print(binary_data.to_binary(5))", "101"},
		{"flotantes", "floats", "imprimir(flotantes.redondear(1.567, 2))", "print(floats.round(1.567, 2))", "1.57"},
		{"enteros", "integers", "imprimir(enteros.suma_digitos(123))", "print(integers.digit_sum(123))", "6"},
		{"fechas-iso", "iso-dates", "imprimir(fechas_iso.dia_semana(\"2026-12-30\"))", "print(iso_dates.weekday(\"2026-12-30\"))", "3"},
		{"duraciones-iso", "iso-durations", "imprimir(duraciones_iso.leer(\"P1DT2H\")[\"total_segundos\"])", "print(iso_durations.parse(\"P1DT2H\")[\"total_segundos\"])", "93600"},
		{"monedas-datos", "currency-data", "imprimir(monedas_datos.formatear(\"USD\", 1234.5))", "print(currency_data.format(\"USD\", 1234.5))", "$1,234.50"},
		{"paises", "countries", "imprimir(paises.nombre(\"PR\"))", "print(countries.name(\"PR\"))", "Puerto Rico"},
		{"idiomas-datos", "language-data", "imprimir(idiomas_datos.direccion(\"ar\"))", "print(language_data.direction(\"ar\"))", "rtl"},
		{"codigos-postales-pr", "pr-zip-codes", "imprimir(codigos_postales_pr.region(\"00777\"))", "print(pr_zip_codes.region(\"00777\"))", "este"},
		{"telefonos-datos", "phone-data", "imprimir(telefonos_datos.formatear(\"7879148153\"))", "print(phone_data.format(\"7879148153\"))", "(787) 914-8153"},
		{"correos-datos", "email-data", "imprimir(correos_datos.dominio(\"ana@ejemplo.com\"))", "print(email_data.domain(\"ana@ejemplo.com\"))", "ejemplo.com"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-04: %d, quiero 100", len(casos))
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
