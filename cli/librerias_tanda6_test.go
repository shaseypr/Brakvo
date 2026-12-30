package main

// Tanda-06: 100 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-06/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda6Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 675 {
		t.Fatalf("catálogo: %d módulos, quiero 675 (275 hasta tanda-05 + 100 tanda-06)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"repartos", "deliveries", "imprimir(repartos.costo_distancia(100, 10, 5))", "print(deliveries.delivery_cost(100, 10, 5))", "510"},
		{"margenes", "margins", "imprimir(margenes.margen_bruto(100, 10))", "print(margins.gross_margin(100, 10))", "90"},
		{"punto-equilibrio", "break-even", "imprimir(punto_equilibrio.unidades(100, 10, 5))", "print(break_even.break_even_units(100, 10, 5))", "20"},
		{"roi", "roi-tools", "imprimir(roi.porcentaje(100, 10))", "print(roi_tools.roi_percent(100, 10))", "1000"},
		{"depreciacion", "depreciation", "imprimir(depreciacion.lineal_anual(100, 10, 5))", "print(depreciation.straight_line_annual(100, 10, 5))", "18"},
		{"activos", "financial-assets", "imprimir(activos.razon_liquidez(100, 10))", "print(financial_assets.liquidity_ratio(100, 10))", "10"},
		{"pasivos", "liabilities", "imprimir(pasivos.razon_deuda(100, 10))", "print(liabilities.debt_ratio(100, 10))", "1000"},
		{"patrimonio", "equity", "imprimir(patrimonio.neto(100, 10))", "print(equity.net_equity(100, 10))", "90"},
		{"ratios-financieros", "financial-ratios", "imprimir(ratios_financieros.corriente(100, 10))", "print(financial_ratios.current_ratio(100, 10))", "10"},
		{"metas-ahorro", "savings-goals", "imprimir(metas_ahorro.progreso(100, 10))", "print(savings_goals.progress(100, 10))", "100"},
		{"deudas", "debts", "imprimir(deudas.interes_mensual(100, 10))", "print(debts.monthly_interest(100, 10))", "0.833333333333"},
		{"tarjetas-credito", "credit-cards", "imprimir(tarjetas_credito.uso(100, 10))", "print(credit_cards.utilization(100, 10))", "1000"},
		{"hipotecas", "mortgages", "imprimir(hipotecas.cuota(100, 10, 5))", "print(mortgages.monthly_payment(100, 10, 5))", "20.5027661851"},
		{"alquileres", "rentals", "imprimir(alquileres.renta_anual(100))", "print(rentals.annual_rent(100))", "1200"},
		{"bienes-raices", "real-estate", "imprimir(bienes_raices.precio_por_pie(100, 10))", "print(real_estate.price_per_sqft(100, 10))", "10"},
		{"empleados", "employees", "imprimir(empleados.antiguedad(100, 10))", "print(employees.seniority_years(100, 10))", "0"},
		{"turnos", "shifts", "imprimir(turnos.horas(100, 10))", "print(shifts.shift_hours(100, 10))", "-66"},
		{"asistencia", "attendance", "imprimir(asistencia.porcentaje(100, 10))", "print(attendance.attendance_percent(100, 10))", "1000"},
		{"vacaciones", "vacations", "imprimir(vacaciones.acumulacion(100, 10))", "print(vacations.accrual(100, 10))", "1000"},
		{"evaluaciones", "evaluations", "imprimir(evaluaciones.nivel(100))", "print(evaluations.level(100))", "excelente"},
		{"reclutamiento", "recruiting", "imprimir(reclutamiento.puntaje(100, 10))", "print(recruiting.candidate_score(100, 10))", "55"},
		{"capacitacion", "training", "imprimir(capacitacion.progreso(100, 10))", "print(training.progress_percent(100, 10))", "100"},
		{"segmentacion-clientes", "customer-segments", "imprimir(segmentacion_clientes.segmento(100))", "print(customer_segments.segment(100))", "regular"},
		{"embudos", "funnels", "imprimir(embudos.conversion(100, 10))", "print(funnels.conversion_rate(100, 10))", "10"},
		{"campanas", "campaigns", "imprimir(campanas.ctr(100, 10))", "print(campaigns.ctr(100, 10))", "1000"},
		{"correo-mercadeo", "email-marketing", "imprimir(correo_mercadeo.tasa_apertura(100, 10))", "print(email_marketing.open_rate(100, 10))", "10"},
		{"resenas", "reviews", "imprimir(resenas.promedio([5, 4, 3]))", "print(reviews.average([5, 4, 3]))", "4"},
		{"encuestas", "surveys", "imprimir(encuestas.margen_error(100))", "print(surveys.margin_of_error(100))", "9.8"},
		{"soporte", "support", "imprimir(soporte.nivel_urgencia(100, 10))", "print(support.urgency_level(100, 10))", "critica"},
		{"tickets", "support-tickets", "imprimir(tickets.puntaje_prioridad({\"abierto\": verdadero, \"edad_horas\": 10, \"sla_horas\": 5, \"prioridad\": 2}))", "print(support_tickets.priority_score({\"abierto\": true, \"edad_horas\": 10, \"sla_horas\": 5, \"prioridad\": 2}))", "90"},
		{"garantias", "warranties", "imprimir(garantias.vigente(100, 10, 5))", "print(warranties.is_valid(100, 10, 5))", "falso"},
		{"devoluciones", "returns", "imprimir(devoluciones.elegible(100, 10, 5))", "print(returns.is_eligible(100, 10, 5))", "falso"},
		{"proveedores", "suppliers", "imprimir(proveedores.puntaje({\"entregas_ok\": 9, \"entregas_total\": 10, \"dias_entrega\": 2}))", "print(suppliers.score({\"entregas_ok\": 9, \"entregas_total\": 10, \"dias_entrega\": 2}))", "87"},
		{"paletas", "palettes", "imprimir(paletas.hsl_a_rgb(100, 10, 5))", "print(palettes.hsl_to_rgb(100, 10, 5))", "[255, 255, 255]"},
		{"armonias-color", "color-harmonies", "imprimir(armonias_color.tonos_armonia(100, 10))", "print(color_harmonies.harmony_hues(100, 10))", "[100]"},
		{"contraste", "contrast-tools", "imprimir(contraste.luminancia([255, 255, 255]))", "print(contrast_tools.luminance([255, 255, 255]))", "1"},
		{"sombras-3d", "shadows-3d", "imprimir(sombras_3d.longitud_sombra(100, 10))", "print(shadows_3d.shadow_length(100, 10))", "567.128181962"},
		{"reflejos", "reflections", "imprimir(reflejos.fresnel(100, 10))", "print(reflections.fresnel(100, 10))", "10"},
		{"refraccion", "refraction", "imprimir(refraccion.seno_refractado(100, 10, 5))", "print(refraction.refracted_sine(100, 10, 5))", "0.871557427477"},
		{"niebla", "fog", "imprimir(niebla.factor_lineal(100, 10, 5))", "print(fog.linear_factor(100, 10, 5))", "1"},
		{"cielo", "sky", "imprimir(cielo.altura_sol(100))", "print(sky.sun_height(100))", "-0.5"},
		{"atardecer", "sunset", "imprimir(atardecer.hora_puesta(100, 10))", "print(sunset.sunset_time(100, 10))", "19.8767547835"},
		{"estrellas", "stars", "imprimir(estrellas.posicion(100, 10))", "print(stars.position(100, 10))", "[0.302695801016, 0.800065286458]"},
		{"nubes", "clouds", "imprimir(nubes.color_nube(100, 10))", "print(clouds.cloud_color(100, 10))", "[255, 255, 255]"},
		{"lluvia", "rain", "imprimir(lluvia.velocidad_caida(100))", "print(rain.fall_speed(100))", "11.4"},
		{"nieve", "snow", "imprimir(nieve.deriva(100, 10, 5))", "print(snow.drift(100, 10, 5))", "999.785530748"},
		{"fuego", "fire", "imprimir(fuego.color_temperatura(100))", "print(fire.temperature_color(100))", "[40, 0, 0]"},
		{"humo", "smoke", "imprimir(humo.expansion(100, 10))", "print(smoke.expansion(100, 10))", "50"},
		{"agua", "water", "imprimir(agua.altura_ola(100, 10, 5))", "print(water.wave_height(100, 10, 5))", "-0.0641102976561"},
		{"olas", "ocean-waves", "imprimir(olas.altura(100, 10, 5, 2))", "print(ocean_waves.height(100, 10, 5, 2))", "0.382741580462"},
		{"rios", "rivers", "imprimir(rios.caudal(100, 10, 5))", "print(rivers.flow(100, 10, 5))", "5000"},
		{"montanas", "mountains", "imprimir(entero(montanas.altura(100, 10, 5, 2) * 1000))", "print(int(mountains.height(100, 10, 5, 2) * 1000))", "663"},
		{"hierba", "grass", "imprimir(hierba.briznas(100, 10))", "print(grass.blades(100, 10))", "1000"},
		{"cristales", "crystals", "imprimir(cristales.facetas(100))", "print(crystals.facets(100))", "102"},
		{"metales", "metals", "imprimir(metales.color_base(100)[\"r\"])", "print(metals.base_color(100)[\"r\"])", "150"},
		{"madera", "wood", "imprimir(madera.anillos(100, 10))", "print(wood.rings(100, 10))", "1000"},
		{"marmol", "marble", "imprimir(entero(marmol.veta_marmol(100, 10, 5, 2) * 1000))", "print(int(marble.marble_vein(100, 10, 5, 2) * 1000))", "45"},
		{"piel-material", "skin-material", "imprimir(piel_material.tono_piel(100)[\"r\"])", "print(skin_material.skin_tone(100)[\"r\"])", "90"},
		{"tela-material", "cloth-material", "imprimir(tela_material.tejido(100, 10, 5))", "print(cloth_material.weave(100, 10, 5))", "0"},
		{"cabello-material", "hair-material", "imprimir(cabello_material.brillo_cabello(100, 10, 5))", "print(hair_material.hair_shine(100, 10, 5))", "3.99615017264"},
		{"ojos-material", "eye-material", "imprimir(ojos_material.iris_color(100)[\"r\"])", "print(eye_material.iris_color(100)[\"r\"])", "80"},
		{"esferas", "spheres", "imprimir(esferas.volumen(100))", "print(spheres.volume(100))", "4188790.20479"},
		{"cilindros", "cylinders", "imprimir(cilindros.volumen(100, 10))", "print(cylinders.volume(100, 10))", "314159.265359"},
		{"conos", "cones", "imprimir(conos.volumen(100, 10))", "print(cones.volume(100, 10))", "104719.75512"},
		{"toros", "torus-shapes", "imprimir(toros.volumen(100, 10))", "print(torus_shapes.volume(100, 10))", "197392.088022"},
		{"cajas-3d", "boxes-3d", "imprimir(cajas_3d.volumen(100, 10, 5))", "print(boxes_3d.volume(100, 10, 5))", "5000"},
		{"prismas", "prisms", "imprimir(prismas.apotema(100, 10))", "print(prisms.apothem(100, 10))", "159.102579769"},
		{"piramides", "pyramids", "imprimir(piramides.area_base(100, 10))", "print(pyramids.base_area(100, 10))", "79551.2898844"},
		{"extrusiones", "extrusions", "imprimir(extrusiones.volumen(100, 10))", "print(extrusions.volume(100, 10))", "1000"},
		{"tubos-extra", "extra-tubes", "imprimir(tubos_extra.volumen_tubo(100, 10))", "print(extra_tubes.tube_volume(100, 10))", "314159.265359"},
		{"superficies", "surfaces", "imprimir(superficies.altura_superficie(100, 10, 5))", "print(surfaces.surface_height(100, 10, 5))", "0"},
		{"terrenos-extra", "extra-terrains", "imprimir(entero(terrenos_extra.altura_terreno(100, 10, 5, 2) * 1000))", "print(int(extra_terrains.terrain_height(100, 10, 5, 2) * 1000))", "1587"},
		{"islas", "islands", "imprimir(islas.mascara_isla(100, 10, 5))", "print(islands.island_mask(100, 10, 5))", "0"},
		{"cuevas", "caves", "imprimir(entero(cuevas.centro_tunel(100, 10, 5) * 1000))", "print(int(caves.tunnel_center(100, 10, 5) * 1000))", "-1940"},
		{"edificios", "buildings", "imprimir(edificios.pisos(100, 10))", "print(buildings.floors(100, 10))", "10"},
		{"casas", "houses", "imprimir(casas.area_techo(100, 10, 5))", "print(houses.roof_area(100, 10, 5))", "5099.01951359"},
		{"puentes", "bridges", "imprimir(puentes.altura_arco(100, 10, 5))", "print(bridges.arch_height(100, 10, 5))", "-1800"},
		{"caminos", "paths", "imprimir(caminos.longitud([[0, 0], [3, 4]]))", "print(paths.path_length([[0, 0], [3, 4]]))", "5"},
		{"vehiculos-3d", "vehicles-3d", "imprimir(vehiculos_3d.posicion_ruedas(100, 10))", "print(vehicles_3d.wheel_positions(100, 10))", "[[-50, 5], [50, 5], [-50, -5], [50, -5]]"},
		{"rostros", "faces", "imprimir(rostros.proporcion_ancho_alto(100, 10))", "print(faces.width_height_ratio(100, 10))", "10"},
		{"manos", "hands", "imprimir(manos.largo_dedo(100, 10))", "print(hands.finger_length(100, 10))", "0"},
		{"poses", "body-poses", "imprimir(poses.margen_equilibrio(100, 10, 5))", "print(body_poses.balance_margin(100, 10, 5))", "-95"},
		{"expresiones-faciales", "facial-expressions", "imprimir(expresiones_faciales.valencia(100, 10, 5))", "print(facial_expressions.valence(100, 10, 5))", "1"},
		{"jugadores", "players", "imprimir(jugadores.crear(100, 10)[\"vida\"])", "print(players.create(100, 10)[\"vida\"])", "280"},
		{"equipos", "teams", "imprimir(equipos.ventaja(100, 10))", "print(teams.advantage(100, 10))", "90"},
		{"turnos-juego", "game-turns", "imprimir(turnos_juego.siguiente(100, 10))", "print(game_turns.next_player(100, 10))", "1"},
		{"dados", "dice", "imprimir(dados.tirada(100, 10))", "print(dice.roll(100, 10))", "4"},
		{"cartas", "cards", "imprimir(cartas.crear(100, 10)[\"valor\"])", "print(cards.create(100, 10)[\"valor\"])", "100"},
		{"barajas", "decks", "imprimir(barajas.crear())", "print(decks.create())", "[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51]"},
		{"tableros", "boards", "imprimir(tableros.indice_celda(100, 10, 5))", "print(boards.cell_index(100, 10, 5))", "510"},
		{"ajedrez-util", "chess-utils", "imprimir(ajedrez_util.valor_pieza(100))", "print(chess_utils.piece_value(100))", "0"},
		{"damas-util", "checkers-utils", "imprimir(damas_util.es_casilla_valida(100, 10))", "print(checkers_utils.is_valid_square(100, 10))", "falso"},
		{"domino", "dominoes", "imprimir(domino.crear(100, 10))", "print(dominoes.create(100, 10))", "[10, 100]"},
		{"bingo", "bingo-game", "imprimir(bingo.carton(100))", "print(bingo_game.card(100))", "[[4, 18, 42, 48, 67], [12, 26, 33, 50, 72], [14, 16, 0, 47, 64], [1, 25, 34, 58, 66], [6, 20, 38, 52, 61]]"},
		{"loteria-util", "lottery-utils", "imprimir(loteria_util.combinaciones(100, 10))", "print(lottery_utils.combinations(100, 10))", "17310309456440"},
		{"ruleta", "roulette", "imprimir(ruleta.color_numero(100))", "print(roulette.number_color(100))", "invalido"},
		{"tragamonedas-util", "slot-machine-utils", "imprimir(tragamonedas_util.giro(100, 10))", "print(slot_machine_utils.spin(100, 10))", "[3, 8, 3]"},
		{"rompecabezas", "puzzles", "imprimir(rompecabezas.cantidad_piezas(100, 10, 5))", "print(puzzles.piece_count(100, 10, 5))", "40"},
		{"sopa-letras", "word-search", "imprimir(sopa_letras.generar(100, 10, 5))", "print(word_search.generate(100, 10, 5))", "[\"GBOTQVAVCH\", \"CNEVQFOFSD\", \"CBQVCZYZEV\", \"KNQBCJIFIF\", \"KFSHWHITYX\", \"GZMVSNMROT\", \"QBKLQTIPQT\", \"SPEZGTYTCF\", \"KFQXITWNKT\", \"WLUXURCDUT\", \"YZQPCBMZOB\", \"AXKPWHSTUX\", \"CTGREBOBEL\", \"SJWLADOJMR\", \"KVQRSPMFOF\", \"GNEFSTWDIF\", \"IBSHUVILMT\", \"YTEBALKTGB\", \"MJMJETSDYH\", \"YLMTCBODIN\", \"ONIBCRSVAD\", \"CXYPAXMLIN\", \"ETIPGVOFGN\", \"YJALCBODQR\", \"YRSNYTUXGH\", \"GRWVMTIPQH\", \"GZUTIJYLER\", \"YJIRUZYNIX\", \"APIZMTEJYP\", \"YNWDULIPKN\", \"WXONEHKBET\", \"WLWTEXEHKH\", \"CJCHMHODYB\", \"YRYNELGFEN\", \"QTQRYDERUH\", \"GBCDQRCJIF\", \"ULQFWHEJAZ\", \"KVGRIFQNWP\", \"ARSDYJKTEZ\", \"SHCXWJQJGN\", \"SNUPOZERSZ\", \"KPCLSZSRAL\", \"KJUVYJIDYV\", \"UBOTKHEHSP\", \"IFOZOVOVEX\", \"GVYLQTMNYL\", \"MZQRGVEBAJ\", \"INSNSJEHEX\", \"OXYJATAPCN\", \"MDUJEXUTGJ\", \"GZSXIDOXSJ\", \"AJOBUDMRAF\", \"SLQHUPGXEN\", \"MFMFGBETOB\", \"YVWBWHWHUX\", \"WTEROHSNKR\", \"ABKPGLQXMV\", \"IVAREFUJUT\", \"QZMVWJSXAX\", \"QXUTURWTKV\", \"ODOJGNEHIL\", \"ONWFGVGLIN\", \"IFMBWBYHOV\", \"CRCRYNIZAH\", \"OREJSLYVEP\", \"CTCJULIHAZ\", \"ANSLIPCHCD\", \"GTCPODWZCV\", \"AVIVEVGTSP\", \"KPAFQXGZYF\", \"YPAHIPQDYD\", \"UDYBQXOHET\", \"EFERUJWZON\", \"ALCXSBUTOJ\", \"EVGJQRKFUN\", \"UBOVUTUVYX\", \"ANMBQDUXEJ\", \"IVOJWPIZMP\", \"KFOJIFKFYX\", \"SNUBUXMZUP\", \"QTAFIZWJEP\", \"EHMPAXKZKD\", \"YJEDKNABCN\", \"WTIBSJSLQR\", \"OFKDCVQHOL\", \"IFKJAJIJWF\", \"YJSFERWZMZ\", \"OROVKPEDYR\", \"EHQBSZGZSN\", \"QDEPYBYZET\", \"SDADAFMNWH\", \"KHUJIXWDSR\", \"UNYNQDYXST\", \"ITODKDQTUR\", \"YROFCTORYT\", \"KDAVWVAJMB\", \"EPGRQZGFWL\", \"KDCFELOFGH\", \"MFINCBOLAN\", \"YPARKTQBCJ\"]"},
		{"crucigramas", "crosswords", "imprimir(crucigramas.puntos(\"CASA\"))", "print(crosswords.points(\"CASA\"))", "6"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-06: %d, quiero 100", len(casos))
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
