package main

// Tanda-10: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-10/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda10Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1375 {
		t.Fatalf("catálogo: %d módulos, quiero 1375", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"validador-orcid", "orcid-validator", "imprimir(validador_orcid.formatear(\"0000000218250097\"))", "print(orcid_validator.format(\"0000000218250097\"))", "0000-0002-1825-0097"},
		{"ordenamiento-burbuja", "bubble-sort", "imprimir(ordenamiento_burbuja.ordenar([5, 2, 9, 1, 7]))", "print(bubble_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-insercion", "insertion-sort", "imprimir(ordenamiento_insercion.ordenar([5, 2, 9, 1, 7]))", "print(insertion_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-seleccion", "selection-sort", "imprimir(ordenamiento_seleccion.ordenar([5, 2, 9, 1, 7]))", "print(selection_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-mezcla", "merge-sort", "imprimir(ordenamiento_mezcla.ordenar([5, 2, 9, 1, 7]))", "print(merge_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-rapido", "quick-sort", "imprimir(ordenamiento_rapido.ordenar([5, 2, 9, 1, 7]))", "print(quick_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-monticulo", "heap-sort", "imprimir(ordenamiento_monticulo.ordenar([5, 2, 9, 1, 7]))", "print(heap_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-concha", "shell-sort", "imprimir(ordenamiento_concha.ordenar([5, 2, 9, 1, 7]))", "print(shell_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-conteo", "counting-sort", "imprimir(ordenamiento_conteo.ordenar([5, 2, 9, 1, 7]))", "print(counting_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-radix", "radix-sort", "imprimir(ordenamiento_radix.ordenar([5, 2, 9, 1, 7]))", "print(radix_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-cubetas", "bucket-sort", "imprimir(ordenamiento_cubetas.ordenar([5, 2, 9, 1, 7]))", "print(bucket_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-gnomo", "gnome-sort", "imprimir(ordenamiento_gnomo.ordenar([5, 2, 9, 1, 7]))", "print(gnome_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-coctel", "cocktail-sort", "imprimir(ordenamiento_coctel.ordenar([5, 2, 9, 1, 7]))", "print(cocktail_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-peine", "comb-sort", "imprimir(ordenamiento_peine.ordenar([5, 2, 9, 1, 7]))", "print(comb_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"ordenamiento-panqueque", "pancake-sort", "imprimir(ordenamiento_panqueque.ordenar([5, 2, 9, 1, 7]))", "print(pancake_sort.sort([5, 2, 9, 1, 7]))", "[1, 2, 5, 7, 9]"},
		{"busqueda-lineal", "linear-search", "imprimir(busqueda_lineal.indice([1, 3, 5, 7, 9], 7))", "print(linear_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-binaria", "binary-search", "imprimir(busqueda_binaria.indice([1, 3, 5, 7, 9], 7))", "print(binary_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-salto", "jump-search", "imprimir(busqueda_salto.indice([1, 3, 5, 7, 9], 7))", "print(jump_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-interpolacion", "interpolation-search", "imprimir(busqueda_interpolacion.indice([1, 3, 5, 7, 9], 7))", "print(interpolation_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-exponencial", "exponential-search", "imprimir(busqueda_exponencial.indice([1, 3, 5, 7, 9], 7))", "print(exponential_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-fibonacci", "fibonacci-search", "imprimir(busqueda_fibonacci.indice([1, 3, 5, 7, 9], 7))", "print(fibonacci_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-ternaria", "ternary-search", "imprimir(busqueda_ternaria.indice([1, 3, 5, 7, 9], 7))", "print(ternary_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"busqueda-centinela", "sentinel-search", "imprimir(busqueda_centinela.indice([1, 3, 5, 7, 9], 7))", "print(sentinel_search.index([1, 3, 5, 7, 9], 7))", "3"},
		{"crc-32", "crc32-checksum", "imprimir(crc_32.hexadecimal(\"123456789\"))", "print(crc32_checksum.hex(\"123456789\"))", "cbf43926"},
		{"crc-16", "crc16-checksum", "imprimir(crc_16.hexadecimal(\"123456789\"))", "print(crc16_checksum.hex(\"123456789\"))", "29b1"},
		{"adler-32", "adler32-checksum", "imprimir(adler_32.hexadecimal(\"123456789\"))", "print(adler32_checksum.hex(\"123456789\"))", "091e01de"},
		{"fnv1a-32", "fnv1a-32-checksum", "imprimir(fnv1a_32.hexadecimal(\"123456789\"))", "print(fnv1a_32_checksum.hex(\"123456789\"))", "bb86b11c"},
		{"fnv1-32", "fnv1-32-checksum", "imprimir(fnv1_32.hexadecimal(\"123456789\"))", "print(fnv1_32_checksum.hex(\"123456789\"))", "24148816"},
		{"djb2", "djb2-checksum", "imprimir(djb2.hexadecimal(\"123456789\"))", "print(djb2_checksum.hex(\"123456789\"))", "35cdbb82"},
		{"sdbm", "sdbm-checksum", "imprimir(sdbm.hexadecimal(\"123456789\"))", "print(sdbm_checksum.hex(\"123456789\"))", "68a07035"},
		{"jenkins", "jenkins-checksum", "imprimir(jenkins.hexadecimal(\"123456789\"))", "print(jenkins_checksum.hex(\"123456789\"))", "c66b58c5"},
		{"murmur3-32", "murmur3-32-checksum", "imprimir(murmur3_32.hexadecimal(\"123456789\"))", "print(murmur3_32_checksum.hex(\"123456789\"))", "b4fef382"},
		{"fletcher-16", "fletcher16-checksum", "imprimir(fletcher_16.hexadecimal(\"123456789\"))", "print(fletcher16_checksum.hex(\"123456789\"))", "1ede"},
		{"xxhash-32", "xxhash32-checksum", "imprimir(xxhash_32.hexadecimal(\"123456789\"))", "print(xxhash32_checksum.hex(\"123456789\"))", "937bad67"},
		{"fecha-americana", "american-date-format", "imprimir(fecha_americana.formatear(\"2026-12-30\"))", "print(american_date_format.format(\"2026-12-30\"))", "12/30/2026"},
		{"fecha-europea", "european-date-format", "imprimir(fecha_europea.formatear(\"2026-12-30\"))", "print(european_date_format.format(\"2026-12-30\"))", "30/12/2026"},
		{"fecha-larga", "long-date-format", "imprimir(fecha_larga.formatear(\"2026-12-30\"))", "print(long_date_format.format(\"2026-12-30\"))", "miércoles, 30 de diciembre de 2026"},
		{"fecha-rfc-2822", "rfc-2822-date-format", "imprimir(fecha_rfc_2822.formatear(\"2026-12-30T14:05:09\"))", "print(rfc_2822_date_format.format(\"2026-12-30T14:05:09\"))", "Wed, 30 Dec 2026 14:05:09 +0000"},
		{"fecha-unix", "unix-timestamp-format", "imprimir(fecha_unix.formatear(\"2026-12-30T14:05:09\"))", "print(unix_timestamp_format.format(\"2026-12-30T14:05:09\"))", "1798639509"},
		{"fecha-juliana", "julian-date-format", "imprimir(fecha_juliana.formatear(\"2026-12-30\"))", "print(julian_date_format.format(\"2026-12-30\"))", "2461405"},
		{"fecha-ordinal", "ordinal-date-format", "imprimir(fecha_ordinal.formatear(\"2026-12-30\"))", "print(ordinal_date_format.format(\"2026-12-30\"))", "2026-364"},
		{"hora-12-horas", "twelve-hour-time-format", "imprimir(hora_12_horas.formatear(\"2026-12-30T14:05:09\"))", "print(twelve_hour_time_format.format(\"2026-12-30T14:05:09\"))", "2026-12-30 02:05:09 PM"},
		{"semana-iso", "iso-week-date-format", "imprimir(semana_iso.formatear(\"2026-12-30\"))", "print(iso_week_date_format.format(\"2026-12-30\"))", "2026-W53-3"},
		{"etiqueta-enlace", "link-tag", "imprimir(etiqueta_enlace.crear(\"https://ejemplo.com\", \"Visitar\"))", "print(link_tag.create(\"https://ejemplo.com\", \"Visitar\"))", "<a href=\"https://ejemplo.com\">Visitar</a>"},
		{"etiqueta-imagen", "image-tag", "imprimir(etiqueta_imagen.crear(\"foto.jpg\", \"Una foto\"))", "print(image_tag.create(\"foto.jpg\", \"Una foto\"))", "<img src=\"foto.jpg\" alt=\"Una foto\">"},
		{"etiqueta-boton", "button-tag", "imprimir(etiqueta_boton.crear(\"Guardar\"))", "print(button_tag.create(\"Guardar\"))", "<button type=\"button\">Guardar</button>"},
		{"etiqueta-entrada", "input-tag", "imprimir(etiqueta_entrada.crear(\"nombre\", \"Israel\"))", "print(input_tag.create(\"nombre\", \"Israel\"))", "<input type=\"text\" name=\"nombre\" value=\"Israel\">"},
		{"etiqueta-formulario", "form-tag", "imprimir(etiqueta_formulario.crear(\"/buscar\", \"get\", \"Buscar\"))", "print(form_tag.create(\"/buscar\", \"get\", \"Buscar\"))", "<form action=\"/buscar\" method=\"get\">Buscar</form>"},
		{"etiqueta-tabla", "table-tag", "imprimir(etiqueta_tabla.crear([[\"a\", \"b\"], [\"c\", \"d\"]]))", "print(table_tag.create([[\"a\", \"b\"], [\"c\", \"d\"]]))", "<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>"},
		{"etiqueta-lista", "list-tag", "imprimir(etiqueta_lista.crear([\"uno\", \"dos\"]))", "print(list_tag.create([\"uno\", \"dos\"]))", "<ul><li>uno</li><li>dos</li></ul>"},
		{"etiqueta-lista-ordenada", "ordered-list-tag", "imprimir(etiqueta_lista_ordenada.crear([\"uno\", \"dos\"]))", "print(ordered_list_tag.create([\"uno\", \"dos\"]))", "<ol start=\"1\"><li>uno</li><li>dos</li></ol>"},
		{"etiqueta-titulo", "heading-tag", "imprimir(etiqueta_titulo.crear(\"Hola\"))", "print(heading_tag.create(\"Hola\"))", "<h2>Hola</h2>"},
		{"etiqueta-parrafo", "paragraph-tag", "imprimir(etiqueta_parrafo.crear(\"Hola\"))", "print(paragraph_tag.create(\"Hola\"))", "<p>Hola</p>"},
		{"etiqueta-division", "division-tag", "imprimir(etiqueta_division.crear(\"Hola\"))", "print(division_tag.create(\"Hola\"))", "<div>Hola</div>"},
		{"etiqueta-seccion", "section-tag", "imprimir(etiqueta_seccion.crear(\"Hola\"))", "print(section_tag.create(\"Hola\"))", "<section>Hola</section>"},
		{"etiqueta-articulo", "article-tag", "imprimir(etiqueta_articulo.crear(\"Hola\"))", "print(article_tag.create(\"Hola\"))", "<article>Hola</article>"},
		{"etiqueta-encabezado-pagina", "page-header-tag", "imprimir(etiqueta_encabezado_pagina.crear(\"Hola\"))", "print(page_header_tag.create(\"Hola\"))", "<header>Hola</header>"},
		{"etiqueta-pie-pagina", "page-footer-tag", "imprimir(etiqueta_pie_pagina.crear(\"Hola\"))", "print(page_footer_tag.create(\"Hola\"))", "<footer>Hola</footer>"},
		{"etiqueta-navegacion", "navigation-tag", "imprimir(etiqueta_navegacion.crear(\"Hola\"))", "print(navigation_tag.create(\"Hola\"))", "<nav aria-label=\"Navegacion\">Hola</nav>"},
		{"etiqueta-principal", "main-tag", "imprimir(etiqueta_principal.crear(\"Hola\"))", "print(main_tag.create(\"Hola\"))", "<main>Hola</main>"},
		{"etiqueta-lateral", "aside-tag", "imprimir(etiqueta_lateral.crear(\"Hola\"))", "print(aside_tag.create(\"Hola\"))", "<aside>Hola</aside>"},
		{"etiqueta-figura", "figure-tag", "imprimir(etiqueta_figura.crear(\"Foto\", \"La playa\"))", "print(figure_tag.create(\"Foto\", \"La playa\"))", "<figure>Foto<figcaption>La playa</figcaption></figure>"},
		{"etiqueta-video", "video-tag", "imprimir(etiqueta_video.crear(\"pelicula.mp4\", \"video/mp4\"))", "print(video_tag.create(\"pelicula.mp4\", \"video/mp4\"))", "<video controls><source src=\"pelicula.mp4\" type=\"video/mp4\"></video>"},
		{"etiqueta-audio", "audio-tag", "imprimir(etiqueta_audio.crear(\"cancion.mp3\", \"audio/mpeg\"))", "print(audio_tag.create(\"cancion.mp3\", \"audio/mpeg\"))", "<audio controls><source src=\"cancion.mp3\" type=\"audio/mpeg\"></audio>"},
		{"etiqueta-lienzo", "canvas-tag", "imprimir(etiqueta_lienzo.crear(640, 480, \"Juego\"))", "print(canvas_tag.create(640, 480, \"Juego\"))", "<canvas width=\"640\" height=\"480\">Juego</canvas>"},
		{"etiqueta-seleccion", "select-tag", "imprimir(etiqueta_seleccion.crear(\"color\", [\"rojo\", \"azul\"]))", "print(select_tag.create(\"color\", [\"rojo\", \"azul\"]))", "<select name=\"color\"><option value=\"rojo\">rojo</option><option value=\"azul\">azul</option></select>"},
		{"etiqueta-area-texto", "textarea-tag", "imprimir(etiqueta_area_texto.crear(\"mensaje\", 4, \"Hola\"))", "print(textarea_tag.create(\"mensaje\", 4, \"Hola\"))", "<textarea name=\"mensaje\" rows=\"4\">Hola</textarea>"},
		{"estado-http-200", "http-status-200", "imprimir(estado_http_200.codigo() + \" \" + estado_http_200.clase())", "print(http_status_200.code() + \" \" + http_status_200.class_name())", "200 exito"},
		{"estado-http-201", "http-status-201", "imprimir(estado_http_201.codigo() + \" \" + estado_http_201.clase())", "print(http_status_201.code() + \" \" + http_status_201.class_name())", "201 exito"},
		{"estado-http-204", "http-status-204", "imprimir(estado_http_204.codigo() + \" \" + estado_http_204.clase())", "print(http_status_204.code() + \" \" + http_status_204.class_name())", "204 exito"},
		{"estado-http-301", "http-status-301", "imprimir(estado_http_301.codigo() + \" \" + estado_http_301.clase())", "print(http_status_301.code() + \" \" + http_status_301.class_name())", "301 redireccion"},
		{"estado-http-302", "http-status-302", "imprimir(estado_http_302.codigo() + \" \" + estado_http_302.clase())", "print(http_status_302.code() + \" \" + http_status_302.class_name())", "302 redireccion"},
		{"estado-http-304", "http-status-304", "imprimir(estado_http_304.codigo() + \" \" + estado_http_304.clase())", "print(http_status_304.code() + \" \" + http_status_304.class_name())", "304 redireccion"},
		{"estado-http-308", "http-status-308", "imprimir(estado_http_308.codigo() + \" \" + estado_http_308.clase())", "print(http_status_308.code() + \" \" + http_status_308.class_name())", "308 redireccion"},
		{"estado-http-400", "http-status-400", "imprimir(estado_http_400.codigo() + \" \" + estado_http_400.clase())", "print(http_status_400.code() + \" \" + http_status_400.class_name())", "400 error-cliente"},
		{"estado-http-401", "http-status-401", "imprimir(estado_http_401.codigo() + \" \" + estado_http_401.clase())", "print(http_status_401.code() + \" \" + http_status_401.class_name())", "401 error-cliente"},
		{"estado-http-403", "http-status-403", "imprimir(estado_http_403.codigo() + \" \" + estado_http_403.clase())", "print(http_status_403.code() + \" \" + http_status_403.class_name())", "403 error-cliente"},
		{"estado-http-404", "http-status-404", "imprimir(estado_http_404.codigo() + \" \" + estado_http_404.clase())", "print(http_status_404.code() + \" \" + http_status_404.class_name())", "404 error-cliente"},
		{"estado-http-405", "http-status-405", "imprimir(estado_http_405.codigo() + \" \" + estado_http_405.clase())", "print(http_status_405.code() + \" \" + http_status_405.class_name())", "405 error-cliente"},
		{"estado-http-409", "http-status-409", "imprimir(estado_http_409.codigo() + \" \" + estado_http_409.clase())", "print(http_status_409.code() + \" \" + http_status_409.class_name())", "409 error-cliente"},
		{"estado-http-418", "http-status-418", "imprimir(estado_http_418.codigo() + \" \" + estado_http_418.clase())", "print(http_status_418.code() + \" \" + http_status_418.class_name())", "418 error-cliente"},
		{"estado-http-422", "http-status-422", "imprimir(estado_http_422.codigo() + \" \" + estado_http_422.clase())", "print(http_status_422.code() + \" \" + http_status_422.class_name())", "422 error-cliente"},
		{"estado-http-429", "http-status-429", "imprimir(estado_http_429.codigo() + \" \" + estado_http_429.clase())", "print(http_status_429.code() + \" \" + http_status_429.class_name())", "429 error-cliente"},
		{"estado-http-500", "http-status-500", "imprimir(estado_http_500.codigo() + \" \" + estado_http_500.clase())", "print(http_status_500.code() + \" \" + http_status_500.class_name())", "500 error-servidor"},
		{"estado-http-502", "http-status-502", "imprimir(estado_http_502.codigo() + \" \" + estado_http_502.clase())", "print(http_status_502.code() + \" \" + http_status_502.class_name())", "502 error-servidor"},
		{"estado-http-503", "http-status-503", "imprimir(estado_http_503.codigo() + \" \" + estado_http_503.clase())", "print(http_status_503.code() + \" \" + http_status_503.class_name())", "503 error-servidor"},
		{"estado-http-504", "http-status-504", "imprimir(estado_http_504.codigo() + \" \" + estado_http_504.clase())", "print(http_status_504.code() + \" \" + http_status_504.class_name())", "504 error-servidor"},
		{"tipo-mime-html", "mime-type-html", "imprimir(tipo_mime_html.tipo())", "print(mime_type_html.type())", "text/html"},
		{"tipo-mime-css", "mime-type-css", "imprimir(tipo_mime_css.tipo())", "print(mime_type_css.type())", "text/css"},
		{"tipo-mime-javascript", "mime-type-javascript", "imprimir(tipo_mime_javascript.tipo())", "print(mime_type_javascript.type())", "text/javascript"},
		{"tipo-mime-json", "mime-type-json", "imprimir(tipo_mime_json.tipo())", "print(mime_type_json.type())", "application/json"},
		{"tipo-mime-png", "mime-type-png", "imprimir(tipo_mime_png.tipo())", "print(mime_type_png.type())", "image/png"},
		{"tipo-mime-jpeg", "mime-type-jpeg", "imprimir(tipo_mime_jpeg.tipo())", "print(mime_type_jpeg.type())", "image/jpeg"},
		{"tipo-mime-gif", "mime-type-gif", "imprimir(tipo_mime_gif.tipo())", "print(mime_type_gif.type())", "image/gif"},
		{"tipo-mime-svg", "mime-type-svg", "imprimir(tipo_mime_svg.tipo())", "print(mime_type_svg.type())", "image/svg+xml"},
		{"tipo-mime-webp", "mime-type-webp", "imprimir(tipo_mime_webp.tipo())", "print(mime_type_webp.type())", "image/webp"},
		{"tipo-mime-pdf", "mime-type-pdf", "imprimir(tipo_mime_pdf.tipo())", "print(mime_type_pdf.type())", "application/pdf"},
		{"tipo-mime-texto", "mime-type-texto", "imprimir(tipo_mime_texto.tipo())", "print(mime_type_texto.type())", "text/plain"},
		{"tipo-mime-csv", "mime-type-csv", "imprimir(tipo_mime_csv.tipo())", "print(mime_type_csv.type())", "text/csv"},
		{"tipo-mime-xml", "mime-type-xml", "imprimir(tipo_mime_xml.tipo())", "print(mime_type_xml.type())", "application/xml"},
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
