package main

// Tanda-13: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-13/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda13Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1508 {
		t.Fatalf("catálogo: %d módulos, quiero 1508", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"material-plata", "silver-material", "imprimir(material_plata.fresnel(1))", "print(silver_material.fresnel(1))", "[0.753, 0.753, 0.753]"},
		{"material-cobre", "copper-material", "imprimir(material_cobre.fresnel(1))", "print(copper_material.fresnel(1))", "[0.722, 0.451, 0.2]"},
		{"material-bronce", "bronze-material", "imprimir(material_bronce.fresnel(1))", "print(bronze_material.fresnel(1))", "[0.804, 0.498, 0.196]"},
		{"material-cromo", "chrome-material", "imprimir(material_cromo.fresnel(1))", "print(chrome_material.fresnel(1))", "[0.91, 0.91, 0.925]"},
		{"material-vidrio", "glass-material", "imprimir(material_vidrio.fresnel(1))", "print(glass_material.fresnel(1))", "[0.02, 0.02, 0.02]"},
		{"material-hielo", "ice-material", "imprimir(material_hielo.fresnel(1))", "print(ice_material.fresnel(1))", "[0.03, 0.03, 0.03]"},
		{"material-goma", "rubber-material", "imprimir(material_goma.fresnel(1))", "print(rubber_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-cuero", "leather-material", "imprimir(material_cuero.fresnel(1))", "print(leather_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-ceramica", "ceramic-material", "imprimir(material_ceramica.fresnel(1))", "print(ceramic_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-hormigon", "concrete-material", "imprimir(material_hormigon.fresnel(1))", "print(concrete_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-arena", "sand-material", "imprimir(material_arena.fresnel(1))", "print(sand_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-obsidiana", "obsidian-material", "imprimir(material_obsidiana.fresnel(1))", "print(obsidian_material.fresnel(1))", "[0.04, 0.04, 0.04]"},
		{"material-perla", "pearl-material", "imprimir(material_perla.fresnel(1))", "print(pearl_material.fresnel(1))", "[0.05, 0.05, 0.05]"},
		{"luz-amanecer", "dawn-light", "imprimir(luz_amanecer.intensidad_hora(6.5))", "print(dawn_light.intensity_at_hour(6.5))", "0.85"},
		{"luz-manana", "morning-light", "imprimir(luz_manana.intensidad_hora(9))", "print(morning_light.intensity_at_hour(9))", "0.95"},
		{"luz-mediodia", "noon-light", "imprimir(luz_mediodia.intensidad_hora(12.5))", "print(noon_light.intensity_at_hour(12.5))", "1"},
		{"luz-tarde", "afternoon-light", "imprimir(luz_tarde.intensidad_hora(16))", "print(afternoon_light.intensity_at_hour(16))", "0.9"},
		{"luz-atardecer", "sunset-light", "imprimir(luz_atardecer.intensidad_hora(18.5))", "print(sunset_light.intensity_at_hour(18.5))", "0.8"},
		{"luz-crepusculo", "twilight-light", "imprimir(luz_crepusculo.intensidad_hora(19.75))", "print(twilight_light.intensity_at_hour(19.75))", "0.45"},
		{"luz-noche", "night-light", "imprimir(luz_noche.intensidad_hora(0))", "print(night_light.intensity_at_hour(0))", "0.35"},
		{"luz-tormenta", "storm-light", "imprimir(luz_tormenta.intensidad_hora(14))", "print(storm_light.intensity_at_hour(14))", "0.376927994081"},
		{"gradiente-amanecer", "sunrise-gradient", "imprimir(gradiente_amanecer.color_en(0))", "print(sunrise_gradient.color_at(0))", "[43, 16, 85]"},
		{"gradiente-oceano", "ocean-gradient", "imprimir(gradiente_oceano.color_en(0))", "print(ocean_gradient.color_at(0))", "[6, 42, 77]"},
		{"gradiente-bosque", "forest-gradient", "imprimir(gradiente_bosque.color_en(0))", "print(forest_gradient.color_at(0))", "[11, 46, 31]"},
		{"gradiente-desierto", "desert-gradient", "imprimir(gradiente_desierto.color_en(0))", "print(desert_gradient.color_at(0))", "[138, 75, 31]"},
		{"gradiente-aurora", "aurora-gradient", "imprimir(gradiente_aurora.color_en(0))", "print(aurora_gradient.color_at(0))", "[11, 61, 92]"},
		{"gradiente-lava", "lava-gradient", "imprimir(gradiente_lava.color_en(0))", "print(lava_gradient.color_at(0))", "[26, 0, 0]"},
		{"gradiente-hielo", "ice-gradient", "imprimir(gradiente_hielo.color_en(0))", "print(ice_gradient.color_at(0))", "[224, 247, 255]"},
		{"gradiente-atardecer-rosa", "pink-sunset-gradient", "imprimir(gradiente_atardecer_rosa.color_en(0))", "print(pink_sunset_gradient.color_at(0))", "[43, 16, 85]"},
		{"textura-vetas-marmol", "marble-veins-texture", "imprimir(textura_vetas_marmol.valor(0, 0))", "print(marble_veins_texture.value(0, 0))", "1"},
		{"textura-anillos-madera", "wood-rings-texture", "imprimir(textura_anillos_madera.valor(0, 0))", "print(wood_rings_texture.value(0, 0))", "0"},
		{"textura-grano-arena", "sand-grain-texture", "imprimir(textura_grano_arena.valor(0, 0))", "print(sand_grain_texture.value(0, 0))", "0.35"},
		{"textura-nube-suave", "soft-cloud-texture", "imprimir(textura_nube_suave.valor(0, 0))", "print(soft_cloud_texture.value(0, 0))", "0.75"},
		{"textura-lava-fluida", "flowing-lava-texture", "imprimir(textura_lava_fluida.valor(0, 0))", "print(flowing_lava_texture.value(0, 0))", "0.982147429458"},
		{"textura-cristal-hielo", "ice-crystal-texture", "imprimir(textura_cristal_hielo.valor(0, 0))", "print(ice_crystal_texture.value(0, 0))", "0.25"},
		{"textura-tejido-tela", "woven-fabric-texture", "imprimir(textura_tejido_tela.valor(0, 0))", "print(woven_fabric_texture.value(0, 0))", "0.5"},
		{"textura-piedra-rugosa", "rough-stone-texture", "imprimir(textura_piedra_rugosa.valor(0, 0))", "print(rough_stone_texture.value(0, 0))", "0"},
		{"proyeccion-perspectiva", "perspective-projection", "imprimir(proyeccion_perspectiva.proyectar(0, 0, 5, 800, 600))", "print(perspective_projection.project(0, 0, 5, 800, 600))", "[400, 300, 103.923048454]"},
		{"proyeccion-ortografica", "orthographic-projection", "imprimir(proyeccion_ortografica.proyectar(0, 0, 5, 800, 600))", "print(orthographic_projection.project(0, 0, 5, 800, 600))", "[400, 300, 1]"},
		{"proyeccion-isometrica", "isometric-projection", "imprimir(proyeccion_isometrica.proyectar(0, 0, 0, 800, 600))", "print(isometric_projection.project(0, 0, 0, 800, 600))", "[400, 300, 1]"},
		{"proyeccion-ojo-pez", "fisheye-projection", "imprimir(proyeccion_ojo_pez.proyectar(0, 0, 5, 800, 600))", "print(fisheye_projection.project(0, 0, 5, 800, 600))", "[400, 300, 38.1971863421]"},
		{"proyeccion-panoramica", "panoramic-projection", "imprimir(proyeccion_panoramica.proyectar(0, 0, 5, 800, 600))", "print(panoramic_projection.project(0, 0, 5, 800, 600))", "[400, 300, 286.478897565]"},
		{"dado-d3", "d3-die", "imprimir(dado_d3.probabilidad(1))", "print(d3_die.probability(1))", "0.333333333333"},
		{"dado-d4", "d4-die", "imprimir(dado_d4.probabilidad(1))", "print(d4_die.probability(1))", "0.25"},
		{"dado-d6", "d6-die", "imprimir(dado_d6.probabilidad(1))", "print(d6_die.probability(1))", "0.166666666667"},
		{"dado-d8", "d8-die", "imprimir(dado_d8.probabilidad(1))", "print(d8_die.probability(1))", "0.125"},
		{"dado-d10", "d10-die", "imprimir(dado_d10.probabilidad(1))", "print(d10_die.probability(1))", "0.1"},
		{"dado-d12", "d12-die", "imprimir(dado_d12.probabilidad(1))", "print(d12_die.probability(1))", "0.0833333333333"},
		{"dado-d20", "d20-die", "imprimir(dado_d20.probabilidad(1))", "print(d20_die.probability(1))", "0.05"},
		{"dado-d30", "d30-die", "imprimir(dado_d30.probabilidad(1))", "print(d30_die.probability(1))", "0.0333333333333"},
		{"xp-guerrero", "warrior-xp", "imprimir(xp_guerrero.para_nivel(1))", "print(warrior_xp.for_level(1))", "100"},
		{"xp-mago", "mage-xp", "imprimir(xp_mago.para_nivel(1))", "print(mage_xp.for_level(1))", "90"},
		{"xp-arquero", "archer-xp", "imprimir(xp_arquero.para_nivel(1))", "print(archer_xp.for_level(1))", "95"},
		{"xp-sanador", "healer-xp", "imprimir(xp_sanador.para_nivel(1))", "print(healer_xp.for_level(1))", "85"},
		{"xp-explorador", "explorer-xp", "imprimir(xp_explorador.para_nivel(1))", "print(explorer_xp.for_level(1))", "80"},
		{"xp-alquimista", "alchemist-xp", "imprimir(xp_alquimista.para_nivel(1))", "print(alchemist_xp.for_level(1))", "88"},
		{"xp-bardo", "bard-xp", "imprimir(xp_bardo.para_nivel(1))", "print(bard_xp.for_level(1))", "82"},
		{"xp-guardian", "guardian-xp", "imprimir(xp_guardian.para_nivel(1))", "print(guardian_xp.for_level(1))", "110"},
		{"xp-invocador", "summoner-xp", "imprimir(xp_invocador.para_nivel(1))", "print(summoner_xp.for_level(1))", "92"},
		{"xp-artesano", "crafter-xp", "imprimir(xp_artesano.para_nivel(1))", "print(crafter_xp.for_level(1))", "75"},
		{"enemigo-lobo-ceniza", "ash-wolf-enemy", "imprimir(enemigo_lobo_ceniza.estadisticas(1).vida)", "print(ash_wolf_enemy.stats(1).vida)", "42"},		{"enemigo-golem-sal", "salt-golem-enemy", "imprimir(enemigo_golem_sal.estadisticas(1).vida)", "print(salt_golem_enemy.stats(1).vida)", "95"},		{"enemigo-sombra-rio", "river-shadow-enemy", "imprimir(enemigo_sombra_rio.estadisticas(1).vida)", "print(river_shadow_enemy.stats(1).vida)", "55"},		{"enemigo-arana-cristal", "crystal-spider-enemy", "imprimir(enemigo_arana_cristal.estadisticas(1).vida)", "print(crystal_spider_enemy.stats(1).vida)", "48"},		{"enemigo-cuervo-hueso", "bone-raven-enemy", "imprimir(enemigo_cuervo_hueso.estadisticas(1).vida)", "print(bone_raven_enemy.stats(1).vida)", "38"},		{"enemigo-sapo-lava", "lava-toad-enemy", "imprimir(enemigo_sapo_lava.estadisticas(1).vida)", "print(lava_toad_enemy.stats(1).vida)", "70"},		{"enemigo-espectro-faro", "lighthouse-wraith-enemy", "imprimir(enemigo_espectro_faro.estadisticas(1).vida)", "print(lighthouse_wraith_enemy.stats(1).vida)", "60"},		{"enemigo-tortuga-coraza", "shell-turtle-enemy", "imprimir(enemigo_tortuga_coraza.estadisticas(1).vida)", "print(shell_turtle_enemy.stats(1).vida)", "110"},		{"enemigo-murcielago-cueva", "cave-bat-enemy", "imprimir(enemigo_murcielago_cueva.estadisticas(1).vida)", "print(cave_bat_enemy.stats(1).vida)", "34"},		{"enemigo-serpiente-duna", "dune-serpent-enemy", "imprimir(enemigo_serpiente_duna.estadisticas(1).vida)", "print(dune_serpent_enemy.stats(1).vida)", "58"},		{"enemigo-cangrejo-magma", "magma-crab-enemy", "imprimir(enemigo_cangrejo_magma.estadisticas(1).vida)", "print(magma_crab_enemy.stats(1).vida)", "85"},		{"enemigo-buho-vigia", "watch-owl-enemy", "imprimir(enemigo_buho_vigia.estadisticas(1).vida)", "print(watch_owl_enemy.stats(1).vida)", "45"},		{"jefe-reina-bruma", "mist-queen-boss", "imprimir(jefe_reina_bruma.estadisticas(1).vida)", "print(mist_queen_boss.stats(1).vida)", "650"},		{"jefe-rey-salitre", "saltpeter-king-boss", "imprimir(jefe_rey_salitre.estadisticas(1).vida)", "print(saltpeter_king_boss.stats(1).vida)", "800"},		{"jefe-corazon-volcan", "volcano-heart-boss", "imprimir(jefe_corazon_volcan.estadisticas(1).vida)", "print(volcano_heart_boss.stats(1).vida)", "950"},		{"jefe-guardian-faro", "lighthouse-keeper-boss", "imprimir(jefe_guardian_faro.estadisticas(1).vida)", "print(lighthouse_keeper_boss.stats(1).vida)", "800"},		{"jefe-madre-raices", "root-mother-boss", "imprimir(jefe_madre_raices.estadisticas(1).vida)", "print(root_mother_boss.stats(1).vida)", "950"},		{"jefe-espejo-vacio", "void-mirror-boss", "imprimir(jefe_espejo_vacio.estadisticas(1).vida)", "print(void_mirror_boss.stats(1).vida)", "700"},		{"arma-espada-corta", "short-sword-weapon", "imprimir(arma_espada_corta.dano(1, 0))", "print(short_sword_weapon.damage(1, 0))", "18"},
		{"arma-espada-larga", "long-sword-weapon", "imprimir(arma_espada_larga.dano(1, 0))", "print(long_sword_weapon.damage(1, 0))", "26"},
		{"arma-hacha-guerra", "war-axe-weapon", "imprimir(arma_hacha_guerra.dano(1, 0))", "print(war_axe_weapon.damage(1, 0))", "34"},
		{"arma-lanza", "spear-weapon", "imprimir(arma_lanza.dano(1, 0))", "print(spear_weapon.damage(1, 0))", "22"},
		{"arma-arco-largo", "longbow-weapon", "imprimir(arma_arco_largo.dano(1, 0))", "print(longbow_weapon.damage(1, 0))", "24"},
		{"arma-ballesta", "crossbow-weapon", "imprimir(arma_ballesta.dano(1, 0))", "print(crossbow_weapon.damage(1, 0))", "40"},
		{"arma-daga", "dagger-weapon", "imprimir(arma_daga.dano(1, 0))", "print(dagger_weapon.damage(1, 0))", "12"},
		{"arma-maza", "mace-weapon", "imprimir(arma_maza.dano(1, 0))", "print(mace_weapon.damage(1, 0))", "28"},
		{"arma-baston-arcano", "arcane-staff-weapon", "imprimir(arma_baston_arcano.dano(1, 0))", "print(arcane_staff_weapon.damage(1, 0))", "30"},
		{"arma-cimitarra", "scimitar-weapon", "imprimir(arma_cimitarra.dano(1, 0))", "print(scimitar_weapon.damage(1, 0))", "21"},
		{"armadura-tela", "cloth-armor", "imprimir(armadura_tela.defensa(1))", "print(cloth_armor.defense(1))", "4"},
		{"armadura-cuero", "leather-armor", "imprimir(armadura_cuero.defensa(1))", "print(leather_armor.defense(1))", "8"},
		{"armadura-escamas", "scale-armor", "imprimir(armadura_escamas.defensa(1))", "print(scale_armor.defense(1))", "13"},
		{"armadura-malla", "chainmail-armor", "imprimir(armadura_malla.defensa(1))", "print(chainmail_armor.defense(1))", "18"},
		{"armadura-placas", "plate-armor", "imprimir(armadura_placas.defensa(1))", "print(plate_armor.defense(1))", "26"},
		{"armadura-obsidiana", "obsidian-armor", "imprimir(armadura_obsidiana.defensa(1))", "print(obsidian_armor.defense(1))", "34"},
		{"pocion-vida", "health-potion", "imprimir(pocion_vida.efecto(1))", "print(health_potion.effect(1))", "50"},
		{"pocion-mana", "mana-potion", "imprimir(pocion_mana.efecto(1))", "print(mana_potion.effect(1))", "40"},
		{"pocion-velocidad", "speed-potion", "imprimir(pocion_velocidad.efecto(1))", "print(speed_potion.effect(1))", "15"},
		{"pocion-fuerza", "strength-potion", "imprimir(pocion_fuerza.efecto(1))", "print(strength_potion.effect(1))", "10"},
		{"pocion-escudo", "shield-potion", "imprimir(pocion_escudo.efecto(1))", "print(shield_potion.effect(1))", "60"},
		{"pocion-antidoto", "antidote-potion", "imprimir(pocion_antidoto.efecto(1))", "print(antidote_potion.effect(1))", "30"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-13: %d, quiero 100", len(casos))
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
