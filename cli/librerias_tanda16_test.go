package main

// Tanda-16: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-16/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"sort"
	"strings"
	"testing"
)

func TestLibreriasTanda16Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1375 {
		t.Fatalf("catálogo: %d módulos, quiero 1375", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"ajedrez-reloj", "chess-clock", "imprimir(ajedrez_reloj.segundos_por_jugada(10, 40, 0))", "print(chess_clock.seconds_per_move(10, 40, 0))", "15"},
		{"alerta-anomalia-costo", "cost-anomaly-alert", "imprimir(alerta_anomalia_costo.porcentaje_usado(100, 100))", "print(cost_anomaly_alert.percent_used(100, 100))", "100"},
		{"alerta-gasto-100-porciento", "spend-alert-100-percent", "imprimir(alerta_gasto_100_porciento.porcentaje_usado(250, 1000))", "print(spend_alert_100_percent.percent_used(250, 1000))", "25"},
		{"alerta-gasto-50-porciento", "spend-alert-50-percent", "imprimir(alerta_gasto_50_porciento.porcentaje_usado(250, 1000))", "print(spend_alert_50_percent.percent_used(250, 1000))", "25"},
		{"alerta-gasto-80-porciento", "spend-alert-80-percent", "imprimir(alerta_gasto_80_porciento.porcentaje_usado(250, 1000))", "print(spend_alert_80_percent.percent_used(250, 1000))", "25"},
		{"amanecer-atardecer", "sunrise-sunset-estimates", "imprimir(amanecer_atardecer.declinacion(355))", "print(sunrise_sunset_estimates.declination(355))", "-23.44"},
		{"apagado-ordenado", "graceful-shutdown", "imprimir(apagado_ordenado.pasos())", "print(graceful_shutdown.steps())", "[\"dejar_de_aceptar\", \"terminar_peticiones\", \"cerrar_conexiones\", \"salir\"]"},
		{"audio-frecuencias-notas", "note-frequencies", "imprimir(audio_frecuencias_notas.midi_a_hz(69))", "print(note_frequencies.midi_to_hz(69))", "440"},
		{"audio-muestreo", "audio-sampling", "imprimir(audio_muestreo.kbps(44100, 16, 2))", "print(audio_sampling.kbps(44100, 16, 2))", "1411.2"},
		{"audio-niveles-db", "audio-levels-db", "imprimir(audio_niveles_db.db_a_amplitud(0))", "print(audio_levels_db.db_to_amplitude(0))", "1"},
		{"baloncesto-tiros", "basketball-shooting", "imprimir(baloncesto_tiros.porcentaje(5, 10))", "print(basketball_shooting.percent(5, 10))", "50"},
		{"baraja-espanola-puntos", "spanish-deck-points", "imprimir(baraja_espanola_puntos.puntos_carta(1))", "print(spanish_deck_points.card_points(1))", "11"},
		{"beisbol-estadisticas", "baseball-stats", "imprimir(beisbol_estadisticas.promedio(30, 100))", "print(baseball_stats.average(30, 100))", "0.3"},
		{"boliche-puntuacion", "bowling-score", "imprimir(boliche_puntuacion.total([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]))", "print(bowling_score.total([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]))", "300"},
		{"cabeceras-seguridad", "security-headers", "imprimir(cabeceras_seguridad.cabeceras())", "print(security_headers.headers())", "{\"Strict-Transport-Security\": \"max-age=31536000; includeSubDomains\", \"X-Content-Type-Options\": \"nosniff\", \"X-Frame-Options\": \"DENY\", \"Content-Security-Policy\": \"default-src 'self'\", \"Referrer-Policy\": \"no-referrer\", \"Permissions-Policy\": \"camera=(), microphone=(), geolocation=()\"}"},
		{"calendario-lunar-practico", "practical-lunar-calendar", "imprimir(calendario_lunar_practico.edad_dias(0))", "print(practical_lunar_calendar.age_days(0))", "0"},
		{"cartel-letras", "sign-lettering", "imprimir(cartel_letras.altura_cm(3))", "print(sign_lettering.height_cm(3))", "2.5"},
		{"chequeo-salud", "health-check", "imprimir(chequeo_salud.evaluar({\"bd\": verdadero}))", "print(health_check.evaluate({\"bd\": verdadero}))", "saludable"},
		{"cifrado-en-transito", "encryption-in-transit", "imprimir(cifrado_en_transito.es_seguro(\"https://ejemplo.com\"))", "print(encryption_in_transit.is_secure_url(\"https://ejemplo.com\"))", "verdadero"},
		{"cola-por-lotes", "batch-queue", "imprimir(cola_por_lotes.encolar([], \"a\"))", "print(batch_queue.enqueue([], \"a\"))", "[\"a\"]"},
		{"cola-publicacion-suscripcion", "pub-sub-queue", "imprimir(cola_publicacion_suscripcion.encolar([], \"noticias\", \"hola\"))", "print(pub_sub_queue.enqueue([], \"noticias\", \"hola\"))", "[\"noticias|hola\"]"},
		{"color-imprenta-cmyk", "print-cmyk", "imprimir(color_imprenta_cmyk.rgb_a_cmyk(255, 255, 255))", "print(print_cmyk.rgb_to_cmyk(255, 255, 255))", "[0, 0, 0, 0]"},
		{"color-rgb-hsl-practico", "practical-rgb-hsl", "imprimir(color_rgb_hsl_practico.rgb_a_hex(255, 0, 0))", "print(practical_rgb_hsl.rgb_to_hex(255, 0, 0))", "#FF0000"},
		{"consumo-gasolina", "fuel-consumption", "imprimir(consumo_gasolina.mpg(300, 10))", "print(fuel_consumption.mpg(300, 10))", "30"},
		{"coordenadas-gps", "gps-coordinates", "imprimir(coordenadas_gps.a_dms(18.5))", "print(gps_coordinates.to_dms(18.5))", "{\"signo\": 1, \"grados\": 18, \"minutos\": 30, \"segundos\": 0}"},
		{"cortocircuito", "circuit-breaker", "imprimir(cortocircuito.debe_abrir(20, 10))", "print(circuit_breaker.should_open(20, 10))", "verdadero"},
		{"deprecacion-api", "api-deprecation", "imprimir(deprecacion_api.dias_restantes(10, 40))", "print(api_deprecation.days_remaining(10, 40))", "30"},
		{"distancias-mapa", "map-distances", "imprimir(distancias_mapa.km_entre(0, 0, 0, 1))", "print(map_distances.km_between(0, 0, 0, 1))", "111.194926645"},
		{"domino-parejas-pr", "pr-domino-pairs", "imprimir(domino_parejas_pr.puntos_mano([[6, 6], [5, 3]]))", "print(pr_domino_pairs.hand_points([[6, 6], [5, 3]]))", "20"},
		{"drenaje-conexiones", "connection-draining", "imprimir(drenaje_conexiones.tiempo_espera(100, 10))", "print(connection_draining.wait_seconds(100, 10))", "10"},
		{"energia-hogar", "home-energy", "imprimir(energia_hogar.kwh(1000, 1))", "print(home_energy.kwh(1000, 1))", "1"},
		{"expiracion-tokens", "token-expiration", "imprimir(expiracion_tokens.vigente(1000, 1000, 3600))", "print(token_expiration.is_valid(1000, 1000, 3600))", "verdadero"},
		{"fases-sueno", "sleep-cycles", "imprimir(fases_sueno.ciclos(7.5))", "print(sleep_cycles.cycles(7.5))", "5"},
		{"foto-distancia-focal", "focal-length", "imprimir(foto_distancia_focal.angulo_grados(50))", "print(focal_length.angle_degrees(50))", "39.597752709"},
		{"foto-encuadre-tercios", "rule-of-thirds-framing", "imprimir(foto_encuadre_tercios.puntos(900, 600))", "print(rule_of_thirds_framing.points(900, 600))", "[[300, 200], [600, 200], [300, 400], [600, 400]]"},
		{"foto-exposicion", "photo-exposure", "imprimir(foto_exposicion.ev(1, 1))", "print(photo_exposure.ev(1, 1))", "0"},
		{"foto-profundidad-campo", "depth-of-field", "imprimir(foto_profundidad_campo.hiperfocal_m(50, 8))", "print(depth_of_field.hyperfocal_m(50, 8))", "10.775862069"},
		{"foto-regla-sunny16", "sunny-16-rule", "imprimir(foto_regla_sunny16.velocidad(100))", "print(sunny_16_rule.shutter(100))", "0.01"},
		{"foto-resolucion-impresion", "print-resolution", "imprimir(foto_resolucion_impresion.pixeles_para(10, 300))", "print(print_resolution.pixels_for(10, 300))", "3000"},
		{"foto-tamanos-redes", "social-photo-sizes", "imprimir(foto_tamanos_redes.cuadrada())", "print(social_photo_sizes.square())", "[1080, 1080]"},
		{"futbol-puntos-liga", "soccer-league-points", "imprimir(futbol_puntos_liga.puntos(10, 5, 3))", "print(soccer_league_points.points(10, 5, 3))", "35"},
		{"golf-handicap-practico", "practical-golf-handicap", "imprimir(golf_handicap_practico.neto(90, 18))", "print(practical_golf_handicap.net_score(90, 18))", "72"},
		{"hidratacion-diaria", "daily-hydration", "imprimir(hidratacion_diaria.ml_por_kg(70))", "print(daily_hydration.ml_by_kg(70))", "2450"},
		{"imagen-peso-archivo", "image-file-size", "imprimir(imagen_peso_archivo.megapixeles(4000, 3000))", "print(image_file_size.megapixels(4000, 3000))", "12"},
		{"impresion-papel", "paper-printing", "imprimir(impresion_papel.tamano(\"carta\"))", "print(paper_printing.size(\"carta\"))", "[8.5, 11]"},
		{"indice-calor", "heat-index", "imprimir(indice_calor.fahrenheit(90, 70))", "print(heat_index.heat_index_f(90, 70))", "105.9220206"},
		{"limite-cubeta-fugas", "leaky-bucket-limit", "imprimir(limite_cubeta_fugas.permitido(0, 0))", "print(leaky_bucket_limit.allowed(0, 0))", "verdadero"},
		{"limite-cubeta-tokens", "token-bucket-limit", "imprimir(limite_cubeta_tokens.permitido(1, 0))", "print(token_bucket_limit.allowed(1, 0))", "verdadero"},
		{"limite-por-dia", "per-day-limit", "imprimir(limite_por_dia.permitido(0))", "print(per_day_limit.allowed(0))", "verdadero"},
		{"limite-por-hora", "per-hour-limit", "imprimir(limite_por_hora.permitido(0))", "print(per_hour_limit.allowed(0))", "verdadero"},
		{"limite-por-minuto", "per-minute-limit", "imprimir(limite_por_minuto.permitido(0))", "print(per_minute_limit.allowed(0))", "verdadero"},
		{"limite-ventana-deslizante", "sliding-window-limit", "imprimir(limite_ventana_deslizante.permitido([], 1000))", "print(sliding_window_limit.allowed([], 1000))", "verdadero"},
		{"lista-permitidos-ip", "ip-allowlist", "imprimir(lista_permitidos_ip.permitida([\"203.0.113.7\"], \"203.0.113.7\"))", "print(ip_allowlist.is_allowed([\"203.0.113.7\"], \"203.0.113.7\"))", "verdadero"},
		{"lluvia-medidas", "rain-measures", "imprimir(lluvia_medidas.pulgadas_a_mm(1))", "print(rain_measures.inches_to_mm(1))", "25.4"},
		{"luz-lumenes-hogar", "home-lumens", "imprimir(luz_lumenes_hogar.lumenes_cuarto(\"sala\", 20))", "print(home_lumens.room_lumens(\"sala\", 20))", "3000"},
		{"mareas-practicas", "practical-tides", "imprimir(mareas_practicas.subida_hora(12, 1))", "print(practical_tides.rise_in_hour(12, 1))", "1"},
		{"medidas-cocina", "kitchen-measures", "imprimir(medidas_cocina.tazas_a_ml(1))", "print(kitchen_measures.cups_to_ml(1))", "240"},
		{"medidas-hogar", "home-measures", "imprimir(medidas_hogar.pies_a_metros(1))", "print(home_measures.feet_to_meters(1))", "0.3048"},
		{"miniatura-video", "video-thumbnails", "imprimir(miniatura_video.tamano())", "print(video_thumbnails.size())", "[1280, 720]"},
		{"multirregion", "multi-region-setup", "imprimir(multirregion.zonas())", "print(multi_region_setup.zones())", "[\"norte-1\", \"norte-2\", \"sur-1\", \"sur-2\", \"este-1\", \"este-2\", \"oeste-1\", \"oeste-2\", \"central-1\"]"},
		{"paleta-foto-temperatura", "color-temperature", "imprimir(paleta_foto_temperatura.descripcion(2200))", "print(color_temperature.description(2200))", "calida"},
		{"pantalla-aspecto", "screen-aspect", "imprimir(pantalla_aspecto.alto_desde_ancho(1920, 16, 9))", "print(screen_aspect.height_from_width(1920, 16, 9))", "1080"},
		{"pantalla-ppi", "screen-ppi", "imprimir(pantalla_ppi.ppi(1920, 1080, 24))", "print(screen_ppi.ppi(1920, 1080, 24))", "91.7877987534"},
		{"pasos-actividad", "step-activity", "imprimir(pasos_actividad.km(10000))", "print(step_activity.km(10000))", "7.62"},
		{"politica-contrasenas", "password-policy", "imprimir(politica_contrasenas.evaluar(\"ClaveSegura123!\"))", "print(password_policy.evaluate(\"ClaveSegura123!\"))", "100"},
		{"porcentajes-cotidianos", "everyday-percents", "imprimir(porcentajes_cotidianos.parte_de(20, 200))", "print(everyday_percents.percent_of(20, 200))", "40"},
		{"presion-atmosferica", "air-pressure", "imprimir(presion_atmosferica.hpa_a_inhg(1013.25))", "print(air_pressure.hpa_to_inhg(1013.25))", "29.9212435662"},
		{"presupuesto-mensual-nube", "monthly-cloud-budget", "imprimir(presupuesto_mensual_nube.porcentaje_usado(250, 1000))", "print(monthly_cloud_budget.percent_used(250, 1000))", "25"},
		{"pronostico-gasto-nube", "cloud-spend-forecast", "imprimir(pronostico_gasto_nube.porcentaje_usado(250, 1000))", "print(cloud_spend_forecast.percent_used(250, 1000))", "25"},
		{"proporciones-receta", "recipe-ratios", "imprimir(proporciones_receta.factor(4, 8))", "print(recipe_ratios.factor(4, 8))", "2"},
		{"punto-rocio", "dew-point", "imprimir(punto_rocio.rocio_c(30, 50))", "print(dew_point.dew_point_c(30, 50))", "18.4228760547"},
		{"region-central-nube", "central-cloud-region", "imprimir(region_central_nube.zonas())", "print(central_cloud_region.zones())", "[\"central-1\", \"central-2\"]"},
		{"region-este-nube", "east-cloud-region", "imprimir(region_este_nube.zonas())", "print(east_cloud_region.zones())", "[\"este-1\", \"este-2\", \"este-3\"]"},
		{"region-norte-nube", "north-cloud-region", "imprimir(region_norte_nube.zonas())", "print(north_cloud_region.zones())", "[\"norte-1\", \"norte-2\", \"norte-3\"]"},
		{"region-oeste-nube", "west-cloud-region", "imprimir(region_oeste_nube.zonas())", "print(west_cloud_region.zones())", "[\"oeste-1\", \"oeste-2\", \"oeste-3\"]"},
		{"region-sur-nube", "south-cloud-region", "imprimir(region_sur_nube.zonas())", "print(south_cloud_region.zones())", "[\"sur-1\", \"sur-2\"]"},
		{"reintento-con-variacion", "jitter-retry", "imprimir(reintento_con_variacion.espera_en_intento(2, 7))", "print(jitter_retry.wait_for_attempt_ms(2, 7))", "243"},
		{"reintento-exponencial", "exponential-retry", "imprimir(reintento_exponencial.espera_en_intento(1))", "print(exponential_retry.wait_for_attempt_ms(1))", "100"},
		{"reintento-fijo", "fixed-retry", "imprimir(reintento_fijo.espera_en_intento(1))", "print(fixed_retry.wait_for_attempt_ms(1))", "250"},
		{"reintento-lineal", "linear-retry", "imprimir(reintento_lineal.espera_en_intento(1))", "print(linear_retry.wait_for_attempt_ms(1))", "100"},
		{"reloj-24h", "clock-24h", "imprimir(reloj_24h.a_24h(12, 0))", "print(clock_24h.to_24h(12, 0))", "0"},
		{"ritmo-corredor", "running-pace", "imprimir(ritmo_corredor.paso_min_km(50, 10))", "print(running_pace.pace_min_km(50, 10))", "5"},
		{"rotacion-claves", "key-rotation", "imprimir(rotacion_claves.debe_rotar(90, 90))", "print(key_rotation.should_rotate(90, 90))", "verdadero"},
		{"sensacion-frio", "wind-chill", "imprimir(sensacion_frio.fahrenheit(30, 20))", "print(wind_chill.wind_chill_f(30, 20))", "17.3617837565"},
		{"sombra-solar", "solar-shadow", "imprimir(sombra_solar.largo(10, 45))", "print(solar_shadow.length(10, 45))", "10"},
		{"sonda-listo", "readiness-probe", "imprimir(sonda_listo.listo(verdadero, verdadero))", "print(readiness_probe.is_ready(verdadero, verdadero))", "verdadero"},
		{"sonda-vivo", "liveness-probe", "imprimir(sonda_vivo.vivo(verdadero, 0))", "print(liveness_probe.is_alive(verdadero, 0))", "verdadero"},
		{"temperatura-cotidiana", "everyday-temperature", "imprimir(temperatura_cotidiana.c_a_f(0))", "print(everyday_temperature.c_to_f(0))", "32"},
		{"tenis-marcador", "tennis-score", "imprimir(tenis_marcador.nombre_punto(0))", "print(tennis_score.point_name(0))", "0"},
		{"texto-sobre-fondo", "text-on-background", "imprimir(texto_sobre_fondo.luminancia(255, 255, 255))", "print(text_on_background.luminance(255, 255, 255))", "1"},
		{"tiempo-cocina", "cooking-time", "imprimir(tiempo_cocina.minutos_a_horas(60))", "print(cooking_time.minutes_to_hours(60))", "1"},
		{"tiempo-espera-servicio", "service-timeout", "imprimir(tiempo_espera_servicio.recomendado_ms(200))", "print(service_timeout.recommended_ms(200))", "400"},
		{"velocidad-viaje", "travel-speed", "imprimir(velocidad_viaje.kmh_a_mph(1.609344))", "print(travel_speed.kmh_to_mph(1.609344))", "1"},
		{"versionado-api-cabecera", "header-api-versioning", "imprimir(versionado_api_cabecera.cabecera())", "print(header_api_versioning.header_name())", "Accept-Version"},
		{"versionado-api-url", "url-api-versioning", "imprimir(versionado_api_url.extraer_version(\"/api/v2/usuarios\"))", "print(url_api_versioning.extract_version(\"/api/v2/usuarios\"))", "2"},
		{"video-cuadros-segundo", "video-frame-rates", "imprimir(video_cuadros_segundo.cuadros(10, 30))", "print(video_frame_rates.frames(10, 30))", "300"},
		{"video-resoluciones", "video-resolutions", "imprimir(video_resoluciones.pixeles(720))", "print(video_resolutions.pixels(720))", "[1280, 720]"},
		{"video-tasa-bits", "video-bitrate", "imprimir(video_tasa_bits.mb_por_minuto(8))", "print(video_bitrate.mb_per_minute(8))", "60"},
		{"viento-escala", "wind-scale", "imprimir(viento_escala.nudos_a_mph(10))", "print(wind_scale.knots_to_mph(10))", "11.5078"},
		{"voleibol-marcador", "volleyball-score", "imprimir(voleibol_marcador.gana_set(25, 20, 1))", "print(volleyball_score.wins_set(25, 20, 1))", "verdadero"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-16: %d, quiero 100", len(casos))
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
