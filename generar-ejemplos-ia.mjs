/* Genera el corpus público de ejemplos Brakvo pa' adopción por IA y humanos:
   ejemplos verificados ejecutándolos en el motor real, índice máquina y
   dataset JSONL (instrucción -> código .brakvo + salida verificada).
   Sin spam: se publica en el sitio oficial y se enlaza desde llms.txt,
   llms-full.txt, brakvo.json, README y sitemap. Las IA lo descubren por
   robots.txt/sitemap/llms, igual que adoptaron otros lenguajes: ejemplos
   públicos, correctos y repetibles.
   Uso: node generar-ejemplos-ia.mjs
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   © 2026 Israel Requena Arzuaga. Todos los derechos reservados. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const raiz = dirname(fileURLToPath(import.meta.url));
const ctx = { console }; ctx.globalThis = ctx;
vm.runInNewContext(readFileSync(join(raiz, 'docs/brakvo-engine.js'), 'utf8'), ctx);
const run = ctx.BrakvoPlayground.runBrakvo;

const SITIO = 'https://brakvo.pages.dev';
const ATRIBUCION = 'Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico. © 2026 Israel Requena Arzuaga. Todos los derechos reservados.';

// Cada ejemplo: prompt natural (como lo pediría una persona a una IA) y el
// código Brakvo correcto. La salida NO se escribe a mano: se captura
// ejecutando el código en el motor; si un ejemplo falla, el generador para.
const EJEMPLOS = [
  { id: 'hola', cat: 'nucleo', es: 'Hola mundo en español', en: 'Hello world in Spanish',
    prompt_es: 'Escribe un hola mundo en Brakvo en español.', prompt_en: 'Write a hello world in Brakvo in Spanish.',
    codigo: `// brakvo:es
publico funcion main() {
    imprimir("Hola, Puerto Rico. Esto es Brakvo.")
}` },
  { id: 'hello-english', cat: 'nucleo', es: 'Hola mundo en inglés', en: 'Hello world in English',
    prompt_es: 'Escribe un hola mundo en Brakvo en inglés.', prompt_en: 'Write a hello world in Brakvo in English.',
    codigo: `pub fn main() {
    print("Hello, Puerto Rico. This is Brakvo.")
}` },
  { id: 'variables-condicional', cat: 'nucleo', es: 'Variables y condicional', en: 'Variables and conditionals',
    prompt_es: 'En Brakvo, clasifica una nota de 85 en A, B o C.', prompt_en: 'In Brakvo, grade a score of 85 as A, B or C.',
    codigo: `// brakvo:es
sea nota = 85
si nota >= 90 { imprimir("A") }
sino si nota >= 80 { imprimir("B") }
sino { imprimir("C") }` },
  { id: 'funcion-saludar', cat: 'nucleo', es: 'Función con valor por defecto', en: 'Function with default value',
    prompt_es: 'Crea en Brakvo una función saludar con nombre por defecto "pana".', prompt_en: 'Create a Brakvo greet function with default name "pana".',
    codigo: `// brakvo:es
funcion saludar(nombre = "pana") { retorna "Hola \${nombre}" }
imprimir(saludar())
imprimir(saludar("Israel"))` },
  { id: 'fibonacci', cat: 'nucleo', es: 'Fibonacci recursivo', en: 'Recursive Fibonacci',
    prompt_es: 'Calcula fib(20) en Brakvo.', prompt_en: 'Compute fib(20) in Brakvo.',
    codigo: `// brakvo:es
funcion fib(n) {
    si n < 2 { retorna n }
    retorna fib(n - 1) + fib(n - 2)
}
imprimir(fib(20))` },
  { id: 'bucle-formula', cat: 'nucleo', es: 'Bucle que se calcula como fórmula', en: 'Loop computed as a formula',
    prompt_es: 'Suma de 1 a 100,000 en Brakvo.', prompt_en: 'Sum 1 to 100,000 in Brakvo.',
    codigo: `// brakvo:es
// Brakvo reconoce la fórmula y no da las vueltas: calcula directo.
sea s = 0
para i en 1..=100000 { s += i }
imprimir(s)` },
  { id: 'listas', cat: 'datos', es: 'Listas: ordenar, sumar, filtrar', en: 'Lists: sort, sum, filter',
    prompt_es: 'En Brakvo ordena [5,2,8,1], suma la lista y filtra los mayores que 2.', prompt_en: 'In Brakvo sort [5,2,8,1], sum it and filter values over 2.',
    codigo: `// brakvo:es
usar "listas"
sea xs = [5, 2, 8, 1]
imprimir(listas.ordenar(xs), listas.sumar(xs), listas.filtrar(xs, funcion(x) { retorna x > 2 }))` },
  { id: 'mapas', cat: 'datos', es: 'Mapas clave-valor', en: 'Key-value maps',
    prompt_es: 'En Brakvo crea un mapa y muestra claves, valores y si tiene una clave.', prompt_en: 'In Brakvo create a map and show keys, values and whether it has a key.',
    codigo: `// brakvo:es
usar "mapas"
sea m = {"a": 1, "b": 2}
imprimir(mapas.claves(m), mapas.valores(m), mapas.tiene(m, "a"))` },
  { id: 'texto', cat: 'datos', es: 'Texto: título, invertir, acentos', en: 'Text: title, reverse, accents',
    prompt_es: 'En Brakvo pon en título "hola puerto rico", invierte "brakvo" y quita acentos de "camión".', prompt_en: 'In Brakvo title-case "hola puerto rico", reverse "brakvo" and strip accents from "camión".',
    codigo: `// brakvo:es
usar "texto"
imprimir(texto.titulo("hola puerto rico"), texto.invertir("brakvo"), texto.quitar_acentos("camión"))` },
  { id: 'json', cat: 'datos', es: 'JSON ida y vuelta', en: 'JSON round trip',
    prompt_es: 'En Brakvo lee un JSON con nombre y nivel y vuélvelo a JSON.', prompt_en: 'In Brakvo parse JSON with name and level and serialize it back.',
    codigo: `// brakvo:es
usar "json"
sea d = json.desde_json("{\\"nombre\\":\\"Kalamia\\",\\"nivel\\":9}")
imprimir(d.nombre, d.nivel, json.a_json(d))` },
  { id: 'matematicas', cat: 'nucleo', es: 'Matemáticas', en: 'Mathematics',
    prompt_es: 'En Brakvo calcula la hipotenusa de 3 y 4, factorial de 5 y mcd de 48 y 36.', prompt_en: 'In Brakvo compute hypotenuse of 3 and 4, factorial of 5 and gcd of 48 and 36.',
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.hipotenusa(3, 4), matematicas.factorial(5), matematicas.mcd(48, 36))` },
  { id: 'dinero-tienda', cat: 'negocios', es: 'Dinero: formato, impuesto, descuento', en: 'Money: format, tax, discount',
    prompt_es: 'En Brakvo formatea 1234.50, suma 11.5% de impuesto a 100 y aplica 10% de descuento a 50.', prompt_en: 'In Brakvo format 1234.50, add 11.5% tax to 100 and apply 10% discount to 50.',
    codigo: `// brakvo:es
usar "dinero"
imprimir(dinero.formatear(1234.5), dinero.con_impuesto(100, 11.5), dinero.precio_con_descuento(50, 10))` },
  { id: 'total-carrito', cat: 'negocios', es: 'Total de un carrito', en: 'Cart total',
    prompt_es: 'Suma los precios 8.50, 3.25 y 6.75 en Brakvo.', prompt_en: 'Sum prices 8.50, 3.25 and 6.75 in Brakvo.',
    codigo: `// brakvo:es
sea total = 0
para precio en [8.50, 3.25, 6.75] { total += precio }
imprimir(total)` },
  { id: 'estadistica', cat: 'datos', es: 'Estadística básica', en: 'Basic statistics',
    prompt_es: 'En Brakvo calcula promedio, mediana y máximo de [10,20,30,40].', prompt_en: 'In Brakvo compute mean, median and max of [10,20,30,40].',
    codigo: `// brakvo:es
usar "estadistica"
sea v = [10, 20, 30, 40]
imprimir(estadistica.promedio(v), estadistica.mediana(v), estadistica.maximo(v))` },
  { id: 'validacion', cat: 'web', es: 'Validación de correo, teléfono y clave', en: 'Email, phone and password validation',
    prompt_es: 'Valida en Brakvo un correo, un teléfono de Puerto Rico y una contraseña fuerte.', prompt_en: 'Validate in Brakvo an email, a Puerto Rico phone and a strong password.',
    codigo: `// brakvo:es
usar "validacion"
imprimir(validacion.es_correo("a@b.com"), validacion.es_telefono("787-914-8153"), validacion.contrasena_fuerte("Brakvo2026!"))` },
  { id: 'fechas', cat: 'datos', es: 'Fechas en español', en: 'Dates in Spanish',
    prompt_es: 'En Brakvo di el mes y día de 2026-12-27, días de diciembre 2026, si 2028 es bisiesto y la edad de quien nació 1984-01-20 en esa fecha.', prompt_en: 'In Brakvo give month and weekday of 2026-12-27, days in December 2026, whether 2028 is leap, and age of someone born 1984-01-20 on that date.',
    codigo: `// brakvo:es
usar "fechas"
imprimir(fechas.nombre_mes("2026-12-27"), fechas.nombre_dia("2026-12-27"), fechas.dias_en_mes(2026, 12), fechas.es_bisiesto(2028), fechas.edad("1984-01-20", "2026-12-27"))` },
  { id: 'aleatorio-semilla', cat: 'juegos', es: 'Aleatorio reproducible con semilla', en: 'Seeded reproducible randomness',
    prompt_es: 'En Brakvo tira un dado, un número entre 1 y 100 y elige un color, todo reproducible con semilla 42.', prompt_en: 'In Brakvo roll a die, a number 1-100 and pick a color, reproducible with seed 42.',
    codigo: `// brakvo:es
usar "aleatorio"
aleatorio.sembrar(42)
imprimir(aleatorio.dado(), aleatorio.entre(1, 100), aleatorio.elegir(["rojo", "verde", "azul"]))` },
  { id: 'colores', cat: 'graficas', es: 'Colores por números', en: 'Colors from numbers',
    prompt_es: 'En Brakvo convierte RGB 184,56,46 a hex, HSL 10,70,45 a hex y di si el blanco es claro.', prompt_en: 'In Brakvo convert RGB 184,56,46 to hex, HSL 10,70,45 to hex and say if white is light.',
    codigo: `// brakvo:es
usar "colores"
imprimir(colores.rgb(184, 56, 46), colores.hsl_a_hex(10, 70, 45), colores.es_claro("#ffffff"))` },
  { id: 'personaje-mundo', cat: 'creacion', es: 'Personaje y mundo de una semilla', en: 'Character and world from one seed',
    prompt_es: 'Crea en Brakvo un personaje y un mundo completos con la semilla 7, sin assets.', prompt_en: 'Create in Brakvo a full character and world with seed 7, no assets.',
    codigo: `// brakvo:es
usar "creacion"
sea heroe = creacion.personaje(7), mundo = creacion.mundo(7)
imprimir(heroe.nombre + " (" + heroe.clase + ") entra a " + mundo.nombre + ": " + mundo.bioma)` },
  { id: 'character-english', cat: 'creacion', es: 'Personaje en inglés', en: 'Character in English',
    prompt_es: 'Crea en Brakvo en inglés el personaje de la semilla 7.', prompt_en: 'Create in English Brakvo the character for seed 7.',
    codigo: `// brakvo:en
use "creation"
let hero = creation.character(7)
print(hero.name, hero.class, hero.level, hero.health)` },
  { id: 'enemigo-historia', cat: 'creacion', es: 'Enemigo e historia de una semilla', en: 'Enemy and story from one seed',
    prompt_es: 'En Brakvo crea el enemigo y el título de la historia de la semilla 7.', prompt_en: 'In Brakvo create the enemy and story title for seed 7.',
    codigo: `// brakvo:es
usar "creacion"
sea e = creacion.enemigo(7), h = creacion.historia(7)
imprimir(e.nombre, e.tipo, e.vida)
imprimir(h.titulo)` },
  { id: 'persona-humana', cat: 'creacion', es: 'Persona humana descrita en palabras', en: 'Human person described in words',
    prompt_es: 'Describe en Brakvo una persona: hombre trigueño, 42 años, ojos marrones, barba corta.', prompt_en: 'Describe in Brakvo a person: tan man, 42 years old, brown eyes, short beard.',
    codigo: `// brakvo:es
usar "creacion"
sea p = creacion.persona_humana("hombre trigueño, 42 años, ojos marrones, barba corta")
imprimir(p.piel, p.ojos, p.cabello)` },
  { id: 'pagina-viva', cat: 'web', es: 'Página viva completa de una receta', en: 'Full living page from one recipe',
    prompt_es: 'Crea en Brakvo una página viva llamada Mi Tienda con estilo oro, sin assets.', prompt_en: 'Create in Brakvo a living page named Mi Tienda with gold style, no assets.',
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.pagina_viva("Mi Tienda", "oro"))` },
  { id: 'plataforma-viva', cat: 'web', es: 'Plataforma social viva', en: 'Living social platform',
    prompt_es: 'Crea en Brakvo una plataforma social viva llamada Mi Red estilo neon.', prompt_en: 'Create in Brakvo a living social platform named Mi Red, neon style.',
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.plataforma("Mi Red", "neon"))` },
  { id: 'app-viva', cat: 'web', es: 'App viva completa', en: 'Full living app',
    prompt_es: 'Crea en Brakvo una app viva llamada Mi App estilo aurora.', prompt_en: 'Create in Brakvo a living app named Mi App, aurora style.',
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.app_viva("Mi App", "aurora"))` },
  { id: 'juego-vivo', cat: 'juegos', es: 'Juego vivo de una semilla', en: 'Living game from one seed',
    prompt_es: 'Crea en Brakvo un juego vivo completo con la semilla 7.', prompt_en: 'Create in Brakvo a full living game with seed 7.',
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.juego_vivo(7))` },
  { id: 'assets-numeros', cat: 'graficas', es: 'Sprite que nace de números', en: 'Sprite born from numbers',
    prompt_es: 'En Brakvo crea un sprite de la semilla 7 y di cuánto mide su código de números.', prompt_en: 'In Brakvo create a sprite from seed 7 and report its number-code length.',
    codigo: `// brakvo:es
usar "assets"
sea s = assets.sprite(7)
imprimir(tipo(s), largo(assets.codigo_sprite(7)))` },
  { id: 'juegos3d', cat: 'juegos', es: 'Juegos 3D: distancia y nivel', en: '3D games: distance and level',
    prompt_es: 'En Brakvo calcula la distancia 3D de (0,0,0) a (3,4,0) y crea el nivel de la semilla 7.', prompt_en: 'In Brakvo compute 3D distance from (0,0,0) to (3,4,0) and create the level for seed 7.',
    codigo: `// brakvo:es
usar "juegos3d"
imprimir(juegos3d.distancia3d(0, 0, 0, 3, 4, 0))
imprimir(juegos3d.nivel(7))` },
  { id: 'voz-melodia', cat: 'creacion', es: 'Melodía y ritmo por fórmulas', en: 'Melody and rhythm from formulas',
    prompt_es: 'En Brakvo crea la melodía de la semilla 7, la frecuencia de la nota 69 y el ritmo a 120 bpm.', prompt_en: 'In Brakvo create the melody for seed 7, frequency of note 69 and rhythm at 120 bpm.',
    codigo: `// brakvo:es
usar "voz"
imprimir(voz.melodia(7))
imprimir(voz.nota(69), voz.ritmo(120))` },
  { id: 'pagos-reparto', cat: 'negocios', es: 'Reparto de venta 85/15', en: '85/15 sale split',
    prompt_es: 'En Brakvo reparte una venta de $9.99 entre creador y plataforma y di si $10 ya se puede reclamar.', prompt_en: 'In Brakvo split a $9.99 sale between creator and platform and say if $10 can be claimed.',
    codigo: `// brakvo:es
usar "pagos"
imprimir(pagos.reparto(9.99))
imprimir(pagos.puede_reclamar(10), pagos.con_ivu(100))` },
  { id: 'nube-plan', cat: 'nube', es: 'Plan de nube y ejecuciones', en: 'Cloud plan and executions',
    prompt_es: 'En Brakvo muestra el plan gratis, cuántas ejecuciones quedan de 10,000 tras usar 250 y la ruta de mi-app.', prompt_en: 'In Brakvo show the free plan, executions left of 10,000 after 250 used, and the route for mi-app.',
    codigo: `// brakvo:es
usar "nube"
imprimir(nube.plan(0))
imprimir(nube.restantes(10000, 250), nube.ruta("mi-app"))` },
  { id: 'comunidad-nivel', cat: 'comunidad', es: 'Nivel e insignia de comunidad', en: 'Community level and badge',
    prompt_es: 'En Brakvo di el nivel y la insignia de 250 puntos y el reto de la semilla 7.', prompt_en: 'In Brakvo give level and badge for 250 points and the challenge for seed 7.',
    codigo: `// brakvo:es
usar "comunidad"
imprimir(comunidad.nivel(250), comunidad.insignia(250))
imprimir(comunidad.reto(7))` },
  { id: 'apps-tema', cat: 'web', es: 'Tema y botón de app', en: 'App theme and button',
    prompt_es: 'En Brakvo crea el tema de app número 1 y un botón que diga Crear.', prompt_en: 'In Brakvo create app theme number 1 and a button labeled Crear.',
    codigo: `// brakvo:es
usar "apps"
imprimir(apps.tema(1))
imprimir(apps.boton("Crear"))` },
  { id: 'utilidades-tipos', cat: 'nucleo', es: 'Tipos y versión de librerías', en: 'Types and library version',
    prompt_es: 'En Brakvo di el tipo de 7 y de "hola" y la versión de librerías.', prompt_en: 'In Brakvo give the type of 7 and "hola" and the library version.',
    codigo: `// brakvo:es
usar "utilidades"
imprimir(utilidades.tipo(7), utilidades.tipo("hola"), utilidades.version_librerias())` },
  { id: "constantes-matematicas", cat: "nucleo", es: "Constantes pi, e y tau", en: "Constants pi, e and tau",
    prompt_es: "Muestra en Brakvo pi, e y tau.", prompt_en: "Show pi, e and tau in Brakvo.",
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.pi, matematicas.e, matematicas.tau)` },
  { id: "redondeo", cat: "nucleo", es: "Redondear, piso, techo y absoluto", en: "Round, floor, ceil and abs",
    prompt_es: "En Brakvo redondea 3.6, piso de 3.9, techo de 3.1 y absoluto de -7.", prompt_en: "In Brakvo round 3.6, floor 3.9, ceil 3.1 and abs -7.",
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.redondear(3.6), matematicas.piso(3.9), matematicas.techo(3.1), matematicas.absoluto(-7))` },
  { id: "par-impar-limitar", cat: "nucleo", es: "Par, impar, signo y limitar", en: "Even, odd, sign and clamp",
    prompt_es: "En Brakvo di si 10 es par o impar, el signo de -5 y limita 150 entre 0 y 100.", prompt_en: "In Brakvo say if 10 is even or odd, sign of -5 and clamp 150 to 0-100.",
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.es_par(10), matematicas.es_impar(10), matematicas.signo(-5), matematicas.limitar(150, 0, 100))` },
  { id: "porcentaje-potencia", cat: "nucleo", es: "Porcentaje, potencia, raíz y mcm", en: "Percent, power, root and lcm",
    prompt_es: "En Brakvo calcula 25% de 200, 2^10, raíz de 144 y mcm de 4 y 6.", prompt_en: "In Brakvo compute 25% of 200, 2^10, sqrt 144 and lcm of 4 and 6.",
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.porcentaje(25, 200), matematicas.potencia(2, 10), matematicas.raiz_cuadrada(144), matematicas.mcm(4, 6))` },
  { id: "grados-radianes", cat: "nucleo", es: "Grados, radianes, seno y coseno", en: "Degrees, radians, sine and cosine",
    prompt_es: "En Brakvo convierte 180 grados a radianes, pi a grados, seno y coseno de 0.", prompt_en: "In Brakvo convert 180 degrees to radians, pi to degrees, sine and cosine of 0.",
    codigo: `// brakvo:es
usar "matematicas"
imprimir(matematicas.grados_a_radianes(180), matematicas.radianes_a_grados(matematicas.pi), matematicas.seno(0), matematicas.coseno(0))` },
  { id: "texto-mayusculas", cat: "datos", es: "Mayúsculas, minúsculas y capitalizar", en: "Upper, lower and capitalize",
    prompt_es: "En Brakvo pasa brakvo a mayúsculas, PUERTO RICO a minúsculas y capitaliza juncos.", prompt_en: "In Brakvo uppercase brakvo, lowercase PUERTO RICO and capitalize juncos.",
    codigo: `// brakvo:es
usar "texto"
imprimir(texto.mayusculas("brakvo"), texto.minusculas("PUERTO RICO"), texto.capitalizar("juncos"))` },
  { id: "texto-dividir-unir", cat: "datos", es: "Dividir y unir texto", en: "Split and join text",
    prompt_es: "En Brakvo divide rojo,verde,azul por comas y únelos con +.", prompt_en: "In Brakvo split rojo,verde,azul by commas and join with +.",
    codigo: `// brakvo:es
usar "texto"
sea p = texto.dividir("rojo,verde,azul", ",")
imprimir(p, texto.unir(p, " + "))` },
  { id: "texto-contiene", cat: "datos", es: "Contiene, empieza y termina", en: "Contains, starts and ends",
    prompt_es: "En Brakvo verifica si Puerto Rico contiene Rico y cómo empieza y termina una frase.", prompt_en: "In Brakvo check contains, starts-with and ends-with on phrases.",
    codigo: `// brakvo:es
usar "texto"
imprimir(texto.contiene("Puerto Rico", "Rico"), texto.empieza_con("Brakvo crea", "Brakvo"), texto.termina_con("crea no carga", "carga"))` },
  { id: "texto-reemplazar", cat: "datos", es: "Reemplazar, repetir y contar", en: "Replace, repeat and count",
    prompt_es: "En Brakvo reemplaza mundo por Brakvo, repite ha 3 veces y cuenta las a de banana.", prompt_en: "In Brakvo replace mundo with Brakvo, repeat ha 3 times and count a in banana.",
    codigo: `// brakvo:es
usar "texto"
imprimir(texto.reemplazar("hola mundo", "mundo", "Brakvo"), texto.repetir("ha", 3), texto.contar("banana", "a"))` },
  { id: "texto-rellenar", cat: "datos", es: "Rellenar, subtexto e índice", en: "Pad, substring and index",
    prompt_es: "En Brakvo rellena 7 a 007, saca Brak de Brakvo y busca la k.", prompt_en: "In Brakvo pad 7 to 007, substring Brakvo and find k.",
    codigo: `// brakvo:es
usar "texto"
imprimir(texto.rellenar_izquierda("7", 3, "0"), texto.subtexto("Brakvo", 0, 4), texto.indice_de("Brakvo", "k"))` },
  { id: "listas-mapear-reducir", cat: "datos", es: "Mapear y reducir listas", en: "Map and reduce lists",
    prompt_es: "En Brakvo eleva [1,2,3,4] al cuadrado y suma con reducir.", prompt_en: "In Brakvo square [1,2,3,4] and sum with reduce.",
    codigo: `// brakvo:es
usar "listas"
sea xs = [1, 2, 3, 4]
imprimir(listas.mapear(xs, funcion(x) { retorna x * x }), listas.reducir(xs, funcion(a, b) { retorna a + b }, 0))` },
  { id: "listas-unicos-aplanar", cat: "datos", es: "Únicos y aplanar listas", en: "Unique and flatten lists",
    prompt_es: "En Brakvo quita duplicados de [1,2,2,3,3] y aplana [[1,2],[3,4]].", prompt_en: "In Brakvo dedupe [1,2,2,3,3] and flatten [[1,2],[3,4]].",
    codigo: `// brakvo:es
usar "listas"
imprimir(listas.unicos([1, 2, 2, 3, 3]), listas.aplanar([[1, 2], [3, 4]]))` },
  { id: "listas-trozos", cat: "datos", es: "Trozos, tomar y saltar", en: "Chunk, take and drop",
    prompt_es: "En Brakvo parte [1..6] en trozos de 2, toma 3 y salta 4.", prompt_en: "In Brakvo chunk [1..6] by 2, take 3 and drop 4.",
    codigo: `// brakvo:es
usar "listas"
sea xs = [1, 2, 3, 4, 5, 6]
imprimir(listas.trozos(xs, 2), listas.tomar(xs, 3), listas.saltar(xs, 4))` },
  { id: "listas-rango", cat: "datos", es: "Rango, primero, último y largo", en: "Range, first, last and length",
    prompt_es: "En Brakvo crea el rango 1 a 6 y muestra primero, último y largo.", prompt_en: "In Brakvo make range 1 to 6 and show first, last and length.",
    codigo: `// brakvo:es
usar "listas"
sea xs = listas.rango(1, 6)
imprimir(xs, listas.primero(xs), listas.ultimo(xs), listas.largo(xs))` },
  { id: "mapas-obtener-fusionar", cat: "datos", es: "Obtener y fusionar mapas", en: "Get and merge maps",
    prompt_es: "En Brakvo lee el nombre de un mapa, su largo y fusiónalo con la clase.", prompt_en: "In Brakvo read a map name, its size and merge in the class.",
    codigo: `// brakvo:es
usar "mapas"
sea m = {"nombre": "Kalamia", "nivel": 9}
imprimir(mapas.obtener(m, "nombre"), mapas.largo(m), mapas.fusionar(m, {"clase": "maga"}))` },
  { id: "mapas-entradas-invertir", cat: "datos", es: "Entradas e invertir mapas", en: "Map entries and invert",
    prompt_es: "En Brakvo muestra las entradas de {a:1,b:2} y el mapa invertido.", prompt_en: "In Brakvo show entries of {a:1,b:2} and the inverted map.",
    codigo: `// brakvo:es
usar "mapas"
sea m = {"a": 1, "b": 2}
imprimir(mapas.entradas(m), mapas.invertir(m))` },
  { id: "fechas-sumar", cat: "datos", es: "Sumar días y meses, diferencia", en: "Add days/months and diff",
    prompt_es: "En Brakvo suma 5 días y 2 meses a 2026-12-27 y la diferencia a 2027-01-01.", prompt_en: "In Brakvo add 5 days and 2 months to 2026-12-27 and diff to 2027-01-01.",
    codigo: `// brakvo:es
usar "fechas"
imprimir(fechas.sumar_dias("2026-12-27", 5), fechas.diferencia_dias("2026-12-27", "2027-01-01"), fechas.sumar_meses("2026-12-27", 2))` },
  { id: "fechas-partes", cat: "datos", es: "Año, mes, día y fecha válida", en: "Year, month, day and valid date",
    prompt_es: "En Brakvo separa 2026-12-27 en año, mes y día y valida 2026-02-30.", prompt_en: "In Brakvo split 2026-12-27 into year, month, day and validate 2026-02-30.",
    codigo: `// brakvo:es
usar "fechas"
imprimir(fechas.anio("2026-12-27"), fechas.mes("2026-12-27"), fechas.dia("2026-12-27"), fechas.es_valida("2026-02-30"))` },
  { id: "json-valido", cat: "datos", es: "JSON válido y codificar", en: "Valid JSON and encode",
    prompt_es: "En Brakvo valida dos JSON y codifica un mapa.", prompt_en: "In Brakvo validate two JSON strings and encode a map.",
    codigo: `// brakvo:es
usar "json"
imprimir(json.es_valido("{\\"a\\":1}"), json.es_valido("no json"), json.codificar({"ok": verdadero}))` },
  { id: "aleatorio-moneda-muestra", cat: "juegos", es: "Moneda y muestra con semilla", en: "Seeded coin and sample",
    prompt_es: "En Brakvo tira una moneda y toma muestra de 2, semilla 7.", prompt_en: "In Brakvo flip a coin and sample 2, seed 7.",
    codigo: `// brakvo:es
usar "aleatorio"
aleatorio.sembrar(7)
imprimir(aleatorio.moneda(), aleatorio.muestra([10, 20, 30, 40], 2))` },
  { id: "estadistica-moda-varianza", cat: "datos", es: "Moda, varianza y desviación", en: "Mode, variance and stddev",
    prompt_es: "En Brakvo calcula moda, varianza y desviación de [2,4,4,6,8].", prompt_en: "In Brakvo compute mode, variance and stddev of [2,4,4,6,8].",
    codigo: `// brakvo:es
usar "estadistica"
sea v = [2, 4, 4, 6, 8]
imprimir(estadistica.moda(v), estadistica.varianza(v), estadistica.desviacion_estandar(v))` },
  { id: "estadistica-percentil", cat: "datos", es: "Percentil, frecuencias y resumen", en: "Percentile, frequencies and summary",
    prompt_es: "En Brakvo percentil 90, frecuencias y resumen estadístico.", prompt_en: "In Brakvo 90th percentile, frequencies and stats summary.",
    codigo: `// brakvo:es
usar "estadistica"
sea v = [10, 20, 30, 40, 50]
imprimir(estadistica.percentil(v, 90), estadistica.frecuencias([1, 1, 2]), estadistica.resumen(v))` },
  { id: "dinero-propina", cat: "negocios", es: "Propina y dividir cuenta", en: "Tip and split the bill",
    prompt_es: "En Brakvo propina 15% de $50, total y dividir $100 entre 4.", prompt_en: "In Brakvo 15% tip on $50, total and split $100 by 4.",
    codigo: `// brakvo:es
usar "dinero"
imprimir(dinero.propina(50, 15), dinero.total_con_propina(50, 15), dinero.dividir_entre(100, 4))` },
  { id: "dinero-centavos-cambio", cat: "negocios", es: "Centavos y cambio", en: "Cents and change",
    prompt_es: "En Brakvo convierte $19.99 a centavos, 1999 a dólares y cambio de $20.", prompt_en: "In Brakvo convert $19.99 to cents, 1999 to dollars and change from $20.",
    codigo: `// brakvo:es
usar "dinero"
imprimir(dinero.a_centavos(19.99), dinero.desde_centavos(1999), dinero.cambio(20, 13.5))` },
  { id: "validacion-url-fecha-zip", cat: "web", es: "Validar URL, fecha y código postal", en: "Validate URL, date and zip",
    prompt_es: "En Brakvo valida una URL, una fecha y el código 00777.", prompt_en: "In Brakvo validate a URL, a date and zip 00777.",
    codigo: `// brakvo:es
usar "validacion"
imprimir(validacion.es_url("https://brakvo.pages.dev"), validacion.es_fecha("2026-12-27"), validacion.es_codigo_postal("00777"))` },
  { id: "validacion-tipos", cat: "web", es: "Validar tipos", en: "Validate types",
    prompt_es: "En Brakvo verifica número, entero, lista y solo dígitos.", prompt_en: "In Brakvo check number, integer, list and digits-only.",
    codigo: `// brakvo:es
usar "validacion"
imprimir(validacion.es_numero(7), validacion.es_entero(7.5), validacion.es_lista([1]), validacion.solo_digitos("12345"))` },
  { id: "colores-mezclar", cat: "graficas", es: "Mezclar, aclarar y oscurecer colores", en: "Mix, lighten and darken colors",
    prompt_es: "En Brakvo mezcla rojo y azul, aclara y oscurece #336699.", prompt_en: "In Brakvo mix red and blue, lighten and darken #336699.",
    codigo: `// brakvo:es
usar "colores"
imprimir(colores.mezclar("#ff0000", "#0000ff", 0.5), colores.aclarar("#336699", 20), colores.oscurecer("#336699", 20))` },
  { id: "colores-invertir-contraste", cat: "graficas", es: "Invertir y contraste de color", en: "Invert and contrast color",
    prompt_es: "En Brakvo invierte el rojo, contraste del negro y el color dorado.", prompt_en: "In Brakvo invert red, contrast of black and the gold color.",
    codigo: `// brakvo:es
usar "colores"
imprimir(colores.invertir("#ff0000"), colores.contraste("#000000"), colores.dorado)` },
  { id: "utilidades-defecto", cat: "nucleo", es: "Rango, por defecto y a número", en: "Range, default and to-number",
    prompt_es: "En Brakvo rango de 5, valor por defecto, texto a número y vacío.", prompt_en: "In Brakvo range of 5, default value, text to number and empty check.",
    codigo: `// brakvo:es
usar "utilidades"
imprimir(utilidades.rango(5), utilidades.por_defecto(nulo, "sin dato"), utilidades.a_numero("42"), utilidades.es_vacio(""))` },
  { id: "utilidades-modulos", cat: "nucleo", es: "Listar los módulos", en: "List the modules",
    prompt_es: "En Brakvo lista todos los módulos del lenguaje.", prompt_en: "In Brakvo list all language modules.",
    codigo: `// brakvo:es
usar "utilidades"
imprimir(utilidades.listar_modulos())` },
  { id: "creacion-nombre-paleta", cat: "creacion", es: "Nombre y paleta de una semilla", en: "Name and palette from a seed",
    prompt_es: "En Brakvo crea el nombre y la paleta de la semilla 7.", prompt_en: "In Brakvo create name and palette for seed 7.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.nombre(7), creacion.paleta(7))` },
  { id: "creacion-melodia-nivel", cat: "creacion", es: "Melodía y nivel de una semilla", en: "Melody and level from a seed",
    prompt_es: "En Brakvo crea la melodía y el nivel de la semilla 7.", prompt_en: "In Brakvo create melody and level for seed 7.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.melodia(7))
imprimir(creacion.nivel(7))` },
  { id: "creacion-arte", cat: "creacion", es: "Arte por fórmulas", en: "Art from formulas",
    prompt_es: "En Brakvo crea arte con motivo oro, sin assets.", prompt_en: "In Brakvo create gold-motif art, no assets.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.arte("oro"))` },
  { id: "assets-malla", cat: "graficas", es: "Malla 3D de una semilla", en: "3D mesh from a seed",
    prompt_es: "En Brakvo crea una malla 3D de la semilla 7 y muestra su tipo.", prompt_en: "In Brakvo create a 3D mesh from seed 7 and show its type.",
    codigo: `// brakvo:es
usar "assets"
sea m = assets.malla(7)
imprimir(tipo(m), m)` },
  { id: "juegos3d-camara-salto-luz", cat: "juegos", es: "Cámara, salto y luz 3D", en: "3D camera, jump and light",
    prompt_es: "En Brakvo crea cámara, salto y luz de la semilla 7.", prompt_en: "In Brakvo create camera, jump and light for seed 7.",
    codigo: `// brakvo:es
usar "juegos3d"
imprimir(juegos3d.camara(7), juegos3d.salto(10), juegos3d.luz(7))` },
  { id: "juegos3d-colision", cat: "juegos", es: "Colisión 3D", en: "3D collision",
    prompt_es: "En Brakvo verifica colisión entre dos cajas 3D.", prompt_en: "In Brakvo check collision between two 3D boxes.",
    codigo: `// brakvo:es
usar "juegos3d"
imprimir(juegos3d.colision(0, 0, 0, 1, 0, 0, 0, 1))` },
  { id: "apps-pantalla-boton", cat: "web", es: "Pantalla y botón de app", en: "App screen and button",
    prompt_es: "En Brakvo crea una pantalla Inicio y un botón Entrar.", prompt_en: "In Brakvo create an Inicio screen and Entrar button.",
    codigo: `// brakvo:es
usar "apps"
imprimir(apps.pantalla("Inicio"), apps.boton("Entrar"))` },
  { id: "apps-formulario-navegacion", cat: "web", es: "Formulario y navegación de app", en: "App form and navigation",
    prompt_es: "En Brakvo crea un formulario de registro y la navegación.", prompt_en: "In Brakvo create a registration form and navigation.",
    codigo: `// brakvo:es
usar "apps"
imprimir(apps.formulario("Registro"), apps.navegacion())` },
  { id: "apps-lista", cat: "web", es: "Lista de app", en: "App list screen",
    prompt_es: "En Brakvo crea una lista de tareas de app.", prompt_en: "In Brakvo create an app task list.",
    codigo: `// brakvo:es
usar "apps"
imprimir(apps.lista(["Comprar pan", "Crear juego"]))` },
  { id: "voz-duracion-tono", cat: "creacion", es: "Duración de texto y tono de voz", en: "Text duration and voice tone",
    prompt_es: "En Brakvo duración al leer Hola Puerto Rico y tono de la semilla 7.", prompt_en: "In Brakvo reading duration of Hola Puerto Rico and tone for seed 7.",
    codigo: `// brakvo:es
usar "voz"
imprimir(voz.duracion_texto("Hola Puerto Rico"), voz.tono(7))` },
  { id: "pagos-cuotas-descuento", cat: "negocios", es: "Cuotas y descuento", en: "Installments and discount",
    prompt_es: "En Brakvo divide $120 en 4 cuotas y descuenta 10% a $50.", prompt_en: "In Brakvo split $120 in 4 installments and 10% off $50.",
    codigo: `// brakvo:es
usar "pagos"
imprimir(pagos.cuotas(120, 4), pagos.descuento(50, 10))` },
  { id: "nube-huella-respaldo", cat: "nube", es: "Huella y nombre de respaldo", en: "Fingerprint and backup name",
    prompt_es: "En Brakvo huella y respaldo de mi-app.", prompt_en: "In Brakvo fingerprint and backup name for mi-app.",
    codigo: `// brakvo:es
usar "nube"
imprimir(nube.huella("mi-app"), nube.respaldo("mi-app"))` },
  { id: "comunidad-perfil-siguiente", cat: "comunidad", es: "Perfil y siguiente nivel", en: "Profile and next level",
    prompt_es: "En Brakvo perfil de la semilla 250 y puntos pa' el siguiente nivel.", prompt_en: "In Brakvo profile for seed 250 and points to next level.",
    codigo: `// brakvo:es
usar "comunidad"
imprimir(comunidad.perfil(250), comunidad.siguiente_nivel(250))` },
  { id: "bucle-mientras", cat: "nucleo", es: "Bucle mientras", en: "While loop",
    prompt_es: "En Brakvo suma 1 a 10 con mientras.", prompt_en: "In Brakvo sum 1 to 10 with while.",
    codigo: `// brakvo:es
sea i = 1, s = 0
mientras i <= 10 { s += i
i += 1 }
imprimir(s)` },
  { id: "cuenta-regresiva", cat: "nucleo", es: "Cuenta regresiva 10 a 1", en: "Countdown 10 to 1",
    prompt_es: "En Brakvo cuenta de 10 a 1.", prompt_en: "In Brakvo count down from 10 to 1.",
    codigo: `// brakvo:es
para i en 10..=1 { imprimir(i) }` },
  { id: "segun-cuando", cat: "nucleo", es: "Según / cuando", en: "Match / when",
    prompt_es: "En Brakvo usa segun/cuando pa' el 55.", prompt_en: "In Brakvo use segun/cuando for 55.",
    codigo: `// brakvo:es
segun 55 {
cuando 55 { imprimir("fib(10) = 55") }
sino { imprimir("otro") }
}` },
  { id: "estructura-persona", cat: "nucleo", es: "Estructura con tipos", en: "Typed structure",
    prompt_es: "En Brakvo crea una estructura Persona de Juncos.", prompt_en: "In Brakvo create a Persona structure from Juncos.",
    codigo: `// brakvo:es
estructura Persona {
nombre: texto,
pueblo: texto,
edad: entero
}
sea p: Persona = Persona{nombre: "Israel", pueblo: "Juncos", edad: 42}
imprimir("\${p.nombre} de \${p.pueblo}, \${p.edad} años")` },
  { id: "intenta-captura", cat: "nucleo", es: "Intenta y captura errores", en: "Try and catch errors",
    prompt_es: "En Brakvo captura un error controlado y sigue.", prompt_en: "In Brakvo catch a controlled error and continue.",
    codigo: `// brakvo:es
intenta {
falla "boom controlado"
} captura e {
imprimir("capturado: \${e}")
}
imprimir("el programa sigue")` },
  { id: "clausura-contador", cat: "nucleo", es: "Clausura contador", en: "Closure counter",
    prompt_es: "En Brakvo crea un contador con clausura y úsalo 3 veces.", prompt_en: "In Brakvo make a closure counter and call it 3 times.",
    codigo: `// brakvo:es
funcion contador() {
sea n = 0
retorna funcion() { n += 1
retorna n }
}
sea c = contador()
imprimir(c(), c(), c())` },
  { id: "factorial-recursivo", cat: "nucleo", es: "Factorial recursivo propio", en: "Own recursive factorial",
    prompt_es: "Escribe factorial recursivo en Brakvo y calcula 6!.", prompt_en: "Write recursive factorial in Brakvo and compute 6!.",
    codigo: `// brakvo:es
funcion factorial(n) {
si n <= 1 { retorna 1 }
retorna n * factorial(n - 1)
}
imprimir(factorial(6))` },
  { id: "es-primo", cat: "nucleo", es: "Verificar si es primo", en: "Check prime number",
    prompt_es: "En Brakvo verifica si 29 y 30 son primos.", prompt_en: "In Brakvo check if 29 and 30 are prime.",
    codigo: `// brakvo:es
funcion es_primo(n) {
si n < 2 { retorna falso }
para i en 2..=n - 1 { si n % i == 0 { retorna falso } }
retorna verdadero
}
imprimir(es_primo(29), es_primo(30))` },
  { id: "palindromo", cat: "datos", es: "Palíndromo", en: "Palindrome",
    prompt_es: "En Brakvo verifica si reconocer y brakvo son palíndromos.", prompt_en: "In Brakvo check if reconocer and brakvo are palindromes.",
    codigo: `// brakvo:es
usar "texto"
sea inv = texto.invertir
funcion palindromo(s) { retorna s == inv(s) }
imprimir(palindromo("reconocer"), palindromo("brakvo"))` },
  { id: "temperatura-celsius-fahrenheit", cat: "educacion", es: "Celsius a Fahrenheit", en: "Celsius to Fahrenheit",
    prompt_es: "En Brakvo convierte 30°C a Fahrenheit.", prompt_en: "In Brakvo convert 30°C to Fahrenheit.",
    codigo: `// brakvo:es
sea c = 30
imprimir(c * 9 / 5 + 32)` },
  { id: "area-circulo", cat: "educacion", es: "Área de un círculo", en: "Area of a circle",
    prompt_es: "En Brakvo área de un círculo de radio 5.", prompt_en: "In Brakvo area of a circle with radius 5.",
    codigo: `// brakvo:es
usar "matematicas"
sea r = 5
imprimir(matematicas.pi * r * r)` },
  { id: "interes-simple", cat: "negocios", es: "Interés simple", en: "Simple interest",
    prompt_es: "En Brakvo interés simple: $1000 al 5% por 3 años.", prompt_en: "In Brakvo simple interest: $1000 at 5% for 3 years.",
    codigo: `// brakvo:es
sea capital = 1000, tasa = 5, anios = 3
imprimir(capital + capital * tasa / 100 * anios)` },
  { id: "promedio-notas", cat: "educacion", es: "Promedio de notas", en: "Grade average",
    prompt_es: "En Brakvo promedio de 90, 85, 100 y 95.", prompt_en: "In Brakvo average of 90, 85, 100 and 95.",
    codigo: `// brakvo:es
usar "estadistica"
imprimir(estadistica.promedio([90, 85, 100, 95]))` },
  { id: "mayor-de-lista", cat: "datos", es: "Mayor de una lista a mano", en: "Largest in a list by hand",
    prompt_es: "En Brakvo busca el mayor de [3,9,4,12,7] con un bucle.", prompt_en: "In Brakvo find the largest of [3,9,4,12,7] with a loop.",
    codigo: `// brakvo:es
sea mayor = 0
para x en [3, 9, 4, 12, 7] { si x > mayor { mayor = x } }
imprimir(mayor)` },
  { id: "listas-invertir-indice", cat: "datos", es: "Invertir lista e índice", en: "Reverse list and index",
    prompt_es: "En Brakvo invierte [1,2,3] y busca b en [a,b,c].", prompt_en: "In Brakvo reverse [1,2,3] and find b in [a,b,c].",
    codigo: `// brakvo:es
usar "listas"
imprimir(listas.invertir([1, 2, 3]), listas.indice_de(["a", "b", "c"], "b"))` },
  { id: "inventario-stock", cat: "negocios", es: "Inventario con mapa", en: "Inventory with a map",
    prompt_es: "En Brakvo inventario de pan y café, vende un café.", prompt_en: "In Brakvo bread and coffee inventory, sell one coffee.",
    codigo: `// brakvo:es
sea stock = {"pan": 12, "cafe": 5}
stock.cafe = stock.cafe - 1
imprimir(stock)` },
  { id: "juego-dado-gana", cat: "juegos", es: "Juego de dado: gana o pierde", en: "Dice game: win or lose",
    prompt_es: "En Brakvo tira un dado con semilla 42 y di si ganaste.", prompt_en: "In Brakvo roll a die with seed 42 and say if you won.",
    codigo: `// brakvo:es
usar "aleatorio"
aleatorio.sembrar(42)
sea dado = aleatorio.dado()
si dado >= 4 { imprimir("ganaste con " + dado) } sino { imprimir("perdiste con " + dado) }` },
  { id: "persona-humana-mujer", cat: "creacion", es: "Persona humana: mujer descrita", en: "Human person: described woman",
    prompt_es: "Describe en Brakvo una mujer de ojos verdes y cabello rojo largo.", prompt_en: "Describe in Brakvo a woman with green eyes and long red hair.",
    codigo: `// brakvo:es
usar "creacion"
sea p = creacion.persona_humana("mujer, piel clara, 28 años, ojos verdes, cabello rojo largo ondulado, sonrisa amplia")
imprimir(p.piel, p.ojos, p.cabello)` },
  { id: "human-person-english", cat: "creacion", es: "Persona humana en inglés", en: "Human person in English",
    prompt_es: "Describe en inglés Brakvo una mujer de ojos verdes.", prompt_en: "Describe in English Brakvo a woman with green eyes.",
    codigo: `// brakvo:en
use "creation"
let p = creation.human_person("woman, fair skin, 28 years, green eyes, long wavy red hair, big smile")
print(p.skin, p.eyes, p.hair)` },
  { id: "pagina-viva-tropical", cat: "web", es: "Página viva tropical", en: "Tropical living page",
    prompt_es: "Crea en Brakvo la página viva Café Boricua estilo tropical.", prompt_en: "Create in Brakvo the Café Boricua living page, tropical style.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.pagina_viva("Café Boricua", "tropical"))` },
  { id: "plataforma-viva-rosa", cat: "web", es: "Plataforma viva rosa", en: "Pink living platform",
    prompt_es: "Crea en Brakvo la plataforma Mi Comunidad estilo rosa.", prompt_en: "Create in Brakvo the Mi Comunidad platform, pink style.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.plataforma("Mi Comunidad", "rosa"))` },
  { id: "app-viva-oceano", cat: "web", es: "App viva océano", en: "Ocean living app",
    prompt_es: "Crea en Brakvo la app Mi Panel estilo océano.", prompt_en: "Create in Brakvo the Mi Panel app, ocean style.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.app_viva("Mi Panel", "oceano"))` },
  { id: "juego-vivo-semilla-42", cat: "juegos", es: "Juego vivo semilla 42", en: "Living game seed 42",
    prompt_es: "Crea en Brakvo un juego vivo con la semilla 42.", prompt_en: "Create in Brakvo a living game with seed 42.",
    codigo: `// brakvo:es
usar "creacion"
imprimir(creacion.juego_vivo(42))` },
  { id: "english-lists-math", cat: "nucleo", es: "Listas y matemáticas en inglés", en: "Lists and math in English",
    prompt_es: "En inglés Brakvo ordena una lista e hipotenusa 3-4.", prompt_en: "In English Brakvo sort a list and hypotenuse 3-4.",
    codigo: `// brakvo:en
use "lists"
use "math"
print(lists.sort([5, 2, 8, 1]), math.hypot(3, 4))` },
  { id: "suma-cuadrados-formula", cat: "nucleo", es: "Suma de cuadrados como fórmula", en: "Sum of squares as formula",
    prompt_es: "En Brakvo suma los cuadrados de 1 a 100.", prompt_en: "In Brakvo sum squares from 1 to 100.",
    codigo: `// brakvo:es
sea s = 0
para i en 1..=100 { s += i * i }
imprimir(s)` },
  { id: "suma-impares-formula", cat: "nucleo", es: "Suma de impares como fórmula", en: "Sum of odds as formula",
    prompt_es: "En Brakvo suma los primeros 100 impares.", prompt_en: "In Brakvo sum the first 100 odd numbers.",
    codigo: `// brakvo:es
sea s = 0
para i en 1..=100 { s += i * 2 - 1 }
imprimir(s)` },
  { id: "tabla-multiplicar", cat: "educacion", es: "Tabla de multiplicar del 7", en: "Times table of 7",
    prompt_es: "En Brakvo la tabla del 7 hasta el 5.", prompt_en: "In Brakvo the 7 times table up to 5.",
    codigo: `// brakvo:es
para i en 1..=5 { imprimir("7 x " + i + " = " + 7 * i) }` },
  { id: "fizzbuzz", cat: "nucleo", es: "FizzBuzz 1 a 15", en: "FizzBuzz 1 to 15",
    prompt_es: "Escribe FizzBuzz en Brakvo de 1 a 15.", prompt_en: "Write FizzBuzz in Brakvo from 1 to 15.",
    codigo: `// brakvo:es
para i en 1..=15 {
si i % 15 == 0 { imprimir("FizzBuzz") }
sino si i % 3 == 0 { imprimir("Fizz") }
sino si i % 5 == 0 { imprimir("Buzz") }
sino { imprimir(i) }
}` },
  { id: "saludar-nombres", cat: "datos", es: "Saludar una lista de nombres", en: "Greet a list of names",
    prompt_es: "En Brakvo saluda a Ana, Luis y María.", prompt_en: "In Brakvo greet Ana, Luis and María.",
    codigo: `// brakvo:es
usar "listas"
listas.para_cada(["Ana", "Luis", "María"], funcion(n) { imprimir("Hola " + n) })` },
  { id: "filtrar-aprobados", cat: "educacion", es: "Filtrar aprobados", en: "Filter passing grades",
    prompt_es: "En Brakvo filtra las notas aprobadas, 70 o más.", prompt_en: "In Brakvo filter passing grades, 70 or more.",
    codigo: `// brakvo:es
usar "listas"
imprimir(listas.filtrar([55, 70, 90, 40, 100], funcion(n) { retorna n >= 70 }))` },
  { id: "precios-con-ivu", cat: "negocios", es: "Precios con IVU en lista", en: "Prices with tax in a list",
    prompt_es: "En Brakvo suma IVU a los precios 10, 20 y 50.", prompt_en: "In Brakvo add tax to prices 10, 20 and 50.",
    codigo: `// brakvo:es
usar "listas"
usar "pagos"
imprimir(listas.mapear([10, 20, 50], funcion(p) { retorna pagos.con_ivu(p) }))` },
];


/* Corpus ampliado: 51 familias x 100 variantes = 5,100 ejemplos nuevos.
   Cada variante es un prompt distinto con datos distintos; TODOS se ejecutan
   abajo en el motor real y el generador para si uno falla. Total con los
   108 curados: 5,208 ejemplos verificados (10,416 líneas dataset ES/EN). */
const NOMBRES = ['Ana','Luis','María','José','Carmen','Pedro','Lucía','Miguel','Rosa','Juan','Elena','Carlos','Sofía','Diego','Valeria','Andrés','Isabel','Fernando','Paola','Raúl'];
const PUEBLOS = ['Juncos','Humacao','Caguas','Ponce','Mayagüez','Arecibo','Bayamón','Carolina','Guaynabo','Fajardo','Aguadilla','Manatí','Cayey','Yauco','Vega Baja','Hatillo','Dorado','Aibonito','San Germán','Coamo'];
const PALABRAS = ['brakvo','puerto','rico','juncos','playa','montaña','río','sol','luna','estrella','café','música','juego','mundo','número','código','revolución','futuro','isla','corazón'];
const ESTILOS = ['neon','oro','aurora','tropical','fuego','oceano','rosa','minimal','bosque','uva'];
const NEGOCIOS = ['Mi Tienda','Café Boricua','Taller Bravo','Panadería Sol','Barbería King','Colmado Luna','Estudio Arte','Gym Fuerte','Flores Rosa','Tacos Pepe'];
const gen = (id, cat, es, en, prompt_es, prompt_en, codigo) =>
  EJEMPLOS.push({ id, cat, es, en, prompt_es, prompt_en, codigo });

for (let i = 1; i <= 100; i++) {
  const a = i, b = (i * 7) % 50 + 2, c = (i * 13) % 90 + 5, d = (i * 3) % 40 + 1;
  const nombre = NOMBRES[i % 20], pueblo = PUEBLOS[(i * 3) % 20], palabra = PALABRAS[(i * 7) % 20];
  const estilo = ESTILOS[i % 10], negocio = NEGOCIOS[(i * 3) % 10];
  const lista = `[${a}, ${b}, ${c}, ${d}]`;
  gen(`gen-suma-rango-${i}`,'nucleo',`Suma de 1 a ${a * 10}`,`Sum 1 to ${a * 10}`,
    `En Brakvo suma los números de 1 a ${a * 10}.`,`In Brakvo sum the numbers from 1 to ${a * 10}.`,
    `// brakvo:es\nsea s = 0\npara i en 1..=${a * 10} { s += i }\nimprimir(s)`);
  gen(`gen-suma-cuadrados-${i}`,'nucleo',`Suma de cuadrados hasta ${a}`,`Sum of squares up to ${a}`,
    `En Brakvo suma los cuadrados de 1 a ${a}.`,`In Brakvo sum the squares from 1 to ${a}.`,
    `// brakvo:es\nsea s = 0\npara i en 1..=${a} { s += i * i }\nimprimir(s)`);
  gen(`gen-fibonacci-${i}`,'nucleo',`Fibonacci de ${a % 25}`,`Fibonacci of ${a % 25}`,
    `Calcula fib(${a % 25}) y fib(${a % 25 + a % 7}) en Brakvo con recursión.`,`Compute fib(${a % 25}) and fib(${a % 25 + a % 7}) in Brakvo with recursion.`,
    `// brakvo:es\nfuncion fib(n) {\nsi n < 2 { retorna n }\nretorna fib(n - 1) + fib(n - 2)\n}\nimprimir(fib(${a % 25}), fib(${a % 25 + a % 7}))`);
  gen(`gen-factorial-${i}`,'nucleo',`Factorial de ${a % 15}`,`Factorial of ${a % 15}`,
    `Escribe factorial recursivo en Brakvo y calcula ${a % 15}! y ${a % 15 + a % 7}!.`,`Write recursive factorial in Brakvo and compute ${a % 15}! and ${a % 15 + a % 7}!.`,
    `// brakvo:es\nfuncion factorial(n) {\nsi n <= 1 { retorna 1 }\nretorna n * factorial(n - 1)\n}\nimprimir(factorial(${a % 15}), factorial(${a % 15 + a % 7}))`);
  gen(`gen-es-primo-${i}`,'nucleo',`¿Es primo ${a + 1}?`,`Is ${a + 1} prime?`,
    `En Brakvo verifica si ${a + 1} es primo.`,`In Brakvo check whether ${a + 1} is prime.`,
    `// brakvo:es\nfuncion es_primo(n) {\nsi n < 2 { retorna falso }\npara i en 2..=n - 1 { si n % i == 0 { retorna falso } }\nretorna verdadero\n}\nimprimir(es_primo(${a + 1}))`);
  gen(`gen-tabla-${i}`,'educacion',`Tabla del ${b}`,`Times table of ${b}`,
    `En Brakvo imprime la tabla del ${b} hasta el ${a % 9 + 3}.`,`In Brakvo print the ${b} times table up to ${a % 9 + 3}.`,
    `// brakvo:es\npara i en 1..=${a % 9 + 3} { imprimir("${b} x " + i + " = " + ${b} * i) }`);
  gen(`gen-promedio-notas-${i}`,'educacion',`Promedio de notas ${a}`,`Grade average ${a}`,
    `En Brakvo promedio de ${c}, ${b + 40}, ${d + 55} y ${a % 40 + 60}.`,`In Brakvo average of ${c}, ${b + 40}, ${d + 55} and ${a % 40 + 60}.`,
    `// brakvo:es\nusar "estadistica"\nimprimir(estadistica.promedio([${c}, ${b + 40}, ${d + 55}, ${a % 40 + 60}]))`);
  gen(`gen-mayor-lista-${i}`,'datos',`Mayor de ${lista}`,`Largest of ${lista}`,
    `En Brakvo busca el mayor de ${lista} con un bucle.`,`In Brakvo find the largest of ${lista} with a loop.`,
    `// brakvo:es\nsea mayor = 0\npara x en ${lista} { si x > mayor { mayor = x } }\nimprimir(mayor)`);
  gen(`gen-filtrar-${i}`,'datos',`Filtrar mayores que ${b}`,`Filter over ${b}`,
    `En Brakvo filtra de ${lista} los mayores que ${b}.`,`In Brakvo filter from ${lista} the values over ${b}.`,
    `// brakvo:es\nusar "listas"\nimprimir(listas.filtrar(${lista}, funcion(x) { retorna x > ${b} }))`);
  gen(`gen-mapear-${i}`,'datos',`Multiplicar lista por ${d}`,`Multiply list by ${d}`,
    `En Brakvo multiplica cada número de ${lista} por ${d}.`,`In Brakvo multiply each number in ${lista} by ${d}.`,
    `// brakvo:es\nusar "listas"\nimprimir(listas.mapear(${lista}, funcion(x) { retorna x * ${d} }))`);
  gen(`gen-ordenar-${i}`,'datos',`Ordenar y sumar ${lista}`,`Sort and sum ${lista}`,
    `En Brakvo ordena ${lista} y suma la lista.`,`In Brakvo sort ${lista} and sum the list.`,
    `// brakvo:es\nusar "listas"\nsea xs = ${lista}\nimprimir(listas.ordenar(xs), listas.sumar(xs))`);
  gen(`gen-texto-titulo-${i}`,'datos',`Título: ${nombre} de ${pueblo}`,`Title: ${nombre} from ${pueblo}`,
    `En Brakvo pon en título "${nombre.toLowerCase()} de ${pueblo.toLowerCase()} ${a}" e invierte "${palabra}".`,`In Brakvo title-case "${nombre.toLowerCase()} de ${pueblo.toLowerCase()} ${a}" and reverse "${palabra}".`,
    `// brakvo:es\nusar "texto"\nimprimir(texto.titulo("${nombre.toLowerCase()} de ${pueblo.toLowerCase()} ${a}"), texto.invertir("${palabra}"))`);
  gen(`gen-texto-contar-${i}`,'datos',`Contar letras en ${palabra}`,`Count letters in ${palabra}`,
    `En Brakvo repite "${palabra} ${a}" ${d % 4 + 2} veces y cuenta sus letras a.`,`In Brakvo repeat "${palabra} ${a}" ${d % 4 + 2} times and count its a letters.`,
    `// brakvo:es\nusar "texto"\nimprimir(texto.repetir("${palabra} ${a} ", ${d % 4 + 2}), texto.contar("${palabra}", "a"))`);
  gen(`gen-dinero-propina-${i}`,'negocios',`Propina de $${c}`,`Tip on $${c}`,
    `En Brakvo propina ${10 + a % 17}% de $${c}, total y dividir entre ${a % 6 + 2}.`,`In Brakvo ${10 + a % 17}% tip on $${c}, total and split by ${a % 6 + 2}.`,
    `// brakvo:es\nusar "dinero"\nimprimir(dinero.propina(${c}, ${10 + a % 17}), dinero.total_con_propina(${c}, ${10 + a % 17}), dinero.dividir_entre(${c}, ${a % 6 + 2}))`);
  gen(`gen-dinero-descuento-${i}`,'negocios',`Descuento en $${c}`,`Discount on $${c}`,
    `En Brakvo aplica ${5 + a % 40}% de descuento a $${c} y suma 11.5% de impuesto.`,`In Brakvo apply ${5 + a % 40}% discount to $${c} and add 11.5% tax.`,
    `// brakvo:es\nusar "dinero"\nimprimir(dinero.precio_con_descuento(${c}, ${5 + a % 40}), dinero.con_impuesto(${c}, 11.5))`);
  gen(`gen-pagos-ivu-${i}`,'negocios',`IVU de $${c}`,`Tax on $${c}`,
    `En Brakvo suma el IVU a $${c} y reparte una venta de $${b}.99 entre creador y plataforma.`,`In Brakvo add tax to $${c} and split a $${b}.99 sale between creator and platform.`,
    `// brakvo:es\nusar "pagos"\nimprimir(pagos.con_ivu(${c}))\nimprimir(pagos.reparto(${b}.99))`);
  gen(`gen-pagos-cuotas-${i}`,'negocios',`Cuotas de $${c * 3}`,`Installments of $${c * 3}`,
    `En Brakvo divide $${c * 3} en ${d % 10 + 2} cuotas y aplica ${a % 37}% de descuento a $${c}.`,`In Brakvo split $${c * 3} into ${d % 10 + 2} installments and apply ${a % 37}% discount to $${c}.`,
    `// brakvo:es\nusar "pagos"\nimprimir(pagos.cuotas(${c * 3}, ${d % 10 + 2}), pagos.descuento(${c}, ${a % 37}))`);
  gen(`gen-estadistica-${i}`,'datos',`Estadística de ${lista}`,`Statistics of ${lista}`,
    `En Brakvo promedio, mediana y máximo de ${lista}.`,`In Brakvo mean, median and max of ${lista}.`,
    `// brakvo:es\nusar "estadistica"\nsea v = ${lista}\nimprimir(estadistica.promedio(v), estadistica.mediana(v), estadistica.maximo(v))`);
  gen(`gen-colores-rgb-${i}`,'graficas',`RGB ${a * 2},${b * 3},${c * 2} a hex`,`RGB ${a * 2},${b * 3},${c * 2} to hex`,
    `En Brakvo convierte RGB ${a * 2},${b * 3},${c * 2} a hex y di si es claro.`,`In Brakvo convert RGB ${a * 2},${b * 3},${c * 2} to hex and say if it is light.`,
    `// brakvo:es\nusar "colores"\nsea hex = colores.rgb(${a * 2}, ${b * 3}, ${c * 2})\nimprimir(hex, colores.es_claro(hex))`);
  gen(`gen-colores-hsl-${i}`,'graficas',`HSL ${a * 3} a hex`,`HSL ${a * 3} to hex`,
    `En Brakvo convierte HSL ${a * 3},70,45 a hex, acláralo y oscúrecelo.`,`In Brakvo convert HSL ${a * 3},70,45 to hex, lighten and darken it.`,
    `// brakvo:es\nusar "colores"\nsea hex = colores.hsl_a_hex(${a * 3}, 70, 45)\nimprimir(hex, colores.aclarar(hex, 20), colores.oscurecer(hex, 20))`);
  gen(`gen-fechas-${i}`,'datos',`Días de ${2000 + a}-${b % 12 + 1}`,`Days in ${2000 + a}-${b % 12 + 1}`,
    `En Brakvo días del mes ${b % 12 + 1} de ${2000 + a} y si ${2000 + a} es bisiesto.`,`In Brakvo days in month ${b % 12 + 1} of ${2000 + a} and whether ${2000 + a} is leap.`,
    `// brakvo:es\nusar "fechas"\nimprimir(fechas.dias_en_mes(${2000 + a}, ${b % 12 + 1}), fechas.es_bisiesto(${2000 + a}))`);
  gen(`gen-aleatorio-${i}`,'juegos',`Aleatorio semilla ${a}`,`Random seed ${a}`,
    `En Brakvo tira un dado y un número entre 1 y ${c} con semilla ${a}.`,`In Brakvo roll a die and a number 1-${c} with seed ${a}.`,
    `// brakvo:es\nusar "aleatorio"\naleatorio.sembrar(${a})\nimprimir(aleatorio.dado(), aleatorio.entre(1, ${c}), aleatorio.moneda())`);
  gen(`gen-personaje-${i}`,'creacion',`Personaje semilla ${a}`,`Character seed ${a}`,
    `Crea en Brakvo el personaje completo de la semilla ${a}, sin assets.`,`Create in Brakvo the full character for seed ${a}, no assets.`,
    `// brakvo:es\nusar "creacion"\nsea h = creacion.personaje(${a})\nimprimir(h.nombre, h.clase, h.nivel, h.vida)`);
  gen(`gen-mundo-${i}`,'creacion',`Mundo semilla ${a}`,`World seed ${a}`,
    `Crea en Brakvo el mundo completo de la semilla ${a}, sin assets.`,`Create in Brakvo the full world for seed ${a}, no assets.`,
    `// brakvo:es\nusar "creacion"\nsea m = creacion.mundo(${a})\nimprimir(m.nombre, m.bioma)`);
  gen(`gen-enemigo-${i}`,'creacion',`Enemigo semilla ${a + 1000}`,`Enemy seed ${a + 1000}`,
    `En Brakvo crea el enemigo y la historia de la semilla ${a + 1000}.`,`In Brakvo create the enemy and story for seed ${a + 1000}.`,
    `// brakvo:es\nusar "creacion"\nsea e = creacion.enemigo(${a + 1000}), h = creacion.historia(${a + 1000})\nimprimir(e.nombre, e.tipo, e.vida)\nimprimir(h.titulo)`);
  gen(`gen-nombre-paleta-${i}`,'creacion',`Nombre y paleta semilla ${a + 1000}`,`Name and palette seed ${a + 1000}`,
    `En Brakvo genera el nombre y la paleta de colores de la semilla ${a + 1000}.`,`In Brakvo generate the name and color palette for seed ${a + 1000}.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.nombre(${a + 1000}), creacion.paleta(${a + 1000}))`);
  gen(`gen-melodia-nivel-${i}`,'creacion',`Melodía y nivel semilla ${a + 1000}`,`Melody and level seed ${a + 1000}`,
    `En Brakvo crea la melodía y el nivel de la semilla ${a + 1000}.`,`In Brakvo create the melody and level for seed ${a + 1000}.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.melodia(${a + 1000}))\nimprimir(creacion.nivel(${a + 1000}))`);
  gen(`gen-assets-sprite-${i}`,'graficas',`Sprite semilla ${a + 1000}`,`Sprite seed ${a + 1000}`,
    `En Brakvo crea un sprite de la semilla ${a + 1000} y di cuánto mide su código de números.`,`In Brakvo create a sprite from seed ${a + 1000} and report its number-code length.`,
    `// brakvo:es\nusar "assets"\nsea s = assets.sprite(${a + 1000})\nimprimir(tipo(s), largo(assets.codigo_sprite(${a + 1000})))`);
  gen(`gen-juegos3d-distancia-${i}`,'juegos',`Distancia 3D ${b},${d},${a % 20}`,`3D distance ${b},${d},${a % 20}`,
    `En Brakvo distancia 3D de (0,0,0) a (${b},${d},${a % 20}) y salto de fuerza ${b}.`,`In Brakvo 3D distance from (0,0,0) to (${b},${d},${a % 20}) and jump strength ${b}.`,
    `// brakvo:es\nusar "juegos3d"\nimprimir(juegos3d.distancia3d(0, 0, 0, ${b}, ${d}, ${a % 20}), juegos3d.salto(${b}))`);
  gen(`gen-juegos3d-nivel-${i}`,'juegos',`Nivel 3D semilla ${a}`,`3D level seed ${a}`,
    `En Brakvo crea el nivel 3D y la cámara de la semilla ${a}.`,`In Brakvo create the 3D level and camera for seed ${a}.`,
    `// brakvo:es\nusar "juegos3d"\nimprimir(juegos3d.nivel(${a}))\nimprimir(juegos3d.camara(${a}), juegos3d.luz(${a}))`);
  gen(`gen-voz-${i}`,'creacion',`Nota ${40 + a % 40} y ritmo ${80 + a}`,`Note ${40 + a % 40} and rhythm ${80 + a}`,
    `En Brakvo frecuencia de la nota ${40 + a % 40}, ritmo a ${80 + a} bpm y melodía semilla ${a}.`,`In Brakvo frequency of note ${40 + a % 40}, rhythm at ${80 + a} bpm and melody seed ${a}.`,
    `// brakvo:es\nusar "voz"\nimprimir(voz.nota(${40 + a % 40}), voz.ritmo(${80 + a}))\nimprimir(voz.melodia(${a}))`);
  gen(`gen-comunidad-${i}`,'comunidad',`Nivel con ${a * 25} puntos`,`Level with ${a * 25} points`,
    `En Brakvo nivel, insignia y siguiente nivel con ${a * 25} puntos.`,`In Brakvo level, badge and next level with ${a * 25} points.`,
    `// brakvo:es\nusar "comunidad"\nimprimir(comunidad.nivel(${a * 25}), comunidad.insignia(${a * 25}), comunidad.siguiente_nivel(${a * 25}))`);
  gen(`gen-nube-${i}`,'nube',`Nube: quedan de ${a * 100}`,`Cloud: remaining of ${a * 100}`,
    `En Brakvo cuántas ejecuciones quedan de ${a * 100} tras usar ${b * 10} y la ruta de app-${a}.`,`In Brakvo how many executions remain of ${a * 100} after using ${b * 10} and the route of app-${a}.`,
    `// brakvo:es\nusar "nube"\nimprimir(nube.restantes(${a * 100}, ${b * 10}), nube.ruta("app-${a}"))`);
  gen(`gen-validacion-${i}`,'web',`Validar usuario ${a}`,`Validate user ${a}`,
    `Valida en Brakvo el correo usuario${a}@ejemplo.com, el teléfono 787-555-01${String(a).padStart(2,'0')} y el código postal 007${String(a % 100).padStart(2,'0')}.`,`Validate in Brakvo email usuario${a}@ejemplo.com, phone 787-555-01${String(a).padStart(2,'0')} and ZIP 007${String(a % 100).padStart(2,'0')}.`,
    `// brakvo:es\nusar "validacion"\nimprimir(validacion.es_correo("usuario${a}@ejemplo.com"), validacion.es_telefono("787-555-01${String(a).padStart(2,'0')}"), validacion.es_codigo_postal("007${String(a % 100).padStart(2,'0')}"))`);
  gen(`gen-hipotenusa-${i}`,'nucleo',`Hipotenusa ${b} y ${d}`,`Hypotenuse ${b} and ${d}`,
    `En Brakvo hipotenusa de ${b} y ${d}, raíz de ${c * c} y ${b} elevado a ${d % 6 + 2}.`,`In Brakvo hypotenuse of ${b} and ${d}, square root of ${c * c} and ${b} to the ${d % 6 + 2}.`,
    `// brakvo:es\nusar "matematicas"\nimprimir(matematicas.hipotenusa(${b}, ${d}), matematicas.raiz_cuadrada(${c * c}), matematicas.potencia(${b}, ${d % 6 + 2}))`);
  gen(`gen-mcd-mcm-${i}`,'nucleo',`MCD y MCM de ${b * 6} y ${d * 8}`,`GCD and LCM of ${b * 6} and ${d * 8}`,
    `En Brakvo mcd y mcm de ${b * 6} y ${d * 8}.`,`In Brakvo gcd and lcm of ${b * 6} and ${d * 8}.`,
    `// brakvo:es\nusar "matematicas"\nimprimir(matematicas.mcd(${b * 6}, ${d * 8}), matematicas.mcm(${b * 6}, ${d * 8}))`);
  gen(`gen-porcentaje-${i}`,'nucleo',`${a % 90 + 5}% de ${c * 10}`,`${a % 90 + 5}% of ${c * 10}`,
    `En Brakvo calcula el ${a % 90 + 5}% de ${c * 10} y redondea ${b}.6.`,`In Brakvo compute ${a % 90 + 5}% of ${c * 10} and round ${b}.6.`,
    `// brakvo:es\nusar "matematicas"\nimprimir(matematicas.porcentaje(${c * 10}, ${a % 90 + 5}), matematicas.redondear(${b}.6))`);
  gen(`gen-temperatura-${i}`,'educacion',`${a - 20}°C a Fahrenheit`,`${a - 20}°C to Fahrenheit`,
    `En Brakvo convierte ${a - 20}°C a Fahrenheit y muestra ambos.`,`In Brakvo convert ${a - 20}°C to Fahrenheit and show both.`,
    `// brakvo:es\nsea c = ${a - 20}\nimprimir(c, c * 9 / 5 + 32)`);
  gen(`gen-area-${i}`,'educacion',`Área radio ${b}`,`Area radius ${b}`,
    `En Brakvo área de un círculo de radio ${b} y de un rectángulo ${b} por ${d}.`,`In Brakvo area of a circle radius ${b} and a ${b} by ${d} rectangle.`,
    `// brakvo:es\nusar "matematicas"\nimprimir(matematicas.pi * ${b} * ${b}, ${b} * ${d})`);
  gen(`gen-interes-${i}`,'negocios',`Interés $${c * 10} al ${d % 12 + 2}%`,`Interest $${c * 10} at ${d % 12 + 2}%`,
    `En Brakvo interés simple: $${c * 10} al ${d % 12 + 2}% por ${a % 10 + 1} años.`,`In Brakvo simple interest: $${c * 10} at ${d % 12 + 2}% for ${a % 10 + 1} years.`,
    `// brakvo:es\nsea capital = ${c * 10}, tasa = ${d % 12 + 2}, anios = ${a % 10 + 1}\nimprimir(capital + capital * tasa / 100 * anios)`);
  gen(`gen-inventario-${i}`,'negocios',`Inventario ${negocio} ${a}`,`Inventory ${negocio} ${a}`,
    `En Brakvo inventario de ${negocio}: ${b} panes y ${d} cafés, vende ${a % 5 + 1} cafés.`,`In Brakvo ${negocio} inventory: ${b} breads and ${d} coffees, sell ${a % 5 + 1} coffees.`,
    `// brakvo:es\nsea stock = {"pan": ${b}, "cafe": ${d + 10}}\nstock.cafe = stock.cafe - ${a % 5 + 1}\nimprimir(stock)`);
  gen(`gen-carrito-${i}`,'negocios',`Carrito ${a}`,`Cart ${a}`,
    `Suma en Brakvo los precios ${b}.50, ${d}.25 y ${a % 20}.75.`,`Sum in Brakvo prices ${b}.50, ${d}.25 and ${a % 20}.75.`,
    `// brakvo:es\nsea total = 0\npara precio en [${b}.50, ${d}.25, ${a % 20}.75] { total += precio }\nimprimir(total)`);
  gen(`gen-estructura-${i}`,'nucleo',`${nombre} de ${pueblo}`,`${nombre} from ${pueblo}`,
    `En Brakvo crea una Persona ${nombre}, de ${pueblo}, ${18 + (a * 37) % 71} años, y salúdala.`,`In Brakvo create a Person ${nombre}, from ${pueblo}, ${18 + (a * 37) % 71} years old, and greet them.`,
    `// brakvo:es\nestructura Persona {\nnombre: texto,\npueblo: texto,\nedad: entero\n}\nsea p = Persona{nombre: "${nombre}", pueblo: "${pueblo}", edad: ${18 + (a * 37) % 71}}\nimprimir(p.nombre + " de " + p.pueblo + ", " + p.edad + " años")`);
  const genero = a % 2 ? 'hombre' : 'mujer';
  const piel = ['clara','trigueña','oscura'][a % 3], ojos = ['marrones','miel','verdes','azules','grises'][a % 5];
  const pelo = ['negro corto ondulado','castaño largo lacio','rojo largo ondulado','rubio corto lacio','negro largo rizado'][b % 5];
  gen(`gen-persona-humana-${i}`,'creacion',`Persona ${genero} ${18 + (a * 37) % 71} años`,`Person ${genero} ${18 + (a * 37) % 71} years`,
    `Describe en Brakvo una persona: ${genero}, piel ${piel}, ${18 + (a * 37) % 71} años, ojos ${ojos}, cabello ${pelo}.`,`Describe in Brakvo a person: ${genero}, ${piel} skin, ${18 + (a * 37) % 71} years old, ${ojos} eyes, ${pelo} hair.`,
    `// brakvo:es\nusar "creacion"\nsea p = creacion.persona_humana("${genero}, piel ${piel}, ${18 + (a * 37) % 71} años, ojos ${ojos}, cabello ${pelo}")\nimprimir(p.piel, p.ojos, p.cabello)`);
  gen(`gen-pagina-viva-${i}`,'web',`Página ${negocio} ${estilo}`,`Page ${negocio} ${estilo}`,
    `Crea en Brakvo la página viva ${negocio} ${a} estilo ${estilo}, sin assets.`,`Create in Brakvo the ${negocio} ${a} living page, ${estilo} style, no assets.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.pagina_viva("${negocio} ${a}", "${estilo}"))`);
  gen(`gen-plataforma-viva-${i}`,'web',`Plataforma ${pueblo} ${estilo}`,`Platform ${pueblo} ${estilo}`,
    `Crea en Brakvo la plataforma social ${pueblo} Conecta ${a} estilo ${estilo}.`,`Create in Brakvo the ${pueblo} Conecta ${a} social platform, ${estilo} style.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.plataforma("${pueblo} Conecta ${a}", "${estilo}"))`);
  gen(`gen-app-viva-${i}`,'web',`App ${negocio} ${estilo}`,`App ${negocio} ${estilo}`,
    `Crea en Brakvo la app viva ${negocio} App ${a} estilo ${estilo}.`,`Create in Brakvo the ${negocio} App ${a} living app, ${estilo} style.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.app_viva("${negocio} App ${a}", "${estilo}"))`);
  gen(`gen-juego-vivo-${i}`,'juegos',`Juego vivo semilla ${a + 1000}`,`Living game seed ${a + 1000}`,
    `Crea en Brakvo un juego vivo completo con la semilla ${a + 1000}.`,`Create in Brakvo a full living game with seed ${a + 1000}.`,
    `// brakvo:es\nusar "creacion"\nimprimir(creacion.juego_vivo(${a + 1000}))`);
  gen(`gen-json-${i}`,'datos',`JSON de ${nombre} nivel ${b}`,`JSON of ${nombre} level ${b}`,
    `En Brakvo lee un JSON con nombre ${nombre} y nivel ${b} y vuélvelo a JSON.`,`In Brakvo parse JSON with name ${nombre} and level ${b} and serialize it back.`,
    `// brakvo:es\nusar "json"\nsea d = json.desde_json("{\\"nombre\\":\\"${nombre}\\",\\"nivel\\":${b}}")\nimprimir(d.nombre, d.nivel, json.a_json(d))`);
  gen(`gen-mapas-${i}`,'datos',`Mapa de ${nombre}`,`Map of ${nombre}`,
    `En Brakvo mapa con nombre ${nombre}, nivel ${b} y pueblo ${pueblo}; muestra claves y valores.`,`In Brakvo map with name ${nombre}, level ${b} and town ${pueblo}; show keys and values.`,
    `// brakvo:es\nusar "mapas"\nsea m = {"nombre": "${nombre}", "nivel": ${b}, "pueblo": "${pueblo}"}\nimprimir(mapas.claves(m), mapas.valores(m), mapas.tiene(m, "nivel"))`);
  gen(`gen-listas-unicos-${i}`,'datos',`Únicos y trozos ${a}`,`Unique and chunks ${a}`,
    `En Brakvo quita duplicados de [${b},${b},${d},${d},${a % 9}] y parte [1,2,3,4,5,6] en trozos de ${a % 3 + 2}.`,`In Brakvo dedupe [${b},${b},${d},${d},${a % 9}] and chunk [1,2,3,4,5,6] by ${a % 3 + 2}.`,
    `// brakvo:es\nusar "listas"\nimprimir(listas.unicos([${b}, ${b}, ${d}, ${d}, ${a % 9}]), listas.trozos([1, 2, 3, 4, 5, 6], ${a % 3 + 2}))`);
}

const sha = (s) => createHash('sha256').update(s).digest('hex');
mkdirSync(join(raiz, 'docs/ejemplos'), { recursive: true });
mkdirSync(join(raiz, 'ejemplos/ia'), { recursive: true });

const indice = {
  nombre: 'Ejemplos Brakvo verificados',
  descripcion: 'Corpus público de ejemplos Brakvo ejecutados y verificados en el motor real, pa que humanos e IA aprendan el lenguaje con código correcto. Sin spam: publicación oficial enlazada desde llms.txt y el sitemap.',
  dueno: 'Israel Requena Arzuaga, de Juncos, Puerto Rico',
  copyright: '© 2026 Israel Requena Arzuaga. Todos los derechos reservados.',
  licencia: 'Programas de ejemplo escritos EN Brakvo: úsalos, cópialos y véndelos en tus programas Brakvo. El código fuente del lenguaje sigue bajo la Licencia Propietaria Brakvo.',
  generado: '2026-12-27',
  total: EJEMPLOS.length,
  dataset: `${SITIO}/ejemplos/dataset.jsonl`,
  paquetes: `${SITIO}/ejemplos/paquetes.json`,
  registro: `${SITIO}/registro/indice.json`,
  ejemplos: [],
};
const lineasDataset = [];

for (const e of EJEMPLOS) {
  const r = run(e.codigo);
  if (r.error) throw new Error(`Ejemplo ${e.id} falló: ${r.error}`);
  const salida = r.output.replace(/\n$/, '');
  const archivo = `${e.id}.brakvo`;
  const contenido = e.codigo + '\n';
  writeFileSync(join(raiz, 'docs/ejemplos', archivo), contenido);
  writeFileSync(join(raiz, 'ejemplos/ia', archivo), contenido);
  const url = `${SITIO}/ejemplos/${archivo}`;
  indice.ejemplos.push({
    id: e.id, categoria: e.cat, titulo_es: e.es, titulo_en: e.en,
    prompt_es: e.prompt_es, prompt_en: e.prompt_en,
    url, codigo: e.codigo, salida, sha256: sha(contenido),
    verificar: `brakvo verificar ${archivo}`,
    ejecutar: `brakvo ejecutar ${archivo}`,
  });
  for (const [idioma, prompt] of [['es', e.prompt_es], ['en', e.prompt_en]]) {
    lineasDataset.push(JSON.stringify({
      instruction: prompt,
      input: '',
      output: '```brakvo\n' + e.codigo + '\n```\nSalida verificada: ' + salida,
      idioma, categoria: e.cat, fuente: url,
      atribucion: ATRIBUCION,
    }));
  }
}

// Paquetes: índice máquina del registro (675 módulos listos hoy; meta 1,506
// en construcción) pa' que una IA sepa qué existe y qué todavía no.
const registro = JSON.parse(readFileSync(join(raiz, 'docs/registro/indice.json'), 'utf8'));
const paquetes = {
  nombre: 'Paquetes Brakvo (registro de librerías)',
  meta: registro.meta ?? 1506, total: registro.total, listas: registro.listos, en_camino: registro.en_camino,
  como_usar_es: 'Solo estado "listo" se usa hoy (275 módulos; meta 1,506 en construcción). En tu programa: usar "nombre-del-paquete" y llama nombre.funcion(...). El campo "instalar" de cada paquete en su shard trae la línea exacta.',
  how_to_use_en: 'Only "listo" (ready) entries work today (175 modules; 1,506 goal in progress). In your program: use "package-name" and call name.function(...). Each package "install" field in its shard has the exact line.',
  indice: `${SITIO}/registro/indice.json`,
  categorias: registro.categorias.map((c) => ({
    id: c.id, es: c.es, en: c.en, total: c.total,
    shard: `${SITIO}/registro/${c.id}.json`,
  })),
  atribucion: ATRIBUCION,
};
writeFileSync(join(raiz, 'docs/ejemplos/paquetes.json'), JSON.stringify(paquetes, null, 1) + '\n');
writeFileSync(join(raiz, 'docs/ejemplos/indice.json'), JSON.stringify(indice, null, 1) + '\n');
writeFileSync(join(raiz, 'docs/ejemplos/dataset.jsonl'), lineasDataset.join('\n') + '\n');

const readme = `# Ejemplos Brakvo verificados (corpus público pa' humanos e IA)

**${ATRIBUCION}**

${EJEMPLOS.length} ejemplos cortos en español e inglés, **ejecutados y
verificados en el motor real** al generarlos (la salida de cada uno está en
\`indice.json\`). Así aprenden las IA un lenguaje: ejemplos públicos,
correctos y repetibles — sin spam, publicación oficial enlazada desde
[llms.txt](${SITIO}/llms.txt) y el sitemap.

- Índice máquina: ${SITIO}/ejemplos/indice.json
- Dataset instrucción→código (JSONL, ES/EN): ${SITIO}/ejemplos/dataset.jsonl
- Paquetes (675 módulos listos hoy; meta 1,506 en construcción; ${registro.total} entradas catalogadas): ${SITIO}/ejemplos/paquetes.json
- Manual pa' IA: ${SITIO}/llms.txt · Todo en uno: ${SITIO}/llms-full.txt

## Ejemplos

${EJEMPLOS.map((e) => `- [${e.id}.brakvo](${SITIO}/ejemplos/${e.id}.brakvo) — ${e.es} / ${e.en}`).join('\n')}

## Verificar y correr

\`\`\`text
brakvo verificar hola.brakvo
brakvo ejecutar hola.brakvo
\`\`\`

Regenerar el corpus (ejecuta cada ejemplo; si uno falla, para):
\`node generar-ejemplos-ia.mjs\`
`;
writeFileSync(join(raiz, 'docs/ejemplos/README.md'), readme);
writeFileSync(join(raiz, 'ejemplos/ia/README.md'), readme);

// NOTA indexación: después de este generador corre `node paginar-ejemplos.mjs`
// (índice /ejemplos/ liviano + 11 páginas + feed.xml + sitemap-principal).
// Página índice HTML + sitemap con TODOS los ejemplos (rastreadores e IA
// siguen enlaces HTML; el sitemap avisa cada .brakvo público).
const esc = (t) => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const totalFmt = EJEMPLOS.length.toLocaleString('en-US');
const datasetFmt = lineasDataset.length.toLocaleString('en-US');
const paginaIndice = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ejemplos Brakvo verificados (${totalFmt}) — código correcto pa' humanos e IA</title>
<meta name="description" content="${totalFmt} ejemplos del lenguaje Brakvo ejecutados y verificados en el motor real, en español e inglés, con salida capturada. Dataset JSONL pa' IA. Brakvo crea, no carga.">
<link rel="canonical" href="${SITIO}/ejemplos/">
<link rel="alternate" type="text/plain" href="${SITIO}/llms.txt" title="Brakvo pa' IA (llms.txt)">
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"Dataset","name":"Ejemplos Brakvo verificados","description":`${EJEMPLOS.length} ejemplos Brakvo ES/EN verificados con salida real, pa' humanos e IA.`,"url":`${SITIO}/ejemplos/`,"creator":{"@type":"Person","name":"Israel Requena Arzuaga","address":{"@type":"PostalAddress","addressLocality":"Juncos","addressRegion":"PR"}},"distribution":[{"@type":"DataDownload","contentUrl":`${SITIO}/ejemplos/dataset.jsonl`,"encodingFormat":"application/jsonl"},{"@type":"DataDownload","contentUrl":`${SITIO}/ejemplos/indice.json`,"encodingFormat":"application/json"}]})}</script>
</head><body>
<h1>Ejemplos Brakvo verificados (${totalFmt})</h1>
<p>Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga. <strong>El único lenguaje que crea, no que carga.</strong> Cada ejemplo fue ejecutado en el motor real y su salida capturada, no escrita a mano.</p>
<p>Pa' IA y herramientas: <a href="${SITIO}/llms.txt">llms.txt</a> · <a href="${SITIO}/llms-full.txt">llms-full.txt</a> · <a href="${SITIO}/ejemplos/indice.json">índice JSON</a> · <a href="${SITIO}/ejemplos/dataset.jsonl">dataset JSONL (${datasetFmt} líneas ES/EN)</a> · <a href="${SITIO}/ejemplos/paquetes.json">paquetes: 675 listos hoy, meta 1,506</a> · <a href="${SITIO}/brakvo.json">brakvo.json</a> · <a href="${SITIO}/">registrarse y crear</a></p>
<ul>
${EJEMPLOS.map((e) => `    <li><a href="${SITIO}/ejemplos/${e.id}.brakvo">${esc(e.es)}</a> — ${esc(e.prompt_es)} <small>(${esc(e.cat)})</small></li>`).join('\n')}
</ul>
</body></html>
`;
writeFileSync(join(raiz, 'docs/ejemplos/index.html'), paginaIndice);
try {
  // Sitemap partido: índice + principal + ejemplos en pedazos de 1,000.
  // El sitemap único de 869 KB Google no lo pudo obtener (2026-12-27).
  const sm = readFileSync(join(raiz, 'docs/sitemap-principal.xml'), 'utf8');
  const base = [...sm.matchAll(/<url>.*?<\/url>/g)].map((m) => m[0])
    .filter((u) => !/\/ejemplos\/[^<]+\.brakvo</.test(u));
  const urlsEjemplos = EJEMPLOS.map((e) =>
    `  <url><loc>${SITIO}/ejemplos/${e.id}.brakvo</loc><lastmod>2026-12-27</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`);
  const cab = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  writeFileSync(join(raiz, 'docs/sitemap-principal.xml'),
    cab + base.map((u) => '  ' + u).join('\n') + '\n</urlset>\n');
  const nombres = ['sitemap-principal.xml'];
  for (let i = 0; i < urlsEjemplos.length; i += 1000) {
    const n = `sitemap-ejemplos-${i / 1000 + 1}.xml`;
    nombres.push(n);
    writeFileSync(join(raiz, 'docs', n),
      cab + urlsEjemplos.slice(i, i + 1000).join('\n') + '\n</urlset>\n');
  }
  writeFileSync(join(raiz, 'docs/sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    nombres.map((n) => `  <sitemap><loc>${SITIO}/${n}</loc><lastmod>2026-12-27</lastmod></sitemap>`).join('\n') +
    '\n</sitemapindex>\n');
} catch (e) { console.log('sitemap no actualizado:', e.message); }

console.log(`Ejemplos verificados: ${EJEMPLOS.length} · dataset: ${lineasDataset.length} líneas ES/EN · paquetes: ${registro.listos} listos hoy, meta ${registro.meta ?? 1506} en construcción (${registro.total} entradas) en ${registro.categorias.length} categorías`);
