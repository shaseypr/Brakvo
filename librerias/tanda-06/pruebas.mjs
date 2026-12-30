/* Pruebas tanda-06: 100 librerías escritas en Brakvo puro
   (librerias/tanda-06/*.brakvo), embebidas en web/CLI/compilado.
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

assert.equal(Brakvo.modules.length, 1175, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-06');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
 "repartos": [
  "imprimir(repartos.costo_distancia(100, 10, 5))",
  "print(deliveries.delivery_cost(100, 10, 5))"
 ],
 "margenes": [
  "imprimir(margenes.margen_bruto(100, 10))",
  "print(margins.gross_margin(100, 10))"
 ],
 "punto-equilibrio": [
  "imprimir(punto_equilibrio.unidades(100, 10, 5))",
  "print(break_even.break_even_units(100, 10, 5))"
 ],
 "roi": [
  "imprimir(roi.porcentaje(100, 10))",
  "print(roi_tools.roi_percent(100, 10))"
 ],
 "depreciacion": [
  "imprimir(depreciacion.lineal_anual(100, 10, 5))",
  "print(depreciation.straight_line_annual(100, 10, 5))"
 ],
 "activos": [
  "imprimir(activos.razon_liquidez(100, 10))",
  "print(financial_assets.liquidity_ratio(100, 10))"
 ],
 "pasivos": [
  "imprimir(pasivos.razon_deuda(100, 10))",
  "print(liabilities.debt_ratio(100, 10))"
 ],
 "patrimonio": [
  "imprimir(patrimonio.neto(100, 10))",
  "print(equity.net_equity(100, 10))"
 ],
 "ratios-financieros": [
  "imprimir(ratios_financieros.corriente(100, 10))",
  "print(financial_ratios.current_ratio(100, 10))"
 ],
 "metas-ahorro": [
  "imprimir(metas_ahorro.progreso(100, 10))",
  "print(savings_goals.progress(100, 10))"
 ],
 "deudas": [
  "imprimir(deudas.interes_mensual(100, 10))",
  "print(debts.monthly_interest(100, 10))"
 ],
 "tarjetas-credito": [
  "imprimir(tarjetas_credito.uso(100, 10))",
  "print(credit_cards.utilization(100, 10))"
 ],
 "hipotecas": [
  "imprimir(hipotecas.cuota(100, 10, 5))",
  "print(mortgages.monthly_payment(100, 10, 5))"
 ],
 "alquileres": [
  "imprimir(alquileres.renta_anual(100))",
  "print(rentals.annual_rent(100))"
 ],
 "bienes-raices": [
  "imprimir(bienes_raices.precio_por_pie(100, 10))",
  "print(real_estate.price_per_sqft(100, 10))"
 ],
 "empleados": [
  "imprimir(empleados.antiguedad(100, 10))",
  "print(employees.seniority_years(100, 10))"
 ],
 "turnos": [
  "imprimir(turnos.horas(100, 10))",
  "print(shifts.shift_hours(100, 10))"
 ],
 "asistencia": [
  "imprimir(asistencia.porcentaje(100, 10))",
  "print(attendance.attendance_percent(100, 10))"
 ],
 "vacaciones": [
  "imprimir(vacaciones.acumulacion(100, 10))",
  "print(vacations.accrual(100, 10))"
 ],
 "evaluaciones": [
  "imprimir(evaluaciones.nivel(100))",
  "print(evaluations.level(100))"
 ],
 "reclutamiento": [
  "imprimir(reclutamiento.puntaje(100, 10))",
  "print(recruiting.candidate_score(100, 10))"
 ],
 "capacitacion": [
  "imprimir(capacitacion.progreso(100, 10))",
  "print(training.progress_percent(100, 10))"
 ],
 "segmentacion-clientes": [
  "imprimir(segmentacion_clientes.segmento(100))",
  "print(customer_segments.segment(100))"
 ],
 "embudos": [
  "imprimir(embudos.conversion(100, 10))",
  "print(funnels.conversion_rate(100, 10))"
 ],
 "campanas": [
  "imprimir(campanas.ctr(100, 10))",
  "print(campaigns.ctr(100, 10))"
 ],
 "correo-mercadeo": [
  "imprimir(correo_mercadeo.tasa_apertura(100, 10))",
  "print(email_marketing.open_rate(100, 10))"
 ],
 "resenas": [
  "imprimir(resenas.promedio([5, 4, 3]))",
  "print(reviews.average([5, 4, 3]))"
 ],
 "encuestas": [
  "imprimir(encuestas.margen_error(100))",
  "print(surveys.margin_of_error(100))"
 ],
 "soporte": [
  "imprimir(soporte.nivel_urgencia(100, 10))",
  "print(support.urgency_level(100, 10))"
 ],
 "tickets": [
  "imprimir(tickets.puntaje_prioridad({\"abierto\": verdadero, \"edad_horas\": 10, \"sla_horas\": 5, \"prioridad\": 2}))",
  "print(support_tickets.priority_score({\"abierto\": true, \"edad_horas\": 10, \"sla_horas\": 5, \"prioridad\": 2}))"
 ],
 "garantias": [
  "imprimir(garantias.vigente(100, 10, 5))",
  "print(warranties.is_valid(100, 10, 5))"
 ],
 "devoluciones": [
  "imprimir(devoluciones.elegible(100, 10, 5))",
  "print(returns.is_eligible(100, 10, 5))"
 ],
 "proveedores": [
  "imprimir(proveedores.puntaje({\"entregas_ok\": 9, \"entregas_total\": 10, \"dias_entrega\": 2}))",
  "print(suppliers.score({\"entregas_ok\": 9, \"entregas_total\": 10, \"dias_entrega\": 2}))"
 ],
 "paletas": [
  "imprimir(paletas.hsl_a_rgb(100, 10, 5))",
  "print(palettes.hsl_to_rgb(100, 10, 5))"
 ],
 "armonias-color": [
  "imprimir(armonias_color.tonos_armonia(100, 10))",
  "print(color_harmonies.harmony_hues(100, 10))"
 ],
 "contraste": [
  "imprimir(contraste.luminancia([255, 255, 255]))",
  "print(contrast_tools.luminance([255, 255, 255]))"
 ],
 "sombras-3d": [
  "imprimir(sombras_3d.longitud_sombra(100, 10))",
  "print(shadows_3d.shadow_length(100, 10))"
 ],
 "reflejos": [
  "imprimir(reflejos.fresnel(100, 10))",
  "print(reflections.fresnel(100, 10))"
 ],
 "refraccion": [
  "imprimir(refraccion.seno_refractado(100, 10, 5))",
  "print(refraction.refracted_sine(100, 10, 5))"
 ],
 "niebla": [
  "imprimir(niebla.factor_lineal(100, 10, 5))",
  "print(fog.linear_factor(100, 10, 5))"
 ],
 "cielo": [
  "imprimir(cielo.altura_sol(100))",
  "print(sky.sun_height(100))"
 ],
 "atardecer": [
  "imprimir(atardecer.hora_puesta(100, 10))",
  "print(sunset.sunset_time(100, 10))"
 ],
 "estrellas": [
  "imprimir(estrellas.posicion(100, 10))",
  "print(stars.position(100, 10))"
 ],
 "nubes": [
  "imprimir(nubes.color_nube(100, 10))",
  "print(clouds.cloud_color(100, 10))"
 ],
 "lluvia": [
  "imprimir(lluvia.velocidad_caida(100))",
  "print(rain.fall_speed(100))"
 ],
 "nieve": [
  "imprimir(nieve.deriva(100, 10, 5))",
  "print(snow.drift(100, 10, 5))"
 ],
 "fuego": [
  "imprimir(fuego.color_temperatura(100))",
  "print(fire.temperature_color(100))"
 ],
 "humo": [
  "imprimir(humo.expansion(100, 10))",
  "print(smoke.expansion(100, 10))"
 ],
 "agua": [
  "imprimir(agua.altura_ola(100, 10, 5))",
  "print(water.wave_height(100, 10, 5))"
 ],
 "olas": [
  "imprimir(olas.altura(100, 10, 5, 2))",
  "print(ocean_waves.height(100, 10, 5, 2))"
 ],
 "rios": [
  "imprimir(rios.caudal(100, 10, 5))",
  "print(rivers.flow(100, 10, 5))"
 ],
 "montanas": [
  "imprimir(entero(montanas.altura(100, 10, 5, 2) * 1000))",
  "print(int(mountains.height(100, 10, 5, 2) * 1000))"
 ],
 "hierba": [
  "imprimir(hierba.briznas(100, 10))",
  "print(grass.blades(100, 10))"
 ],
 "cristales": [
  "imprimir(cristales.facetas(100))",
  "print(crystals.facets(100))"
 ],
 "metales": [
  "imprimir(metales.color_base(100)[\"r\"])",
  "print(metals.base_color(100)[\"r\"])"
 ],
 "madera": [
  "imprimir(madera.anillos(100, 10))",
  "print(wood.rings(100, 10))"
 ],
 "marmol": [
  "imprimir(entero(marmol.veta_marmol(100, 10, 5, 2) * 1000))",
  "print(int(marble.marble_vein(100, 10, 5, 2) * 1000))"
 ],
 "piel-material": [
  "imprimir(piel_material.tono_piel(100)[\"r\"])",
  "print(skin_material.skin_tone(100)[\"r\"])"
 ],
 "tela-material": [
  "imprimir(tela_material.tejido(100, 10, 5))",
  "print(cloth_material.weave(100, 10, 5))"
 ],
 "cabello-material": [
  "imprimir(cabello_material.brillo_cabello(100, 10, 5))",
  "print(hair_material.hair_shine(100, 10, 5))"
 ],
 "ojos-material": [
  "imprimir(ojos_material.iris_color(100)[\"r\"])",
  "print(eye_material.iris_color(100)[\"r\"])"
 ],
 "esferas": [
  "imprimir(esferas.volumen(100))",
  "print(spheres.volume(100))"
 ],
 "cilindros": [
  "imprimir(cilindros.volumen(100, 10))",
  "print(cylinders.volume(100, 10))"
 ],
 "conos": [
  "imprimir(conos.volumen(100, 10))",
  "print(cones.volume(100, 10))"
 ],
 "toros": [
  "imprimir(toros.volumen(100, 10))",
  "print(torus_shapes.volume(100, 10))"
 ],
 "cajas-3d": [
  "imprimir(cajas_3d.volumen(100, 10, 5))",
  "print(boxes_3d.volume(100, 10, 5))"
 ],
 "prismas": [
  "imprimir(prismas.apotema(100, 10))",
  "print(prisms.apothem(100, 10))"
 ],
 "piramides": [
  "imprimir(piramides.area_base(100, 10))",
  "print(pyramids.base_area(100, 10))"
 ],
 "extrusiones": [
  "imprimir(extrusiones.volumen(100, 10))",
  "print(extrusions.volume(100, 10))"
 ],
 "tubos-extra": [
  "imprimir(tubos_extra.volumen_tubo(100, 10))",
  "print(extra_tubes.tube_volume(100, 10))"
 ],
 "superficies": [
  "imprimir(superficies.altura_superficie(100, 10, 5))",
  "print(surfaces.surface_height(100, 10, 5))"
 ],
 "terrenos-extra": [
  "imprimir(entero(terrenos_extra.altura_terreno(100, 10, 5, 2) * 1000))",
  "print(int(extra_terrains.terrain_height(100, 10, 5, 2) * 1000))"
 ],
 "islas": [
  "imprimir(islas.mascara_isla(100, 10, 5))",
  "print(islands.island_mask(100, 10, 5))"
 ],
 "cuevas": [
  "imprimir(entero(cuevas.centro_tunel(100, 10, 5) * 1000))",
  "print(int(caves.tunnel_center(100, 10, 5) * 1000))"
 ],
 "edificios": [
  "imprimir(edificios.pisos(100, 10))",
  "print(buildings.floors(100, 10))"
 ],
 "casas": [
  "imprimir(casas.area_techo(100, 10, 5))",
  "print(houses.roof_area(100, 10, 5))"
 ],
 "puentes": [
  "imprimir(puentes.altura_arco(100, 10, 5))",
  "print(bridges.arch_height(100, 10, 5))"
 ],
 "caminos": [
  "imprimir(caminos.longitud([[0, 0], [3, 4]]))",
  "print(paths.path_length([[0, 0], [3, 4]]))"
 ],
 "vehiculos-3d": [
  "imprimir(vehiculos_3d.posicion_ruedas(100, 10))",
  "print(vehicles_3d.wheel_positions(100, 10))"
 ],
 "rostros": [
  "imprimir(rostros.proporcion_ancho_alto(100, 10))",
  "print(faces.width_height_ratio(100, 10))"
 ],
 "manos": [
  "imprimir(manos.largo_dedo(100, 10))",
  "print(hands.finger_length(100, 10))"
 ],
 "poses": [
  "imprimir(poses.margen_equilibrio(100, 10, 5))",
  "print(body_poses.balance_margin(100, 10, 5))"
 ],
 "expresiones-faciales": [
  "imprimir(expresiones_faciales.valencia(100, 10, 5))",
  "print(facial_expressions.valence(100, 10, 5))"
 ],
 "jugadores": [
  "imprimir(jugadores.crear(100, 10)[\"vida\"])",
  "print(players.create(100, 10)[\"vida\"])"
 ],
 "equipos": [
  "imprimir(equipos.ventaja(100, 10))",
  "print(teams.advantage(100, 10))"
 ],
 "turnos-juego": [
  "imprimir(turnos_juego.siguiente(100, 10))",
  "print(game_turns.next_player(100, 10))"
 ],
 "dados": [
  "imprimir(dados.tirada(100, 10))",
  "print(dice.roll(100, 10))"
 ],
 "cartas": [
  "imprimir(cartas.crear(100, 10)[\"valor\"])",
  "print(cards.create(100, 10)[\"valor\"])"
 ],
 "barajas": [
  "imprimir(barajas.crear())",
  "print(decks.create())"
 ],
 "tableros": [
  "imprimir(tableros.indice_celda(100, 10, 5))",
  "print(boards.cell_index(100, 10, 5))"
 ],
 "ajedrez-util": [
  "imprimir(ajedrez_util.valor_pieza(100))",
  "print(chess_utils.piece_value(100))"
 ],
 "damas-util": [
  "imprimir(damas_util.es_casilla_valida(100, 10))",
  "print(checkers_utils.is_valid_square(100, 10))"
 ],
 "domino": [
  "imprimir(domino.crear(100, 10))",
  "print(dominoes.create(100, 10))"
 ],
 "bingo": [
  "imprimir(bingo.carton(100))",
  "print(bingo_game.card(100))"
 ],
 "loteria-util": [
  "imprimir(loteria_util.combinaciones(100, 10))",
  "print(lottery_utils.combinations(100, 10))"
 ],
 "ruleta": [
  "imprimir(ruleta.color_numero(100))",
  "print(roulette.number_color(100))"
 ],
 "tragamonedas-util": [
  "imprimir(tragamonedas_util.giro(100, 10))",
  "print(slot_machine_utils.spin(100, 10))"
 ],
 "rompecabezas": [
  "imprimir(rompecabezas.cantidad_piezas(100, 10, 5))",
  "print(puzzles.piece_count(100, 10, 5))"
 ],
 "sopa-letras": [
  "imprimir(sopa_letras.generar(100, 10, 5))",
  "print(word_search.generate(100, 10, 5))"
 ],
 "crucigramas": [
  "imprimir(crucigramas.puntos(\"CASA\"))",
  "print(crosswords.points(\"CASA\"))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-06');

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
console.log('100/100 librerías tanda-06 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1175');
