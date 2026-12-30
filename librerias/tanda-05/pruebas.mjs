/* Pruebas tanda-05: 25 librerías escritas en Brakvo puro
   (librerias/tanda-05/*.brakvo), embebidas en web/CLI/compilado.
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

assert.equal(Brakvo.modules.length, 1175, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-05');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
 "normalizacion": [
  "imprimir(normalizacion.texto(\"  HOLA   Mundo  \"))",
  "print(normalization.text(\"  HOLA   Mundo  \"))"
 ],
 "deduplicacion": [
  "imprimir(deduplicacion.unicos([1, 2, 2, 3, 1, 4]))",
  "print(deduplication.unique([1, 2, 2, 3, 1, 4]))"
 ],
 "agrupacion": [
  "imprimir(agrupacion.conteo([], \"ciudad\"))",
  "print(grouping.count_by([], \"ciudad\"))"
 ],
 "pivotes": [
  "imprimir(pivotes.crear([], \"mes\", \"producto\", \"venta\"))",
  "print(pivots.create([], \"mes\", \"producto\", \"venta\"))"
 ],
 "histogramas": [
  "imprimir(histogramas.crear([0, 1, 2, 3], 2))",
  "print(histograms.create([0, 1, 2, 3], 2))"
 ],
 "percentiles": [
  "imprimir(percentiles.mediana([3, 1, 2]))",
  "print(percentiles.median([3, 1, 2]))"
 ],
 "correlacion": [
  "imprimir(correlacion.pearson([1, 1, 1], [1, 2, 3]))",
  "print(correlation.pearson([1, 1, 1], [1, 2, 3]))"
 ],
 "regresion": [
  "imprimir(regresion.lineal([1, 2, 3, 4], [3, 5, 7, 9])[\"pendiente\"])",
  "print(regression.linear([1, 2, 3, 4], [3, 5, 7, 9])[\"pendiente\"])"
 ],
 "promedios-moviles": [
  "imprimir(promedios_moviles.simple([1, 2, 3, 4, 5], 3))",
  "print(moving_averages.simple([1, 2, 3, 4, 5], 3))"
 ],
 "deteccion-atipicos": [
  "imprimir(deteccion_atipicos.por_iqr([1, 2, 3, 4, 5, 100]))",
  "print(outlier_detection.by_iqr([1, 2, 3, 4, 5, 100]))"
 ],
 "escalado": [
  "imprimir(escalado.a_rango([0, 5, 10], 0, 100))",
  "print(scaling.to_range([0, 5, 10], 0, 100))"
 ],
 "codificacion-categorica": [
  "imprimir(codificacion_categorica.categorias([]))",
  "print(categorical_encoding.categories([]))"
 ],
 "muestreo-datos": [
  "imprimir(muestreo_datos.sistematico([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))",
  "print(data_sampling.systematic([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))"
 ],
 "division-datos": [
  "imprimir(division_datos.en_partes([1, 2, 3, 4], 2))",
  "print(data_splitting.in_chunks([1, 2, 3, 4], 2))"
 ],
 "validacion-esquemas": [
  "imprimir(validacion_esquemas.requeridos({\"a\": 1}, [\"a\", \"b\", \"c\"]))",
  "print(schema_validation.required({\"a\": 1}, [\"a\", \"b\", \"c\"]))"
 ],
 "migraciones": [
  "imprimir(migraciones.renombrar([{\"nombre\": \"Ana\"}], \"nombre\", \"cliente\")[0][\"cliente\"])",
  "print(migrations.rename_field([{\"nombre\": \"Ana\"}], \"nombre\", \"cliente\")[0][\"cliente\"])"
 ],
 "versiones-datos": [
  "imprimir(versiones_datos.comparar(\"1.2.3\", \"1.2.3\"))",
  "print(data_versions.compare(\"1.2.3\", \"1.2.3\"))"
 ],
 "dif-datos": [
  "imprimir(dif_datos.objetos({\"a\": 1}, {\"a\": 1}))",
  "print(data_diff.diff_objects({\"a\": 1}, {\"a\": 1}))"
 ],
 "fusion-datos": [
  "imprimir(fusion_datos.profunda({\"a\": 1, \"b\": 2}, {\"b\": 9, \"c\": 3}))",
  "print(data_merge.deep_merge({\"a\": 1, \"b\": 2}, {\"b\": 9, \"c\": 3}))"
 ],
 "arboles-decision": [
  "imprimir(arboles_decision.hoja(7))",
  "print(decision_trees.leaf(7))"
 ],
 "clasificacion": [
  "imprimir(clasificacion.exactitud([], []))",
  "print(classification.accuracy([], []))"
 ],
 "agrupamiento-kmedias": [
  "imprimir(agrupamiento_kmedias.distancia([0, 0], [3, 4]))",
  "print(kmeans_clustering.distance([0, 0], [3, 4]))"
 ],
 "vecinos-cercanos": [
  "imprimir(vecinos_cercanos.distancia([0, 0], [3, 4]))",
  "print(nearest_neighbors.distance([0, 0], [3, 4]))"
 ],
 "mineria-texto": [
  "imprimir(mineria_texto.palabras(\"Hola, mundo! Hola Puerto Rico.\"))",
  "print(text_mining.words(\"Hola, mundo! Hola Puerto Rico.\"))"
 ],
 "frecuencias-palabras": [
  "imprimir(frecuencias_palabras.contar([]))",
  "print(word_frequencies.count([]))"
 ],
 "sentimientos": [
  "imprimir(sentimientos.puntaje(\"Esto es bueno y excelente\"))",
  "print(sentiment_basics.score(\"Esto es bueno y excelente\"))"
 ],
 "resumen-texto": [
  "imprimir(resumen_texto.oraciones(\"Uno. Dos! Tres?\"))",
  "print(text_summary.sentences(\"Uno. Dos! Tres?\"))"
 ],
 "extraccion-entidades": [
  "imprimir(extraccion_entidades.correos(\"escribe a ana@ejemplo.com o luis@pr.org hoy\"))",
  "print(entity_extraction.emails(\"escribe a ana@ejemplo.com o luis@pr.org hoy\"))"
 ],
 "tablas-extra": [
  "imprimir(tablas_extra.columna([{\"a\": 1}, {\"b\": 2}], \"a\"))",
  "print(table_tools.column([{\"a\": 1}, {\"b\": 2}], \"a\"))"
 ],
 "rutas-datos": [
  "imprimir(rutas_datos.obtener({\"usuario\": {\"nombre\": \"Ana\"}}, \"usuario.nombre\", \"\"))",
  "print(data_paths.get_path({\"usuario\": {\"nombre\": \"Ana\"}}, \"usuario.nombre\", \"\"))"
 ],
 "cifrado-simple": [
  "imprimir(cifrado_simple.cesar(\"abc\", 3))",
  "print(simple_cipher.caesar(\"abc\", 3))"
 ],
 "sumas-verificacion": [
  "imprimir(sumas_verificacion.suma_bytes(\"\"))",
  "print(checksums.byte_sum(\"\"))"
 ],
 "codigos-barras": [
  "imprimir(codigos_barras.ean13_digito(\"400638133393\"))",
  "print(barcodes.ean13_check_digit(\"400638133393\"))"
 ],
 "cookies": [
  "imprimir(cookies.crear(\"sesion\", \"abc\", 1))",
  "print(web_cookies.create(\"sesion\", \"abc\", 1))"
 ],
 "sesiones": [
  "imprimir(sesiones.crear(\"abc\", 1000, 5000)[\"id\"])",
  "print(sessions.create(\"abc\", 1000, 5000)[\"id\"])"
 ],
 "encabezados": [
  "imprimir(encabezados.tipo_contenido(\"index.html\"))",
  "print(headers.content_type(\"index.html\"))"
 ],
 "cors": [
  "imprimir(cors.origen_permitido(\"https://a.com\", [\"https://a.com\", \"https://b.com\"]))",
  "print(cors_tools.origin_allowed(\"https://a.com\", [\"https://a.com\", \"https://b.com\"]))"
 ],
 "seguridad-web": [
  "imprimir(seguridad_web.escapar_html(\"<b>Ana & Luis</b>\"))",
  "print(web_security.escape_html(\"<b>Ana & Luis</b>\"))"
 ],
 "contrasenas-web": [
  "imprimir(contrasenas_web.fortaleza(\"abc\"))",
  "print(web_passwords.strength(\"abc\"))"
 ],
 "tokens": [
  "imprimir(tokens.generar(42, 32))",
  "print(web_tokens.generate(42, 32))"
 ],
 "jwt-util": [
  "imprimir(jwt_util.decodificar(\"no-es-jwt\"))",
  "print(jwt_tools.decode(\"no-es-jwt\"))"
 ],
 "subida-archivos": [
  "imprimir(subida_archivos.extension(\"foto.PNG\"))",
  "print(file_uploads.extension(\"foto.PNG\"))"
 ],
 "imagenes-web": [
  "imprimir(imagenes_web.relacion_aspecto(1920, 1080))",
  "print(web_images.aspect_ratio(1920, 1080))"
 ],
 "videos-web": [
  "imprimir(videos_web.duracion_texto(0))",
  "print(web_videos.duration_text(0))"
 ],
 "audio-web": [
  "imprimir(audio_web.lineal_a_db(0))",
  "print(web_audio.linear_to_db(0))"
 ],
 "fuentes-web": [
  "imprimir(fuentes_web.pila(\"sans\"))",
  "print(web_fonts.stack(\"sans\"))"
 ],
 "temas": [
  "imprimir(temas.contraste_texto(\"#ffffff\"))",
  "print(themes.text_contrast(\"#ffffff\"))"
 ],
 "modo-oscuro": [
  "imprimir(modo_oscuro.preferido(\"oscuro\", \"\"))",
  "print(dark_mode.preferred(\"oscuro\", \"\"))"
 ],
 "responsive": [
  "imprimir(responsive.punto_quiebre(375))",
  "print(responsive_tools.breakpoint(375))"
 ],
 "rejillas-css": [
  "imprimir(rejillas_css.columnas_css(3))",
  "print(css_grids.columns_css(3))"
 ],
 "flexbox": [
  "imprimir(flexbox.contenedor(\"row\", \"center\", 8))",
  "print(flexbox_tools.container(\"row\", \"center\", 8))"
 ],
 "animaciones-css": [
  "imprimir(animaciones_css.fotogramas(\"aparecer\", 0, 1))",
  "print(css_animations.keyframes(\"aparecer\", 0, 1))"
 ],
 "transiciones": [
  "imprimir(transiciones.css(\"opacity\", 300, \"ease-out\"))",
  "print(css_transitions.transition_css(\"opacity\", 300, \"ease-out\"))"
 ],
 "sombras-css": [
  "imprimir(sombras_css.sombra_css(0, 4, 12, \"\"))",
  "print(css_shadows.shadow_css(0, 4, 12, \"\"))"
 ],
 "bordes": [
  "imprimir(bordes.radio_css(12))",
  "print(css_borders.radius_css(12))"
 ],
 "espaciado": [
  "imprimir(espaciado.escala(0))",
  "print(css_spacing.scale(0))"
 ],
 "tipografia": [
  "imprimir(tipografia.altura_linea(16, 1.5))",
  "print(typography.line_height(16, 1.5))"
 ],
 "iconos-web": [
  "imprimir(iconos_web.tamano_px(\"xs\"))",
  "print(web_icons.size_px(\"xs\"))"
 ],
 "menus": [
  "imprimir(menus.es_padre({\"texto\": \"Solo\", \"ruta\": \"/solo\"}))",
  "print(web_menus.is_parent({\"texto\": \"Solo\", \"ruta\": \"/solo\"}))"
 ],
 "migas-pan": [
  "imprimir(migas_pan.actual([]))",
  "print(breadcrumbs.current([]))"
 ],
 "paginacion": [
  "imprimir(paginacion.total_paginas(95, 10))",
  "print(pagination.total_pages(95, 10))"
 ],
 "buscadores-web": [
  "imprimir(buscadores_web.normalizar(\"  Hola   MUNDO \"))",
  "print(web_search_box.normalize(\"  Hola   MUNDO \"))"
 ],
 "filtros-web": [
  "imprimir(largo(filtros_web.aplicar([{\"color\": \"rojo\"}, {\"color\": \"azul\"}], \"color\", \"rojo\")))",
  "print(largo(web_filters.apply([{\"color\": \"rojo\"}, {\"color\": \"azul\"}], \"color\", \"rojo\")))"
 ],
 "carruseles": [
  "imprimir(carruseles.siguiente(0, 3))",
  "print(carousels.next(0, 3))"
 ],
 "modales": [
  "imprimir(modales.abrir(modales.crear(\"aviso\", \"Hola\"))[\"abierto\"])",
  "print(modals.open(modals.create(\"aviso\", \"Hola\"))[\"abierto\"])"
 ],
 "pestanas": [
  "imprimir(pestanas.activar(pestanas.crear([\"Uno\", \"Dos\"]), 1)[\"activa\"])",
  "print(ui_tabs.activate(ui_tabs.create([\"Uno\", \"Dos\"]), 1)[\"activa\"])"
 ],
 "acordeones": [
  "imprimir(acordeones.cantidad_abiertos(acordeones.crear(3, falso)))",
  "print(accordions.open_count(accordions.create(3, falso)))"
 ],
 "tarjetas-ui": [
  "imprimir(tarjetas_ui.html(\"Hola\", \"Mundo\"))",
  "print(ui_cards.card_html(\"Hola\", \"Mundo\"))"
 ],
 "botones-ui": [
  "imprimir(botones_ui.clase(\"primario\", \"lg\"))",
  "print(ui_buttons.class_name(\"primario\", \"lg\"))"
 ],
 "alertas-ui": [
  "imprimir(alertas_ui.es_tipo(\"exito\"))",
  "print(ui_alerts.is_type(\"exito\"))"
 ],
 "progreso-ui": [
  "imprimir(progreso_ui.porcentaje(50, 200))",
  "print(ui_progress.percent(50, 200))"
 ],
 "estrellas-ui": [
  "imprimir(estrellas_ui.redondear_media(4.3))",
  "print(ui_stars.round_half(4.3))"
 ],
 "precios-ui": [
  "imprimir(precios_ui.formato(0))",
  "print(ui_pricing.format(0))"
 ],
 "carrito-ui": [
  "imprimir(carrito_ui.total([]))",
  "print(ui_cart.total([]))"
 ],
 "registro-ui": [
  "imprimir(registro_ui.es_email(\"ana@ejemplo.com\"))",
  "print(ui_signup.is_email(\"ana@ejemplo.com\"))"
 ],
 "inicio-sesion-ui": [
  "imprimir(inicio_sesion_ui.es_email(\"ana@ejemplo.com\"))",
  "print(ui_login.is_email(\"ana@ejemplo.com\"))"
 ],
 "perfil-ui": [
  "imprimir(perfil_ui.iniciales(\"Israel Requena\"))",
  "print(ui_profile.initials(\"Israel Requena\"))"
 ],
 "comentarios-ui": [
  "imprimir(comentarios_ui.html(\"<b>Hola & \\\"tu\\\"</b>\"))",
  "print(ui_comments.comment_html(\"<b>Hola & \\\"tu\\\"</b>\"))"
 ],
 "reacciones": [
  "imprimir(reacciones.total([]))",
  "print(reactions.total([]))"
 ],
 "compartir": [
  "imprimir(compartir.texto(\"Hola\", \"https://ejemplo.com\"))",
  "print(sharing.text(\"Hola\", \"https://ejemplo.com\"))"
 ],
 "meta-etiquetas": [
  "imprimir(meta_etiquetas.descripcion(\"Hola mundo\"))",
  "print(meta_tags.description(\"Hola mundo\"))"
 ],
 "sitemap": [
  "imprimir(sitemap.es_valida(\"https://ejemplo.com\"))",
  "print(sitemap_tools.is_valid_url(\"https://ejemplo.com\"))"
 ],
 "pwa": [
  "imprimir(pwa.nombre_corto(\"Tirale PR Social\"))",
  "print(pwa_tools.short_name(\"Tirale PR Social\"))"
 ],
 "contabilidad": [
  "imprimir(contabilidad.cuadra([{\"cuenta\": \"caja\", \"debe\": 50, \"haber\": 0}]))",
  "print(accounting.is_balanced([{\"cuenta\": \"caja\", \"debe\": 50, \"haber\": 0}]))"
 ],
 "libro-mayor": [
  "imprimir(largo(libro_mayor.registrar([], \"caja\", 100, 0)))",
  "print(largo(ledger.record([], \"caja\", 100, 0)))"
 ],
 "balances": [
  "imprimir(balances.activo_total([1000, 500, 250]))",
  "print(balance_sheets.total_assets([1000, 500, 250]))"
 ],
 "flujo-caja": [
  "imprimir(flujo_caja.neto([]))",
  "print(cash_flow.net([]))"
 ],
 "cuentas-cobrar": [
  "imprimir(cuentas_cobrar.total_pendiente([{\"monto\": 100}, {\"monto\": 200}]))",
  "print(accounts_receivable.total_due([{\"monto\": 100}, {\"monto\": 200}]))"
 ],
 "cuentas-pagar": [
  "imprimir(cuentas_pagar.total_pendiente([{\"monto\": 120}, {\"monto\": 60}]))",
  "print(accounts_payable.total_due([{\"monto\": 120}, {\"monto\": 60}]))"
 ],
 "cotizaciones": [
  "imprimir(cotizaciones.valida_hasta(100, 30))",
  "print(quotes.valid_until(100, 30))"
 ],
 "ordenes-compra": [
  "imprimir(ordenes_compra.total([]))",
  "print(purchase_orders.total([]))"
 ],
 "recibos": [
  "imprimir(recibos.numero(\"REC\", 15))",
  "print(receipts.number(\"REC\", 15))"
 ],
 "notas-credito": [
  "imprimir(notas_credito.aplicar(200, 70))",
  "print(credit_notes.apply(200, 70))"
 ],
 "descuentos": [
  "imprimir(descuentos.monto(200, 25))",
  "print(discounts.amount(200, 25))"
 ],
 "cupones": [
  "imprimir(cupones.codigo_valido(\"ABCD-1234\"))",
  "print(coupons.valid_code(\"ABCD-1234\"))"
 ],
 "promociones": [
  "imprimir(promociones.precio_promo(100, 30))",
  "print(promotions.promo_price(100, 30))"
 ],
 "fidelidad": [
  "imprimir(fidelidad.puntos(100, 1))",
  "print(loyalty.points(100, 1))"
 ],
 "referidos": [
  "imprimir(referidos.codigo(\"Israel Requena\", 7))",
  "print(referrals.code(\"Israel Requena\", 7))"
 ],
 "comisiones": [
  "imprimir(comisiones.monto(1000, 10))",
  "print(commissions.amount(1000, 10))"
 ],
 "propinas": [
  "imprimir(propinas.monto(100, 15))",
  "print(tips.amount(100, 15))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-05');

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
console.log('100/100 librerías tanda-05 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1175');
