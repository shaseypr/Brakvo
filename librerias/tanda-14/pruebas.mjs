/* Pruebas tanda-14: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 1275, sonda real ES+EN mismo resultado. */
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
 "hechizo-fuego": [
  "imprimir(hechizo_fuego.dano(1, 0))",
  "print(fire_spell.damage(1, 0))"
 ],
 "hechizo-hielo": [
  "imprimir(hechizo_hielo.dano(1, 0))",
  "print(ice_spell.damage(1, 0))"
 ],
 "hechizo-rayo": [
  "imprimir(hechizo_rayo.dano(1, 0))",
  "print(lightning_spell.damage(1, 0))"
 ],
 "hechizo-tierra": [
  "imprimir(hechizo_tierra.dano(1, 0))",
  "print(earth_spell.damage(1, 0))"
 ],
 "hechizo-agua": [
  "imprimir(hechizo_agua.dano(1, 0))",
  "print(water_spell.damage(1, 0))"
 ],
 "hechizo-viento": [
  "imprimir(hechizo_viento.dano(1, 0))",
  "print(wind_spell.damage(1, 0))"
 ],
 "hechizo-luz": [
  "imprimir(hechizo_luz.dano(1, 0))",
  "print(light_spell.damage(1, 0))"
 ],
 "hechizo-sombra": [
  "imprimir(hechizo_sombra.dano(1, 0))",
  "print(shadow_spell.damage(1, 0))"
 ],
 "rareza-comun": [
  "imprimir(rareza_comun.probabilidad())",
  "print(common_rarity.probability())"
 ],
 "rareza-poco-comun": [
  "imprimir(rareza_poco_comun.probabilidad())",
  "print(uncommon_rarity.probability())"
 ],
 "rareza-rara": [
  "imprimir(rareza_rara.probabilidad())",
  "print(rare_rarity.probability())"
 ],
 "rareza-epica": [
  "imprimir(rareza_epica.probabilidad())",
  "print(epic_rarity.probability())"
 ],
 "rareza-legendaria": [
  "imprimir(rareza_legendaria.probabilidad())",
  "print(legendary_rarity.probability())"
 ],
 "rareza-mitica": [
  "imprimir(rareza_mitica.probabilidad())",
  "print(mythic_rarity.probability())"
 ],
 "botin-cofre": [
  "imprimir(botin_cofre.premios())",
  "print(chest_loot.prizes())"
 ],
 "botin-jefe": [
  "imprimir(botin_jefe.premios())",
  "print(boss_loot.prizes())"
 ],
 "botin-mazmorra": [
  "imprimir(botin_mazmorra.premios())",
  "print(dungeon_loot.prizes())"
 ],
 "mision-caza": [
  "imprimir(mision_caza.objetivo(1))",
  "print(hunt_quest.objective(1))"
 ],
 "mision-recoleccion": [
  "imprimir(mision_recoleccion.objetivo(1))",
  "print(gathering_quest.objective(1))"
 ],
 "mision-escolta": [
  "imprimir(mision_escolta.objetivo(1))",
  "print(escort_quest.objective(1))"
 ],
 "mision-entrega": [
  "imprimir(mision_entrega.objetivo(1))",
  "print(delivery_quest.objective(1))"
 ],
 "mision-exploracion": [
  "imprimir(mision_exploracion.objetivo(1))",
  "print(exploration_quest.objective(1))"
 ],
 "mision-defensa": [
  "imprimir(mision_defensa.objetivo(1))",
  "print(defense_quest.objective(1))"
 ],
 "logro-combate": [
  "imprimir(logro_combate.umbrales())",
  "print(combat_achievement.thresholds())"
 ],
 "logro-exploracion": [
  "imprimir(logro_exploracion.umbrales())",
  "print(exploration_achievement.thresholds())"
 ],
 "logro-coleccion": [
  "imprimir(logro_coleccion.umbrales())",
  "print(collection_achievement.thresholds())"
 ],
 "logro-velocidad": [
  "imprimir(logro_velocidad.umbrales())",
  "print(speed_achievement.thresholds())"
 ],
 "logro-artesania": [
  "imprimir(logro_artesania.umbrales())",
  "print(crafting_achievement.thresholds())"
 ],
 "puntuacion-beisbol": [
  "imprimir(puntuacion_beisbol.ganador(10, 7))",
  "print(baseball_scoring.winner(10, 7))"
 ],
 "puntuacion-tenis": [
  "imprimir(puntuacion_tenis.ganador(10, 7))",
  "print(tennis_scoring.winner(10, 7))"
 ],
 "puntuacion-voleibol": [
  "imprimir(puntuacion_voleibol.ganador(10, 7))",
  "print(volleyball_scoring.winner(10, 7))"
 ],
 "puntuacion-poker": [
  "imprimir(puntuacion_poker.ganador(10, 7))",
  "print(poker_scoring.winner(10, 7))"
 ],
 "puntuacion-blackjack": [
  "imprimir(puntuacion_blackjack.ganador(10, 7))",
  "print(blackjack_scoring.winner(10, 7))"
 ],
 "puntuacion-bolos": [
  "imprimir(puntuacion_bolos.ganador(10, 7))",
  "print(bowling_scoring.winner(10, 7))"
 ],
 "generador-nivel-bosque": [
  "imprimir(generador_nivel_bosque.celda(7, 0, 0))",
  "print(forest_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-desierto": [
  "imprimir(generador_nivel_desierto.celda(7, 0, 0))",
  "print(desert_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-nieve": [
  "imprimir(generador_nivel_nieve.celda(7, 0, 0))",
  "print(snow_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-volcan": [
  "imprimir(generador_nivel_volcan.celda(7, 0, 0))",
  "print(volcano_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-playa": [
  "imprimir(generador_nivel_playa.celda(7, 0, 0))",
  "print(beach_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-cueva": [
  "imprimir(generador_nivel_cueva.celda(7, 0, 0))",
  "print(cave_level_generator.cell(7, 0, 0))"
 ],
 "generador-nivel-pantano": [
  "imprimir(generador_nivel_pantano.celda(7, 0, 0))",
  "print(swamp_level_generator.cell(7, 0, 0))"
 ],
 "palabras-animales-domesticos": [
  "imprimir(palabras_animales_domesticos.palabras())",
  "print(domestic_animals_words.words())"
 ],
 "palabras-animales-salvajes": [
  "imprimir(palabras_animales_salvajes.palabras())",
  "print(wild_animals_words.words())"
 ],
 "palabras-aves": [
  "imprimir(palabras_aves.palabras())",
  "print(birds_words.words())"
 ],
 "palabras-peces": [
  "imprimir(palabras_peces.palabras())",
  "print(fish_words.words())"
 ],
 "palabras-insectos": [
  "imprimir(palabras_insectos.palabras())",
  "print(insects_words.words())"
 ],
 "palabras-frutas": [
  "imprimir(palabras_frutas.palabras())",
  "print(fruits_words.words())"
 ],
 "palabras-vegetales": [
  "imprimir(palabras_vegetales.palabras())",
  "print(vegetables_words.words())"
 ],
 "palabras-comidas": [
  "imprimir(palabras_comidas.palabras())",
  "print(foods_words.words())"
 ],
 "palabras-bebidas": [
  "imprimir(palabras_bebidas.palabras())",
  "print(drinks_words.words())"
 ],
 "palabras-cuerpo": [
  "imprimir(palabras_cuerpo.palabras())",
  "print(body_words.words())"
 ],
 "palabras-ropa": [
  "imprimir(palabras_ropa.palabras())",
  "print(clothing_words.words())"
 ],
 "palabras-habitaciones-casa": [
  "imprimir(palabras_habitaciones_casa.palabras())",
  "print(house_rooms_words.words())"
 ],
 "palabras-utiles-escuela": [
  "imprimir(palabras_utiles_escuela.palabras())",
  "print(school_supplies_words.words())"
 ],
 "palabras-transporte": [
  "imprimir(palabras_transporte.palabras())",
  "print(transportation_words.words())"
 ],
 "palabras-profesiones": [
  "imprimir(palabras_profesiones.palabras())",
  "print(professions_words.words())"
 ],
 "palabras-clima": [
  "imprimir(palabras_clima.palabras())",
  "print(weather_words.words())"
 ],
 "palabras-naturaleza": [
  "imprimir(palabras_naturaleza.palabras())",
  "print(nature_words.words())"
 ],
 "palabras-deportes": [
  "imprimir(palabras_deportes.palabras())",
  "print(sports_words.words())"
 ],
 "palabras-instrumentos": [
  "imprimir(palabras_instrumentos.palabras())",
  "print(instruments_words.words())"
 ],
 "palabras-tecnologia-basica": [
  "imprimir(palabras_tecnologia_basica.palabras())",
  "print(basic_technology_words.words())"
 ],
 "palabras-emociones": [
  "imprimir(palabras_emociones.palabras())",
  "print(emotions_words.words())"
 ],
 "palabras-familia": [
  "imprimir(palabras_familia.palabras())",
  "print(family_words.words())"
 ],
 "palabras-dias-y-meses": [
  "imprimir(palabras_dias_y_meses.palabras())",
  "print(days_and_months_words.words())"
 ],
 "palabras-herramientas": [
  "imprimir(palabras_herramientas.palabras())",
  "print(tools_words.words())"
 ],
 "palabras-mar-y-playa": [
  "imprimir(palabras_mar_y_playa.palabras())",
  "print(sea_and_beach_words.words())"
 ],
 "palabras-granja": [
  "imprimir(palabras_granja.palabras())",
  "print(farm_words.words())"
 ],
 "palabras-espacio": [
  "imprimir(palabras_espacio.palabras())",
  "print(space_words.words())"
 ],
 "palabras-colores-basicos": [
  "imprimir(palabras_colores_basicos.palabras())",
  "print(basic_colors_words.words())"
 ],
 "verbos-irregulares-ingles": [
  "imprimir(verbos_irregulares_ingles.verbos())",
  "print(irregular_english_verbs.verbs())"
 ],
 "antonimos": [
  "imprimir(antonimos.pares())",
  "print(antonyms.pairs())"
 ],
 "tabla-del-2": [
  "imprimir(tabla_del_2.filas())",
  "print(times_table_2.rows())"
 ],
 "tabla-del-3": [
  "imprimir(tabla_del_3.filas())",
  "print(times_table_3.rows())"
 ],
 "tabla-del-4": [
  "imprimir(tabla_del_4.filas())",
  "print(times_table_4.rows())"
 ],
 "tabla-del-5": [
  "imprimir(tabla_del_5.filas())",
  "print(times_table_5.rows())"
 ],
 "tabla-del-6": [
  "imprimir(tabla_del_6.filas())",
  "print(times_table_6.rows())"
 ],
 "tabla-del-7": [
  "imprimir(tabla_del_7.filas())",
  "print(times_table_7.rows())"
 ],
 "tabla-del-8": [
  "imprimir(tabla_del_8.filas())",
  "print(times_table_8.rows())"
 ],
 "tabla-del-9": [
  "imprimir(tabla_del_9.filas())",
  "print(times_table_9.rows())"
 ],
 "tabla-del-10": [
  "imprimir(tabla_del_10.filas())",
  "print(times_table_10.rows())"
 ],
 "planeta-mercurio": [
  "imprimir(planeta_mercurio.datos())",
  "print(planet_mercury.data())"
 ],
 "planeta-venus": [
  "imprimir(planeta_venus.datos())",
  "print(planet_venus.data())"
 ],
 "planeta-tierra": [
  "imprimir(planeta_tierra.datos())",
  "print(planet_earth.data())"
 ],
 "planeta-marte": [
  "imprimir(planeta_marte.datos())",
  "print(planet_mars.data())"
 ],
 "planeta-jupiter": [
  "imprimir(planeta_jupiter.datos())",
  "print(planet_jupiter.data())"
 ],
 "planeta-saturno": [
  "imprimir(planeta_saturno.datos())",
  "print(planet_saturn.data())"
 ],
 "planeta-urano": [
  "imprimir(planeta_urano.datos())",
  "print(planet_uranus.data())"
 ],
 "planeta-neptuno": [
  "imprimir(planeta_neptuno.datos())",
  "print(planet_neptune.data())"
 ],
 "capitales-caribe": [
  "imprimir(capitales_caribe.paises())",
  "print(caribbean_capitals.countries())"
 ],
 "capitales-norte-y-centroamerica": [
  "imprimir(capitales_norte_y_centroamerica.paises())",
  "print(north_and_central_america_capitals.countries())"
 ],
 "capitales-america-del-sur": [
  "imprimir(capitales_america_del_sur.paises())",
  "print(south_america_capitals.countries())"
 ],
 "capitales-europa": [
  "imprimir(capitales_europa.paises())",
  "print(europe_capitals.countries())"
 ],
 "capitales-asia": [
  "imprimir(capitales_asia.paises())",
  "print(asia_capitals.countries())"
 ],
 "capitales-africa": [
  "imprimir(capitales_africa.paises())",
  "print(africa_capitals.countries())"
 ],
 "municipios-metro-pr": [
  "imprimir(municipios_metro_pr.lista())",
  "print(metro_pr_municipalities.list())"
 ],
 "municipios-norte-pr": [
  "imprimir(municipios_norte_pr.lista())",
  "print(north_pr_municipalities.list())"
 ],
 "municipios-oeste-pr": [
  "imprimir(municipios_oeste_pr.lista())",
  "print(west_pr_municipalities.list())"
 ],
 "municipios-sur-pr": [
  "imprimir(municipios_sur_pr.lista())",
  "print(south_pr_municipalities.list())"
 ],
 "municipios-este-pr": [
  "imprimir(municipios_este_pr.lista())",
  "print(east_pr_municipalities.list())"
 ],
 "municipios-centro-pr": [
  "imprimir(municipios_centro_pr.lista())",
  "print(central_pr_municipalities.list())"
 ]
};
const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-14');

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
console.log('100/100 librerías tanda-14 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1475');
