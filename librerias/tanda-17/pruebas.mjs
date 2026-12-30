/* Pruebas tanda-17: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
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
 "accesibilidad-lectura-web": [
  "imprimir(accesibilidad_lectura_web.escala_texto(16, 150))",
  "print(web_reading_accessibility.scale_text(16, 150))"
 ],
 "accesibilidad-teclado": [
  "imprimir(accesibilidad_teclado.tiempo_teclado_seg(20, 0.5))",
  "print(keyboard_accessibility.keyboard_seconds(20, 0.5))"
 ],
 "artes-marciales-cinturones": [
  "imprimir(artes_marciales_cinturones.orden_cinturon(\"blanco\"))",
  "print(martial_arts_belts.belt_rank(\"blanco\"))"
 ],
 "astro-constelaciones-mes": [
  "imprimir(astro_constelaciones_mes.signo_del_mes(1))",
  "print(constellations_by_month.zodiac_sign_of_month(1))"
 ],
 "astro-eclipses-conceptos": [
  "imprimir(astro_eclipses_conceptos.tipo_eclipse(\"luna\"))",
  "print(eclipse_concepts.eclipse_type(\"luna\"))"
 ],
 "astro-fase-lunar-datos": [
  "imprimir(astro_fase_lunar_datos.nombre_fase(0))",
  "print(moon_phase_data.phase_name(0))"
 ],
 "astro-planetas-datos": [
  "imprimir(astro_planetas_datos.distancia_ua(\"tierra\"))",
  "print(planet_data.distance_au(\"tierra\"))"
 ],
 "audio-podcast-web": [
  "imprimir(audio_podcast_web.reproductor_html(\"ep1.mp3\", \"Episodio 1\"))",
  "print(web_podcast_audio.player_html(\"ep1.mp3\", \"Episodio 1\"))"
 ],
 "boletin-correo-asuntos": [
  "imprimir(boletin_correo_asuntos.largo_ideal(\"5 ideas para vender mas esta semana\"))",
  "print(email_newsletter_subjects.ideal_length(\"5 ideas para vender mas esta semana\"))"
 ],
 "boxeo-cronometro-asaltos": [
  "imprimir(boxeo_cronometro_asaltos.duracion_total_min(12, 3, 60))",
  "print(boxing_round_timer.total_minutes(12, 3, 60))"
 ],
 "calendario-contenido-redes": [
  "imprimir(calendario_contenido_redes.publicaciones_mes(3))",
  "print(social_content_calendar.posts_per_month(3))"
 ],
 "calendario-evento-web": [
  "imprimir(calendario_evento_web.fecha_ics(2026, 12, 30, 19, 0))",
  "print(web_event_calendar.ics_datetime(2026, 12, 30, 19, 0))"
 ],
 "camping-equipo-peso": [
  "imprimir(camping_equipo_peso.peso_total_kg([2, 1.5, 0.5]))",
  "print(camping_gear_weight.total_weight_kg([2, 1.5, 0.5]))"
 ],
 "carrera-5k-plan": [
  "imprimir(carrera_5k_plan.ritmo_meta(25))",
  "print(race_plan_5k.goal_pace(25))"
 ],
 "catalogo-productos-web": [
  "imprimir(catalogo_productos_web.precio_final(50, 20))",
  "print(web_product_catalog.final_price(50, 20))"
 ],
 "ciclismo-velocidad": [
  "imprimir(ciclismo_velocidad.velocidad_kmh(30, 60))",
  "print(cycling_speed.speed_kmh(30, 60))"
 ],
 "ciudades-diferencia-horaria": [
  "imprimir(ciudades_diferencia_horaria.diferencia_horas(-4, 1))",
  "print(city_time_differences.hour_difference(-4, 1))"
 ],
 "clima-escala-huracan": [
  "imprimir(clima_escala_huracan.categoria_numero(30))",
  "print(hurricane_scale.category_number(30))"
 ],
 "clima-lluvia-acumulada": [
  "imprimir(clima_lluvia_acumulada.total_pulgadas([0.5, 1.0, 0.25]))",
  "print(rainfall_totals.total_inches([0.5, 1.0, 0.25]))"
 ],
 "cocina-temperaturas-horno": [
  "imprimir(cocina_temperaturas_horno.fahrenheit_a_celsius(212))",
  "print(oven_temperatures.fahrenheit_to_celsius(212))"
 ],
 "cocina-tiempos-coccion": [
  "imprimir(cocina_tiempos_coccion.minutos_guia_por_kg(\"pollo_entero\"))",
  "print(cooking_times_guide.guide_minutes_per_kg(\"pollo_entero\"))"
 ],
 "comercio-citas-recordatorio": [
  "imprimir(comercio_citas_recordatorio.falta_minutos(600, 660))",
  "print(appointment_reminders.minutes_until(600, 660))"
 ],
 "comercio-costo-receta-venta": [
  "imprimir(comercio_costo_receta_venta.costo_ingredientes([2, 1, 0.5], [3, 4, 2]))",
  "print(recipe_cost_for_sale.ingredients_cost([2, 1, 0.5], [3, 4, 2]))"
 ],
 "comercio-descuento-volumen": [
  "imprimir(comercio_descuento_volumen.pct_descuento(5))",
  "print(volume_discount_tiers.discount_percent(5))"
 ],
 "comercio-entrega-zonas-pr": [
  "imprimir(comercio_entrega_zonas_pr.cargo_entrega(\"metro\"))",
  "print(pr_delivery_zones.delivery_fee(\"metro\"))"
 ],
 "comercio-feria-artesanal": [
  "imprimir(comercio_feria_artesanal.ganancia_neta(500, 75, 25, 150))",
  "print(craft_fair_sales.net_profit(500, 75, 25, 150))"
 ],
 "comercio-inventario-reorden": [
  "imprimir(comercio_inventario_reorden.punto_reorden(10, 3, 15))",
  "print(inventory_reorder_point.reorder_point(10, 3, 15))"
 ],
 "comercio-ivu-pr": [
  "imprimir(comercio_ivu_pr.tasa())",
  "print(puerto_rico_sales_tax.tax_rate())"
 ],
 "comercio-lista-espera": [
  "imprimir(comercio_lista_espera.posicion([\"Ana\", \"Luis\", \"Eva\"], \"Luis\"))",
  "print(waitlist_tools.position_of([\"Ana\", \"Luis\", \"Eva\"], \"Luis\"))"
 ],
 "comercio-nomina-horas-extra": [
  "imprimir(comercio_nomina_horas_extra.horas_extra(45, 40))",
  "print(shop_overtime_pay.overtime_hours(45, 40))"
 ],
 "comercio-precio-venta-local": [
  "imprimir(comercio_precio_venta_local.precio_con_margen(60, 40))",
  "print(local_selling_price.price_with_margin(60, 40))"
 ],
 "comercio-turnos-empleados-horas": [
  "imprimir(comercio_turnos_empleados_horas.horas_turno(9, 17.5))",
  "print(employee_shift_hours.shift_hours(9, 17.5))"
 ],
 "contraste-botones-web": [
  "imprimir(contraste_botones_web.luminancia(255, 255, 255))",
  "print(web_button_contrast.luminance(255, 255, 255))"
 ],
 "cuenta-grupo-restaurante": [
  "imprimir(cuenta_grupo_restaurante.monto_propina(100, 18))",
  "print(restaurant_group_bill.tip_amount(100, 18))"
 ],
 "curva-niveles-rpg": [
  "imprimir(curva_niveles_rpg.xp_para_nivel(1, 100))",
  "print(rpg_level_curve.xp_for_level(1, 100))"
 ],
 "datos-telefonos-pr-area": [
  "imprimir(datos_telefonos_pr_area.es_codigo_pr(787))",
  "print(pr_area_codes.is_pr_area_code(787))"
 ],
 "documentos-lista-verificacion": [
  "imprimir(documentos_lista_verificacion.porcentaje_listo({\"id\": verdadero, \"acta\": verdadero}))",
  "print(document_checklist.percent_ready({\"id\": verdadero, \"acta\": verdadero}))"
 ],
 "documentos-vencimientos": [
  "imprimir(documentos_vencimientos.dias_restantes(200, 150))",
  "print(document_expirations.days_remaining(200, 150))"
 ],
 "encuesta-rapida-web": [
  "imprimir(encuesta_rapida_web.total_votos([10, 25, 5]))",
  "print(quick_web_poll.total_votes([10, 25, 5]))"
 ],
 "enlace-direccion-mapa": [
  "imprimir(enlace_direccion_mapa.codificar(\"Juncos PR\"))",
  "print(map_address_link.url_encode(\"Juncos PR\"))"
 ],
 "enlace-mensaje-comercio": [
  "imprimir(enlace_mensaje_comercio.solo_digitos(\"(787) 555-0100\"))",
  "print(shop_message_link.digits_only(\"(787) 555-0100\"))"
 ],
 "enlaces-codigo-corto": [
  "imprimir(enlaces_codigo_corto.codigo_de_numero(0))",
  "print(short_link_codes.code_from_number(0))"
 ],
 "finanzas-alquiler-vs-comprar": [
  "imprimir(finanzas_alquiler_vs_comprar.pago_mensual_hipoteca(120000, 0, 10))",
  "print(rent_vs_buy.mortgage_monthly_payment(120000, 0, 10))"
 ],
 "finanzas-auto-costo-milla": [
  "imprimir(finanzas_auto_costo_milla.costo_por_milla(6000, 10000))",
  "print(car_cost_per_mile.cost_per_mile(6000, 10000))"
 ],
 "finanzas-credito-utilizacion": [
  "imprimir(finanzas_credito_utilizacion.utilizacion(300, 1000))",
  "print(credit_utilization.utilization_percent(300, 1000))"
 ],
 "finanzas-deuda-avalancha": [
  "imprimir(finanzas_deuda_avalancha.indices_por_tasa([10, 25, 15]))",
  "print(debt_avalanche.indices_by_rate([10, 25, 15]))"
 ],
 "finanzas-deuda-bola-nieve": [
  "imprimir(finanzas_deuda_bola_nieve.orden_bola_nieve([900, 200, 500]))",
  "print(debt_snowball.snowball_order([900, 200, 500]))"
 ],
 "finanzas-fondo-emergencia": [
  "imprimir(finanzas_fondo_emergencia.meta(1500, 6))",
  "print(emergency_fund_planner.fund_goal(1500, 6))"
 ],
 "finanzas-interes-compuesto": [
  "imprimir(finanzas_interes_compuesto.monto_final(1000, 10, 2))",
  "print(compound_interest.future_value(1000, 10, 2))"
 ],
 "finanzas-metas-viaje": [
  "imprimir(finanzas_metas_viaje.falta(2000, 500))",
  "print(travel_savings_goal.amount_left(2000, 500))"
 ],
 "finanzas-presupuesto-503020": [
  "imprimir(finanzas_presupuesto_503020.necesidades(2000))",
  "print(budget_50_30_20.needs_amount(2000))"
 ],
 "finanzas-seguro-deducible": [
  "imprimir(finanzas_seguro_deducible.paga_asegurado(3000, 500))",
  "print(insurance_deductible.insured_pays(3000, 500))"
 ],
 "finanzas-tarjeta-pago-minimo": [
  "imprimir(finanzas_tarjeta_pago_minimo.pago_minimo(1000, 2, 25))",
  "print(card_minimum_payment.minimum_payment(1000, 2, 25))"
 ],
 "fitness-estiramientos-tiempos": [
  "imprimir(fitness_estiramientos_tiempos.tiempo_total_seg(30, 8, 2))",
  "print(stretching_times.total_seconds(30, 8, 2))"
 ],
 "fitness-flexiones-progreso": [
  "imprimir(fitness_flexiones_progreso.total_semanal(20, 5))",
  "print(pushup_progress.weekly_total(20, 5))"
 ],
 "fitness-repeticion-maxima": [
  "imprimir(fitness_repeticion_maxima.una_repeticion_maxima(60, 5))",
  "print(one_rep_max.one_rep_max(60, 5))"
 ],
 "fitness-volumen-entrenamiento": [
  "imprimir(fitness_volumen_entrenamiento.volumen_serie(60, 10))",
  "print(training_volume.set_volume(60, 10))"
 ],
 "formulario-solicitud-servicio": [
  "imprimir(formulario_solicitud_servicio.es_valido(\"Ana\", \"ana@correo.com\", \"Necesito una pagina web\"))",
  "print(service_request_form.is_valid(\"Ana\", \"ana@correo.com\", \"Necesito una pagina web\"))"
 ],
 "hashtags-utiles": [
  "imprimir(hashtags_utiles.es_valido(\"#musica\"))",
  "print(hashtag_tools.is_valid(\"#musica\"))"
 ],
 "hogar-consumo-agua": [
  "imprimir(hogar_consumo_agua.litros_por_dia(4, 150))",
  "print(home_water_use.liters_per_day(4, 150))"
 ],
 "hogar-despensa-caducidad": [
  "imprimir(hogar_despensa_caducidad.vencidos({\"leche\": -2, \"arroz\": 90}))",
  "print(pantry_expiration.expired_items({\"leche\": -2, \"arroz\": 90}))"
 ],
 "hogar-limpieza-calendario": [
  "imprimir(hogar_limpieza_calendario.toca_hoy(17, 10, 7))",
  "print(cleaning_schedule.due_today(17, 10, 7))"
 ],
 "hogar-lista-compra": [
  "imprimir(hogar_lista_compra.total_articulos({\"leche\": 2, \"pan\": 1, \"huevos\": 12}))",
  "print(grocery_list_tools.total_items({\"leche\": 2, \"pan\": 1, \"huevos\": 12}))"
 ],
 "hogar-mascotas-comida": [
  "imprimir(hogar_mascotas_comida.gramos_diarios(10, 20))",
  "print(pet_food_portions.daily_grams(10, 20))"
 ],
 "hogar-mascotas-edad": [
  "imprimir(hogar_mascotas_edad.edad_humana_perro(1))",
  "print(pet_age.dog_human_years(1))"
 ],
 "hogar-plantas-riego": [
  "imprimir(hogar_plantas_riego.toca_regar(3, 3))",
  "print(plant_watering.needs_watering(3, 3))"
 ],
 "horario-negocio-semana": [
  "imprimir(horario_negocio_semana.horas_dia(9, 17))",
  "print(shop_weekly_hours.day_hours(9, 17))"
 ],
 "imagenes-alt-texto": [
  "imprimir(imagenes_alt_texto.es_valido(\"Perro corriendo en la playa\"))",
  "print(image_alt_text.is_valid(\"Perro corriendo en la playa\"))"
 ],
 "kayak-remada": [
  "imprimir(kayak_remada.velocidad_kmh(6, 60))",
  "print(kayak_paddling.speed_kmh(6, 60))"
 ],
 "liga-calendario-partidos": [
  "imprimir(liga_calendario_partidos.jornadas(10, 2))",
  "print(league_fixture_rounds.matchdays(10, 2))"
 ],
 "llave-eliminacion-directa": [
  "imprimir(llave_eliminacion_directa.rondas(8))",
  "print(single_elimination_bracket.rounds(8))"
 ],
 "mapas-escala-distancia": [
  "imprimir(mapas_escala_distancia.distancia_real_km(4, 50000))",
  "print(map_scale_distance.real_distance_km(4, 50000))"
 ],
 "mapas-rumbo-compas": [
  "imprimir(mapas_rumbo_compas.normalizar_grados(450))",
  "print(compass_bearings.normalize_degrees(450))"
 ],
 "maraton-ritmos": [
  "imprimir(maraton_ritmos.parcial_km(3, 30, 21.0975))",
  "print(marathon_pacing.split_minutes(3, 30, 21.0975))"
 ],
 "menu-restaurante-web": [
  "imprimir(menu_restaurante_web.precio_formato(12.5))",
  "print(restaurant_menu_web.price_format(12.5))"
 ],
 "moderacion-comentarios-web": [
  "imprimir(moderacion_comentarios_web.enlaces_en(\"mira http://a.com y www.b.com\"))",
  "print(web_comment_moderation.link_count(\"mira http://a.com y www.b.com\"))"
 ],
 "montanas-pr-datos": [
  "imprimir(montanas_pr_datos.altura_m(\"cerro de punta\"))",
  "print(pr_mountain_data.height_meters(\"cerro de punta\"))"
 ],
 "municipios-pr-coordenadas": [
  "imprimir(municipios_pr_coordenadas.coordenadas(\"narnia\"))",
  "print(pr_municipality_coordinates.coordinates(\"narnia\"))"
 ],
 "municipios-pr-distancias": [
  "imprimir(municipios_pr_distancias.km_entre_municipios(\"san juan\", \"san juan\"))",
  "print(pr_municipality_distances.km_between_towns(\"san juan\", \"san juan\"))"
 ],
 "natacion-ritmo": [
  "imprimir(natacion_ritmo.ritmo_100m(120, 100))",
  "print(swimming_pace.pace_100m(120, 100))"
 ],
 "opiniones-clientes-web": [
  "imprimir(opiniones_clientes_web.promedio([5, 4, 5, 3]))",
  "print(web_customer_reviews.average([5, 4, 5, 3]))"
 ],
 "pagina-aterrizaje-secciones": [
  "imprimir(pagina_aterrizaje_secciones.puntaje_pagina([]))",
  "print(landing_page_sections.page_score([]))"
 ],
 "pago-movil-pr-registro": [
  "imprimir(pago_movil_pr_registro.registro(\"2026-12-01\", \"Ana\", 25, \"pagina web\"))",
  "print(pr_mobile_payment_records.make_record(\"2026-12-01\", \"Ana\", 25, \"pagina web\"))"
 ],
 "patineta-trucos-puntos": [
  "imprimir(patineta_trucos_puntos.puntos_truco(100, verdadero))",
  "print(skateboard_trick_points.trick_points(100, verdadero))"
 ],
 "pesca-medidas": [
  "imprimir(pesca_medidas.pulgadas_a_cm(10))",
  "print(fishing_measures.inches_to_cm(10))"
 ],
 "playas-pr-datos": [
  "imprimir(playas_pr_datos.coordenadas_playa(\"luquillo\"))",
  "print(pr_beach_data.beach_coordinates(\"luquillo\"))"
 ],
 "preguntas-frecuentes-web": [
  "imprimir(preguntas_frecuentes_web.ancla(\"¿Cuánto cuesta el envío?\"))",
  "print(web_faq_tools.anchor(\"¿Cuánto cuesta el envío?\"))"
 ],
 "qr-contenido-practico": [
  "imprimir(qr_contenido_practico.qr_wifi(\"MiRed\", \"clave123\", \"WPA\"))",
  "print(practical_qr_content.wifi_qr(\"MiRed\", \"clave123\", \"WPA\"))"
 ],
 "reservas-mesa-web": [
  "imprimir(reservas_mesa_web.mesas_necesarias(4, 4))",
  "print(web_table_reservations.tables_needed(4, 4))"
 ],
 "salud-calorias-mantenimiento": [
  "imprimir(salud_calorias_mantenimiento.metabolismo_basal_hombre(80, 180, 30))",
  "print(maintenance_calories.bmr_male(80, 180, 30))"
 ],
 "salud-frecuencia-cardiaca-zonas": [
  "imprimir(salud_frecuencia_cardiaca_zonas.frecuencia_maxima_estimada(40))",
  "print(heart_rate_zones.estimated_max_heart_rate(40))"
 ],
 "salud-imc-educativo": [
  "imprimir(salud_imc_educativo.rango_educativo(17))",
  "print(educational_bmi.educational_range(17))"
 ],
 "salud-proteina-diaria": [
  "imprimir(salud_proteina_diaria.proteina_gramos(80, 1.6))",
  "print(daily_protein.protein_grams(80, 1.6))"
 ],
 "senderismo-ruta": [
  "imprimir(senderismo_ruta.tiempo_horas(10, 600))",
  "print(hiking_route.hours_needed(10, 600))"
 ],
 "surf-olas-practico": [
  "imprimir(surf_olas_practico.altura_pies(1))",
  "print(practical_surf_waves.height_feet(1))"
 ],
 "texto-redes-limites": [
  "imprimir(texto_redes_limites.limite_plataforma(\"x\"))",
  "print(social_text_limits.platform_limit(\"x\"))"
 ],
 "vcard-contacto": [
  "imprimir(vcard_contacto.vcard(\"Luis\", \"9395550101\", \"\", \"\"))",
  "print(contact_vcard.make_vcard(\"Luis\", \"9395550101\", \"\", \"\"))"
 ],
 "viajes-equipaje-peso": [
  "imprimir(viajes_equipaje_peso.kg_a_libras(23))",
  "print(luggage_weight.kg_to_pounds(23))"
 ],
 "viajes-presupuesto-diario": [
  "imprimir(viajes_presupuesto_diario.presupuesto_por_dia(1000, 10))",
  "print(daily_travel_budget.budget_per_day(1000, 10))"
 ],
 "video-subtitulos-tiempos": [
  "imprimir(video_subtitulos_tiempos.caracteres_por_segundo(40, 2))",
  "print(subtitle_timing.characters_per_second(40, 2))"
 ]
};
const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-17');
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
console.log('100/100 librerías tanda-17 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1475');
