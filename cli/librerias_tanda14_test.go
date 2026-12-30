package main

// Tanda-14: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-14/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"sort"
	"strings"
	"testing"
)

func TestLibreriasTanda14Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1275 {
		t.Fatalf("catálogo: %d módulos, quiero 1275", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"hechizo-fuego", "fire-spell", "imprimir(hechizo_fuego.dano(1, 0))", "print(fire_spell.damage(1, 0))", "30"},
		{"hechizo-hielo", "ice-spell", "imprimir(hechizo_hielo.dano(1, 0))", "print(ice_spell.damage(1, 0))", "26"},
		{"hechizo-rayo", "lightning-spell", "imprimir(hechizo_rayo.dano(1, 0))", "print(lightning_spell.damage(1, 0))", "38"},
		{"hechizo-tierra", "earth-spell", "imprimir(hechizo_tierra.dano(1, 0))", "print(earth_spell.damage(1, 0))", "34"},
		{"hechizo-agua", "water-spell", "imprimir(hechizo_agua.dano(1, 0))", "print(water_spell.damage(1, 0))", "28"},
		{"hechizo-viento", "wind-spell", "imprimir(hechizo_viento.dano(1, 0))", "print(wind_spell.damage(1, 0))", "24"},
		{"hechizo-luz", "light-spell", "imprimir(hechizo_luz.dano(1, 0))", "print(light_spell.damage(1, 0))", "32"},
		{"hechizo-sombra", "shadow-spell", "imprimir(hechizo_sombra.dano(1, 0))", "print(shadow_spell.damage(1, 0))", "36"},
		{"rareza-comun", "common-rarity", "imprimir(rareza_comun.probabilidad())", "print(common_rarity.probability())", "0.55"},
		{"rareza-poco-comun", "uncommon-rarity", "imprimir(rareza_poco_comun.probabilidad())", "print(uncommon_rarity.probability())", "0.25"},
		{"rareza-rara", "rare-rarity", "imprimir(rareza_rara.probabilidad())", "print(rare_rarity.probability())", "0.12"},
		{"rareza-epica", "epic-rarity", "imprimir(rareza_epica.probabilidad())", "print(epic_rarity.probability())", "0.055"},
		{"rareza-legendaria", "legendary-rarity", "imprimir(rareza_legendaria.probabilidad())", "print(legendary_rarity.probability())", "0.02"},
		{"rareza-mitica", "mythic-rarity", "imprimir(rareza_mitica.probabilidad())", "print(mythic_rarity.probability())", "0.005"},
		{"botin-cofre", "chest-loot", "imprimir(botin_cofre.premios())", "print(chest_loot.prizes())", "[\"oro\", \"pocion\", \"gema\", \"artefacto\"]"},
		{"botin-jefe", "boss-loot", "imprimir(botin_jefe.premios())", "print(boss_loot.prizes())", "[\"oro\", \"arma-rara\", \"armadura-epica\", \"trofeo-legendario\"]"},
		{"botin-mazmorra", "dungeon-loot", "imprimir(botin_mazmorra.premios())", "print(dungeon_loot.prizes())", "[\"monedas\", \"llave\", \"reliquia\", \"tesoro\"]"},
		{"mision-caza", "hunt-quest", "imprimir(mision_caza.objetivo(1))", "print(hunt_quest.objective(1))", "5"},
		{"mision-recoleccion", "gathering-quest", "imprimir(mision_recoleccion.objetivo(1))", "print(gathering_quest.objective(1))", "8"},
		{"mision-escolta", "escort-quest", "imprimir(mision_escolta.objetivo(1))", "print(escort_quest.objective(1))", "3"},
		{"mision-entrega", "delivery-quest", "imprimir(mision_entrega.objetivo(1))", "print(delivery_quest.objective(1))", "2"},
		{"mision-exploracion", "exploration-quest", "imprimir(mision_exploracion.objetivo(1))", "print(exploration_quest.objective(1))", "4"},
		{"mision-defensa", "defense-quest", "imprimir(mision_defensa.objetivo(1))", "print(defense_quest.objective(1))", "3"},
		{"logro-combate", "combat-achievement", "imprimir(logro_combate.umbrales())", "print(combat_achievement.thresholds())", "[10, 50, 200, 1000]"},
		{"logro-exploracion", "exploration-achievement", "imprimir(logro_exploracion.umbrales())", "print(exploration_achievement.thresholds())", "[5, 25, 100, 300]"},
		{"logro-coleccion", "collection-achievement", "imprimir(logro_coleccion.umbrales())", "print(collection_achievement.thresholds())", "[10, 40, 120, 400]"},
		{"logro-velocidad", "speed-achievement", "imprimir(logro_velocidad.umbrales())", "print(speed_achievement.thresholds())", "[1, 5, 20, 60]"},
		{"logro-artesania", "crafting-achievement", "imprimir(logro_artesania.umbrales())", "print(crafting_achievement.thresholds())", "[5, 30, 150, 600]"},
		{"puntuacion-beisbol", "baseball-scoring", "imprimir(puntuacion_beisbol.ganador(10, 7))", "print(baseball_scoring.winner(10, 7))", "primero"},
		{"puntuacion-tenis", "tennis-scoring", "imprimir(puntuacion_tenis.ganador(10, 7))", "print(tennis_scoring.winner(10, 7))", "primero"},
		{"puntuacion-voleibol", "volleyball-scoring", "imprimir(puntuacion_voleibol.ganador(10, 7))", "print(volleyball_scoring.winner(10, 7))", "primero"},
		{"puntuacion-poker", "poker-scoring", "imprimir(puntuacion_poker.ganador(10, 7))", "print(poker_scoring.winner(10, 7))", "primero"},
		{"puntuacion-blackjack", "blackjack-scoring", "imprimir(puntuacion_blackjack.ganador(10, 7))", "print(blackjack_scoring.winner(10, 7))", "primero"},
		{"puntuacion-bolos", "bowling-scoring", "imprimir(puntuacion_bolos.ganador(10, 7))", "print(bowling_scoring.winner(10, 7))", "primero"},
		{"generador-nivel-bosque", "forest-level-generator", "imprimir(generador_nivel_bosque.celda(7, 0, 0))", "print(forest_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-desierto", "desert-level-generator", "imprimir(generador_nivel_desierto.celda(7, 0, 0))", "print(desert_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-nieve", "snow-level-generator", "imprimir(generador_nivel_nieve.celda(7, 0, 0))", "print(snow_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-volcan", "volcano-level-generator", "imprimir(generador_nivel_volcan.celda(7, 0, 0))", "print(volcano_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-playa", "beach-level-generator", "imprimir(generador_nivel_playa.celda(7, 0, 0))", "print(beach_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-cueva", "cave-level-generator", "imprimir(generador_nivel_cueva.celda(7, 0, 0))", "print(cave_level_generator.cell(7, 0, 0))", "."},
		{"generador-nivel-pantano", "swamp-level-generator", "imprimir(generador_nivel_pantano.celda(7, 0, 0))", "print(swamp_level_generator.cell(7, 0, 0))", "."},
		{"palabras-animales-domesticos", "domestic-animals-words", "imprimir(palabras_animales_domesticos.palabras())", "print(domestic_animals_words.words())", "[[\"perro\", \"dog\"], [\"gato\", \"cat\"], [\"caballo\", \"horse\"], [\"vaca\", \"cow\"], [\"cerdo\", \"pig\"], [\"oveja\", \"sheep\"], [\"cabra\", \"goat\"], [\"gallina\", \"hen\"], [\"pato\", \"duck\"], [\"conejo\", \"rabbit\"]]"},
		{"palabras-animales-salvajes", "wild-animals-words", "imprimir(palabras_animales_salvajes.palabras())", "print(wild_animals_words.words())", "[[\"leon\", \"lion\"], [\"tigre\", \"tiger\"], [\"elefante\", \"elephant\"], [\"jirafa\", \"giraffe\"], [\"cebra\", \"zebra\"], [\"mono\", \"monkey\"], [\"oso\", \"bear\"], [\"lobo\", \"wolf\"], [\"zorro\", \"fox\"], [\"hipopotamo\", \"hippopotamus\"]]"},
		{"palabras-aves", "birds-words", "imprimir(palabras_aves.palabras())", "print(birds_words.words())", "[[\"aguila\", \"eagle\"], [\"buho\", \"owl\"], [\"paloma\", \"dove\"], [\"cuervo\", \"crow\"], [\"pinguino\", \"penguin\"], [\"flamenco\", \"flamingo\"], [\"loro\", \"parrot\"], [\"gaviota\", \"seagull\"], [\"cisne\", \"swan\"], [\"colibri\", \"hummingbird\"]]"},
		{"palabras-peces", "fish-words", "imprimir(palabras_peces.palabras())", "print(fish_words.words())", "[[\"tiburon\", \"shark\"], [\"atun\", \"tuna\"], [\"salmon\", \"salmon\"], [\"trucha\", \"trout\"], [\"sardina\", \"sardine\"], [\"bacalao\", \"cod\"], [\"pez payaso\", \"clownfish\"], [\"anguila\", \"eel\"], [\"raya\", \"ray\"], [\"caballito de mar\", \"seahorse\"]]"},
		{"palabras-insectos", "insects-words", "imprimir(palabras_insectos.palabras())", "print(insects_words.words())", "[[\"abeja\", \"bee\"], [\"hormiga\", \"ant\"], [\"mariposa\", \"butterfly\"], [\"escarabajo\", \"beetle\"], [\"mosca\", \"fly\"], [\"mosquito\", \"mosquito\"], [\"arana\", \"spider\"], [\"libelula\", \"dragonfly\"], [\"grillo\", \"cricket\"], [\"saltamontes\", \"grasshopper\"]]"},
		{"palabras-frutas", "fruits-words", "imprimir(palabras_frutas.palabras())", "print(fruits_words.words())", "[[\"manzana\", \"apple\"], [\"pera\", \"pear\"], [\"platano\", \"banana\"], [\"naranja\", \"orange\"], [\"limon\", \"lemon\"], [\"fresa\", \"strawberry\"], [\"uva\", \"grape\"], [\"melon\", \"melon\"], [\"sandia\", \"watermelon\"], [\"mango\", \"mango\"]]"},
		{"palabras-vegetales", "vegetables-words", "imprimir(palabras_vegetales.palabras())", "print(vegetables_words.words())", "[[\"zanahoria\", \"carrot\"], [\"papa\", \"potato\"], [\"cebolla\", \"onion\"], [\"tomate\", \"tomato\"], [\"lechuga\", \"lettuce\"], [\"pepino\", \"cucumber\"], [\"brocoli\", \"broccoli\"], [\"espinaca\", \"spinach\"], [\"calabaza\", \"pumpkin\"], [\"maiz\", \"corn\"]]"},
		{"palabras-comidas", "foods-words", "imprimir(palabras_comidas.palabras())", "print(foods_words.words())", "[[\"pan\", \"bread\"], [\"arroz\", \"rice\"], [\"pasta\", \"pasta\"], [\"pizza\", \"pizza\"], [\"sopa\", \"soup\"], [\"ensalada\", \"salad\"], [\"queso\", \"cheese\"], [\"huevo\", \"egg\"], [\"pollo\", \"chicken\"], [\"pescado\", \"fish\"]]"},
		{"palabras-bebidas", "drinks-words", "imprimir(palabras_bebidas.palabras())", "print(drinks_words.words())", "[[\"agua\", \"water\"], [\"leche\", \"milk\"], [\"cafe\", \"coffee\"], [\"te\", \"tea\"], [\"jugo\", \"juice\"], [\"limonada\", \"lemonade\"], [\"refresco\", \"soda\"], [\"chocolate caliente\", \"hot chocolate\"], [\"batido\", \"smoothie\"], [\"vino\", \"wine\"]]"},
		{"palabras-cuerpo", "body-words", "imprimir(palabras_cuerpo.palabras())", "print(body_words.words())", "[[\"cabeza\", \"head\"], [\"ojo\", \"eye\"], [\"nariz\", \"nose\"], [\"boca\", \"mouth\"], [\"oreja\", \"ear\"], [\"brazo\", \"arm\"], [\"mano\", \"hand\"], [\"pierna\", \"leg\"], [\"pie\", \"foot\"], [\"corazón\", \"heart\"]]"},
		{"palabras-ropa", "clothing-words", "imprimir(palabras_ropa.palabras())", "print(clothing_words.words())", "[[\"camisa\", \"shirt\"], [\"pantalón\", \"pants\"], [\"vestido\", \"dress\"], [\"falda\", \"skirt\"], [\"zapatos\", \"shoes\"], [\"sombrero\", \"hat\"], [\"chaqueta\", \"jacket\"], [\"calcetines\", \"socks\"], [\"guantes\", \"gloves\"], [\"bufanda\", \"scarf\"]]"},
		{"palabras-habitaciones-casa", "house-rooms-words", "imprimir(palabras_habitaciones_casa.palabras())", "print(house_rooms_words.words())", "[[\"cocina\", \"kitchen\"], [\"baño\", \"bathroom\"], [\"dormitorio\", \"bedroom\"], [\"sala\", \"living room\"], [\"comedor\", \"dining room\"], [\"garaje\", \"garage\"], [\"patio\", \"yard\"], [\"sótano\", \"basement\"], [\"ático\", \"attic\"], [\"pasillo\", \"hallway\"]]"},
		{"palabras-utiles-escuela", "school-supplies-words", "imprimir(palabras_utiles_escuela.palabras())", "print(school_supplies_words.words())", "[[\"lápiz\", \"pencil\"], [\"cuaderno\", \"notebook\"], [\"libro\", \"book\"], [\"mochila\", \"backpack\"], [\"regla\", \"ruler\"], [\"tijeras\", \"scissors\"], [\"pegamento\", \"glue\"], [\"borrador\", \"eraser\"], [\"marcador\", \"marker\"], [\"carpeta\", \"folder\"]]"},
		{"palabras-transporte", "transportation-words", "imprimir(palabras_transporte.palabras())", "print(transportation_words.words())", "[[\"carro\", \"car\"], [\"autobús\", \"bus\"], [\"tren\", \"train\"], [\"avión\", \"airplane\"], [\"barco\", \"boat\"], [\"bicicleta\", \"bicycle\"], [\"motocicleta\", \"motorcycle\"], [\"camión\", \"truck\"], [\"helicóptero\", \"helicopter\"], [\"metro\", \"subway\"]]"},
		{"palabras-profesiones", "professions-words", "imprimir(palabras_profesiones.palabras())", "print(professions_words.words())", "[[\"maestro\", \"teacher\"], [\"médico\", \"doctor\"], [\"enfermera\", \"nurse\"], [\"bombero\", \"firefighter\"], [\"policía\", \"police officer\"], [\"cocinero\", \"cook\"], [\"ingeniero\", \"engineer\"], [\"abogado\", \"lawyer\"], [\"agricultor\", \"farmer\"], [\"artista\", \"artist\"]]"},
		{"palabras-clima", "weather-words", "imprimir(palabras_clima.palabras())", "print(weather_words.words())", "[[\"lluvia\", \"rain\"], [\"nieve\", \"snow\"], [\"viento\", \"wind\"], [\"sol\", \"sun\"], [\"nube\", \"cloud\"], [\"tormenta\", \"storm\"], [\"trueno\", \"thunder\"], [\"relámpago\", \"lightning\"], [\"niebla\", \"fog\"], [\"arcoíris\", \"rainbow\"]]"},
		{"palabras-naturaleza", "nature-words", "imprimir(palabras_naturaleza.palabras())", "print(nature_words.words())", "[[\"árbol\", \"tree\"], [\"flor\", \"flower\"], [\"río\", \"river\"], [\"montaña\", \"mountain\"], [\"bosque\", \"forest\"], [\"lago\", \"lake\"], [\"piedra\", \"stone\"], [\"hoja\", \"leaf\"], [\"tierra\", \"earth\"], [\"cielo\", \"sky\"]]"},
		{"palabras-deportes", "sports-words", "imprimir(palabras_deportes.palabras())", "print(sports_words.words())", "[[\"fútbol\", \"soccer\"], [\"baloncesto\", \"basketball\"], [\"béisbol\", \"baseball\"], [\"tenis\", \"tennis\"], [\"natación\", \"swimming\"], [\"boxeo\", \"boxing\"], [\"atletismo\", \"athletics\"], [\"ciclismo\", \"cycling\"], [\"voleibol\", \"volleyball\"], [\"surf\", \"surfing\"]]"},
		{"palabras-instrumentos", "instruments-words", "imprimir(palabras_instrumentos.palabras())", "print(instruments_words.words())", "[[\"guitarra\", \"guitar\"], [\"violín\", \"violin\"], [\"trompeta\", \"trumpet\"], [\"tambor\", \"drum\"], [\"flauta\", \"flute\"], [\"saxofón\", \"saxophone\"], [\"arpa\", \"harp\"], [\"clarinete\", \"clarinet\"], [\"batería\", \"drums\"], [\"acordeón\", \"accordion\"]]"},
		{"palabras-tecnologia-basica", "basic-technology-words", "imprimir(palabras_tecnologia_basica.palabras())", "print(basic_technology_words.words())", "[[\"computadora\", \"computer\"], [\"teléfono\", \"phone\"], [\"pantalla\", \"screen\"], [\"teclado\", \"keyboard\"], [\"ratón\", \"mouse\"], [\"impresora\", \"printer\"], [\"cámara\", \"camera\"], [\"batería\", \"battery\"], [\"cargador\", \"charger\"], [\"red\", \"network\"]]"},
		{"palabras-emociones", "emotions-words", "imprimir(palabras_emociones.palabras())", "print(emotions_words.words())", "[[\"alegría\", \"joy\"], [\"tristeza\", \"sadness\"], [\"miedo\", \"fear\"], [\"enojo\", \"anger\"], [\"amor\", \"love\"], [\"sorpresa\", \"surprise\"], [\"vergüenza\", \"shame\"], [\"orgullo\", \"pride\"], [\"calma\", \"calm\"], [\"esperanza\", \"hope\"]]"},
		{"palabras-familia", "family-words", "imprimir(palabras_familia.palabras())", "print(family_words.words())", "[[\"madre\", \"mother\"], [\"padre\", \"father\"], [\"hermano\", \"brother\"], [\"hermana\", \"sister\"], [\"abuelo\", \"grandfather\"], [\"abuela\", \"grandmother\"], [\"hijo\", \"son\"], [\"hija\", \"daughter\"], [\"tío\", \"uncle\"], [\"tía\", \"aunt\"]]"},
		{"palabras-dias-y-meses", "days-and-months-words", "imprimir(palabras_dias_y_meses.palabras())", "print(days_and_months_words.words())", "[[\"lunes\", \"Monday\"], [\"martes\", \"Tuesday\"], [\"miércoles\", \"Wednesday\"], [\"jueves\", \"Thursday\"], [\"viernes\", \"Friday\"], [\"sábado\", \"Saturday\"], [\"domingo\", \"Sunday\"], [\"enero\", \"January\"], [\"febrero\", \"February\"], [\"marzo\", \"March\"]]"},
		{"palabras-herramientas", "tools-words", "imprimir(palabras_herramientas.palabras())", "print(tools_words.words())", "[[\"martillo\", \"hammer\"], [\"destornillador\", \"screwdriver\"], [\"llave inglesa\", \"wrench\"], [\"sierra\", \"saw\"], [\"taladro\", \"drill\"], [\"alicates\", \"pliers\"], [\"clavo\", \"nail\"], [\"tornillo\", \"screw\"], [\"cinta métrica\", \"tape measure\"], [\"nivel\", \"level\"]]"},
		{"palabras-mar-y-playa", "sea-and-beach-words", "imprimir(palabras_mar_y_playa.palabras())", "print(sea_and_beach_words.words())", "[[\"mar\", \"sea\"], [\"playa\", \"beach\"], [\"arena\", \"sand\"], [\"ola\", \"wave\"], [\"concha\", \"shell\"], [\"cangrejo\", \"crab\"], [\"pez\", \"fish\"], [\"faro\", \"lighthouse\"], [\"isla\", \"island\"], [\"alga\", \"seaweed\"]]"},
		{"palabras-granja", "farm-words", "imprimir(palabras_granja.palabras())", "print(farm_words.words())", "[[\"vaca\", \"cow\"], [\"cerdo\", \"pig\"], [\"gallina\", \"hen\"], [\"caballo\", \"horse\"], [\"oveja\", \"sheep\"], [\"cabra\", \"goat\"], [\"pato\", \"duck\"], [\"granero\", \"barn\"], [\"cosecha\", \"harvest\"], [\"huevo\", \"egg\"]]"},
		{"palabras-espacio", "space-words", "imprimir(palabras_espacio.palabras())", "print(space_words.words())", "[[\"planeta\", \"planet\"], [\"estrella\", \"star\"], [\"luna\", \"moon\"], [\"cohete\", \"rocket\"], [\"astronauta\", \"astronaut\"], [\"galaxia\", \"galaxy\"], [\"cometa\", \"comet\"], [\"órbita\", \"orbit\"], [\"telescopio\", \"telescope\"], [\"Marte\", \"Mars\"]]"},
		{"palabras-colores-basicos", "basic-colors-words", "imprimir(palabras_colores_basicos.palabras())", "print(basic_colors_words.words())", "[[\"rojo\", \"red\"], [\"azul\", \"blue\"], [\"verde\", \"green\"], [\"amarillo\", \"yellow\"], [\"negro\", \"black\"], [\"blanco\", \"white\"], [\"rosado\", \"pink\"], [\"morado\", \"purple\"], [\"anaranjado\", \"orange\"], [\"gris\", \"gray\"]]"},
		{"verbos-irregulares-ingles", "irregular-english-verbs", "imprimir(verbos_irregulares_ingles.verbos())", "print(irregular_english_verbs.verbs())", "[[\"go\", \"went\", \"ir\"], [\"see\", \"saw\", \"ver\"], [\"eat\", \"ate\", \"comer\"], [\"drink\", \"drank\", \"beber\"], [\"write\", \"wrote\", \"escribir\"], [\"read\", \"read\", \"leer\"], [\"speak\", \"spoke\", \"hablar\"], [\"buy\", \"bought\", \"comprar\"], [\"think\", \"thought\", \"pensar\"], [\"run\", \"ran\", \"correr\"]]"},
		{"antonimos", "antonyms", "imprimir(antonimos.pares())", "print(antonyms.pairs())", "[[\"grande\", \"pequeño\"], [\"alto\", \"bajo\"], [\"rápido\", \"lento\"], [\"caliente\", \"frío\"], [\"día\", \"noche\"], [\"arriba\", \"abajo\"], [\"abierto\", \"cerrado\"], [\"feliz\", \"triste\"], [\"nuevo\", \"viejo\"], [\"cerca\", \"lejos\"]]"},
		{"tabla-del-2", "times-table-2", "imprimir(tabla_del_2.filas())", "print(times_table_2.rows())", "[[2, 1, 2], [2, 2, 4], [2, 3, 6], [2, 4, 8], [2, 5, 10], [2, 6, 12], [2, 7, 14], [2, 8, 16], [2, 9, 18], [2, 10, 20]]"},
		{"tabla-del-3", "times-table-3", "imprimir(tabla_del_3.filas())", "print(times_table_3.rows())", "[[3, 1, 3], [3, 2, 6], [3, 3, 9], [3, 4, 12], [3, 5, 15], [3, 6, 18], [3, 7, 21], [3, 8, 24], [3, 9, 27], [3, 10, 30]]"},
		{"tabla-del-4", "times-table-4", "imprimir(tabla_del_4.filas())", "print(times_table_4.rows())", "[[4, 1, 4], [4, 2, 8], [4, 3, 12], [4, 4, 16], [4, 5, 20], [4, 6, 24], [4, 7, 28], [4, 8, 32], [4, 9, 36], [4, 10, 40]]"},
		{"tabla-del-5", "times-table-5", "imprimir(tabla_del_5.filas())", "print(times_table_5.rows())", "[[5, 1, 5], [5, 2, 10], [5, 3, 15], [5, 4, 20], [5, 5, 25], [5, 6, 30], [5, 7, 35], [5, 8, 40], [5, 9, 45], [5, 10, 50]]"},
		{"tabla-del-6", "times-table-6", "imprimir(tabla_del_6.filas())", "print(times_table_6.rows())", "[\"6 x 1 = 6\", \"6 x 2 = 12\", \"6 x 3 = 18\", \"6 x 4 = 24\", \"6 x 5 = 30\", \"6 x 6 = 36\", \"6 x 7 = 42\", \"6 x 8 = 48\", \"6 x 9 = 54\", \"6 x 10 = 60\", \"6 x 11 = 66\", \"6 x 12 = 72\"]"},
		{"tabla-del-7", "times-table-7", "imprimir(tabla_del_7.filas())", "print(times_table_7.rows())", "[\"7 x 1 = 7\", \"7 x 2 = 14\", \"7 x 3 = 21\", \"7 x 4 = 28\", \"7 x 5 = 35\", \"7 x 6 = 42\", \"7 x 7 = 49\", \"7 x 8 = 56\", \"7 x 9 = 63\", \"7 x 10 = 70\", \"7 x 11 = 77\", \"7 x 12 = 84\"]"},
		{"tabla-del-8", "times-table-8", "imprimir(tabla_del_8.filas())", "print(times_table_8.rows())", "[\"8 x 1 = 8\", \"8 x 2 = 16\", \"8 x 3 = 24\", \"8 x 4 = 32\", \"8 x 5 = 40\", \"8 x 6 = 48\", \"8 x 7 = 56\", \"8 x 8 = 64\", \"8 x 9 = 72\", \"8 x 10 = 80\", \"8 x 11 = 88\", \"8 x 12 = 96\"]"},
		{"tabla-del-9", "times-table-9", "imprimir(tabla_del_9.filas())", "print(times_table_9.rows())", "[\"9 x 1 = 9\", \"9 x 2 = 18\", \"9 x 3 = 27\", \"9 x 4 = 36\", \"9 x 5 = 45\", \"9 x 6 = 54\", \"9 x 7 = 63\", \"9 x 8 = 72\", \"9 x 9 = 81\", \"9 x 10 = 90\", \"9 x 11 = 99\", \"9 x 12 = 108\"]"},
		{"tabla-del-10", "times-table-10", "imprimir(tabla_del_10.filas())", "print(times_table_10.rows())", "[\"10 x 1 = 10\", \"10 x 2 = 20\", \"10 x 3 = 30\", \"10 x 4 = 40\", \"10 x 5 = 50\", \"10 x 6 = 60\", \"10 x 7 = 70\", \"10 x 8 = 80\", \"10 x 9 = 90\", \"10 x 10 = 100\", \"10 x 11 = 110\", \"10 x 12 = 120\"]"},
		{"planeta-mercurio", "planet-mercury", "imprimir(planeta_mercurio.datos())", "print(planet_mercury.data())", "{\"nombre\": \"Mercurio\", \"distancia_km\": 57900000, \"distancia_ua\": 0.387, \"radio_km\": 2439.7, \"lunas\": 0, \"periodo_dias\": 88, \"rotacion_dias\": 58.6, \"gravedad\": 3.7}"},
		{"planeta-venus", "planet-venus", "imprimir(planeta_venus.datos())", "print(planet_venus.data())", "{\"nombre\": \"Venus\", \"distancia_km\": 108200000, \"distancia_ua\": 0.723, \"radio_km\": 6051.8, \"lunas\": 0, \"periodo_dias\": 224.7, \"rotacion_dias\": -243, \"gravedad\": 8.87}"},
		{"planeta-tierra", "planet-earth", "imprimir(planeta_tierra.datos())", "print(planet_earth.data())", "{\"nombre\": \"Tierra\", \"distancia_km\": 149600000, \"distancia_ua\": 1, \"radio_km\": 6371, \"lunas\": 1, \"periodo_dias\": 365.25, \"rotacion_dias\": 1, \"gravedad\": 9.81}"},
		{"planeta-marte", "planet-mars", "imprimir(planeta_marte.datos())", "print(planet_mars.data())", "{\"nombre\": \"Marte\", \"distancia_km\": 227900000, \"distancia_ua\": 1.524, \"radio_km\": 3389.5, \"lunas\": 2, \"periodo_dias\": 687, \"rotacion_dias\": 1.03, \"gravedad\": 3.71}"},
		{"planeta-jupiter", "planet-jupiter", "imprimir(planeta_jupiter.datos())", "print(planet_jupiter.data())", "{\"nombre\": \"Júpiter\", \"distancia_km\": 778500000, \"distancia_ua\": 5.203, \"radio_km\": 69911, \"lunas\": 95, \"periodo_dias\": 4333, \"rotacion_dias\": 0.41, \"gravedad\": 24.79}"},
		{"planeta-saturno", "planet-saturn", "imprimir(planeta_saturno.datos())", "print(planet_saturn.data())", "{\"nombre\": \"Saturno\", \"distancia_km\": 1434000000, \"distancia_ua\": 9.537, \"radio_km\": 58232, \"lunas\": 274, \"periodo_dias\": 10759, \"rotacion_dias\": 0.44, \"gravedad\": 10.44}"},
		{"planeta-urano", "planet-uranus", "imprimir(planeta_urano.datos())", "print(planet_uranus.data())", "{\"nombre\": \"Urano\", \"distancia_km\": 2871000000, \"distancia_ua\": 19.19, \"radio_km\": 25362, \"lunas\": 29, \"periodo_dias\": 30687, \"rotacion_dias\": -0.72, \"gravedad\": 8.87}"},
		{"planeta-neptuno", "planet-neptune", "imprimir(planeta_neptuno.datos())", "print(planet_neptune.data())", "{\"nombre\": \"Neptuno\", \"distancia_km\": 4495000000, \"distancia_ua\": 30.07, \"radio_km\": 24622, \"lunas\": 16, \"periodo_dias\": 60190, \"rotacion_dias\": 0.67, \"gravedad\": 11.15}"},
		{"capitales-caribe", "caribbean-capitals", "imprimir(capitales_caribe.paises())", "print(caribbean_capitals.countries())", "[\"Cuba\", \"República Dominicana\", \"Puerto Rico\", \"Jamaica\", \"Haití\", \"Bahamas\", \"Trinidad y Tobago\", \"Barbados\", \"Santa Lucía\", \"Granada\"]"},
		{"capitales-norte-y-centroamerica", "north-and-central-america-capitals", "imprimir(capitales_norte_y_centroamerica.paises())", "print(north_and_central_america_capitals.countries())", "[\"México\", \"Estados Unidos\", \"Canadá\", \"Guatemala\", \"Belice\", \"Honduras\", \"El Salvador\", \"Nicaragua\", \"Costa Rica\", \"Panamá\"]"},
		{"capitales-america-del-sur", "south-america-capitals", "imprimir(capitales_america_del_sur.paises())", "print(south_america_capitals.countries())", "[\"Colombia\", \"Venezuela\", \"Ecuador\", \"Perú\", \"Brasil\", \"Bolivia\", \"Paraguay\", \"Uruguay\", \"Argentina\", \"Chile\"]"},
		{"capitales-europa", "europe-capitals", "imprimir(capitales_europa.paises())", "print(europe_capitals.countries())", "[\"España\", \"Francia\", \"Italia\", \"Alemania\", \"Reino Unido\", \"Portugal\", \"Países Bajos\", \"Bélgica\", \"Suiza\", \"Austria\"]"},
		{"capitales-asia", "asia-capitals", "imprimir(capitales_asia.paises())", "print(asia_capitals.countries())", "[\"China\", \"Japón\", \"India\", \"Corea del Sur\", \"Tailandia\", \"Vietnam\", \"Indonesia\", \"Filipinas\", \"Turquía\", \"Arabia Saudita\"]"},
		{"capitales-africa", "africa-capitals", "imprimir(capitales_africa.paises())", "print(africa_capitals.countries())", "[\"Egipto\", \"Nigeria\", \"Sudáfrica\", \"Kenia\", \"Etiopía\", \"Ghana\", \"Marruecos\", \"Argelia\", \"Angola\", \"Tanzania\"]"},
		{"municipios-metro-pr", "metro-pr-municipalities", "imprimir(municipios_metro_pr.lista())", "print(metro_pr_municipalities.list())", "[\"San Juan\", \"Bayamón\", \"Carolina\", \"Guaynabo\", \"Cataño\", \"Trujillo Alto\", \"Toa Baja\", \"Toa Alta\", \"Dorado\", \"Loíza\"]"},
		{"municipios-norte-pr", "north-pr-municipalities", "imprimir(municipios_norte_pr.lista())", "print(north_pr_municipalities.list())", "[\"Arecibo\", \"Manatí\", \"Vega Baja\", \"Vega Alta\", \"Barceloneta\", \"Florida\", \"Hatillo\", \"Camuy\", \"Quebradillas\", \"Isabela\"]"},
		{"municipios-oeste-pr", "west-pr-municipalities", "imprimir(municipios_oeste_pr.lista())", "print(west_pr_municipalities.list())", "[\"Mayagüez\", \"Aguadilla\", \"Aguada\", \"Rincón\", \"Añasco\", \"Moca\", \"San Sebastián\", \"Hormigueros\", \"Cabo Rojo\", \"Lajas\"]"},
		{"municipios-sur-pr", "south-pr-municipalities", "imprimir(municipios_sur_pr.lista())", "print(south_pr_municipalities.list())", "[\"Ponce\", \"Guayama\", \"Salinas\", \"Santa Isabel\", \"Juana Díaz\", \"Peñuelas\", \"Guayanilla\", \"Yauco\", \"Guánica\", \"Arroyo\"]"},
		{"municipios-este-pr", "east-pr-municipalities", "imprimir(municipios_este_pr.lista())", "print(east_pr_municipalities.list())", "[\"Caguas\", \"Humacao\", \"Fajardo\", \"Río Grande\", \"Luquillo\", \"Ceiba\", \"Naguabo\", \"Yabucoa\", \"Las Piedras\", \"Juncos\"]"},
		{"municipios-centro-pr", "central-pr-municipalities", "imprimir(municipios_centro_pr.lista())", "print(central_pr_municipalities.list())", "[\"Utuado\", \"Adjuntas\", \"Jayuya\", \"Ciales\", \"Morovis\", \"Corozal\", \"Naranjito\", \"Barranquitas\", \"Orocovis\", \"Villalba\"]"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-14: %d, quiero 100", len(casos))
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
