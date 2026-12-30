/* Pruebas tanda-16: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 1475, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1475, 'catálogo total 1475');
const SONDAS = {
 "cola-publicacion-suscripcion": [
  "imprimir(cola_publicacion_suscripcion.encolar([], \"noticias\", \"hola\"))",
  "print(pub_sub_queue.enqueue([], \"noticias\", \"hola\"))"
 ],
 "cola-por-lotes": [
  "imprimir(cola_por_lotes.encolar([], \"a\"))",
  "print(batch_queue.enqueue([], \"a\"))"
 ],
 "limite-por-minuto": [
  "imprimir(limite_por_minuto.permitido(0))",
  "print(per_minute_limit.allowed(0))"
 ],
 "limite-por-hora": [
  "imprimir(limite_por_hora.permitido(0))",
  "print(per_hour_limit.allowed(0))"
 ],
 "limite-por-dia": [
  "imprimir(limite_por_dia.permitido(0))",
  "print(per_day_limit.allowed(0))"
 ],
 "limite-ventana-deslizante": [
  "imprimir(limite_ventana_deslizante.permitido([], 1000))",
  "print(sliding_window_limit.allowed([], 1000))"
 ],
 "limite-cubeta-tokens": [
  "imprimir(limite_cubeta_tokens.permitido(1, 0))",
  "print(token_bucket_limit.allowed(1, 0))"
 ],
 "limite-cubeta-fugas": [
  "imprimir(limite_cubeta_fugas.permitido(0, 0))",
  "print(leaky_bucket_limit.allowed(0, 0))"
 ],
 "region-norte-nube": [
  "imprimir(region_norte_nube.zonas())",
  "print(north_cloud_region.zones())"
 ],
 "region-sur-nube": [
  "imprimir(region_sur_nube.zonas())",
  "print(south_cloud_region.zones())"
 ],
 "region-este-nube": [
  "imprimir(region_este_nube.zonas())",
  "print(east_cloud_region.zones())"
 ],
 "region-oeste-nube": [
  "imprimir(region_oeste_nube.zonas())",
  "print(west_cloud_region.zones())"
 ],
 "region-central-nube": [
  "imprimir(region_central_nube.zonas())",
  "print(central_cloud_region.zones())"
 ],
 "multirregion": [
  "imprimir(multirregion.zonas())",
  "print(multi_region_setup.zones())"
 ],
 "cabeceras-seguridad": [
  "imprimir(cabeceras_seguridad.cabeceras())",
  "print(security_headers.headers())"
 ],
 "politica-contrasenas": [
  "imprimir(politica_contrasenas.evaluar(\"ClaveSegura123!\"))",
  "print(password_policy.evaluate(\"ClaveSegura123!\"))"
 ],
 "expiracion-tokens": [
  "imprimir(expiracion_tokens.vigente(1000, 1000, 3600))",
  "print(token_expiration.is_valid(1000, 1000, 3600))"
 ],
 "rotacion-claves": [
  "imprimir(rotacion_claves.debe_rotar(90, 90))",
  "print(key_rotation.should_rotate(90, 90))"
 ],
 "cifrado-en-transito": [
  "imprimir(cifrado_en_transito.es_seguro(\"https://ejemplo.com\"))",
  "print(encryption_in_transit.is_secure_url(\"https://ejemplo.com\"))"
 ],
 "lista-permitidos-ip": [
  "imprimir(lista_permitidos_ip.permitida([\"203.0.113.7\"], \"203.0.113.7\"))",
  "print(ip_allowlist.is_allowed([\"203.0.113.7\"], \"203.0.113.7\"))"
 ],
 "presupuesto-mensual-nube": [
  "imprimir(presupuesto_mensual_nube.porcentaje_usado(250, 1000))",
  "print(monthly_cloud_budget.percent_used(250, 1000))"
 ],
 "alerta-gasto-50-porciento": [
  "imprimir(alerta_gasto_50_porciento.porcentaje_usado(250, 1000))",
  "print(spend_alert_50_percent.percent_used(250, 1000))"
 ],
 "alerta-gasto-80-porciento": [
  "imprimir(alerta_gasto_80_porciento.porcentaje_usado(250, 1000))",
  "print(spend_alert_80_percent.percent_used(250, 1000))"
 ],
 "alerta-gasto-100-porciento": [
  "imprimir(alerta_gasto_100_porciento.porcentaje_usado(250, 1000))",
  "print(spend_alert_100_percent.percent_used(250, 1000))"
 ],
 "pronostico-gasto-nube": [
  "imprimir(pronostico_gasto_nube.porcentaje_usado(250, 1000))",
  "print(cloud_spend_forecast.percent_used(250, 1000))"
 ],
 "alerta-anomalia-costo": [
  "imprimir(alerta_anomalia_costo.porcentaje_usado(100, 100))",
  "print(cost_anomaly_alert.percent_used(100, 100))"
 ],
 "reintento-exponencial": [
  "imprimir(reintento_exponencial.espera_en_intento(1))",
  "print(exponential_retry.wait_for_attempt_ms(1))"
 ],
 "reintento-lineal": [
  "imprimir(reintento_lineal.espera_en_intento(1))",
  "print(linear_retry.wait_for_attempt_ms(1))"
 ],
 "reintento-fijo": [
  "imprimir(reintento_fijo.espera_en_intento(1))",
  "print(fixed_retry.wait_for_attempt_ms(1))"
 ],
 "reintento-con-variacion": [
  "imprimir(reintento_con_variacion.espera_en_intento(2, 7))",
  "print(jitter_retry.wait_for_attempt_ms(2, 7))"
 ],
 "cortocircuito": [
  "imprimir(cortocircuito.debe_abrir(20, 10))",
  "print(circuit_breaker.should_open(20, 10))"
 ],
 "tiempo-espera-servicio": [
  "imprimir(tiempo_espera_servicio.recomendado_ms(200))",
  "print(service_timeout.recommended_ms(200))"
 ],
 "chequeo-salud": [
  "imprimir(chequeo_salud.evaluar({\"bd\": verdadero}))",
  "print(health_check.evaluate({\"bd\": verdadero}))"
 ],
 "sonda-listo": [
  "imprimir(sonda_listo.listo(verdadero, verdadero))",
  "print(readiness_probe.is_ready(verdadero, verdadero))"
 ],
 "sonda-vivo": [
  "imprimir(sonda_vivo.vivo(verdadero, 0))",
  "print(liveness_probe.is_alive(verdadero, 0))"
 ],
 "drenaje-conexiones": [
  "imprimir(drenaje_conexiones.tiempo_espera(100, 10))",
  "print(connection_draining.wait_seconds(100, 10))"
 ],
 "apagado-ordenado": [
  "imprimir(apagado_ordenado.pasos())",
  "print(graceful_shutdown.steps())"
 ],
 "versionado-api-url": [
  "imprimir(versionado_api_url.extraer_version(\"/api/v2/usuarios\"))",
  "print(url_api_versioning.extract_version(\"/api/v2/usuarios\"))"
 ],
 "versionado-api-cabecera": [
  "imprimir(versionado_api_cabecera.cabecera())",
  "print(header_api_versioning.header_name())"
 ],
 "deprecacion-api": [
  "imprimir(deprecacion_api.dias_restantes(10, 40))",
  "print(api_deprecation.days_remaining(10, 40))"
 ],
 "medidas-cocina": [
  "imprimir(medidas_cocina.tazas_a_ml(1))",
  "print(kitchen_measures.cups_to_ml(1))"
 ],
 "medidas-hogar": [
  "imprimir(medidas_hogar.pies_a_metros(1))",
  "print(home_measures.feet_to_meters(1))"
 ],
 "temperatura-cotidiana": [
  "imprimir(temperatura_cotidiana.c_a_f(0))",
  "print(everyday_temperature.c_to_f(0))"
 ],
 "tiempo-cocina": [
  "imprimir(tiempo_cocina.minutos_a_horas(60))",
  "print(cooking_time.minutes_to_hours(60))"
 ],
 "porcentajes-cotidianos": [
  "imprimir(porcentajes_cotidianos.parte_de(20, 200))",
  "print(everyday_percents.percent_of(20, 200))"
 ],
 "proporciones-receta": [
  "imprimir(proporciones_receta.factor(4, 8))",
  "print(recipe_ratios.factor(4, 8))"
 ],
 "velocidad-viaje": [
  "imprimir(velocidad_viaje.kmh_a_mph(1.609344))",
  "print(travel_speed.kmh_to_mph(1.609344))"
 ],
 "consumo-gasolina": [
  "imprimir(consumo_gasolina.mpg(300, 10))",
  "print(fuel_consumption.mpg(300, 10))"
 ],
 "distancias-mapa": [
  "imprimir(distancias_mapa.km_entre(0, 0, 0, 1))",
  "print(map_distances.km_between(0, 0, 0, 1))"
 ],
 "coordenadas-gps": [
  "imprimir(coordenadas_gps.a_dms(18.5))",
  "print(gps_coordinates.to_dms(18.5))"
 ],
 "reloj-24h": [
  "imprimir(reloj_24h.a_24h(12, 0))",
  "print(clock_24h.to_24h(12, 0))"
 ],
 "calendario-lunar-practico": [
  "imprimir(calendario_lunar_practico.edad_dias(0))",
  "print(practical_lunar_calendar.age_days(0))"
 ],
 "amanecer-atardecer": [
  "imprimir(amanecer_atardecer.declinacion(355))",
  "print(sunrise_sunset_estimates.declination(355))"
 ],
 "indice-calor": [
  "imprimir(indice_calor.fahrenheit(90, 70))",
  "print(heat_index.heat_index_f(90, 70))"
 ],
 "sensacion-frio": [
  "imprimir(sensacion_frio.fahrenheit(30, 20))",
  "print(wind_chill.wind_chill_f(30, 20))"
 ],
 "punto-rocio": [
  "imprimir(punto_rocio.rocio_c(30, 50))",
  "print(dew_point.dew_point_c(30, 50))"
 ],
 "lluvia-medidas": [
  "imprimir(lluvia_medidas.pulgadas_a_mm(1))",
  "print(rain_measures.inches_to_mm(1))"
 ],
 "viento-escala": [
  "imprimir(viento_escala.nudos_a_mph(10))",
  "print(wind_scale.knots_to_mph(10))"
 ],
 "presion-atmosferica": [
  "imprimir(presion_atmosferica.hpa_a_inhg(1013.25))",
  "print(air_pressure.hpa_to_inhg(1013.25))"
 ],
 "mareas-practicas": [
  "imprimir(mareas_practicas.subida_hora(12, 1))",
  "print(practical_tides.rise_in_hour(12, 1))"
 ],
 "fases-sueno": [
  "imprimir(fases_sueno.ciclos(7.5))",
  "print(sleep_cycles.cycles(7.5))"
 ],
 "hidratacion-diaria": [
  "imprimir(hidratacion_diaria.ml_por_kg(70))",
  "print(daily_hydration.ml_by_kg(70))"
 ],
 "pasos-actividad": [
  "imprimir(pasos_actividad.km(10000))",
  "print(step_activity.km(10000))"
 ],
 "ritmo-corredor": [
  "imprimir(ritmo_corredor.paso_min_km(50, 10))",
  "print(running_pace.pace_min_km(50, 10))"
 ],
 "energia-hogar": [
  "imprimir(energia_hogar.kwh(1000, 1))",
  "print(home_energy.kwh(1000, 1))"
 ],
 "foto-exposicion": [
  "imprimir(foto_exposicion.ev(1, 1))",
  "print(photo_exposure.ev(1, 1))"
 ],
 "foto-distancia-focal": [
  "imprimir(foto_distancia_focal.angulo_grados(50))",
  "print(focal_length.angle_degrees(50))"
 ],
 "foto-profundidad-campo": [
  "imprimir(foto_profundidad_campo.hiperfocal_m(50, 8))",
  "print(depth_of_field.hyperfocal_m(50, 8))"
 ],
 "foto-resolucion-impresion": [
  "imprimir(foto_resolucion_impresion.pixeles_para(10, 300))",
  "print(print_resolution.pixels_for(10, 300))"
 ],
 "video-tasa-bits": [
  "imprimir(video_tasa_bits.mb_por_minuto(8))",
  "print(video_bitrate.mb_per_minute(8))"
 ],
 "video-resoluciones": [
  "imprimir(video_resoluciones.pixeles(720))",
  "print(video_resolutions.pixels(720))"
 ],
 "pantalla-aspecto": [
  "imprimir(pantalla_aspecto.alto_desde_ancho(1920, 16, 9))",
  "print(screen_aspect.height_from_width(1920, 16, 9))"
 ],
 "color-rgb-hsl-practico": [
  "imprimir(color_rgb_hsl_practico.rgb_a_hex(255, 0, 0))",
  "print(practical_rgb_hsl.rgb_to_hex(255, 0, 0))"
 ],
 "texto-sobre-fondo": [
  "imprimir(texto_sobre_fondo.luminancia(255, 255, 255))",
  "print(text_on_background.luminance(255, 255, 255))"
 ],
 "paleta-foto-temperatura": [
  "imprimir(paleta_foto_temperatura.descripcion(2200))",
  "print(color_temperature.description(2200))"
 ],
 "impresion-papel": [
  "imprimir(impresion_papel.tamano(\"carta\"))",
  "print(paper_printing.size(\"carta\"))"
 ],
 "foto-tamanos-redes": [
  "imprimir(foto_tamanos_redes.cuadrada())",
  "print(social_photo_sizes.square())"
 ],
 "miniatura-video": [
  "imprimir(miniatura_video.tamano())",
  "print(video_thumbnails.size())"
 ],
 "audio-niveles-db": [
  "imprimir(audio_niveles_db.db_a_amplitud(0))",
  "print(audio_levels_db.db_to_amplitude(0))"
 ],
 "audio-frecuencias-notas": [
  "imprimir(audio_frecuencias_notas.midi_a_hz(69))",
  "print(note_frequencies.midi_to_hz(69))"
 ],
 "audio-muestreo": [
  "imprimir(audio_muestreo.kbps(44100, 16, 2))",
  "print(audio_sampling.kbps(44100, 16, 2))"
 ],
 "luz-lumenes-hogar": [
  "imprimir(luz_lumenes_hogar.lumenes_cuarto(\"sala\", 20))",
  "print(home_lumens.room_lumens(\"sala\", 20))"
 ],
 "sombra-solar": [
  "imprimir(sombra_solar.largo(10, 45))",
  "print(solar_shadow.length(10, 45))"
 ],
 "cartel-letras": [
  "imprimir(cartel_letras.altura_cm(3))",
  "print(sign_lettering.height_cm(3))"
 ],
 "foto-encuadre-tercios": [
  "imprimir(foto_encuadre_tercios.puntos(900, 600))",
  "print(rule_of_thirds_framing.points(900, 600))"
 ],
 "video-cuadros-segundo": [
  "imprimir(video_cuadros_segundo.cuadros(10, 30))",
  "print(video_frame_rates.frames(10, 30))"
 ],
 "imagen-peso-archivo": [
  "imprimir(imagen_peso_archivo.megapixeles(4000, 3000))",
  "print(image_file_size.megapixels(4000, 3000))"
 ],
 "color-imprenta-cmyk": [
  "imprimir(color_imprenta_cmyk.rgb_a_cmyk(255, 255, 255))",
  "print(print_cmyk.rgb_to_cmyk(255, 255, 255))"
 ],
 "pantalla-ppi": [
  "imprimir(pantalla_ppi.ppi(1920, 1080, 24))",
  "print(screen_ppi.ppi(1920, 1080, 24))"
 ],
 "foto-regla-sunny16": [
  "imprimir(foto_regla_sunny16.velocidad(100))",
  "print(sunny_16_rule.shutter(100))"
 ],
 "beisbol-estadisticas": [
  "imprimir(beisbol_estadisticas.promedio(30, 100))",
  "print(baseball_stats.average(30, 100))"
 ],
 "baloncesto-tiros": [
  "imprimir(baloncesto_tiros.porcentaje(5, 10))",
  "print(basketball_shooting.percent(5, 10))"
 ],
 "futbol-puntos-liga": [
  "imprimir(futbol_puntos_liga.puntos(10, 5, 3))",
  "print(soccer_league_points.points(10, 5, 3))"
 ],
 "voleibol-marcador": [
  "imprimir(voleibol_marcador.gana_set(25, 20, 1))",
  "print(volleyball_score.wins_set(25, 20, 1))"
 ],
 "tenis-marcador": [
  "imprimir(tenis_marcador.nombre_punto(0))",
  "print(tennis_score.point_name(0))"
 ],
 "golf-handicap-practico": [
  "imprimir(golf_handicap_practico.neto(90, 18))",
  "print(practical_golf_handicap.net_score(90, 18))"
 ],
 "boliche-puntuacion": [
  "imprimir(boliche_puntuacion.total([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]))",
  "print(bowling_score.total([10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10]))"
 ],
 "domino-parejas-pr": [
  "imprimir(domino_parejas_pr.puntos_mano([[6, 6], [5, 3]]))",
  "print(pr_domino_pairs.hand_points([[6, 6], [5, 3]]))"
 ],
 "baraja-espanola-puntos": [
  "imprimir(baraja_espanola_puntos.puntos_carta(1))",
  "print(spanish_deck_points.card_points(1))"
 ],
 "ajedrez-reloj": [
  "imprimir(ajedrez_reloj.segundos_por_jugada(10, 40, 0))",
  "print(chess_clock.seconds_per_move(10, 40, 0))"
 ]
};
const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-16');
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
console.log('100/100 librerías tanda-16 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1475');
