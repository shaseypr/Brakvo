package main

// Tanda-08: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-08/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda8Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1175 {
		t.Fatalf("catálogo: %d módulos, quiero 1175", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"roles-nube", "cloud-roles", "imprimir(roles_nube.nivel(\"editor\"))", "print(cloud_roles.level_of(\"editor\"))", "70"},
		{"permisos", "permissions", "imprimir(permisos.combinar([\"leer\"], [\"escribir\", \"leer\"]))", "print(permissions.combine([\"leer\"], [\"escribir\", \"leer\"]))", "[\"leer\", \"escribir\"]"},
		{"claves-api", "api-keys", "imprimir(claves_api.formato_valido(claves_api.generar(\"sk\", 42, 24)))", "print(api_keys.is_valid_format(api_keys.generate(\"sk\", 42, 24)))", "verdadero"},
		{"secretos-util", "secret-tools", "imprimir(secretos_util.enmascarar(\"claveSecreta99\"))", "print(secret_tools.mask(\"claveSecreta99\"))", "cl****99"},
		{"cifrado-nube-util", "cloud-encryption-tools", "imprimir(cifrado_nube_util.descifrar(cifrado_nube_util.xor(\"Hola PR\", \"clave\"), \"clave\"))", "print(cloud_encryption_tools.decrypt(cloud_encryption_tools.xor_cipher(\"Hola PR\", \"clave\"), \"clave\"))", "Hola PR"},
		{"copias-extra", "extra-backups", "imprimir(copias_extra.edad_dias(\"2026-12-01\", \"2026-12-30\"))", "print(extra_backups.age_days(\"2026-12-01\", \"2026-12-30\"))", "29"},
		{"restauracion", "restore-tools", "imprimir(restauracion.tiempo_estimado_min(501, 100))", "print(restore_tools.estimated_minutes(501, 100))", "6"},
		{"migraciones-nube", "cloud-migrations", "imprimir(migraciones_nube.siguiente([\"002_b\", \"001_a\"], [\"001_a\"]))", "print(cloud_migrations.next([\"002_b\", \"001_a\"], [\"001_a\"]))", "002_b"},
		{"bases-nube", "cloud-databases", "imprimir(bases_nube.conexion(\"postgres\", \"db.ejemplo.com\", 0, \"tienda\"))", "print(cloud_databases.connection_string(\"postgres\", \"db.ejemplo.com\", 0, \"tienda\"))", "postgres://db.ejemplo.com:5432/tienda"},
		{"cache-nube", "cloud-cache", "imprimir(cache_nube.tasa_aciertos(90, 10))", "print(cloud_cache.hit_rate(90, 10))", "90"},
		{"cdn-util", "cdn-tools", "imprimir(cdn_util.url(\"cdn.ejemplo.com\", \"img/logo.png\"))", "print(cdn_tools.url_for(\"cdn.ejemplo.com\", \"img/logo.png\"))", "https://cdn.ejemplo.com/img/logo.png"},
		{"almacenamiento-nube", "cloud-storage", "imprimir(almacenamiento_nube.legible(1610612736))", "print(cloud_storage.human_size(1610612736))", "1.5 GB"},
		{"archivos-nube", "cloud-files", "imprimir(archivos_nube.categoria(\"foto.jpg\"))", "print(cloud_files.category_of(\"foto.jpg\"))", "imagen"},
		{"imagenes-nube", "cloud-images", "imprimir(imagenes_nube.redimensionar(1920, 1080, 960, 960))", "print(cloud_images.resize(1920, 1080, 960, 960))", "[960, 540]"},
		{"correos-nube", "cloud-email", "imprimir(correos_nube.valido(\"israel@ejemplo.com\"))", "print(cloud_email.is_valid_email(\"israel@ejemplo.com\"))", "verdadero"},
		{"facturacion-nube", "cloud-billing", "imprimir(facturacion_nube.con_impuesto(100, 11.5))", "print(cloud_billing.with_tax(100, 11.5))", "111.5"},
		{"notificaciones-nube", "cloud-notifications", "imprimir(notificaciones_nube.prioridad(\"urgente\"))", "print(cloud_notifications.priority_for(\"urgente\"))", "5"},
		{"trabajos-fondo", "background-jobs", "imprimir(trabajos_fondo.espera_seg(3))", "print(background_jobs.backoff_sec(3))", "40"},
		{"cron-util", "cron-tools", "imprimir(cron_util.descripcion(\"*/15 * * * *\"))", "print(cron_tools.describe(\"*/15 * * * *\"))", "cada 15 minutos"},
		{"programacion-tareas", "task-scheduling", "imprimir(programacion_tareas.siguiente(540, 60, 605))", "print(task_scheduling.next_run(540, 60, 605))", "660"},
		{"alertas-nube", "cloud-alerts", "imprimir(alertas_nube.mensaje(\"CPU\", 95, 80, 90))", "print(cloud_alerts.message(\"CPU\", 95, 80, 90))", "[CRITICO] CPU: 95 (limite 90)"},
		{"metricas", "metrics", "imprimir(metricas.promedio([10, 20, 30]))", "print(metrics.average([10, 20, 30]))", "20"},
		{"trazas", "traces", "sea t = [trazas.crear(\"api\", 0, 120), trazas.crear(\"db\", 0, 300)]\nimprimir(trazas.mas_lenta(t))", "let t = [traces.create(\"api\", 0, 120), traces.create(\"db\", 0, 300)]\nprint(traces.slowest(t))", "db"},
		{"errores-nube", "cloud-errors", "imprimir(errores_nube.clasificar(503))", "print(cloud_errors.classify(503))", "servidor"},
		{"costos-nube", "cloud-costs", "imprimir(costos_nube.mensual(2, 20, 100, 0.02))", "print(cloud_costs.monthly_estimate(2, 20, 100, 0.02))", "42"},
		{"presupuestos-nube", "cloud-budgets", "imprimir(presupuestos_nube.restante(100, 30))", "print(cloud_budgets.remaining(100, 30))", "70"},
		{"regiones", "regions", "imprimir(regiones.mas_cercana(18, -66))", "print(regions.nearest(18, -66))", "us-east"},
		{"latencias", "latency-tools", "imprimir(latencias.promedio_ms([10, 20, 30]))", "print(latency_tools.average_ms([10, 20, 30]))", "20"},
		{"disponibilidad", "availability", "imprimir(disponibilidad.nueves(99.95))", "print(availability.nines(99.95))", "3"},
		{"seguridad-nube", "cloud-security", "imprimir(seguridad_nube.puntaje(seguridad_nube.cabeceras()))", "print(cloud_security.score(cloud_security.headers()))", "100"},
		{"cortafuegos-util", "firewall-tools", "sea reglas = [cortafuegos_util.regla(443, \"permitir\", \"*\")]\nimprimir(cortafuegos_util.puerto_abierto(reglas, 443))", "sea reglas = [firewall_tools.rule(443, \"permitir\", \"*\")]\nprint(firewall_tools.is_port_open(reglas, 443))", "verdadero"},
		{"cuotas", "quotas", "imprimir(cuotas.restante(1000, 250))", "print(quotas.remaining(1000, 250))", "750"},
		{"variables-entorno", "environment-variables", "imprimir(variables_entorno.parsear(\"PUERTO=8080\")[\"PUERTO\"])", "print(environment_variables.parse(\"PUERTO=8080\")[\"PUERTO\"])", "8080"},
		{"compatibilidad-total", "total-compatibility", "imprimir(compatibilidad_total.etiqueta_html(\"p\", \"Hola\"))", "print(total_compatibility.html_tag(\"p\", \"Hola\"))", "<p>Hola</p>"},
		{"componentes", "components", "imprimir(componentes.tarjeta(\"Titulo\", \"Texto\"))", "print(components.card(\"Titulo\", \"Texto\"))", "<article class=\"tarjeta\"><h3>Titulo</h3><p>Texto</p></article>"},
		{"concurrencia", "concurrency", "imprimir(concurrencia.intentar(42, \"\")[\"valor\"])", "print(concurrency.try_value(42, \"\")[\"valor\"])", "42"},
		{"estilo-matematico", "math-style", "imprimir(estilo_matematico.escala(10, 3))", "print(math_style.scale(10, 3))", "[10, 16.18, 26.18]"},
		{"interop", "interop", "imprimir(interop.exportar_python(\"saludo\", \"Hola\"))", "print(interop.export_python(\"saludo\", \"Hola\"))", "def saludo():\n    return \"Hola\""},
		{"correos", "emails", "sea correo = correos.crear_email(\"a@ejemplo.com\", \"b@ejemplo.com\", \"Hola\", \"Cuerpo\")\nimprimir(correos.email_a_html(correo))", "sea correo = emails.create_email(\"a@ejemplo.com\", \"b@ejemplo.com\", \"Hola\", \"Cuerpo\")\nprint(emails.email_to_html(correo))", "<div class=\"correo\"><h1>Hola</h1><p>Cuerpo</p></div>"},
		{"documentos-word", "word-documents", "sea doc = documentos_word.crear_documento(\"Titulo\", [\"Uno\"])\nimprimir(documentos_word.leer_word(documentos_word.documento_a_word(doc)))", "sea doc = word_documents.create_document(\"Titulo\", [\"Uno\"])\nprint(word_documents.read_word(word_documents.document_to_word(doc)))", "[\"Titulo\", \"Uno\"]"},
		{"hojas-excel", "excel-sheets", "imprimir(hojas_excel.tabla_a_csv([[\"a\", \"b\"], [\"1\", \"2\"]]))", "print(excel_sheets.table_to_csv([[\"a\", \"b\"], [\"1\", \"2\"]]))", "a,b\n1,2"},
		{"presentaciones", "presentations", "sea pres = presentaciones.crear_presentacion(\"Brakvo\", [])\nimprimir(presentaciones.leer_powerpoint(presentaciones.presentacion_a_powerpoint(pres)))", "sea pres = presentations.create_presentation(\"Brakvo\", [])\nprint(presentations.read_powerpoint(presentations.presentation_to_powerpoint(pres)))", "[\"Brakvo\"]"},
		{"pdf", "pdf-files", "imprimir(pdf.leer_pdf(pdf.documento_a_pdf(\"Titulo\", [\"Linea\"])))", "print(pdf_files.read_pdf(pdf_files.document_to_pdf(\"Titulo\", [\"Linea\"])))", "[\"Titulo\", \"Linea\"]"},
		{"convertir-documentos", "convert-documents", "imprimir(convertir_documentos.documento_a_markdown(convertir_documentos.importar(\"# Titulo\\n\\nTexto\", \"markdown\")))", "print(convert_documents.document_to_markdown(convert_documents.import_file(\"# Titulo\\n\\nTexto\", \"markdown\")))", "# Titulo\n\nTexto"},
		{"secuencia-fibonacci", "fibonacci-sequence", "imprimir(secuencia_fibonacci.lista(8))", "print(fibonacci_sequence.list(8))", "[0, 1, 1, 2, 3, 5, 8, 13]"},
		{"secuencia-lucas", "lucas-sequence", "imprimir(secuencia_lucas.lista(8))", "print(lucas_sequence.list(8))", "[2, 1, 3, 4, 7, 11, 18, 29]"},
		{"secuencia-tribonacci", "tribonacci-sequence", "imprimir(secuencia_tribonacci.lista(8))", "print(tribonacci_sequence.list(8))", "[0, 0, 1, 1, 2, 4, 7, 13]"},
		{"secuencia-padovan", "padovan-sequence", "imprimir(secuencia_padovan.lista(8))", "print(padovan_sequence.list(8))", "[1, 1, 1, 2, 2, 3, 4, 5]"},
		{"secuencia-pell", "pell-sequence", "imprimir(secuencia_pell.lista(8))", "print(pell_sequence.list(8))", "[0, 1, 2, 5, 12, 29, 70, 169]"},
		{"secuencia-jacobsthal", "jacobsthal-sequence", "imprimir(secuencia_jacobsthal.lista(8))", "print(jacobsthal_sequence.list(8))", "[0, 1, 1, 3, 5, 11, 21, 43]"},
		{"secuencia-catalan", "catalan-sequence", "imprimir(secuencia_catalan.termino(6))", "print(catalan_sequence.term(6))", "132"},
		{"numeros-triangulares", "triangular-numbers", "imprimir(numeros_triangulares.termino(6))", "print(triangular_numbers.term(6))", "21"},
		{"numeros-cuadrados", "square-numbers", "imprimir(numeros_cuadrados.termino(6))", "print(square_numbers.term(6))", "36"},
		{"numeros-cubicos", "cube-numbers", "imprimir(numeros_cubicos.termino(6))", "print(cube_numbers.term(6))", "216"},
		{"numeros-pentagonales", "pentagonal-numbers", "imprimir(numeros_pentagonales.termino(6))", "print(pentagonal_numbers.term(6))", "51"},
		{"numeros-hexagonales", "hexagonal-numbers", "imprimir(numeros_hexagonales.termino(6))", "print(hexagonal_numbers.term(6))", "66"},
		{"numeros-tetraedricos", "tetrahedral-numbers", "imprimir(numeros_tetraedricos.termino(6))", "print(tetrahedral_numbers.term(6))", "56"},
		{"potencias-de-dos", "powers-of-two", "imprimir(potencias_de_dos.termino(6))", "print(powers_of_two.term(6))", "64"},
		{"potencias-de-tres", "powers-of-three", "imprimir(potencias_de_tres.termino(6))", "print(powers_of_three.term(6))", "729"},
		{"secuencia-factorial", "factorial-sequence", "imprimir(secuencia_factorial.termino(6))", "print(factorial_sequence.term(6))", "720"},
		{"secuencia-primorial", "primorial-sequence", "imprimir(secuencia_primorial.termino(6))", "print(primorial_sequence.term(6))", "30030"},
		{"numeros-de-mersenne", "mersenne-numbers", "imprimir(numeros_de_mersenne.termino(6))", "print(mersenne_numbers.term(6))", "63"},
		{"numeros-de-fermat", "fermat-numbers", "imprimir(numeros_de_fermat.termino(4))", "print(fermat_numbers.term(4))", "65537"},
		{"secuencia-recaman", "recaman-sequence", "imprimir(secuencia_recaman.termino(6))", "print(recaman_sequence.term(6))", "13"},
		{"secuencia-stern", "stern-sequence", "imprimir(secuencia_stern.termino(6))", "print(stern_sequence.term(6))", "2"},
		{"secuencia-particiones", "partition-sequence", "imprimir(secuencia_particiones.termino(6))", "print(partition_sequence.term(6))", "11"},
		{"numeros-de-bell", "bell-numbers", "imprimir(numeros_de_bell.termino(6))", "print(bell_numbers.term(6))", "203"},
		{"secuencia-motzkin", "motzkin-sequence", "imprimir(secuencia_motzkin.termino(6))", "print(motzkin_sequence.term(6))", "51"},
		{"constante-pi", "pi-constant", "imprimir(constante_pi.multiplo(2))", "print(pi_constant.multiple(2))", "6.28318530718"},
		{"constante-e", "e-constant", "imprimir(constante_e.multiplo(2))", "print(e_constant.multiple(2))", "5.43656365692"},
		{"constante-tau", "tau-constant", "imprimir(constante_tau.multiplo(2))", "print(tau_constant.multiple(2))", "12.5663706144"},
		{"numero-aureo", "golden-ratio", "imprimir(numero_aureo.multiplo(2))", "print(golden_ratio.multiple(2))", "3.2360679775"},
		{"raiz-de-dos", "square-root-of-two", "imprimir(raiz_de_dos.multiplo(2))", "print(square_root_of_two.multiple(2))", "2.82842712475"},
		{"raiz-de-tres", "square-root-of-three", "imprimir(raiz_de_tres.multiplo(2))", "print(square_root_of_three.multiple(2))", "3.46410161514"},
		{"constante-de-euler-mascheroni", "euler-mascheroni-constant", "imprimir(constante_de_euler_mascheroni.multiplo(2))", "print(euler_mascheroni_constant.multiple(2))", "1.1544313298"},
		{"constante-de-catalan", "catalan-constant", "imprimir(constante_de_catalan.multiplo(2))", "print(catalan_constant.multiple(2))", "1.83193118835"},
		{"constante-de-apery", "apery-constant", "imprimir(constante_de_apery.multiplo(2))", "print(apery_constant.multiple(2))", "2.40411380632"},
		{"constante-de-khinchin", "khinchin-constant", "imprimir(constante_de_khinchin.multiplo(2))", "print(khinchin_constant.multiple(2))", "5.37090400213"},
		{"numero-plastico", "plastic-number", "imprimir(numero_plastico.multiplo(2))", "print(plastic_number.multiple(2))", "2.64943591449"},
		{"constante-de-feigenbaum", "feigenbaum-constant", "imprimir(constante_de_feigenbaum.multiplo(2))", "print(feigenbaum_constant.multiple(2))", "9.33840321821"},
		{"constante-de-champernowne", "champernowne-constant", "imprimir(constante_de_champernowne.multiplo(2))", "print(champernowne_constant.multiple(2))", "0.246913578202"},
		{"constante-de-mills", "mills-constant", "imprimir(constante_de_mills.multiplo(2))", "print(mills_constant.multiple(2))", "2.61275576773"},
		{"base-dos", "base-two", "imprimir(base_dos.a_base(255))", "print(base_two.to_base(255))", "11111111"},
		{"base-tres", "base-three", "imprimir(base_tres.a_base(255))", "print(base_three.to_base(255))", "100110"},
		{"base-cuatro", "base-four", "imprimir(base_cuatro.a_base(255))", "print(base_four.to_base(255))", "3333"},
		{"base-cinco", "base-five", "imprimir(base_cinco.a_base(255))", "print(base_five.to_base(255))", "2010"},
		{"base-seis", "base-six", "imprimir(base_seis.a_base(255))", "print(base_six.to_base(255))", "1103"},
		{"base-siete", "base-seven", "imprimir(base_siete.a_base(255))", "print(base_seven.to_base(255))", "513"},
		{"base-ocho", "base-eight", "imprimir(base_ocho.a_base(255))", "print(base_eight.to_base(255))", "377"},
		{"base-nueve", "base-nine", "imprimir(base_nueve.a_base(255))", "print(base_nine.to_base(255))", "313"},
		{"base-once", "base-eleven", "imprimir(base_once.a_base(255))", "print(base_eleven.to_base(255))", "212"},
		{"base-doce", "base-twelve", "imprimir(base_doce.a_base(255))", "print(base_twelve.to_base(255))", "193"},
		{"base-dieciseis", "base-sixteen", "imprimir(base_dieciseis.a_base(255))", "print(base_sixteen.to_base(255))", "ff"},
		{"base-veinte", "base-twenty", "imprimir(base_veinte.a_base(255))", "print(base_twenty.to_base(255))", "cf"},
		{"base-treinta-y-dos", "base-thirty-two", "imprimir(base_treinta_y_dos.a_base(255))", "print(base_thirty_two.to_base(255))", "7v"},
		{"base-treinta-y-seis", "base-thirty-six", "imprimir(base_treinta_y_seis.a_base(255))", "print(base_thirty_six.to_base(255))", "73"},
		{"suavizado-cuadratico-entrada", "ease-in-quad", "imprimir(suavizado_cuadratico_entrada.aplicar(0.5))", "print(ease_in_quad.apply(0.5))", "0.25"},
		{"suavizado-cuadratico-salida", "ease-out-quad", "imprimir(suavizado_cuadratico_salida.aplicar(0.5))", "print(ease_out_quad.apply(0.5))", "0.75"},
		{"suavizado-cuadratico-ambos", "ease-in-out-quad", "imprimir(suavizado_cuadratico_ambos.aplicar(0.5))", "print(ease_in_out_quad.apply(0.5))", "0.5"},
		{"suavizado-cubico-entrada", "ease-in-cubic", "imprimir(suavizado_cubico_entrada.aplicar(0.5))", "print(ease_in_cubic.apply(0.5))", "0.125"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-08: %d, quiero 100", len(casos))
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
