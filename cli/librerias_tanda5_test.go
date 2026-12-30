package main

// Tanda-05: 100 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-05/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda5Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 275 {
		t.Fatalf("catálogo: %d módulos, quiero 175 (25 tanda-01 + 25 tanda-02 + 25 tanda-03 + 100 tanda-05)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"normalizacion", "normalization", "imprimir(normalizacion.texto(\"  HOLA   Mundo  \"))", "print(normalization.text(\"  HOLA   Mundo  \"))", "hola mundo"},
		{"deduplicacion", "deduplication", "imprimir(deduplicacion.unicos([1, 2, 2, 3, 1, 4]))", "print(deduplication.unique([1, 2, 2, 3, 1, 4]))", "[1, 2, 3, 4]"},
		{"agrupacion", "grouping", "imprimir(agrupacion.conteo([], \"ciudad\"))", "print(grouping.count_by([], \"ciudad\"))", "{}"},
		{"pivotes", "pivots", "imprimir(pivotes.crear([], \"mes\", \"producto\", \"venta\"))", "print(pivots.create([], \"mes\", \"producto\", \"venta\"))", "{}"},
		{"histogramas", "histograms", "imprimir(histogramas.crear([0, 1, 2, 3], 2))", "print(histograms.create([0, 1, 2, 3], 2))", "[2, 2]"},
		{"percentiles", "percentiles", "imprimir(percentiles.mediana([3, 1, 2]))", "print(percentiles.median([3, 1, 2]))", "2"},
		{"correlacion", "correlation", "imprimir(correlacion.pearson([1, 1, 1], [1, 2, 3]))", "print(correlation.pearson([1, 1, 1], [1, 2, 3]))", "0"},
		{"regresion", "regression", "imprimir(regresion.lineal([1, 2, 3, 4], [3, 5, 7, 9])[\"pendiente\"])", "print(regression.linear([1, 2, 3, 4], [3, 5, 7, 9])[\"pendiente\"])", "2"},
		{"promedios-moviles", "moving-averages", "imprimir(promedios_moviles.simple([1, 2, 3, 4, 5], 3))", "print(moving_averages.simple([1, 2, 3, 4, 5], 3))", "[2, 3, 4]"},
		{"deteccion-atipicos", "outlier-detection", "imprimir(deteccion_atipicos.por_iqr([1, 2, 3, 4, 5, 100]))", "print(outlier_detection.by_iqr([1, 2, 3, 4, 5, 100]))", "[100]"},
		{"escalado", "scaling", "imprimir(escalado.a_rango([0, 5, 10], 0, 100))", "print(scaling.to_range([0, 5, 10], 0, 100))", "[0, 50, 100]"},
		{"codificacion-categorica", "categorical-encoding", "imprimir(codificacion_categorica.categorias([]))", "print(categorical_encoding.categories([]))", "[]"},
		{"muestreo-datos", "data-sampling", "imprimir(muestreo_datos.sistematico([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))", "print(data_sampling.systematic([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))", "[1, 3, 5, 7, 9]"},
		{"division-datos", "data-splitting", "imprimir(division_datos.en_partes([1, 2, 3, 4], 2))", "print(data_splitting.in_chunks([1, 2, 3, 4], 2))", "[[1, 2], [3, 4]]"},
		{"validacion-esquemas", "schema-validation", "imprimir(validacion_esquemas.requeridos({\"a\": 1}, [\"a\", \"b\", \"c\"]))", "print(schema_validation.required({\"a\": 1}, [\"a\", \"b\", \"c\"]))", "[\"b\", \"c\"]"},
		{"migraciones", "migrations", "imprimir(migraciones.renombrar([{\"nombre\": \"Ana\"}], \"nombre\", \"cliente\")[0][\"cliente\"])", "print(migrations.rename_field([{\"nombre\": \"Ana\"}], \"nombre\", \"cliente\")[0][\"cliente\"])", "Ana"},
		{"versiones-datos", "data-versions", "imprimir(versiones_datos.comparar(\"1.2.3\", \"1.2.3\"))", "print(data_versions.compare(\"1.2.3\", \"1.2.3\"))", "0"},
		{"dif-datos", "data-diff", "imprimir(dif_datos.objetos({\"a\": 1}, {\"a\": 1}))", "print(data_diff.diff_objects({\"a\": 1}, {\"a\": 1}))", "{}"},
		{"fusion-datos", "data-merge", "imprimir(fusion_datos.profunda({\"a\": 1, \"b\": 2}, {\"b\": 9, \"c\": 3}))", "print(data_merge.deep_merge({\"a\": 1, \"b\": 2}, {\"b\": 9, \"c\": 3}))", "{\"a\": 1, \"b\": 9, \"c\": 3}"},
		{"arboles-decision", "decision-trees", "imprimir(arboles_decision.hoja(7))", "print(decision_trees.leaf(7))", "{\"tipo\": \"hoja\", \"valor\": 7}"},
		{"clasificacion", "classification", "imprimir(clasificacion.exactitud([], []))", "print(classification.accuracy([], []))", "0"},
		{"agrupamiento-kmedias", "kmeans-clustering", "imprimir(agrupamiento_kmedias.distancia([0, 0], [3, 4]))", "print(kmeans_clustering.distance([0, 0], [3, 4]))", "5"},
		{"vecinos-cercanos", "nearest-neighbors", "imprimir(vecinos_cercanos.distancia([0, 0], [3, 4]))", "print(nearest_neighbors.distance([0, 0], [3, 4]))", "5"},
		{"mineria-texto", "text-mining", "imprimir(mineria_texto.palabras(\"Hola, mundo! Hola Puerto Rico.\"))", "print(text_mining.words(\"Hola, mundo! Hola Puerto Rico.\"))", "[\"hola\", \"mundo\", \"hola\", \"puerto\", \"rico\"]"},
		{"frecuencias-palabras", "word-frequencies", "imprimir(frecuencias_palabras.contar([]))", "print(word_frequencies.count([]))", "{}"},
		{"sentimientos", "sentiment-basics", "imprimir(sentimientos.puntaje(\"Esto es bueno y excelente\"))", "print(sentiment_basics.score(\"Esto es bueno y excelente\"))", "2"},
		{"resumen-texto", "text-summary", "imprimir(resumen_texto.oraciones(\"Uno. Dos! Tres?\"))", "print(text_summary.sentences(\"Uno. Dos! Tres?\"))", "[\"Uno\", \"Dos\", \"Tres\"]"},
		{"extraccion-entidades", "entity-extraction", "imprimir(extraccion_entidades.correos(\"escribe a ana@ejemplo.com o luis@pr.org hoy\"))", "print(entity_extraction.emails(\"escribe a ana@ejemplo.com o luis@pr.org hoy\"))", "[\"ana@ejemplo.com\", \"luis@pr.org\"]"},
		{"tablas-extra", "table-tools", "imprimir(tablas_extra.columna([{\"a\": 1}, {\"b\": 2}], \"a\"))", "print(table_tools.column([{\"a\": 1}, {\"b\": 2}], \"a\"))", "[1, nulo]"},
		{"rutas-datos", "data-paths", "imprimir(rutas_datos.obtener({\"usuario\": {\"nombre\": \"Ana\"}}, \"usuario.nombre\", \"\"))", "print(data_paths.get_path({\"usuario\": {\"nombre\": \"Ana\"}}, \"usuario.nombre\", \"\"))", "Ana"},
		{"cifrado-simple", "simple-cipher", "imprimir(cifrado_simple.cesar(\"abc\", 3))", "print(simple_cipher.caesar(\"abc\", 3))", "def"},
		{"sumas-verificacion", "checksums", "imprimir(sumas_verificacion.suma_bytes(\"\"))", "print(checksums.byte_sum(\"\"))", "0"},
		{"codigos-barras", "barcodes", "imprimir(codigos_barras.ean13_digito(\"400638133393\"))", "print(barcodes.ean13_check_digit(\"400638133393\"))", "1"},
		{"cookies", "web-cookies", "imprimir(cookies.crear(\"sesion\", \"abc\", 1))", "print(web_cookies.create(\"sesion\", \"abc\", 1))", "sesion=abc; Max-Age=86400; Path=/; SameSite=Lax"},
		{"sesiones", "sessions", "imprimir(sesiones.crear(\"abc\", 1000, 5000)[\"id\"])", "print(sessions.create(\"abc\", 1000, 5000)[\"id\"])", "abc"},
		{"encabezados", "headers", "imprimir(encabezados.tipo_contenido(\"index.html\"))", "print(headers.content_type(\"index.html\"))", "text/html; charset=utf-8"},
		{"cors", "cors-tools", "imprimir(cors.origen_permitido(\"https://a.com\", [\"https://a.com\", \"https://b.com\"]))", "print(cors_tools.origin_allowed(\"https://a.com\", [\"https://a.com\", \"https://b.com\"]))", "verdadero"},
		{"seguridad-web", "web-security", "imprimir(seguridad_web.escapar_html(\"<b>Ana & Luis</b>\"))", "print(web_security.escape_html(\"<b>Ana & Luis</b>\"))", "&lt;b&gt;Ana &amp; Luis&lt;/b&gt;"},
		{"contrasenas-web", "web-passwords", "imprimir(contrasenas_web.fortaleza(\"abc\"))", "print(web_passwords.strength(\"abc\"))", "0"},
		{"tokens", "web-tokens", "imprimir(tokens.generar(42, 32))", "print(web_tokens.generate(42, 32))", "2xvNYfFQj1bnMestEDuE07nH_WkSe65z"},
		{"jwt-util", "jwt-tools", "imprimir(jwt_util.decodificar(\"no-es-jwt\"))", "print(jwt_tools.decode(\"no-es-jwt\"))", "nulo"},
		{"subida-archivos", "file-uploads", "imprimir(subida_archivos.extension(\"foto.PNG\"))", "print(file_uploads.extension(\"foto.PNG\"))", "png"},
		{"imagenes-web", "web-images", "imprimir(imagenes_web.relacion_aspecto(1920, 1080))", "print(web_images.aspect_ratio(1920, 1080))", "16:9"},
		{"videos-web", "web-videos", "imprimir(videos_web.duracion_texto(0))", "print(web_videos.duration_text(0))", "0:00"},
		{"audio-web", "web-audio", "imprimir(audio_web.lineal_a_db(0))", "print(web_audio.linear_to_db(0))", "-100"},
		{"fuentes-web", "web-fonts", "imprimir(fuentes_web.pila(\"sans\"))", "print(web_fonts.stack(\"sans\"))", "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"},
		{"temas", "themes", "imprimir(temas.contraste_texto(\"#ffffff\"))", "print(themes.text_contrast(\"#ffffff\"))", "#000000"},
		{"modo-oscuro", "dark-mode", "imprimir(modo_oscuro.preferido(\"oscuro\", \"\"))", "print(dark_mode.preferred(\"oscuro\", \"\"))", "oscuro"},
		{"responsive", "responsive-tools", "imprimir(responsive.punto_quiebre(375))", "print(responsive_tools.breakpoint(375))", "movil"},
		{"rejillas-css", "css-grids", "imprimir(rejillas_css.columnas_css(3))", "print(css_grids.columns_css(3))", "repeat(3, 1fr)"},
		{"flexbox", "flexbox-tools", "imprimir(flexbox.contenedor(\"row\", \"center\", 8))", "print(flexbox_tools.container(\"row\", \"center\", 8))", "display:flex;flex-direction:row;align-items:center;gap:8px"},
		{"animaciones-css", "css-animations", "imprimir(animaciones_css.fotogramas(\"aparecer\", 0, 1))", "print(css_animations.keyframes(\"aparecer\", 0, 1))", "@keyframes aparecer{from{opacity:0}to{opacity:1}}"},
		{"transiciones", "css-transitions", "imprimir(transiciones.css(\"opacity\", 300, \"ease-out\"))", "print(css_transitions.transition_css(\"opacity\", 300, \"ease-out\"))", "transition:opacity 300ms ease-out"},
		{"sombras-css", "css-shadows", "imprimir(sombras_css.sombra_css(0, 4, 12, \"\"))", "print(css_shadows.shadow_css(0, 4, 12, \"\"))", "box-shadow:0px 4px 12px rgba(0,0,0,0.2)"},
		{"bordes", "css-borders", "imprimir(bordes.radio_css(12))", "print(css_borders.radius_css(12))", "border-radius:12px"},
		{"espaciado", "css-spacing", "imprimir(espaciado.escala(0))", "print(css_spacing.scale(0))", "0"},
		{"tipografia", "typography", "imprimir(tipografia.altura_linea(16, 1.5))", "print(typography.line_height(16, 1.5))", "24"},
		{"iconos-web", "web-icons", "imprimir(iconos_web.tamano_px(\"xs\"))", "print(web_icons.size_px(\"xs\"))", "12"},
		{"menus", "web-menus", "imprimir(menus.es_padre({\"texto\": \"Solo\", \"ruta\": \"/solo\"}))", "print(web_menus.is_parent({\"texto\": \"Solo\", \"ruta\": \"/solo\"}))", "falso"},
		{"migas-pan", "breadcrumbs", "imprimir(migas_pan.actual([]))", "print(breadcrumbs.current([]))", "nulo"},
		{"paginacion", "pagination", "imprimir(paginacion.total_paginas(95, 10))", "print(pagination.total_pages(95, 10))", "10"},
		{"buscadores-web", "web-search-box", "imprimir(buscadores_web.normalizar(\"  Hola   MUNDO \"))", "print(web_search_box.normalize(\"  Hola   MUNDO \"))", "hola mundo"},
		{"filtros-web", "web-filters", "imprimir(largo(filtros_web.aplicar([{\"color\": \"rojo\"}, {\"color\": \"azul\"}], \"color\", \"rojo\")))", "print(largo(web_filters.apply([{\"color\": \"rojo\"}, {\"color\": \"azul\"}], \"color\", \"rojo\")))", "1"},
		{"carruseles", "carousels", "imprimir(carruseles.siguiente(0, 3))", "print(carousels.next(0, 3))", "1"},
		{"modales", "modals", "imprimir(modales.abrir(modales.crear(\"aviso\", \"Hola\"))[\"abierto\"])", "print(modals.open(modals.create(\"aviso\", \"Hola\"))[\"abierto\"])", "verdadero"},
		{"pestanas", "ui-tabs", "imprimir(pestanas.activar(pestanas.crear([\"Uno\", \"Dos\"]), 1)[\"activa\"])", "print(ui_tabs.activate(ui_tabs.create([\"Uno\", \"Dos\"]), 1)[\"activa\"])", "1"},
		{"acordeones", "accordions", "imprimir(acordeones.cantidad_abiertos(acordeones.crear(3, falso)))", "print(accordions.open_count(accordions.create(3, falso)))", "0"},
		{"tarjetas-ui", "ui-cards", "imprimir(tarjetas_ui.html(\"Hola\", \"Mundo\"))", "print(ui_cards.card_html(\"Hola\", \"Mundo\"))", "<article class=\"tarjeta\"><h3>Hola</h3><p>Mundo</p></article>"},
		{"botones-ui", "ui-buttons", "imprimir(botones_ui.clase(\"primario\", \"lg\"))", "print(ui_buttons.class_name(\"primario\", \"lg\"))", "btn btn-primario btn-lg"},
		{"alertas-ui", "ui-alerts", "imprimir(alertas_ui.es_tipo(\"exito\"))", "print(ui_alerts.is_type(\"exito\"))", "verdadero"},
		{"progreso-ui", "ui-progress", "imprimir(progreso_ui.porcentaje(50, 200))", "print(ui_progress.percent(50, 200))", "25"},
		{"estrellas-ui", "ui-stars", "imprimir(estrellas_ui.redondear_media(4.3))", "print(ui_stars.round_half(4.3))", "4.5"},
		{"precios-ui", "ui-pricing", "imprimir(precios_ui.formato(0))", "print(ui_pricing.format(0))", "$0.00"},
		{"carrito-ui", "ui-cart", "imprimir(carrito_ui.total([]))", "print(ui_cart.total([]))", "0"},
		{"registro-ui", "ui-signup", "imprimir(registro_ui.es_email(\"ana@ejemplo.com\"))", "print(ui_signup.is_email(\"ana@ejemplo.com\"))", "verdadero"},
		{"inicio-sesion-ui", "ui-login", "imprimir(inicio_sesion_ui.es_email(\"ana@ejemplo.com\"))", "print(ui_login.is_email(\"ana@ejemplo.com\"))", "verdadero"},
		{"perfil-ui", "ui-profile", "imprimir(perfil_ui.iniciales(\"Israel Requena\"))", "print(ui_profile.initials(\"Israel Requena\"))", "IR"},
		{"comentarios-ui", "ui-comments", "imprimir(comentarios_ui.html(\"<b>Hola & \\\"tu\\\"</b>\"))", "print(ui_comments.comment_html(\"<b>Hola & \\\"tu\\\"</b>\"))", "&lt;b&gt;Hola &amp; &quot;tu&quot;&lt;/b&gt;"},
		{"reacciones", "reactions", "imprimir(reacciones.total([]))", "print(reactions.total([]))", "0"},
		{"compartir", "sharing", "imprimir(compartir.texto(\"Hola\", \"https://ejemplo.com\"))", "print(sharing.text(\"Hola\", \"https://ejemplo.com\"))", "Hola https://ejemplo.com"},
		{"meta-etiquetas", "meta-tags", "imprimir(meta_etiquetas.descripcion(\"Hola mundo\"))", "print(meta_tags.description(\"Hola mundo\"))", "<meta name=\"description\" content=\"Hola mundo\">"},
		{"sitemap", "sitemap-tools", "imprimir(sitemap.es_valida(\"https://ejemplo.com\"))", "print(sitemap_tools.is_valid_url(\"https://ejemplo.com\"))", "verdadero"},
		{"pwa", "pwa-tools", "imprimir(pwa.nombre_corto(\"Tirale PR Social\"))", "print(pwa_tools.short_name(\"Tirale PR Social\"))", "Tirale"},
		{"contabilidad", "accounting", "imprimir(contabilidad.cuadra([{\"cuenta\": \"caja\", \"debe\": 50, \"haber\": 0}]))", "print(accounting.is_balanced([{\"cuenta\": \"caja\", \"debe\": 50, \"haber\": 0}]))", "falso"},
		{"libro-mayor", "ledger", "imprimir(largo(libro_mayor.registrar([], \"caja\", 100, 0)))", "print(largo(ledger.record([], \"caja\", 100, 0)))", "1"},
		{"balances", "balance-sheets", "imprimir(balances.activo_total([1000, 500, 250]))", "print(balance_sheets.total_assets([1000, 500, 250]))", "1750"},
		{"flujo-caja", "cash-flow", "imprimir(flujo_caja.neto([]))", "print(cash_flow.net([]))", "0"},
		{"cuentas-cobrar", "accounts-receivable", "imprimir(cuentas_cobrar.total_pendiente([{\"monto\": 100}, {\"monto\": 200}]))", "print(accounts_receivable.total_due([{\"monto\": 100}, {\"monto\": 200}]))", "300"},
		{"cuentas-pagar", "accounts-payable", "imprimir(cuentas_pagar.total_pendiente([{\"monto\": 120}, {\"monto\": 60}]))", "print(accounts_payable.total_due([{\"monto\": 120}, {\"monto\": 60}]))", "180"},
		{"cotizaciones", "quotes", "imprimir(cotizaciones.valida_hasta(100, 30))", "print(quotes.valid_until(100, 30))", "130"},
		{"ordenes-compra", "purchase-orders", "imprimir(ordenes_compra.total([]))", "print(purchase_orders.total([]))", "0"},
		{"recibos", "receipts", "imprimir(recibos.numero(\"REC\", 15))", "print(receipts.number(\"REC\", 15))", "REC-000015"},
		{"notas-credito", "credit-notes", "imprimir(notas_credito.aplicar(200, 70))", "print(credit_notes.apply(200, 70))", "130"},
		{"descuentos", "discounts", "imprimir(descuentos.monto(200, 25))", "print(discounts.amount(200, 25))", "50"},
		{"cupones", "coupons", "imprimir(cupones.codigo_valido(\"ABCD-1234\"))", "print(coupons.valid_code(\"ABCD-1234\"))", "verdadero"},
		{"promociones", "promotions", "imprimir(promociones.precio_promo(100, 30))", "print(promotions.promo_price(100, 30))", "70"},
		{"fidelidad", "loyalty", "imprimir(fidelidad.puntos(100, 1))", "print(loyalty.points(100, 1))", "100"},
		{"referidos", "referrals", "imprimir(referidos.codigo(\"Israel Requena\", 7))", "print(referrals.code(\"Israel Requena\", 7))", "ISRAEL-7"},
		{"comisiones", "commissions", "imprimir(comisiones.monto(1000, 10))", "print(commissions.amount(1000, 10))", "100"},
		{"propinas", "tips", "imprimir(propinas.monto(100, 15))", "print(tips.amount(100, 15))", "15"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-05: %d, quiero 100", len(casos))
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
