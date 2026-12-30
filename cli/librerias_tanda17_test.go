package main

// Tanda-16: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-17/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"sort"
	"strings"
	"testing"
)

func TestLibreriasTanda17Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1475 {
		t.Fatalf("catálogo: %d módulos, quiero 1475", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"accesibilidad-lectura-web", "web-reading-accessibility", "imprimir(accesibilidad_lectura_web.escala_texto(16, 150))", "print(web_reading_accessibility.scale_text(16, 150))", "24"},
		{"accesibilidad-teclado", "keyboard-accessibility", "imprimir(accesibilidad_teclado.tiempo_teclado_seg(20, 0.5))", "print(keyboard_accessibility.keyboard_seconds(20, 0.5))", "10"},
		{"artes-marciales-cinturones", "martial-arts-belts", "imprimir(artes_marciales_cinturones.orden_cinturon(\"blanco\"))", "print(martial_arts_belts.belt_rank(\"blanco\"))", "1"},
		{"astro-constelaciones-mes", "constellations-by-month", "imprimir(astro_constelaciones_mes.signo_del_mes(1))", "print(constellations_by_month.zodiac_sign_of_month(1))", "capricornio"},
		{"astro-eclipses-conceptos", "eclipse-concepts", "imprimir(astro_eclipses_conceptos.tipo_eclipse(\"luna\"))", "print(eclipse_concepts.eclipse_type(\"luna\"))", "solar"},
		{"astro-fase-lunar-datos", "moon-phase-data", "imprimir(astro_fase_lunar_datos.nombre_fase(0))", "print(moon_phase_data.phase_name(0))", "nueva"},
		{"astro-planetas-datos", "planet-data", "imprimir(astro_planetas_datos.distancia_ua(\"tierra\"))", "print(planet_data.distance_au(\"tierra\"))", "1"},
		{"audio-podcast-web", "web-podcast-audio", "imprimir(audio_podcast_web.reproductor_html(\"ep1.mp3\", \"Episodio 1\"))", "print(web_podcast_audio.player_html(\"ep1.mp3\", \"Episodio 1\"))", "<audio controls preload=\"metadata\" src=\"ep1.mp3\" aria-label=\"Episodio 1\"></audio>"},
		{"boletin-correo-asuntos", "email-newsletter-subjects", "imprimir(boletin_correo_asuntos.largo_ideal(\"5 ideas para vender mas esta semana\"))", "print(email_newsletter_subjects.ideal_length(\"5 ideas para vender mas esta semana\"))", "verdadero"},
		{"boxeo-cronometro-asaltos", "boxing-round-timer", "imprimir(boxeo_cronometro_asaltos.duracion_total_min(12, 3, 60))", "print(boxing_round_timer.total_minutes(12, 3, 60))", "47"},
		{"calendario-contenido-redes", "social-content-calendar", "imprimir(calendario_contenido_redes.publicaciones_mes(3))", "print(social_content_calendar.posts_per_month(3))", "13"},
		{"calendario-evento-web", "web-event-calendar", "imprimir(calendario_evento_web.fecha_ics(2026, 12, 30, 19, 0))", "print(web_event_calendar.ics_datetime(2026, 12, 30, 19, 0))", "20261230T190000"},
		{"camping-equipo-peso", "camping-gear-weight", "imprimir(camping_equipo_peso.peso_total_kg([2, 1.5, 0.5]))", "print(camping_gear_weight.total_weight_kg([2, 1.5, 0.5]))", "4"},
		{"carrera-5k-plan", "5k-race-plan", "imprimir(carrera_5k_plan.ritmo_meta(25))", "print(race_plan_5k.goal_pace(25))", "300"},
		{"catalogo-productos-web", "web-product-catalog", "imprimir(catalogo_productos_web.precio_final(50, 20))", "print(web_product_catalog.final_price(50, 20))", "40"},
		{"ciclismo-velocidad", "cycling-speed", "imprimir(ciclismo_velocidad.velocidad_kmh(30, 60))", "print(cycling_speed.speed_kmh(30, 60))", "30"},
		{"ciudades-diferencia-horaria", "city-time-differences", "imprimir(ciudades_diferencia_horaria.diferencia_horas(-4, 1))", "print(city_time_differences.hour_difference(-4, 1))", "5"},
		{"clima-escala-huracan", "hurricane-scale", "imprimir(clima_escala_huracan.categoria_numero(30))", "print(hurricane_scale.category_number(30))", "0"},
		{"clima-lluvia-acumulada", "rainfall-totals", "imprimir(clima_lluvia_acumulada.total_pulgadas([0.5, 1.0, 0.25]))", "print(rainfall_totals.total_inches([0.5, 1.0, 0.25]))", "1.75"},
		{"cocina-temperaturas-horno", "oven-temperatures", "imprimir(cocina_temperaturas_horno.fahrenheit_a_celsius(212))", "print(oven_temperatures.fahrenheit_to_celsius(212))", "100"},
		{"cocina-tiempos-coccion", "cooking-times-guide", "imprimir(cocina_tiempos_coccion.minutos_guia_por_kg(\"pollo_entero\"))", "print(cooking_times_guide.guide_minutes_per_kg(\"pollo_entero\"))", "45"},
		{"comercio-citas-recordatorio", "appointment-reminders", "imprimir(comercio_citas_recordatorio.falta_minutos(600, 660))", "print(appointment_reminders.minutes_until(600, 660))", "60"},
		{"comercio-costo-receta-venta", "recipe-cost-for-sale", "imprimir(comercio_costo_receta_venta.costo_ingredientes([2, 1, 0.5], [3, 4, 2]))", "print(recipe_cost_for_sale.ingredients_cost([2, 1, 0.5], [3, 4, 2]))", "11"},
		{"comercio-descuento-volumen", "volume-discount-tiers", "imprimir(comercio_descuento_volumen.pct_descuento(5))", "print(volume_discount_tiers.discount_percent(5))", "0"},
		{"comercio-entrega-zonas-pr", "pr-delivery-zones", "imprimir(comercio_entrega_zonas_pr.cargo_entrega(\"metro\"))", "print(pr_delivery_zones.delivery_fee(\"metro\"))", "5"},
		{"comercio-feria-artesanal", "craft-fair-sales", "imprimir(comercio_feria_artesanal.ganancia_neta(500, 75, 25, 150))", "print(craft_fair_sales.net_profit(500, 75, 25, 150))", "250"},
		{"comercio-inventario-reorden", "inventory-reorder-point", "imprimir(comercio_inventario_reorden.punto_reorden(10, 3, 15))", "print(inventory_reorder_point.reorder_point(10, 3, 15))", "45"},
		{"comercio-ivu-pr", "puerto-rico-sales-tax", "imprimir(comercio_ivu_pr.tasa())", "print(puerto_rico_sales_tax.tax_rate())", "0.115"},
		{"comercio-lista-espera", "waitlist-tools", "imprimir(comercio_lista_espera.posicion([\"Ana\", \"Luis\", \"Eva\"], \"Luis\"))", "print(waitlist_tools.position_of([\"Ana\", \"Luis\", \"Eva\"], \"Luis\"))", "2"},
		{"comercio-nomina-horas-extra", "shop-overtime-pay", "imprimir(comercio_nomina_horas_extra.horas_extra(45, 40))", "print(shop_overtime_pay.overtime_hours(45, 40))", "5"},
		{"comercio-precio-venta-local", "local-selling-price", "imprimir(comercio_precio_venta_local.precio_con_margen(60, 40))", "print(local_selling_price.price_with_margin(60, 40))", "100"},
		{"comercio-turnos-empleados-horas", "employee-shift-hours", "imprimir(comercio_turnos_empleados_horas.horas_turno(9, 17.5))", "print(employee_shift_hours.shift_hours(9, 17.5))", "8.5"},
		{"contraste-botones-web", "web-button-contrast", "imprimir(contraste_botones_web.luminancia(255, 255, 255))", "print(web_button_contrast.luminance(255, 255, 255))", "1"},
		{"cuenta-grupo-restaurante", "restaurant-group-bill", "imprimir(cuenta_grupo_restaurante.monto_propina(100, 18))", "print(restaurant_group_bill.tip_amount(100, 18))", "18"},
		{"curva-niveles-rpg", "rpg-level-curve", "imprimir(curva_niveles_rpg.xp_para_nivel(1, 100))", "print(rpg_level_curve.xp_for_level(1, 100))", "0"},
		{"datos-telefonos-pr-area", "pr-area-codes", "imprimir(datos_telefonos_pr_area.es_codigo_pr(787))", "print(pr_area_codes.is_pr_area_code(787))", "verdadero"},
		{"documentos-lista-verificacion", "document-checklist", "imprimir(documentos_lista_verificacion.porcentaje_listo({\"id\": verdadero, \"acta\": verdadero}))", "print(document_checklist.percent_ready({\"id\": verdadero, \"acta\": verdadero}))", "100"},
		{"documentos-vencimientos", "document-expirations", "imprimir(documentos_vencimientos.dias_restantes(200, 150))", "print(document_expirations.days_remaining(200, 150))", "50"},
		{"encuesta-rapida-web", "quick-web-poll", "imprimir(encuesta_rapida_web.total_votos([10, 25, 5]))", "print(quick_web_poll.total_votes([10, 25, 5]))", "40"},
		{"enlace-direccion-mapa", "map-address-link", "imprimir(enlace_direccion_mapa.codificar(\"Juncos PR\"))", "print(map_address_link.url_encode(\"Juncos PR\"))", "Juncos%20PR"},
		{"enlace-mensaje-comercio", "shop-message-link", "imprimir(enlace_mensaje_comercio.solo_digitos(\"(787) 555-0100\"))", "print(shop_message_link.digits_only(\"(787) 555-0100\"))", "7875550100"},
		{"enlaces-codigo-corto", "short-link-codes", "imprimir(enlaces_codigo_corto.codigo_de_numero(0))", "print(short_link_codes.code_from_number(0))", "0"},
		{"finanzas-alquiler-vs-comprar", "rent-vs-buy", "imprimir(finanzas_alquiler_vs_comprar.pago_mensual_hipoteca(120000, 0, 10))", "print(rent_vs_buy.mortgage_monthly_payment(120000, 0, 10))", "1000"},
		{"finanzas-auto-costo-milla", "car-cost-per-mile", "imprimir(finanzas_auto_costo_milla.costo_por_milla(6000, 10000))", "print(car_cost_per_mile.cost_per_mile(6000, 10000))", "0.6"},
		{"finanzas-credito-utilizacion", "credit-utilization", "imprimir(finanzas_credito_utilizacion.utilizacion(300, 1000))", "print(credit_utilization.utilization_percent(300, 1000))", "30"},
		{"finanzas-deuda-avalancha", "debt-avalanche", "imprimir(finanzas_deuda_avalancha.indices_por_tasa([10, 25, 15]))", "print(debt_avalanche.indices_by_rate([10, 25, 15]))", "[1, 2, 0]"},
		{"finanzas-deuda-bola-nieve", "debt-snowball", "imprimir(finanzas_deuda_bola_nieve.orden_bola_nieve([900, 200, 500]))", "print(debt_snowball.snowball_order([900, 200, 500]))", "[200, 500, 900]"},
		{"finanzas-fondo-emergencia", "emergency-fund-planner", "imprimir(finanzas_fondo_emergencia.meta(1500, 6))", "print(emergency_fund_planner.fund_goal(1500, 6))", "9000"},
		{"finanzas-interes-compuesto", "compound-interest", "imprimir(finanzas_interes_compuesto.monto_final(1000, 10, 2))", "print(compound_interest.future_value(1000, 10, 2))", "1210"},
		{"finanzas-metas-viaje", "travel-savings-goal", "imprimir(finanzas_metas_viaje.falta(2000, 500))", "print(travel_savings_goal.amount_left(2000, 500))", "1500"},
		{"finanzas-presupuesto-503020", "budget-50-30-20", "imprimir(finanzas_presupuesto_503020.necesidades(2000))", "print(budget_50_30_20.needs_amount(2000))", "1000"},
		{"finanzas-seguro-deducible", "insurance-deductible", "imprimir(finanzas_seguro_deducible.paga_asegurado(3000, 500))", "print(insurance_deductible.insured_pays(3000, 500))", "500"},
		{"finanzas-tarjeta-pago-minimo", "card-minimum-payment", "imprimir(finanzas_tarjeta_pago_minimo.pago_minimo(1000, 2, 25))", "print(card_minimum_payment.minimum_payment(1000, 2, 25))", "25"},
		{"fitness-estiramientos-tiempos", "stretching-times", "imprimir(fitness_estiramientos_tiempos.tiempo_total_seg(30, 8, 2))", "print(stretching_times.total_seconds(30, 8, 2))", "480"},
		{"fitness-flexiones-progreso", "pushup-progress", "imprimir(fitness_flexiones_progreso.total_semanal(20, 5))", "print(pushup_progress.weekly_total(20, 5))", "100"},
		{"fitness-repeticion-maxima", "one-rep-max", "imprimir(fitness_repeticion_maxima.una_repeticion_maxima(60, 5))", "print(one_rep_max.one_rep_max(60, 5))", "70"},
		{"fitness-volumen-entrenamiento", "training-volume", "imprimir(fitness_volumen_entrenamiento.volumen_serie(60, 10))", "print(training_volume.set_volume(60, 10))", "600"},
		{"formulario-solicitud-servicio", "service-request-form", "imprimir(formulario_solicitud_servicio.es_valido(\"Ana\", \"ana@correo.com\", \"Necesito una pagina web\"))", "print(service_request_form.is_valid(\"Ana\", \"ana@correo.com\", \"Necesito una pagina web\"))", "verdadero"},
		{"hashtags-utiles", "hashtag-tools", "imprimir(hashtags_utiles.es_valido(\"#musica\"))", "print(hashtag_tools.is_valid(\"#musica\"))", "verdadero"},
		{"hogar-consumo-agua", "home-water-use", "imprimir(hogar_consumo_agua.litros_por_dia(4, 150))", "print(home_water_use.liters_per_day(4, 150))", "600"},
		{"hogar-despensa-caducidad", "pantry-expiration", "imprimir(hogar_despensa_caducidad.vencidos({\"leche\": -2, \"arroz\": 90}))", "print(pantry_expiration.expired_items({\"leche\": -2, \"arroz\": 90}))", "[\"leche\"]"},
		{"hogar-limpieza-calendario", "cleaning-schedule", "imprimir(hogar_limpieza_calendario.toca_hoy(17, 10, 7))", "print(cleaning_schedule.due_today(17, 10, 7))", "verdadero"},
		{"hogar-lista-compra", "grocery-list-tools", "imprimir(hogar_lista_compra.total_articulos({\"leche\": 2, \"pan\": 1, \"huevos\": 12}))", "print(grocery_list_tools.total_items({\"leche\": 2, \"pan\": 1, \"huevos\": 12}))", "15"},
		{"hogar-mascotas-comida", "pet-food-portions", "imprimir(hogar_mascotas_comida.gramos_diarios(10, 20))", "print(pet_food_portions.daily_grams(10, 20))", "200"},
		{"hogar-mascotas-edad", "pet-age", "imprimir(hogar_mascotas_edad.edad_humana_perro(1))", "print(pet_age.dog_human_years(1))", "15"},
		{"hogar-plantas-riego", "plant-watering", "imprimir(hogar_plantas_riego.toca_regar(3, 3))", "print(plant_watering.needs_watering(3, 3))", "verdadero"},
		{"horario-negocio-semana", "shop-weekly-hours", "imprimir(horario_negocio_semana.horas_dia(9, 17))", "print(shop_weekly_hours.day_hours(9, 17))", "8"},
		{"imagenes-alt-texto", "image-alt-text", "imprimir(imagenes_alt_texto.es_valido(\"Perro corriendo en la playa\"))", "print(image_alt_text.is_valid(\"Perro corriendo en la playa\"))", "verdadero"},
		{"kayak-remada", "kayak-paddling", "imprimir(kayak_remada.velocidad_kmh(6, 60))", "print(kayak_paddling.speed_kmh(6, 60))", "6"},
		{"liga-calendario-partidos", "league-fixture-rounds", "imprimir(liga_calendario_partidos.jornadas(10, 2))", "print(league_fixture_rounds.matchdays(10, 2))", "18"},
		{"llave-eliminacion-directa", "single-elimination-bracket", "imprimir(llave_eliminacion_directa.rondas(8))", "print(single_elimination_bracket.rounds(8))", "3"},
		{"mapas-escala-distancia", "map-scale-distance", "imprimir(mapas_escala_distancia.distancia_real_km(4, 50000))", "print(map_scale_distance.real_distance_km(4, 50000))", "2"},
		{"mapas-rumbo-compas", "compass-bearings", "imprimir(mapas_rumbo_compas.normalizar_grados(450))", "print(compass_bearings.normalize_degrees(450))", "90"},
		{"maraton-ritmos", "marathon-pacing", "imprimir(maraton_ritmos.parcial_km(3, 30, 21.0975))", "print(marathon_pacing.split_minutes(3, 30, 21.0975))", "105"},
		{"menu-restaurante-web", "restaurant-menu-web", "imprimir(menu_restaurante_web.precio_formato(12.5))", "print(restaurant_menu_web.price_format(12.5))", "$12.50"},
		{"moderacion-comentarios-web", "web-comment-moderation", "imprimir(moderacion_comentarios_web.enlaces_en(\"mira http://a.com y www.b.com\"))", "print(web_comment_moderation.link_count(\"mira http://a.com y www.b.com\"))", "2"},
		{"montanas-pr-datos", "pr-mountain-data", "imprimir(montanas_pr_datos.altura_m(\"cerro de punta\"))", "print(pr_mountain_data.height_meters(\"cerro de punta\"))", "1338"},
		{"municipios-pr-coordenadas", "pr-municipality-coordinates", "imprimir(municipios_pr_coordenadas.coordenadas(\"narnia\"))", "print(pr_municipality_coordinates.coordinates(\"narnia\"))", "[]"},
		{"municipios-pr-distancias", "pr-municipality-distances", "imprimir(municipios_pr_distancias.km_entre_municipios(\"san juan\", \"san juan\"))", "print(pr_municipality_distances.km_between_towns(\"san juan\", \"san juan\"))", "0"},
		{"natacion-ritmo", "swimming-pace", "imprimir(natacion_ritmo.ritmo_100m(120, 100))", "print(swimming_pace.pace_100m(120, 100))", "120"},
		{"opiniones-clientes-web", "web-customer-reviews", "imprimir(opiniones_clientes_web.promedio([5, 4, 5, 3]))", "print(web_customer_reviews.average([5, 4, 5, 3]))", "4.25"},
		{"pagina-aterrizaje-secciones", "landing-page-sections", "imprimir(pagina_aterrizaje_secciones.puntaje_pagina([]))", "print(landing_page_sections.page_score([]))", "0"},
		{"pago-movil-pr-registro", "pr-mobile-payment-records", "imprimir(pago_movil_pr_registro.registro(\"2026-12-01\", \"Ana\", 25, \"pagina web\"))", "print(pr_mobile_payment_records.make_record(\"2026-12-01\", \"Ana\", 25, \"pagina web\"))", "{\"fecha\": \"2026-12-01\", \"nombre\": \"Ana\", \"monto\": 25, \"nota\": \"pagina web\"}"},
		{"patineta-trucos-puntos", "skateboard-trick-points", "imprimir(patineta_trucos_puntos.puntos_truco(100, verdadero))", "print(skateboard_trick_points.trick_points(100, verdadero))", "150"},
		{"pesca-medidas", "fishing-measures", "imprimir(pesca_medidas.pulgadas_a_cm(10))", "print(fishing_measures.inches_to_cm(10))", "25.4"},
		{"playas-pr-datos", "pr-beach-data", "imprimir(playas_pr_datos.coordenadas_playa(\"luquillo\"))", "print(pr_beach_data.beach_coordinates(\"luquillo\"))", "[18.388, -65.716]"},
		{"preguntas-frecuentes-web", "web-faq-tools", "imprimir(preguntas_frecuentes_web.ancla(\"¿Cuánto cuesta el envío?\"))", "print(web_faq_tools.anchor(\"¿Cuánto cuesta el envío?\"))", "cuanto-cuesta-el-envio"},
		{"qr-contenido-practico", "practical-qr-content", "imprimir(qr_contenido_practico.qr_wifi(\"MiRed\", \"clave123\", \"WPA\"))", "print(practical_qr_content.wifi_qr(\"MiRed\", \"clave123\", \"WPA\"))", "WIFI:T:WPA;S:MiRed;P:clave123;;"},
		{"reservas-mesa-web", "web-table-reservations", "imprimir(reservas_mesa_web.mesas_necesarias(4, 4))", "print(web_table_reservations.tables_needed(4, 4))", "1"},
		{"salud-calorias-mantenimiento", "maintenance-calories", "imprimir(salud_calorias_mantenimiento.metabolismo_basal_hombre(80, 180, 30))", "print(maintenance_calories.bmr_male(80, 180, 30))", "1780"},
		{"salud-frecuencia-cardiaca-zonas", "heart-rate-zones", "imprimir(salud_frecuencia_cardiaca_zonas.frecuencia_maxima_estimada(40))", "print(heart_rate_zones.estimated_max_heart_rate(40))", "180"},
		{"salud-imc-educativo", "educational-bmi", "imprimir(salud_imc_educativo.rango_educativo(17))", "print(educational_bmi.educational_range(17))", "bajo_referencia"},
		{"salud-proteina-diaria", "daily-protein", "imprimir(salud_proteina_diaria.proteina_gramos(80, 1.6))", "print(daily_protein.protein_grams(80, 1.6))", "128"},
		{"senderismo-ruta", "hiking-route", "imprimir(senderismo_ruta.tiempo_horas(10, 600))", "print(hiking_route.hours_needed(10, 600))", "3"},
		{"surf-olas-practico", "practical-surf-waves", "imprimir(surf_olas_practico.altura_pies(1))", "print(practical_surf_waves.height_feet(1))", "3.28084"},
		{"texto-redes-limites", "social-text-limits", "imprimir(texto_redes_limites.limite_plataforma(\"x\"))", "print(social_text_limits.platform_limit(\"x\"))", "280"},
		{"vcard-contacto", "contact-vcard", "imprimir(vcard_contacto.vcard(\"Luis\", \"9395550101\", \"\", \"\"))", "print(contact_vcard.make_vcard(\"Luis\", \"9395550101\", \"\", \"\"))", "BEGIN:VCARD\nVERSION:3.0\nFN:Luis\nTEL;TYPE=CELL:+19395550101\nEND:VCARD"},
		{"viajes-equipaje-peso", "luggage-weight", "imprimir(viajes_equipaje_peso.kg_a_libras(23))", "print(luggage_weight.kg_to_pounds(23))", "50.70626"},
		{"viajes-presupuesto-diario", "daily-travel-budget", "imprimir(viajes_presupuesto_diario.presupuesto_por_dia(1000, 10))", "print(daily_travel_budget.budget_per_day(1000, 10))", "100"},
		{"video-subtitulos-tiempos", "subtitle-timing", "imprimir(video_subtitulos_tiempos.caracteres_por_segundo(40, 2))", "print(subtitle_timing.characters_per_second(40, 2))", "20"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-17: %d, quiero 100", len(casos))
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
				s = strings.TrimSuffix(s, ".0")
				// Mapas: CLI ordena claves y web no; comparar como conjunto.
				if strings.HasPrefix(s, "{") && strings.HasSuffix(s, "}") {
					partes := strings.Split(s[1:len(s)-1], ", ")
					for i := range partes {
						partes[i] = strings.TrimSpace(partes[i])
					}
					sort.Strings(partes)
					return "{" + strings.Join(partes, ", ") + "}"
				}
				return s
			}
			if norm(got) != norm(c.esperado) {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
