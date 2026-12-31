/* Pruebas tanda-09: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 775, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1506, 'catálogo total 1506');
const SONDAS = {
 "suavizado-cubico-salida": [
  "imprimir(entero(suavizado_cubico_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_cubic.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-cubico-ambos": [
  "imprimir(entero(suavizado_cubico_ambos.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_in_out_cubic.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-seno-entrada": [
  "imprimir(entero(suavizado_seno_entrada.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_in_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-seno-salida": [
  "imprimir(entero(suavizado_seno_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-seno-ambos": [
  "imprimir(entero(suavizado_seno_ambos.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_in_out_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-exponencial-salida": [
  "imprimir(entero(suavizado_exponencial_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_expo.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-circular-salida": [
  "imprimir(entero(suavizado_circular_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_circ.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-rebote-salida": [
  "imprimir(entero(suavizado_rebote_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_bounce.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-elastico-salida": [
  "imprimir(entero(suavizado_elastico_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_elastic.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "suavizado-retroceso-salida": [
  "imprimir(entero(suavizado_retroceso_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ease_out_back.apply(0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-circulo": [
  "imprimir(entero(figura_circulo.area(1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(circle_figure.area(1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-elipse": [
  "imprimir(entero(figura_elipse.area(5, 3) * 1000000 + 0.5) / 1000000.0)",
  "print(int(ellipse_figure.area(5, 3) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-triangulo-equilatero": [
  "imprimir(entero(figura_triangulo_equilatero.area(2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(equilateral_triangle_figure.area(2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-rectangulo": [
  "imprimir(entero(figura_rectangulo.diagonal(3, 4) * 1000000 + 0.5) / 1000000.0)",
  "print(int(rectangle_figure.diagonal(3, 4) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-rombo": [
  "imprimir(entero(figura_rombo.area(6, 8) * 1000000 + 0.5) / 1000000.0)",
  "print(int(rhombus_figure.area(6, 8) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-trapecio": [
  "imprimir(entero(figura_trapecio.area(10, 6, 4) * 1000000 + 0.5) / 1000000.0)",
  "print(int(trapezoid_figure.area(10, 6, 4) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-pentagono-regular": [
  "imprimir(entero(figura_pentagono_regular.area(1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(regular_pentagon_figure.area(1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-hexagono-regular": [
  "imprimir(entero(figura_hexagono_regular.area(2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(regular_hexagon_figure.area(2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-octagono-regular": [
  "imprimir(entero(figura_octagono_regular.area(1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(regular_octagon_figure.area(1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "figura-sector-circular": [
  "imprimir(entero(figura_sector_circular.area(2, 90) * 1000000 + 0.5) / 1000000.0)",
  "print(int(circular_sector_figure.area(2, 90) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-esfera": [
  "imprimir(entero(solido_esfera.volumen(3) * 1000000 + 0.5) / 1000000.0)",
  "print(int(sphere_solid.volume(3) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-cilindro": [
  "imprimir(entero(solido_cilindro.volumen(2, 5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(cylinder_solid.volume(2, 5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-cono": [
  "imprimir(entero(solido_cono.volumen(3, 4) * 1000000 + 0.5) / 1000000.0)",
  "print(int(cone_solid.volume(3, 4) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-cubo": [
  "imprimir(entero(solido_cubo.volumen(2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(cube_solid.volume(2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-piramide-cuadrada": [
  "imprimir(entero(solido_piramide_cuadrada.volumen(6, 4) * 1000000 + 0.5) / 1000000.0)",
  "print(int(square_pyramid_solid.volume(6, 4) * 1000000 + 0.5) / 1000000.0)"
 ],
 "solido-toro": [
  "imprimir(entero(solido_toro.volumen(3, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(torus_solid.volume(3, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-millas-kilometros": [
  "imprimir(entero(conversion_millas_kilometros.convertir(10) * 1000000 + 0.5) / 1000000.0)",
  "print(int(miles_to_kilometers.convert(10) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-pies-metros": [
  "imprimir(entero(conversion_pies_metros.convertir(10) * 1000000 + 0.5) / 1000000.0)",
  "print(int(feet_to_meters.convert(10) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-pulgadas-centimetros": [
  "imprimir(entero(conversion_pulgadas_centimetros.convertir(10) * 1000000 + 0.5) / 1000000.0)",
  "print(int(inches_to_centimeters.convert(10) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-libras-kilogramos": [
  "imprimir(entero(conversion_libras_kilogramos.convertir(10) * 1000000 + 0.5) / 1000000.0)",
  "print(int(pounds_to_kilograms.convert(10) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-galones-litros": [
  "imprimir(entero(conversion_galones_litros.convertir(10) * 1000000 + 0.5) / 1000000.0)",
  "print(int(gallons_to_liters.convert(10) * 1000000 + 0.5) / 1000000.0)"
 ],
 "conversion-fahrenheit-celsius": [
  "imprimir(entero(conversion_fahrenheit_celsius.convertir(98.6) * 1000000 + 0.5) / 1000000.0)",
  "print(int(fahrenheit_to_celsius.convert(98.6) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-normal": [
  "imprimir(entero(distribucion_normal.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(normal_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-exponencial": [
  "imprimir(entero(distribucion_exponencial.acumulada(0.5, 2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(exponential_distribution.cdf(0.5, 2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-poisson": [
  "imprimir(entero(distribucion_poisson.densidad(2, 2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(poisson_distribution.pdf(2, 2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-uniforme": [
  "imprimir(entero(distribucion_uniforme.acumulada(3, 2, 6) * 1000000 + 0.5) / 1000000.0)",
  "print(int(uniform_distribution.cdf(3, 2, 6) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-laplace": [
  "imprimir(entero(distribucion_laplace.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(laplace_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-logistica": [
  "imprimir(entero(distribucion_logistica.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(logistic_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-cauchy": [
  "imprimir(entero(distribucion_cauchy.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(cauchy_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-weibull": [
  "imprimir(entero(distribucion_weibull.media(2, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(weibull_distribution.mean(2, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-gamma": [
  "imprimir(entero(distribucion_gamma.acumulada(1, 2, 1) * 1000000 + 0.5) / 1000000.0)",
  "print(int(gamma_distribution.cdf(1, 2, 1) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-beta": [
  "imprimir(entero(distribucion_beta.acumulada(0.25, 2, 2) * 1000000 + 0.5) / 1000000.0)",
  "print(int(beta_distribution.cdf(0.25, 2, 2) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-geometrica": [
  "imprimir(entero(distribucion_geometrica.acumulada(3, 0.5) * 1000000 + 0.5) / 1000000.0)",
  "print(int(geometric_distribution.cdf(3, 0.5) * 1000000 + 0.5) / 1000000.0)"
 ],
 "distribucion-pareto": [
  "imprimir(entero(distribucion_pareto.acumulada(2, 1, 3) * 1000000 + 0.5) / 1000000.0)",
  "print(int(pareto_distribution.cdf(2, 1, 3) * 1000000 + 0.5) / 1000000.0)"
 ],
 "cifrado-cesar-1": [
  "imprimir(cifrado_cesar_1.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_1.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-2": [
  "imprimir(cifrado_cesar_2.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_2.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-3": [
  "imprimir(cifrado_cesar_3.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_3.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-4": [
  "imprimir(cifrado_cesar_4.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_4.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-5": [
  "imprimir(cifrado_cesar_5.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_5.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-6": [
  "imprimir(cifrado_cesar_6.cifrar(\"Hola PR\"))",
  "print(caesar_cipher_6.encrypt(\"Hola PR\"))"
 ],
 "cifrado-cesar-7": [
  "imprimir(cifrado_cesar_7.cifrar(\"Hola\"))",
  "print(caesar_cipher_7.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-8": [
  "imprimir(cifrado_cesar_8.cifrar(\"Hola\"))",
  "print(caesar_cipher_8.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-9": [
  "imprimir(cifrado_cesar_9.cifrar(\"Hola\"))",
  "print(caesar_cipher_9.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-10": [
  "imprimir(cifrado_cesar_10.cifrar(\"Hola\"))",
  "print(caesar_cipher_10.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-11": [
  "imprimir(cifrado_cesar_11.cifrar(\"Hola\"))",
  "print(caesar_cipher_11.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-12": [
  "imprimir(cifrado_cesar_12.cifrar(\"Hola\"))",
  "print(caesar_cipher_12.encrypt(\"Hola\"))"
 ],
 "cifrado-cesar-13": [
  "imprimir(cifrado_cesar_13.cifrar(\"Hola\"))",
  "print(caesar_cipher_13.encrypt(\"Hola\"))"
 ],
 "codificacion-base32": [
  "imprimir(codificacion_base32.codificar(\"Hola\"))",
  "print(base32_encoding.encode(\"Hola\"))"
 ],
 "codificacion-base58": [
  "imprimir(codificacion_base58.codificar(\"Hola\"))",
  "print(base58_encoding.encode(\"Hola\"))"
 ],
 "codificacion-base62": [
  "imprimir(codificacion_base62.codificar(\"Hola\"))",
  "print(base62_encoding.encode(\"Hola\"))"
 ],
 "codificacion-base64": [
  "imprimir(codificacion_base64.codificar(\"Hola\"))",
  "print(base64_encoding.encode(\"Hola\"))"
 ],
 "codificacion-base85": [
  "imprimir(codificacion_base85.codificar(\"Hola\"))",
  "print(base85_encoding.encode(\"Hola\"))"
 ],
 "codificacion-base45": [
  "imprimir(codificacion_base45.codificar(\"Hola\"))",
  "print(base45_encoding.encode(\"Hola\"))"
 ],
 "codigo-morse": [
  "imprimir(codigo_morse.codificar(\"SOS\"))",
  "print(morse_code.encode(\"SOS\"))"
 ],
 "texto-binario": [
  "imprimir(texto_binario.codificar(\"Hola\"))",
  "print(binary_text.encode(\"Hola\"))"
 ],
 "texto-hexadecimal": [
  "imprimir(texto_hexadecimal.codificar(\"Hola\"))",
  "print(hex_text.encode(\"Hola\"))"
 ],
 "texto-octal": [
  "imprimir(texto_octal.codificar(\"Hola\"))",
  "print(octal_text.encode(\"Hola\"))"
 ],
 "codificacion-url": [
  "imprimir(codificacion_url.codificar(\"hola mundo\"))",
  "print(url_encoding.encode(\"hola mundo\"))"
 ],
 "entidades-html": [
  "imprimir(entidades_html.codificar(\"<b>Hola</b>\"))",
  "print(html_entities.encode(\"<b>Hola</b>\"))"
 ],
 "cifrado-rot47": [
  "imprimir(cifrado_rot47.codificar(\"Hola\"))",
  "print(rot47_cipher.encode(\"Hola\"))"
 ],
 "cifrado-atbash": [
  "imprimir(cifrado_atbash.codificar(\"Hola\"))",
  "print(atbash_cipher.encode(\"Hola\"))"
 ],
 "texto-braille": [
  "imprimir(texto_braille.codificar(\"hola\"))",
  "print(braille_text.encode(\"hola\"))"
 ],
 "texto-leet": [
  "imprimir(texto_leet.codificar(\"leet\"))",
  "print(leet_text.encode(\"leet\"))"
 ],
 "cifrado-vigenere": [
  "imprimir(cifrado_vigenere.codificar(\"HOLA\", \"CLAVE\"))",
  "print(vigenere_cipher.encode(\"HOLA\", \"CLAVE\"))"
 ],
 "cifrado-afin": [
  "imprimir(cifrado_afin.codificar(\"HOLA\", 5, 8))",
  "print(affine_cipher.encode(\"HOLA\", 5, 8))"
 ],
 "caso-camel": [
  "imprimir(caso_camel.convertir(\"hola mundo cruel\"))",
  "print(camel_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-pascal": [
  "imprimir(caso_pascal.convertir(\"hola mundo cruel\"))",
  "print(pascal_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-kebab": [
  "imprimir(caso_kebab.convertir(\"hola mundo cruel\"))",
  "print(kebab_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-serpiente": [
  "imprimir(caso_serpiente.convertir(\"hola mundo cruel\"))",
  "print(snake_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-constante": [
  "imprimir(caso_constante.convertir(\"hola mundo cruel\"))",
  "print(constant_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-titulo": [
  "imprimir(caso_titulo.convertir(\"hola mundo cruel\"))",
  "print(title_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-oracion": [
  "imprimir(caso_oracion.convertir(\"hola mundo cruel\"))",
  "print(sentence_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-alternado": [
  "imprimir(caso_alternado.convertir(\"hola mundo cruel\"))",
  "print(alternating_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-invertido": [
  "imprimir(caso_invertido.convertir(\"hola mundo cruel\"))",
  "print(swap_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-tren": [
  "imprimir(caso_tren.convertir(\"hola mundo cruel\"))",
  "print(train_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-punto": [
  "imprimir(caso_punto.convertir(\"hola mundo cruel\"))",
  "print(dot_case.convert(\"hola mundo cruel\"))"
 ],
 "caso-ruta": [
  "imprimir(caso_ruta.convertir(\"hola mundo cruel\"))",
  "print(path_case.convert(\"hola mundo cruel\"))"
 ],
 "validador-isbn-10": [
  "imprimir(validador_isbn_10.formatear(\"0306406152\"))",
  "print(isbn_10_validator.format(\"0306406152\"))"
 ],
 "validador-isbn-13": [
  "imprimir(validador_isbn_13.formatear(\"9780306406157\"))",
  "print(isbn_13_validator.format(\"9780306406157\"))"
 ],
 "validador-issn": [
  "imprimir(validador_issn.formatear(\"03785955\"))",
  "print(issn_validator.format(\"03785955\"))"
 ],
 "validador-imei": [
  "imprimir(validador_imei.formatear(\"490154203237518\"))",
  "print(imei_validator.format(\"490154203237518\"))"
 ],
 "validador-mac": [
  "imprimir(validador_mac.formatear(\"aa-bb-cc-dd-ee-ff\"))",
  "print(mac_address_validator.format(\"aa-bb-cc-dd-ee-ff\"))"
 ],
 "validador-uuid": [
  "imprimir(validador_uuid.formatear(\"550E8400E29B41D4A716446655440000\"))",
  "print(uuid_validator.format(\"550E8400E29B41D4A716446655440000\"))"
 ],
 "validador-ipv4": [
  "imprimir(validador_ipv4.formatear(\"192.168.001.1\"))",
  "print(ipv4_validator.format(\"192.168.001.1\"))"
 ],
 "validador-ipv6": [
  "imprimir(validador_ipv6.formatear(\"2001:0db8:0000:0000:0000:ff00:0042:8329\"))",
  "print(ipv6_validator.format(\"2001:0db8:0000:0000:0000:ff00:0042:8329\"))"
 ],
 "validador-iban": [
  "imprimir(validador_iban.formatear(\"gb29nwbk60161331926819\"))",
  "print(iban_validator.format(\"gb29nwbk60161331926819\"))"
 ],
 "validador-vin": [
  "imprimir(validador_vin.formatear(\"1hgcm82633a004352\"))",
  "print(vin_validator.format(\"1hgcm82633a004352\"))"
 ],
 "validador-isin": [
  "imprimir(validador_isin.formatear(\"us0378331005\"))",
  "print(isin_validator.format(\"us0378331005\"))"
 ],
 "validador-ean-8": [
  "imprimir(validador_ean_8.formatear(\"96385074\"))",
  "print(ean_8_validator.format(\"96385074\"))"
 ],
 "validador-doi": [
  "imprimir(validador_doi.formatear(\"10.1000/182\"))",
  "print(doi_validator.format(\"10.1000/182\"))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-09');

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
console.log('100/100 librerías tanda-09 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1506');
