/* Pruebas tanda-10: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 775, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1375, 'catálogo total 1375');
const SONDAS = {
 "validador-orcid": [
  "imprimir(validador_orcid.formatear(\"0000000218250097\"))",
  "print(orcid_validator.format(\"0000000218250097\"))"
 ],
 "ordenamiento-burbuja": [
  "imprimir(ordenamiento_burbuja.ordenar([5, 2, 9, 1, 7]))",
  "print(bubble_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-insercion": [
  "imprimir(ordenamiento_insercion.ordenar([5, 2, 9, 1, 7]))",
  "print(insertion_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-seleccion": [
  "imprimir(ordenamiento_seleccion.ordenar([5, 2, 9, 1, 7]))",
  "print(selection_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-mezcla": [
  "imprimir(ordenamiento_mezcla.ordenar([5, 2, 9, 1, 7]))",
  "print(merge_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-rapido": [
  "imprimir(ordenamiento_rapido.ordenar([5, 2, 9, 1, 7]))",
  "print(quick_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-monticulo": [
  "imprimir(ordenamiento_monticulo.ordenar([5, 2, 9, 1, 7]))",
  "print(heap_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-concha": [
  "imprimir(ordenamiento_concha.ordenar([5, 2, 9, 1, 7]))",
  "print(shell_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-conteo": [
  "imprimir(ordenamiento_conteo.ordenar([5, 2, 9, 1, 7]))",
  "print(counting_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-radix": [
  "imprimir(ordenamiento_radix.ordenar([5, 2, 9, 1, 7]))",
  "print(radix_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-cubetas": [
  "imprimir(ordenamiento_cubetas.ordenar([5, 2, 9, 1, 7]))",
  "print(bucket_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-gnomo": [
  "imprimir(ordenamiento_gnomo.ordenar([5, 2, 9, 1, 7]))",
  "print(gnome_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-coctel": [
  "imprimir(ordenamiento_coctel.ordenar([5, 2, 9, 1, 7]))",
  "print(cocktail_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-peine": [
  "imprimir(ordenamiento_peine.ordenar([5, 2, 9, 1, 7]))",
  "print(comb_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "ordenamiento-panqueque": [
  "imprimir(ordenamiento_panqueque.ordenar([5, 2, 9, 1, 7]))",
  "print(pancake_sort.sort([5, 2, 9, 1, 7]))"
 ],
 "busqueda-lineal": [
  "imprimir(busqueda_lineal.indice([1, 3, 5, 7, 9], 7))",
  "print(linear_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-binaria": [
  "imprimir(busqueda_binaria.indice([1, 3, 5, 7, 9], 7))",
  "print(binary_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-salto": [
  "imprimir(busqueda_salto.indice([1, 3, 5, 7, 9], 7))",
  "print(jump_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-interpolacion": [
  "imprimir(busqueda_interpolacion.indice([1, 3, 5, 7, 9], 7))",
  "print(interpolation_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-exponencial": [
  "imprimir(busqueda_exponencial.indice([1, 3, 5, 7, 9], 7))",
  "print(exponential_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-fibonacci": [
  "imprimir(busqueda_fibonacci.indice([1, 3, 5, 7, 9], 7))",
  "print(fibonacci_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-ternaria": [
  "imprimir(busqueda_ternaria.indice([1, 3, 5, 7, 9], 7))",
  "print(ternary_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "busqueda-centinela": [
  "imprimir(busqueda_centinela.indice([1, 3, 5, 7, 9], 7))",
  "print(sentinel_search.index([1, 3, 5, 7, 9], 7))"
 ],
 "crc-32": [
  "imprimir(crc_32.hexadecimal(\"123456789\"))",
  "print(crc32_checksum.hex(\"123456789\"))"
 ],
 "crc-16": [
  "imprimir(crc_16.hexadecimal(\"123456789\"))",
  "print(crc16_checksum.hex(\"123456789\"))"
 ],
 "adler-32": [
  "imprimir(adler_32.hexadecimal(\"123456789\"))",
  "print(adler32_checksum.hex(\"123456789\"))"
 ],
 "fnv1a-32": [
  "imprimir(fnv1a_32.hexadecimal(\"123456789\"))",
  "print(fnv1a_32_checksum.hex(\"123456789\"))"
 ],
 "fnv1-32": [
  "imprimir(fnv1_32.hexadecimal(\"123456789\"))",
  "print(fnv1_32_checksum.hex(\"123456789\"))"
 ],
 "djb2": [
  "imprimir(djb2.hexadecimal(\"123456789\"))",
  "print(djb2_checksum.hex(\"123456789\"))"
 ],
 "sdbm": [
  "imprimir(sdbm.hexadecimal(\"123456789\"))",
  "print(sdbm_checksum.hex(\"123456789\"))"
 ],
 "jenkins": [
  "imprimir(jenkins.hexadecimal(\"123456789\"))",
  "print(jenkins_checksum.hex(\"123456789\"))"
 ],
 "murmur3-32": [
  "imprimir(murmur3_32.hexadecimal(\"123456789\"))",
  "print(murmur3_32_checksum.hex(\"123456789\"))"
 ],
 "fletcher-16": [
  "imprimir(fletcher_16.hexadecimal(\"123456789\"))",
  "print(fletcher16_checksum.hex(\"123456789\"))"
 ],
 "xxhash-32": [
  "imprimir(xxhash_32.hexadecimal(\"123456789\"))",
  "print(xxhash32_checksum.hex(\"123456789\"))"
 ],
 "fecha-americana": [
  "imprimir(fecha_americana.formatear(\"2026-12-30\"))",
  "print(american_date_format.format(\"2026-12-30\"))"
 ],
 "fecha-europea": [
  "imprimir(fecha_europea.formatear(\"2026-12-30\"))",
  "print(european_date_format.format(\"2026-12-30\"))"
 ],
 "fecha-larga": [
  "imprimir(fecha_larga.formatear(\"2026-12-30\"))",
  "print(long_date_format.format(\"2026-12-30\"))"
 ],
 "fecha-rfc-2822": [
  "imprimir(fecha_rfc_2822.formatear(\"2026-12-30T14:05:09\"))",
  "print(rfc_2822_date_format.format(\"2026-12-30T14:05:09\"))"
 ],
 "fecha-unix": [
  "imprimir(fecha_unix.formatear(\"2026-12-30T14:05:09\"))",
  "print(unix_timestamp_format.format(\"2026-12-30T14:05:09\"))"
 ],
 "fecha-juliana": [
  "imprimir(fecha_juliana.formatear(\"2026-12-30\"))",
  "print(julian_date_format.format(\"2026-12-30\"))"
 ],
 "fecha-ordinal": [
  "imprimir(fecha_ordinal.formatear(\"2026-12-30\"))",
  "print(ordinal_date_format.format(\"2026-12-30\"))"
 ],
 "hora-12-horas": [
  "imprimir(hora_12_horas.formatear(\"2026-12-30T14:05:09\"))",
  "print(twelve_hour_time_format.format(\"2026-12-30T14:05:09\"))"
 ],
 "semana-iso": [
  "imprimir(semana_iso.formatear(\"2026-12-30\"))",
  "print(iso_week_date_format.format(\"2026-12-30\"))"
 ],
 "etiqueta-enlace": [
  "imprimir(etiqueta_enlace.crear(\"https://ejemplo.com\", \"Visitar\"))",
  "print(link_tag.create(\"https://ejemplo.com\", \"Visitar\"))"
 ],
 "etiqueta-imagen": [
  "imprimir(etiqueta_imagen.crear(\"foto.jpg\", \"Una foto\"))",
  "print(image_tag.create(\"foto.jpg\", \"Una foto\"))"
 ],
 "etiqueta-boton": [
  "imprimir(etiqueta_boton.crear(\"Guardar\"))",
  "print(button_tag.create(\"Guardar\"))"
 ],
 "etiqueta-entrada": [
  "imprimir(etiqueta_entrada.crear(\"nombre\", \"Israel\"))",
  "print(input_tag.create(\"nombre\", \"Israel\"))"
 ],
 "etiqueta-formulario": [
  "imprimir(etiqueta_formulario.crear(\"/buscar\", \"get\", \"Buscar\"))",
  "print(form_tag.create(\"/buscar\", \"get\", \"Buscar\"))"
 ],
 "etiqueta-tabla": [
  "imprimir(etiqueta_tabla.crear([[\"a\", \"b\"], [\"c\", \"d\"]]))",
  "print(table_tag.create([[\"a\", \"b\"], [\"c\", \"d\"]]))"
 ],
 "etiqueta-lista": [
  "imprimir(etiqueta_lista.crear([\"uno\", \"dos\"]))",
  "print(list_tag.create([\"uno\", \"dos\"]))"
 ],
 "etiqueta-lista-ordenada": [
  "imprimir(etiqueta_lista_ordenada.crear([\"uno\", \"dos\"]))",
  "print(ordered_list_tag.create([\"uno\", \"dos\"]))"
 ],
 "etiqueta-titulo": [
  "imprimir(etiqueta_titulo.crear(\"Hola\"))",
  "print(heading_tag.create(\"Hola\"))"
 ],
 "etiqueta-parrafo": [
  "imprimir(etiqueta_parrafo.crear(\"Hola\"))",
  "print(paragraph_tag.create(\"Hola\"))"
 ],
 "etiqueta-division": [
  "imprimir(etiqueta_division.crear(\"Hola\"))",
  "print(division_tag.create(\"Hola\"))"
 ],
 "etiqueta-seccion": [
  "imprimir(etiqueta_seccion.crear(\"Hola\"))",
  "print(section_tag.create(\"Hola\"))"
 ],
 "etiqueta-articulo": [
  "imprimir(etiqueta_articulo.crear(\"Hola\"))",
  "print(article_tag.create(\"Hola\"))"
 ],
 "etiqueta-encabezado-pagina": [
  "imprimir(etiqueta_encabezado_pagina.crear(\"Hola\"))",
  "print(page_header_tag.create(\"Hola\"))"
 ],
 "etiqueta-pie-pagina": [
  "imprimir(etiqueta_pie_pagina.crear(\"Hola\"))",
  "print(page_footer_tag.create(\"Hola\"))"
 ],
 "etiqueta-navegacion": [
  "imprimir(etiqueta_navegacion.crear(\"Hola\"))",
  "print(navigation_tag.create(\"Hola\"))"
 ],
 "etiqueta-principal": [
  "imprimir(etiqueta_principal.crear(\"Hola\"))",
  "print(main_tag.create(\"Hola\"))"
 ],
 "etiqueta-lateral": [
  "imprimir(etiqueta_lateral.crear(\"Hola\"))",
  "print(aside_tag.create(\"Hola\"))"
 ],
 "etiqueta-figura": [
  "imprimir(etiqueta_figura.crear(\"Foto\", \"La playa\"))",
  "print(figure_tag.create(\"Foto\", \"La playa\"))"
 ],
 "etiqueta-video": [
  "imprimir(etiqueta_video.crear(\"pelicula.mp4\", \"video/mp4\"))",
  "print(video_tag.create(\"pelicula.mp4\", \"video/mp4\"))"
 ],
 "etiqueta-audio": [
  "imprimir(etiqueta_audio.crear(\"cancion.mp3\", \"audio/mpeg\"))",
  "print(audio_tag.create(\"cancion.mp3\", \"audio/mpeg\"))"
 ],
 "etiqueta-lienzo": [
  "imprimir(etiqueta_lienzo.crear(640, 480, \"Juego\"))",
  "print(canvas_tag.create(640, 480, \"Juego\"))"
 ],
 "etiqueta-seleccion": [
  "imprimir(etiqueta_seleccion.crear(\"color\", [\"rojo\", \"azul\"]))",
  "print(select_tag.create(\"color\", [\"rojo\", \"azul\"]))"
 ],
 "etiqueta-area-texto": [
  "imprimir(etiqueta_area_texto.crear(\"mensaje\", 4, \"Hola\"))",
  "print(textarea_tag.create(\"mensaje\", 4, \"Hola\"))"
 ],
 "estado-http-200": [
  "imprimir(estado_http_200.codigo() + \" \" + estado_http_200.clase())",
  "print(http_status_200.code() + \" \" + http_status_200.class_name())"
 ],
 "estado-http-201": [
  "imprimir(estado_http_201.codigo() + \" \" + estado_http_201.clase())",
  "print(http_status_201.code() + \" \" + http_status_201.class_name())"
 ],
 "estado-http-204": [
  "imprimir(estado_http_204.codigo() + \" \" + estado_http_204.clase())",
  "print(http_status_204.code() + \" \" + http_status_204.class_name())"
 ],
 "estado-http-301": [
  "imprimir(estado_http_301.codigo() + \" \" + estado_http_301.clase())",
  "print(http_status_301.code() + \" \" + http_status_301.class_name())"
 ],
 "estado-http-302": [
  "imprimir(estado_http_302.codigo() + \" \" + estado_http_302.clase())",
  "print(http_status_302.code() + \" \" + http_status_302.class_name())"
 ],
 "estado-http-304": [
  "imprimir(estado_http_304.codigo() + \" \" + estado_http_304.clase())",
  "print(http_status_304.code() + \" \" + http_status_304.class_name())"
 ],
 "estado-http-308": [
  "imprimir(estado_http_308.codigo() + \" \" + estado_http_308.clase())",
  "print(http_status_308.code() + \" \" + http_status_308.class_name())"
 ],
 "estado-http-400": [
  "imprimir(estado_http_400.codigo() + \" \" + estado_http_400.clase())",
  "print(http_status_400.code() + \" \" + http_status_400.class_name())"
 ],
 "estado-http-401": [
  "imprimir(estado_http_401.codigo() + \" \" + estado_http_401.clase())",
  "print(http_status_401.code() + \" \" + http_status_401.class_name())"
 ],
 "estado-http-403": [
  "imprimir(estado_http_403.codigo() + \" \" + estado_http_403.clase())",
  "print(http_status_403.code() + \" \" + http_status_403.class_name())"
 ],
 "estado-http-404": [
  "imprimir(estado_http_404.codigo() + \" \" + estado_http_404.clase())",
  "print(http_status_404.code() + \" \" + http_status_404.class_name())"
 ],
 "estado-http-405": [
  "imprimir(estado_http_405.codigo() + \" \" + estado_http_405.clase())",
  "print(http_status_405.code() + \" \" + http_status_405.class_name())"
 ],
 "estado-http-409": [
  "imprimir(estado_http_409.codigo() + \" \" + estado_http_409.clase())",
  "print(http_status_409.code() + \" \" + http_status_409.class_name())"
 ],
 "estado-http-418": [
  "imprimir(estado_http_418.codigo() + \" \" + estado_http_418.clase())",
  "print(http_status_418.code() + \" \" + http_status_418.class_name())"
 ],
 "estado-http-422": [
  "imprimir(estado_http_422.codigo() + \" \" + estado_http_422.clase())",
  "print(http_status_422.code() + \" \" + http_status_422.class_name())"
 ],
 "estado-http-429": [
  "imprimir(estado_http_429.codigo() + \" \" + estado_http_429.clase())",
  "print(http_status_429.code() + \" \" + http_status_429.class_name())"
 ],
 "estado-http-500": [
  "imprimir(estado_http_500.codigo() + \" \" + estado_http_500.clase())",
  "print(http_status_500.code() + \" \" + http_status_500.class_name())"
 ],
 "estado-http-502": [
  "imprimir(estado_http_502.codigo() + \" \" + estado_http_502.clase())",
  "print(http_status_502.code() + \" \" + http_status_502.class_name())"
 ],
 "estado-http-503": [
  "imprimir(estado_http_503.codigo() + \" \" + estado_http_503.clase())",
  "print(http_status_503.code() + \" \" + http_status_503.class_name())"
 ],
 "estado-http-504": [
  "imprimir(estado_http_504.codigo() + \" \" + estado_http_504.clase())",
  "print(http_status_504.code() + \" \" + http_status_504.class_name())"
 ],
 "tipo-mime-html": [
  "imprimir(tipo_mime_html.tipo())",
  "print(mime_type_html.type())"
 ],
 "tipo-mime-css": [
  "imprimir(tipo_mime_css.tipo())",
  "print(mime_type_css.type())"
 ],
 "tipo-mime-javascript": [
  "imprimir(tipo_mime_javascript.tipo())",
  "print(mime_type_javascript.type())"
 ],
 "tipo-mime-json": [
  "imprimir(tipo_mime_json.tipo())",
  "print(mime_type_json.type())"
 ],
 "tipo-mime-png": [
  "imprimir(tipo_mime_png.tipo())",
  "print(mime_type_png.type())"
 ],
 "tipo-mime-jpeg": [
  "imprimir(tipo_mime_jpeg.tipo())",
  "print(mime_type_jpeg.type())"
 ],
 "tipo-mime-gif": [
  "imprimir(tipo_mime_gif.tipo())",
  "print(mime_type_gif.type())"
 ],
 "tipo-mime-svg": [
  "imprimir(tipo_mime_svg.tipo())",
  "print(mime_type_svg.type())"
 ],
 "tipo-mime-webp": [
  "imprimir(tipo_mime_webp.tipo())",
  "print(mime_type_webp.type())"
 ],
 "tipo-mime-pdf": [
  "imprimir(tipo_mime_pdf.tipo())",
  "print(mime_type_pdf.type())"
 ],
 "tipo-mime-texto": [
  "imprimir(tipo_mime_texto.tipo())",
  "print(mime_type_texto.type())"
 ],
 "tipo-mime-csv": [
  "imprimir(tipo_mime_csv.tipo())",
  "print(mime_type_csv.type())"
 ],
 "tipo-mime-xml": [
  "imprimir(tipo_mime_xml.tipo())",
  "print(mime_type_xml.type())"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-10');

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
console.log('100/100 librerías tanda-10 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1375');
