/* Pruebas tanda-13: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 1275, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1275, 'catálogo total 1275');
const SONDAS = {
 "material-plata": [
  "imprimir(material_plata.fresnel(1))",
  "print(silver_material.fresnel(1))"
 ],
 "material-cobre": [
  "imprimir(material_cobre.fresnel(1))",
  "print(copper_material.fresnel(1))"
 ],
 "material-bronce": [
  "imprimir(material_bronce.fresnel(1))",
  "print(bronze_material.fresnel(1))"
 ],
 "material-cromo": [
  "imprimir(material_cromo.fresnel(1))",
  "print(chrome_material.fresnel(1))"
 ],
 "material-vidrio": [
  "imprimir(material_vidrio.fresnel(1))",
  "print(glass_material.fresnel(1))"
 ],
 "material-hielo": [
  "imprimir(material_hielo.fresnel(1))",
  "print(ice_material.fresnel(1))"
 ],
 "material-goma": [
  "imprimir(material_goma.fresnel(1))",
  "print(rubber_material.fresnel(1))"
 ],
 "material-cuero": [
  "imprimir(material_cuero.fresnel(1))",
  "print(leather_material.fresnel(1))"
 ],
 "material-ceramica": [
  "imprimir(material_ceramica.fresnel(1))",
  "print(ceramic_material.fresnel(1))"
 ],
 "material-hormigon": [
  "imprimir(material_hormigon.fresnel(1))",
  "print(concrete_material.fresnel(1))"
 ],
 "material-arena": [
  "imprimir(material_arena.fresnel(1))",
  "print(sand_material.fresnel(1))"
 ],
 "material-obsidiana": [
  "imprimir(material_obsidiana.fresnel(1))",
  "print(obsidian_material.fresnel(1))"
 ],
 "material-perla": [
  "imprimir(material_perla.fresnel(1))",
  "print(pearl_material.fresnel(1))"
 ],
 "luz-amanecer": [
  "imprimir(luz_amanecer.intensidad_hora(6.5))",
  "print(dawn_light.intensity_at_hour(6.5))"
 ],
 "luz-manana": [
  "imprimir(luz_manana.intensidad_hora(9))",
  "print(morning_light.intensity_at_hour(9))"
 ],
 "luz-mediodia": [
  "imprimir(luz_mediodia.intensidad_hora(12.5))",
  "print(noon_light.intensity_at_hour(12.5))"
 ],
 "luz-tarde": [
  "imprimir(luz_tarde.intensidad_hora(16))",
  "print(afternoon_light.intensity_at_hour(16))"
 ],
 "luz-atardecer": [
  "imprimir(luz_atardecer.intensidad_hora(18.5))",
  "print(sunset_light.intensity_at_hour(18.5))"
 ],
 "luz-crepusculo": [
  "imprimir(luz_crepusculo.intensidad_hora(19.75))",
  "print(twilight_light.intensity_at_hour(19.75))"
 ],
 "luz-noche": [
  "imprimir(luz_noche.intensidad_hora(0))",
  "print(night_light.intensity_at_hour(0))"
 ],
 "luz-tormenta": [
  "imprimir(luz_tormenta.intensidad_hora(14))",
  "print(storm_light.intensity_at_hour(14))"
 ],
 "gradiente-amanecer": [
  "imprimir(gradiente_amanecer.color_en(0))",
  "print(sunrise_gradient.color_at(0))"
 ],
 "gradiente-oceano": [
  "imprimir(gradiente_oceano.color_en(0))",
  "print(ocean_gradient.color_at(0))"
 ],
 "gradiente-bosque": [
  "imprimir(gradiente_bosque.color_en(0))",
  "print(forest_gradient.color_at(0))"
 ],
 "gradiente-desierto": [
  "imprimir(gradiente_desierto.color_en(0))",
  "print(desert_gradient.color_at(0))"
 ],
 "gradiente-aurora": [
  "imprimir(gradiente_aurora.color_en(0))",
  "print(aurora_gradient.color_at(0))"
 ],
 "gradiente-lava": [
  "imprimir(gradiente_lava.color_en(0))",
  "print(lava_gradient.color_at(0))"
 ],
 "gradiente-hielo": [
  "imprimir(gradiente_hielo.color_en(0))",
  "print(ice_gradient.color_at(0))"
 ],
 "gradiente-atardecer-rosa": [
  "imprimir(gradiente_atardecer_rosa.color_en(0))",
  "print(pink_sunset_gradient.color_at(0))"
 ],
 "textura-vetas-marmol": [
  "imprimir(textura_vetas_marmol.valor(0, 0))",
  "print(marble_veins_texture.value(0, 0))"
 ],
 "textura-anillos-madera": [
  "imprimir(textura_anillos_madera.valor(0, 0))",
  "print(wood_rings_texture.value(0, 0))"
 ],
 "textura-grano-arena": [
  "imprimir(textura_grano_arena.valor(0, 0))",
  "print(sand_grain_texture.value(0, 0))"
 ],
 "textura-nube-suave": [
  "imprimir(textura_nube_suave.valor(0, 0))",
  "print(soft_cloud_texture.value(0, 0))"
 ],
 "textura-lava-fluida": [
  "imprimir(textura_lava_fluida.valor(0, 0))",
  "print(flowing_lava_texture.value(0, 0))"
 ],
 "textura-cristal-hielo": [
  "imprimir(textura_cristal_hielo.valor(0, 0))",
  "print(ice_crystal_texture.value(0, 0))"
 ],
 "textura-tejido-tela": [
  "imprimir(textura_tejido_tela.valor(0, 0))",
  "print(woven_fabric_texture.value(0, 0))"
 ],
 "textura-piedra-rugosa": [
  "imprimir(textura_piedra_rugosa.valor(0, 0))",
  "print(rough_stone_texture.value(0, 0))"
 ],
 "proyeccion-perspectiva": [
  "imprimir(proyeccion_perspectiva.proyectar(0, 0, 5, 800, 600))",
  "print(perspective_projection.project(0, 0, 5, 800, 600))"
 ],
 "proyeccion-ortografica": [
  "imprimir(proyeccion_ortografica.proyectar(0, 0, 5, 800, 600))",
  "print(orthographic_projection.project(0, 0, 5, 800, 600))"
 ],
 "proyeccion-isometrica": [
  "imprimir(proyeccion_isometrica.proyectar(0, 0, 0, 800, 600))",
  "print(isometric_projection.project(0, 0, 0, 800, 600))"
 ],
 "proyeccion-ojo-pez": [
  "imprimir(proyeccion_ojo_pez.proyectar(0, 0, 5, 800, 600))",
  "print(fisheye_projection.project(0, 0, 5, 800, 600))"
 ],
 "proyeccion-panoramica": [
  "imprimir(proyeccion_panoramica.proyectar(0, 0, 5, 800, 600))",
  "print(panoramic_projection.project(0, 0, 5, 800, 600))"
 ],
 "dado-d3": [
  "imprimir(dado_d3.probabilidad(1))",
  "print(d3_die.probability(1))"
 ],
 "dado-d4": [
  "imprimir(dado_d4.probabilidad(1))",
  "print(d4_die.probability(1))"
 ],
 "dado-d6": [
  "imprimir(dado_d6.probabilidad(1))",
  "print(d6_die.probability(1))"
 ],
 "dado-d8": [
  "imprimir(dado_d8.probabilidad(1))",
  "print(d8_die.probability(1))"
 ],
 "dado-d10": [
  "imprimir(dado_d10.probabilidad(1))",
  "print(d10_die.probability(1))"
 ],
 "dado-d12": [
  "imprimir(dado_d12.probabilidad(1))",
  "print(d12_die.probability(1))"
 ],
 "dado-d20": [
  "imprimir(dado_d20.probabilidad(1))",
  "print(d20_die.probability(1))"
 ],
 "dado-d30": [
  "imprimir(dado_d30.probabilidad(1))",
  "print(d30_die.probability(1))"
 ],
 "xp-guerrero": [
  "imprimir(xp_guerrero.para_nivel(1))",
  "print(warrior_xp.for_level(1))"
 ],
 "xp-mago": [
  "imprimir(xp_mago.para_nivel(1))",
  "print(mage_xp.for_level(1))"
 ],
 "xp-arquero": [
  "imprimir(xp_arquero.para_nivel(1))",
  "print(archer_xp.for_level(1))"
 ],
 "xp-sanador": [
  "imprimir(xp_sanador.para_nivel(1))",
  "print(healer_xp.for_level(1))"
 ],
 "xp-explorador": [
  "imprimir(xp_explorador.para_nivel(1))",
  "print(explorer_xp.for_level(1))"
 ],
 "xp-alquimista": [
  "imprimir(xp_alquimista.para_nivel(1))",
  "print(alchemist_xp.for_level(1))"
 ],
 "xp-bardo": [
  "imprimir(xp_bardo.para_nivel(1))",
  "print(bard_xp.for_level(1))"
 ],
 "xp-guardian": [
  "imprimir(xp_guardian.para_nivel(1))",
  "print(guardian_xp.for_level(1))"
 ],
 "xp-invocador": [
  "imprimir(xp_invocador.para_nivel(1))",
  "print(summoner_xp.for_level(1))"
 ],
 "xp-artesano": [
  "imprimir(xp_artesano.para_nivel(1))",
  "print(crafter_xp.for_level(1))"
 ],
 "enemigo-lobo-ceniza": [
  "imprimir(enemigo_lobo_ceniza.estadisticas(1).vida)",
  "print(ash_wolf_enemy.stats(1).vida)"
 ],
 "enemigo-golem-sal": [
  "imprimir(enemigo_golem_sal.estadisticas(1).vida)",
  "print(salt_golem_enemy.stats(1).vida)"
 ],
 "enemigo-sombra-rio": [
  "imprimir(enemigo_sombra_rio.estadisticas(1).vida)",
  "print(river_shadow_enemy.stats(1).vida)"
 ],
 "enemigo-arana-cristal": [
  "imprimir(enemigo_arana_cristal.estadisticas(1).vida)",
  "print(crystal_spider_enemy.stats(1).vida)"
 ],
 "enemigo-cuervo-hueso": [
  "imprimir(enemigo_cuervo_hueso.estadisticas(1).vida)",
  "print(bone_raven_enemy.stats(1).vida)"
 ],
 "enemigo-sapo-lava": [
  "imprimir(enemigo_sapo_lava.estadisticas(1).vida)",
  "print(lava_toad_enemy.stats(1).vida)"
 ],
 "enemigo-espectro-faro": [
  "imprimir(enemigo_espectro_faro.estadisticas(1).vida)",
  "print(lighthouse_wraith_enemy.stats(1).vida)"
 ],
 "enemigo-tortuga-coraza": [
  "imprimir(enemigo_tortuga_coraza.estadisticas(1).vida)",
  "print(shell_turtle_enemy.stats(1).vida)"
 ],
 "enemigo-murcielago-cueva": [
  "imprimir(enemigo_murcielago_cueva.estadisticas(1).vida)",
  "print(cave_bat_enemy.stats(1).vida)"
 ],
 "enemigo-serpiente-duna": [
  "imprimir(enemigo_serpiente_duna.estadisticas(1).vida)",
  "print(dune_serpent_enemy.stats(1).vida)"
 ],
 "enemigo-cangrejo-magma": [
  "imprimir(enemigo_cangrejo_magma.estadisticas(1).vida)",
  "print(magma_crab_enemy.stats(1).vida)"
 ],
 "enemigo-buho-vigia": [
  "imprimir(enemigo_buho_vigia.estadisticas(1).vida)",
  "print(watch_owl_enemy.stats(1).vida)"
 ],
 "jefe-reina-bruma": [
  "imprimir(jefe_reina_bruma.estadisticas(1).vida)",
  "print(mist_queen_boss.stats(1).vida)"
 ],
 "jefe-rey-salitre": [
  "imprimir(jefe_rey_salitre.estadisticas(1).vida)",
  "print(saltpeter_king_boss.stats(1).vida)"
 ],
 "jefe-corazon-volcan": [
  "imprimir(jefe_corazon_volcan.estadisticas(1).vida)",
  "print(volcano_heart_boss.stats(1).vida)"
 ],
 "jefe-guardian-faro": [
  "imprimir(jefe_guardian_faro.estadisticas(1).vida)",
  "print(lighthouse_keeper_boss.stats(1).vida)"
 ],
 "jefe-madre-raices": [
  "imprimir(jefe_madre_raices.estadisticas(1).vida)",
  "print(root_mother_boss.stats(1).vida)"
 ],
 "jefe-espejo-vacio": [
  "imprimir(jefe_espejo_vacio.estadisticas(1).vida)",
  "print(void_mirror_boss.stats(1).vida)"
 ],
 "arma-espada-corta": [
  "imprimir(arma_espada_corta.dano(1, 0))",
  "print(short_sword_weapon.damage(1, 0))"
 ],
 "arma-espada-larga": [
  "imprimir(arma_espada_larga.dano(1, 0))",
  "print(long_sword_weapon.damage(1, 0))"
 ],
 "arma-hacha-guerra": [
  "imprimir(arma_hacha_guerra.dano(1, 0))",
  "print(war_axe_weapon.damage(1, 0))"
 ],
 "arma-lanza": [
  "imprimir(arma_lanza.dano(1, 0))",
  "print(spear_weapon.damage(1, 0))"
 ],
 "arma-arco-largo": [
  "imprimir(arma_arco_largo.dano(1, 0))",
  "print(longbow_weapon.damage(1, 0))"
 ],
 "arma-ballesta": [
  "imprimir(arma_ballesta.dano(1, 0))",
  "print(crossbow_weapon.damage(1, 0))"
 ],
 "arma-daga": [
  "imprimir(arma_daga.dano(1, 0))",
  "print(dagger_weapon.damage(1, 0))"
 ],
 "arma-maza": [
  "imprimir(arma_maza.dano(1, 0))",
  "print(mace_weapon.damage(1, 0))"
 ],
 "arma-baston-arcano": [
  "imprimir(arma_baston_arcano.dano(1, 0))",
  "print(arcane_staff_weapon.damage(1, 0))"
 ],
 "arma-cimitarra": [
  "imprimir(arma_cimitarra.dano(1, 0))",
  "print(scimitar_weapon.damage(1, 0))"
 ],
 "armadura-tela": [
  "imprimir(armadura_tela.defensa(1))",
  "print(cloth_armor.defense(1))"
 ],
 "armadura-cuero": [
  "imprimir(armadura_cuero.defensa(1))",
  "print(leather_armor.defense(1))"
 ],
 "armadura-escamas": [
  "imprimir(armadura_escamas.defensa(1))",
  "print(scale_armor.defense(1))"
 ],
 "armadura-malla": [
  "imprimir(armadura_malla.defensa(1))",
  "print(chainmail_armor.defense(1))"
 ],
 "armadura-placas": [
  "imprimir(armadura_placas.defensa(1))",
  "print(plate_armor.defense(1))"
 ],
 "armadura-obsidiana": [
  "imprimir(armadura_obsidiana.defensa(1))",
  "print(obsidian_armor.defense(1))"
 ],
 "pocion-vida": [
  "imprimir(pocion_vida.efecto(1))",
  "print(health_potion.effect(1))"
 ],
 "pocion-mana": [
  "imprimir(pocion_mana.efecto(1))",
  "print(mana_potion.effect(1))"
 ],
 "pocion-velocidad": [
  "imprimir(pocion_velocidad.efecto(1))",
  "print(speed_potion.effect(1))"
 ],
 "pocion-fuerza": [
  "imprimir(pocion_fuerza.efecto(1))",
  "print(strength_potion.effect(1))"
 ],
 "pocion-escudo": [
  "imprimir(pocion_escudo.efecto(1))",
  "print(shield_potion.effect(1))"
 ],
 "pocion-antidoto": [
  "imprimir(pocion_antidoto.efecto(1))",
  "print(antidote_potion.effect(1))"
 ]
};


const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-13');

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
console.log('100/100 librerías tanda-13 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1275');
