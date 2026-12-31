package main

// Tanda-09: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-09/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda9Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1506 {
		t.Fatalf("catálogo: %d módulos, quiero 1506", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"suavizado-cubico-salida", "ease-out-cubic", "imprimir(entero(suavizado_cubico_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_cubic.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.875"},
		{"suavizado-cubico-ambos", "ease-in-out-cubic", "imprimir(entero(suavizado_cubico_ambos.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_in_out_cubic.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.5"},
		{"suavizado-seno-entrada", "ease-in-sine", "imprimir(entero(suavizado_seno_entrada.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_in_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.292893"},
		{"suavizado-seno-salida", "ease-out-sine", "imprimir(entero(suavizado_seno_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.707107"},
		{"suavizado-seno-ambos", "ease-in-out-sine", "imprimir(entero(suavizado_seno_ambos.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_in_out_sine.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.5"},
		{"suavizado-exponencial-salida", "ease-out-expo", "imprimir(entero(suavizado_exponencial_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_expo.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.96875"},
		{"suavizado-circular-salida", "ease-out-circ", "imprimir(entero(suavizado_circular_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_circ.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.866025"},
		{"suavizado-rebote-salida", "ease-out-bounce", "imprimir(entero(suavizado_rebote_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_bounce.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "0.765625"},
		{"suavizado-elastico-salida", "ease-out-elastic", "imprimir(entero(suavizado_elastico_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_elastic.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "1.015625"},
		{"suavizado-retroceso-salida", "ease-out-back", "imprimir(entero(suavizado_retroceso_salida.aplicar(0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(ease_out_back.apply(0.5) * 1000000 + 0.5) / 1000000.0)", "1.087698"},
		{"figura-circulo", "circle-figure", "imprimir(entero(figura_circulo.area(1) * 1000000 + 0.5) / 1000000.0)", "print(int(circle_figure.area(1) * 1000000 + 0.5) / 1000000.0)", "3.141593"},
		{"figura-elipse", "ellipse-figure", "imprimir(entero(figura_elipse.area(5, 3) * 1000000 + 0.5) / 1000000.0)", "print(int(ellipse_figure.area(5, 3) * 1000000 + 0.5) / 1000000.0)", "47.12389"},
		{"figura-triangulo-equilatero", "equilateral-triangle-figure", "imprimir(entero(figura_triangulo_equilatero.area(2) * 1000000 + 0.5) / 1000000.0)", "print(int(equilateral_triangle_figure.area(2) * 1000000 + 0.5) / 1000000.0)", "1.732051"},
		{"figura-rectangulo", "rectangle-figure", "imprimir(entero(figura_rectangulo.diagonal(3, 4) * 1000000 + 0.5) / 1000000.0)", "print(int(rectangle_figure.diagonal(3, 4) * 1000000 + 0.5) / 1000000.0)", "5"},
		{"figura-rombo", "rhombus-figure", "imprimir(entero(figura_rombo.area(6, 8) * 1000000 + 0.5) / 1000000.0)", "print(int(rhombus_figure.area(6, 8) * 1000000 + 0.5) / 1000000.0)", "24"},
		{"figura-trapecio", "trapezoid-figure", "imprimir(entero(figura_trapecio.area(10, 6, 4) * 1000000 + 0.5) / 1000000.0)", "print(int(trapezoid_figure.area(10, 6, 4) * 1000000 + 0.5) / 1000000.0)", "32"},
		{"figura-pentagono-regular", "regular-pentagon-figure", "imprimir(entero(figura_pentagono_regular.area(1) * 1000000 + 0.5) / 1000000.0)", "print(int(regular_pentagon_figure.area(1) * 1000000 + 0.5) / 1000000.0)", "1.720477"},
		{"figura-hexagono-regular", "regular-hexagon-figure", "imprimir(entero(figura_hexagono_regular.area(2) * 1000000 + 0.5) / 1000000.0)", "print(int(regular_hexagon_figure.area(2) * 1000000 + 0.5) / 1000000.0)", "10.392305"},
		{"figura-octagono-regular", "regular-octagon-figure", "imprimir(entero(figura_octagono_regular.area(1) * 1000000 + 0.5) / 1000000.0)", "print(int(regular_octagon_figure.area(1) * 1000000 + 0.5) / 1000000.0)", "4.828427"},
		{"figura-sector-circular", "circular-sector-figure", "imprimir(entero(figura_sector_circular.area(2, 90) * 1000000 + 0.5) / 1000000.0)", "print(int(circular_sector_figure.area(2, 90) * 1000000 + 0.5) / 1000000.0)", "3.141593"},
		{"solido-esfera", "sphere-solid", "imprimir(entero(solido_esfera.volumen(3) * 1000000 + 0.5) / 1000000.0)", "print(int(sphere_solid.volume(3) * 1000000 + 0.5) / 1000000.0)", "113.097336"},
		{"solido-cilindro", "cylinder-solid", "imprimir(entero(solido_cilindro.volumen(2, 5) * 1000000 + 0.5) / 1000000.0)", "print(int(cylinder_solid.volume(2, 5) * 1000000 + 0.5) / 1000000.0)", "62.831853"},
		{"solido-cono", "cone-solid", "imprimir(entero(solido_cono.volumen(3, 4) * 1000000 + 0.5) / 1000000.0)", "print(int(cone_solid.volume(3, 4) * 1000000 + 0.5) / 1000000.0)", "37.699112"},
		{"solido-cubo", "cube-solid", "imprimir(entero(solido_cubo.volumen(2) * 1000000 + 0.5) / 1000000.0)", "print(int(cube_solid.volume(2) * 1000000 + 0.5) / 1000000.0)", "8"},
		{"solido-piramide-cuadrada", "square-pyramid-solid", "imprimir(entero(solido_piramide_cuadrada.volumen(6, 4) * 1000000 + 0.5) / 1000000.0)", "print(int(square_pyramid_solid.volume(6, 4) * 1000000 + 0.5) / 1000000.0)", "48"},
		{"solido-toro", "torus-solid", "imprimir(entero(solido_toro.volumen(3, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(torus_solid.volume(3, 1) * 1000000 + 0.5) / 1000000.0)", "59.217626"},
		{"conversion-millas-kilometros", "miles-to-kilometers", "imprimir(entero(conversion_millas_kilometros.convertir(10) * 1000000 + 0.5) / 1000000.0)", "print(int(miles_to_kilometers.convert(10) * 1000000 + 0.5) / 1000000.0)", "16.09344"},
		{"conversion-pies-metros", "feet-to-meters", "imprimir(entero(conversion_pies_metros.convertir(10) * 1000000 + 0.5) / 1000000.0)", "print(int(feet_to_meters.convert(10) * 1000000 + 0.5) / 1000000.0)", "3.048"},
		{"conversion-pulgadas-centimetros", "inches-to-centimeters", "imprimir(entero(conversion_pulgadas_centimetros.convertir(10) * 1000000 + 0.5) / 1000000.0)", "print(int(inches_to_centimeters.convert(10) * 1000000 + 0.5) / 1000000.0)", "25.4"},
		{"conversion-libras-kilogramos", "pounds-to-kilograms", "imprimir(entero(conversion_libras_kilogramos.convertir(10) * 1000000 + 0.5) / 1000000.0)", "print(int(pounds_to_kilograms.convert(10) * 1000000 + 0.5) / 1000000.0)", "4.535924"},
		{"conversion-galones-litros", "gallons-to-liters", "imprimir(entero(conversion_galones_litros.convertir(10) * 1000000 + 0.5) / 1000000.0)", "print(int(gallons_to_liters.convert(10) * 1000000 + 0.5) / 1000000.0)", "37.854118"},
		{"conversion-fahrenheit-celsius", "fahrenheit-to-celsius", "imprimir(entero(conversion_fahrenheit_celsius.convertir(98.6) * 1000000 + 0.5) / 1000000.0)", "print(int(fahrenheit_to_celsius.convert(98.6) * 1000000 + 0.5) / 1000000.0)", "37"},
		{"distribucion-normal", "normal-distribution", "imprimir(entero(distribucion_normal.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(normal_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "0.841345"},
		{"distribucion-exponencial", "exponential-distribution", "imprimir(entero(distribucion_exponencial.acumulada(0.5, 2) * 1000000 + 0.5) / 1000000.0)", "print(int(exponential_distribution.cdf(0.5, 2) * 1000000 + 0.5) / 1000000.0)", "0.632121"},
		{"distribucion-poisson", "poisson-distribution", "imprimir(entero(distribucion_poisson.densidad(2, 2) * 1000000 + 0.5) / 1000000.0)", "print(int(poisson_distribution.pdf(2, 2) * 1000000 + 0.5) / 1000000.0)", "0.270671"},
		{"distribucion-uniforme", "uniform-distribution", "imprimir(entero(distribucion_uniforme.acumulada(3, 2, 6) * 1000000 + 0.5) / 1000000.0)", "print(int(uniform_distribution.cdf(3, 2, 6) * 1000000 + 0.5) / 1000000.0)", "0.25"},
		{"distribucion-laplace", "laplace-distribution", "imprimir(entero(distribucion_laplace.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(laplace_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "0.81606"},
		{"distribucion-logistica", "logistic-distribution", "imprimir(entero(distribucion_logistica.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(logistic_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "0.731059"},
		{"distribucion-cauchy", "cauchy-distribution", "imprimir(entero(distribucion_cauchy.acumulada(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(cauchy_distribution.cdf(1, 0, 1) * 1000000 + 0.5) / 1000000.0)", "0.75"},
		{"distribucion-weibull", "weibull-distribution", "imprimir(entero(distribucion_weibull.media(2, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(weibull_distribution.mean(2, 1) * 1000000 + 0.5) / 1000000.0)", "0.886227"},
		{"distribucion-gamma", "gamma-distribution", "imprimir(entero(distribucion_gamma.acumulada(1, 2, 1) * 1000000 + 0.5) / 1000000.0)", "print(int(gamma_distribution.cdf(1, 2, 1) * 1000000 + 0.5) / 1000000.0)", "0.264241"},
		{"distribucion-beta", "beta-distribution", "imprimir(entero(distribucion_beta.acumulada(0.25, 2, 2) * 1000000 + 0.5) / 1000000.0)", "print(int(beta_distribution.cdf(0.25, 2, 2) * 1000000 + 0.5) / 1000000.0)", "0.15625"},
		{"distribucion-geometrica", "geometric-distribution", "imprimir(entero(distribucion_geometrica.acumulada(3, 0.5) * 1000000 + 0.5) / 1000000.0)", "print(int(geometric_distribution.cdf(3, 0.5) * 1000000 + 0.5) / 1000000.0)", "0.875"},
		{"distribucion-pareto", "pareto-distribution", "imprimir(entero(distribucion_pareto.acumulada(2, 1, 3) * 1000000 + 0.5) / 1000000.0)", "print(int(pareto_distribution.cdf(2, 1, 3) * 1000000 + 0.5) / 1000000.0)", "0.875"},
		{"cifrado-cesar-1", "caesar-cipher-1", "imprimir(cifrado_cesar_1.cifrar(\"Hola PR\"))", "print(caesar_cipher_1.encrypt(\"Hola PR\"))", "Ipmb QS"},
		{"cifrado-cesar-2", "caesar-cipher-2", "imprimir(cifrado_cesar_2.cifrar(\"Hola PR\"))", "print(caesar_cipher_2.encrypt(\"Hola PR\"))", "Jqnc RT"},
		{"cifrado-cesar-3", "caesar-cipher-3", "imprimir(cifrado_cesar_3.cifrar(\"Hola PR\"))", "print(caesar_cipher_3.encrypt(\"Hola PR\"))", "Krod SU"},
		{"cifrado-cesar-4", "caesar-cipher-4", "imprimir(cifrado_cesar_4.cifrar(\"Hola PR\"))", "print(caesar_cipher_4.encrypt(\"Hola PR\"))", "Lspe TV"},
		{"cifrado-cesar-5", "caesar-cipher-5", "imprimir(cifrado_cesar_5.cifrar(\"Hola PR\"))", "print(caesar_cipher_5.encrypt(\"Hola PR\"))", "Mtqf UW"},
		{"cifrado-cesar-6", "caesar-cipher-6", "imprimir(cifrado_cesar_6.cifrar(\"Hola PR\"))", "print(caesar_cipher_6.encrypt(\"Hola PR\"))", "Nurg VX"},
		{"cifrado-cesar-7", "caesar-cipher-7", "imprimir(cifrado_cesar_7.cifrar(\"Hola\"))", "print(caesar_cipher_7.encrypt(\"Hola\"))", "Ovsh"},
		{"cifrado-cesar-8", "caesar-cipher-8", "imprimir(cifrado_cesar_8.cifrar(\"Hola\"))", "print(caesar_cipher_8.encrypt(\"Hola\"))", "Pwti"},
		{"cifrado-cesar-9", "caesar-cipher-9", "imprimir(cifrado_cesar_9.cifrar(\"Hola\"))", "print(caesar_cipher_9.encrypt(\"Hola\"))", "Qxuj"},
		{"cifrado-cesar-10", "caesar-cipher-10", "imprimir(cifrado_cesar_10.cifrar(\"Hola\"))", "print(caesar_cipher_10.encrypt(\"Hola\"))", "Ryvk"},
		{"cifrado-cesar-11", "caesar-cipher-11", "imprimir(cifrado_cesar_11.cifrar(\"Hola\"))", "print(caesar_cipher_11.encrypt(\"Hola\"))", "Szwl"},
		{"cifrado-cesar-12", "caesar-cipher-12", "imprimir(cifrado_cesar_12.cifrar(\"Hola\"))", "print(caesar_cipher_12.encrypt(\"Hola\"))", "Taxm"},
		{"cifrado-cesar-13", "caesar-cipher-13", "imprimir(cifrado_cesar_13.cifrar(\"Hola\"))", "print(caesar_cipher_13.encrypt(\"Hola\"))", "Ubyn"},
		{"codificacion-base32", "base32-encoding", "imprimir(codificacion_base32.codificar(\"Hola\"))", "print(base32_encoding.encode(\"Hola\"))", "JBXWYYI="},
		{"codificacion-base58", "base58-encoding", "imprimir(codificacion_base58.codificar(\"Hola\"))", "print(base58_encoding.encode(\"Hola\"))", "2rPXzY"},
		{"codificacion-base62", "base62-encoding", "imprimir(codificacion_base62.codificar(\"Hola\"))", "print(base62_encoding.encode(\"Hola\"))", "1KF76f"},
		{"codificacion-base64", "base64-encoding", "imprimir(codificacion_base64.codificar(\"Hola\"))", "print(base64_encoding.encode(\"Hola\"))", "SG9sYQ=="},
		{"codificacion-base85", "base85-encoding", "imprimir(codificacion_base85.codificar(\"Hola\"))", "print(base85_encoding.encode(\"Hola\"))", "88i<Q"},
		{"codificacion-base45", "base45-encoding", "imprimir(codificacion_base45.codificar(\"Hola\"))", "print(base45_encoding.encode(\"Hola\"))", "379PVD"},
		{"codigo-morse", "morse-code", "imprimir(codigo_morse.codificar(\"SOS\"))", "print(morse_code.encode(\"SOS\"))", "... --- ..."},
		{"texto-binario", "binary-text", "imprimir(texto_binario.codificar(\"Hola\"))", "print(binary_text.encode(\"Hola\"))", "01001000 01101111 01101100 01100001"},
		{"texto-hexadecimal", "hex-text", "imprimir(texto_hexadecimal.codificar(\"Hola\"))", "print(hex_text.encode(\"Hola\"))", "486f6c61"},
		{"texto-octal", "octal-text", "imprimir(texto_octal.codificar(\"Hola\"))", "print(octal_text.encode(\"Hola\"))", "110 157 154 141"},
		{"codificacion-url", "url-encoding", "imprimir(codificacion_url.codificar(\"hola mundo\"))", "print(url_encoding.encode(\"hola mundo\"))", "hola%20mundo"},
		{"entidades-html", "html-entities", "imprimir(entidades_html.codificar(\"<b>Hola</b>\"))", "print(html_entities.encode(\"<b>Hola</b>\"))", "&lt;b&gt;Hola&lt;/b&gt;"},
		{"cifrado-rot47", "rot47-cipher", "imprimir(cifrado_rot47.codificar(\"Hola\"))", "print(rot47_cipher.encode(\"Hola\"))", "w@=2"},
		{"cifrado-atbash", "atbash-cipher", "imprimir(cifrado_atbash.codificar(\"Hola\"))", "print(atbash_cipher.encode(\"Hola\"))", "Sloz"},
		{"texto-braille", "braille-text", "imprimir(texto_braille.codificar(\"hola\"))", "print(braille_text.encode(\"hola\"))", "\u2813\u2815\u2807\u2801"},
		{"texto-leet", "leet-text", "imprimir(texto_leet.codificar(\"leet\"))", "print(leet_text.encode(\"leet\"))", "|337"},
		{"cifrado-vigenere", "vigenere-cipher", "imprimir(cifrado_vigenere.codificar(\"HOLA\", \"CLAVE\"))", "print(vigenere_cipher.encode(\"HOLA\", \"CLAVE\"))", "JZLV"},
		{"cifrado-afin", "affine-cipher", "imprimir(cifrado_afin.codificar(\"HOLA\", 5, 8))", "print(affine_cipher.encode(\"HOLA\", 5, 8))", "RALI"},
		{"caso-camel", "camel-case", "imprimir(caso_camel.convertir(\"hola mundo cruel\"))", "print(camel_case.convert(\"hola mundo cruel\"))", "holaMundoCruel"},
		{"caso-pascal", "pascal-case", "imprimir(caso_pascal.convertir(\"hola mundo cruel\"))", "print(pascal_case.convert(\"hola mundo cruel\"))", "HolaMundoCruel"},
		{"caso-kebab", "kebab-case", "imprimir(caso_kebab.convertir(\"hola mundo cruel\"))", "print(kebab_case.convert(\"hola mundo cruel\"))", "hola-mundo-cruel"},
		{"caso-serpiente", "snake-case", "imprimir(caso_serpiente.convertir(\"hola mundo cruel\"))", "print(snake_case.convert(\"hola mundo cruel\"))", "hola_mundo_cruel"},
		{"caso-constante", "constant-case", "imprimir(caso_constante.convertir(\"hola mundo cruel\"))", "print(constant_case.convert(\"hola mundo cruel\"))", "HOLA_MUNDO_CRUEL"},
		{"caso-titulo", "title-case", "imprimir(caso_titulo.convertir(\"hola mundo cruel\"))", "print(title_case.convert(\"hola mundo cruel\"))", "Hola Mundo Cruel"},
		{"caso-oracion", "sentence-case", "imprimir(caso_oracion.convertir(\"hola mundo cruel\"))", "print(sentence_case.convert(\"hola mundo cruel\"))", "Hola mundo cruel"},
		{"caso-alternado", "alternating-case", "imprimir(caso_alternado.convertir(\"hola mundo cruel\"))", "print(alternating_case.convert(\"hola mundo cruel\"))", "hOlA mUnDo CrUeL"},
		{"caso-invertido", "swap-case", "imprimir(caso_invertido.convertir(\"hola mundo cruel\"))", "print(swap_case.convert(\"hola mundo cruel\"))", "HOLA MUNDO CRUEL"},
		{"caso-tren", "train-case", "imprimir(caso_tren.convertir(\"hola mundo cruel\"))", "print(train_case.convert(\"hola mundo cruel\"))", "Hola-Mundo-Cruel"},
		{"caso-punto", "dot-case", "imprimir(caso_punto.convertir(\"hola mundo cruel\"))", "print(dot_case.convert(\"hola mundo cruel\"))", "hola.mundo.cruel"},
		{"caso-ruta", "path-case", "imprimir(caso_ruta.convertir(\"hola mundo cruel\"))", "print(path_case.convert(\"hola mundo cruel\"))", "hola/mundo/cruel"},
		{"validador-isbn-10", "isbn-10-validator", "imprimir(validador_isbn_10.formatear(\"0306406152\"))", "print(isbn_10_validator.format(\"0306406152\"))", "0-306-40615-2"},
		{"validador-isbn-13", "isbn-13-validator", "imprimir(validador_isbn_13.formatear(\"9780306406157\"))", "print(isbn_13_validator.format(\"9780306406157\"))", "978-0-306-40615-7"},
		{"validador-issn", "issn-validator", "imprimir(validador_issn.formatear(\"03785955\"))", "print(issn_validator.format(\"03785955\"))", "0378-5955"},
		{"validador-imei", "imei-validator", "imprimir(validador_imei.formatear(\"490154203237518\"))", "print(imei_validator.format(\"490154203237518\"))", "49-015420-323751-8"},
		{"validador-mac", "mac-address-validator", "imprimir(validador_mac.formatear(\"aa-bb-cc-dd-ee-ff\"))", "print(mac_address_validator.format(\"aa-bb-cc-dd-ee-ff\"))", "AA:BB:CC:DD:EE:FF"},
		{"validador-uuid", "uuid-validator", "imprimir(validador_uuid.formatear(\"550E8400E29B41D4A716446655440000\"))", "print(uuid_validator.format(\"550E8400E29B41D4A716446655440000\"))", "550e8400-e29b-41d4-a716-446655440000"},
		{"validador-ipv4", "ipv4-validator", "imprimir(validador_ipv4.formatear(\"192.168.001.1\"))", "print(ipv4_validator.format(\"192.168.001.1\"))", "192.168.1.1"},
		{"validador-ipv6", "ipv6-validator", "imprimir(validador_ipv6.formatear(\"2001:0db8:0000:0000:0000:ff00:0042:8329\"))", "print(ipv6_validator.format(\"2001:0db8:0000:0000:0000:ff00:0042:8329\"))", "2001:db8::ff00:42:8329"},
		{"validador-iban", "iban-validator", "imprimir(validador_iban.formatear(\"gb29nwbk60161331926819\"))", "print(iban_validator.format(\"gb29nwbk60161331926819\"))", "GB29 NWBK 6016 1331 9268 19"},
		{"validador-vin", "vin-validator", "imprimir(validador_vin.formatear(\"1hgcm82633a004352\"))", "print(vin_validator.format(\"1hgcm82633a004352\"))", "1HG-CM8263-3A004352"},
		{"validador-isin", "isin-validator", "imprimir(validador_isin.formatear(\"us0378331005\"))", "print(isin_validator.format(\"us0378331005\"))", "US-037833100-5"},
		{"validador-ean-8", "ean-8-validator", "imprimir(validador_ean_8.formatear(\"96385074\"))", "print(ean_8_validator.format(\"96385074\"))", "9638-5074"},
		{"validador-doi", "doi-validator", "imprimir(validador_doi.formatear(\"10.1000/182\"))", "print(doi_validator.format(\"10.1000/182\"))", "https://doi.org/10.1000/182"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-09: %d, quiero 100", len(casos))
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
