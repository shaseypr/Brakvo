/* Pruebas tanda-08: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 775, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1175, 'catálogo total 1175');
const SONDAS = {
 "roles-nube": [
  "imprimir(roles_nube.nivel(\"editor\"))",
  "print(cloud_roles.level_of(\"editor\"))"
 ],
 "permisos": [
  "imprimir(permisos.combinar([\"leer\"], [\"escribir\", \"leer\"]))",
  "print(permissions.combine([\"leer\"], [\"escribir\", \"leer\"]))"
 ],
 "claves-api": [
  "imprimir(claves_api.formato_valido(claves_api.generar(\"sk\", 42, 24)))",
  "print(api_keys.is_valid_format(api_keys.generate(\"sk\", 42, 24)))"
 ],
 "secretos-util": [
  "imprimir(secretos_util.enmascarar(\"claveSecreta99\"))",
  "print(secret_tools.mask(\"claveSecreta99\"))"
 ],
 "cifrado-nube-util": [
  "imprimir(cifrado_nube_util.descifrar(cifrado_nube_util.xor(\"Hola PR\", \"clave\"), \"clave\"))",
  "print(cloud_encryption_tools.decrypt(cloud_encryption_tools.xor_cipher(\"Hola PR\", \"clave\"), \"clave\"))"
 ],
 "copias-extra": [
  "imprimir(copias_extra.edad_dias(\"2026-12-01\", \"2026-12-30\"))",
  "print(extra_backups.age_days(\"2026-12-01\", \"2026-12-30\"))"
 ],
 "restauracion": [
  "imprimir(restauracion.tiempo_estimado_min(501, 100))",
  "print(restore_tools.estimated_minutes(501, 100))"
 ],
 "migraciones-nube": [
  "imprimir(migraciones_nube.siguiente([\"002_b\", \"001_a\"], [\"001_a\"]))",
  "print(cloud_migrations.next([\"002_b\", \"001_a\"], [\"001_a\"]))"
 ],
 "bases-nube": [
  "imprimir(bases_nube.conexion(\"postgres\", \"db.ejemplo.com\", 0, \"tienda\"))",
  "print(cloud_databases.connection_string(\"postgres\", \"db.ejemplo.com\", 0, \"tienda\"))"
 ],
 "cache-nube": [
  "imprimir(cache_nube.tasa_aciertos(90, 10))",
  "print(cloud_cache.hit_rate(90, 10))"
 ],
 "cdn-util": [
  "imprimir(cdn_util.url(\"cdn.ejemplo.com\", \"img/logo.png\"))",
  "print(cdn_tools.url_for(\"cdn.ejemplo.com\", \"img/logo.png\"))"
 ],
 "almacenamiento-nube": [
  "imprimir(almacenamiento_nube.legible(1610612736))",
  "print(cloud_storage.human_size(1610612736))"
 ],
 "archivos-nube": [
  "imprimir(archivos_nube.categoria(\"foto.jpg\"))",
  "print(cloud_files.category_of(\"foto.jpg\"))"
 ],
 "imagenes-nube": [
  "imprimir(imagenes_nube.redimensionar(1920, 1080, 960, 960))",
  "print(cloud_images.resize(1920, 1080, 960, 960))"
 ],
 "correos-nube": [
  "imprimir(correos_nube.valido(\"israel@ejemplo.com\"))",
  "print(cloud_email.is_valid_email(\"israel@ejemplo.com\"))"
 ],
 "facturacion-nube": [
  "imprimir(facturacion_nube.con_impuesto(100, 11.5))",
  "print(cloud_billing.with_tax(100, 11.5))"
 ],
 "notificaciones-nube": [
  "imprimir(notificaciones_nube.prioridad(\"urgente\"))",
  "print(cloud_notifications.priority_for(\"urgente\"))"
 ],
 "trabajos-fondo": [
  "imprimir(trabajos_fondo.espera_seg(3))",
  "print(background_jobs.backoff_sec(3))"
 ],
 "cron-util": [
  "imprimir(cron_util.descripcion(\"*/15 * * * *\"))",
  "print(cron_tools.describe(\"*/15 * * * *\"))"
 ],
 "programacion-tareas": [
  "imprimir(programacion_tareas.siguiente(540, 60, 605))",
  "print(task_scheduling.next_run(540, 60, 605))"
 ],
 "alertas-nube": [
  "imprimir(alertas_nube.mensaje(\"CPU\", 95, 80, 90))",
  "print(cloud_alerts.message(\"CPU\", 95, 80, 90))"
 ],
 "metricas": [
  "imprimir(metricas.promedio([10, 20, 30]))",
  "print(metrics.average([10, 20, 30]))"
 ],
 "trazas": [
  "sea t = [trazas.crear(\"api\", 0, 120), trazas.crear(\"db\", 0, 300)]\nimprimir(trazas.mas_lenta(t))",
  "let t = [traces.create(\"api\", 0, 120), traces.create(\"db\", 0, 300)]\nprint(traces.slowest(t))"
 ],
 "errores-nube": [
  "imprimir(errores_nube.clasificar(503))",
  "print(cloud_errors.classify(503))"
 ],
 "costos-nube": [
  "imprimir(costos_nube.mensual(2, 20, 100, 0.02))",
  "print(cloud_costs.monthly_estimate(2, 20, 100, 0.02))"
 ],
 "presupuestos-nube": [
  "imprimir(presupuestos_nube.restante(100, 30))",
  "print(cloud_budgets.remaining(100, 30))"
 ],
 "regiones": [
  "imprimir(regiones.mas_cercana(18, -66))",
  "print(regions.nearest(18, -66))"
 ],
 "latencias": [
  "imprimir(latencias.promedio_ms([10, 20, 30]))",
  "print(latency_tools.average_ms([10, 20, 30]))"
 ],
 "disponibilidad": [
  "imprimir(disponibilidad.nueves(99.95))",
  "print(availability.nines(99.95))"
 ],
 "seguridad-nube": [
  "imprimir(seguridad_nube.puntaje(seguridad_nube.cabeceras()))",
  "print(cloud_security.score(cloud_security.headers()))"
 ],
 "cortafuegos-util": [
  "sea reglas = [cortafuegos_util.regla(443, \"permitir\", \"*\")]\nimprimir(cortafuegos_util.puerto_abierto(reglas, 443))",
  "sea reglas = [firewall_tools.rule(443, \"permitir\", \"*\")]\nprint(firewall_tools.is_port_open(reglas, 443))"
 ],
 "cuotas": [
  "imprimir(cuotas.restante(1000, 250))",
  "print(quotas.remaining(1000, 250))"
 ],
 "variables-entorno": [
  "imprimir(variables_entorno.parsear(\"PUERTO=8080\")[\"PUERTO\"])",
  "print(environment_variables.parse(\"PUERTO=8080\")[\"PUERTO\"])"
 ],
 "compatibilidad-total": [
  "imprimir(compatibilidad_total.etiqueta_html(\"p\", \"Hola\"))",
  "print(total_compatibility.html_tag(\"p\", \"Hola\"))"
 ],
 "componentes": [
  "imprimir(componentes.tarjeta(\"Titulo\", \"Texto\"))",
  "print(components.card(\"Titulo\", \"Texto\"))"
 ],
 "concurrencia": [
  "imprimir(concurrencia.intentar(42, \"\")[\"valor\"])",
  "print(concurrency.try_value(42, \"\")[\"valor\"])"
 ],
 "estilo-matematico": [
  "imprimir(estilo_matematico.escala(10, 3))",
  "print(math_style.scale(10, 3))"
 ],
 "interop": [
  "imprimir(interop.exportar_python(\"saludo\", \"Hola\"))",
  "print(interop.export_python(\"saludo\", \"Hola\"))"
 ],
 "correos": [
  "sea correo = correos.crear_email(\"a@ejemplo.com\", \"b@ejemplo.com\", \"Hola\", \"Cuerpo\")\nimprimir(correos.email_a_html(correo))",
  "sea correo = emails.create_email(\"a@ejemplo.com\", \"b@ejemplo.com\", \"Hola\", \"Cuerpo\")\nprint(emails.email_to_html(correo))"
 ],
 "documentos-word": [
  "sea doc = documentos_word.crear_documento(\"Titulo\", [\"Uno\"])\nimprimir(documentos_word.leer_word(documentos_word.documento_a_word(doc)))",
  "sea doc = word_documents.create_document(\"Titulo\", [\"Uno\"])\nprint(word_documents.read_word(word_documents.document_to_word(doc)))"
 ],
 "hojas-excel": [
  "imprimir(hojas_excel.tabla_a_csv([[\"a\", \"b\"], [\"1\", \"2\"]]))",
  "print(excel_sheets.table_to_csv([[\"a\", \"b\"], [\"1\", \"2\"]]))"
 ],
 "presentaciones": [
  "sea pres = presentaciones.crear_presentacion(\"Brakvo\", [])\nimprimir(presentaciones.leer_powerpoint(presentaciones.presentacion_a_powerpoint(pres)))",
  "sea pres = presentations.create_presentation(\"Brakvo\", [])\nprint(presentations.read_powerpoint(presentations.presentation_to_powerpoint(pres)))"
 ],
 "pdf": [
  "imprimir(pdf.leer_pdf(pdf.documento_a_pdf(\"Titulo\", [\"Linea\"])))",
  "print(pdf_files.read_pdf(pdf_files.document_to_pdf(\"Titulo\", [\"Linea\"])))"
 ],
 "convertir-documentos": [
  "imprimir(convertir_documentos.documento_a_markdown(convertir_documentos.importar(\"# Titulo\\n\\nTexto\", \"markdown\")))",
  "print(convert_documents.document_to_markdown(convert_documents.import_file(\"# Titulo\\n\\nTexto\", \"markdown\")))"
 ],
 "secuencia-fibonacci": [
  "imprimir(secuencia_fibonacci.lista(8))",
  "print(fibonacci_sequence.list(8))"
 ],
 "secuencia-lucas": [
  "imprimir(secuencia_lucas.lista(8))",
  "print(lucas_sequence.list(8))"
 ],
 "secuencia-tribonacci": [
  "imprimir(secuencia_tribonacci.lista(8))",
  "print(tribonacci_sequence.list(8))"
 ],
 "secuencia-padovan": [
  "imprimir(secuencia_padovan.lista(8))",
  "print(padovan_sequence.list(8))"
 ],
 "secuencia-pell": [
  "imprimir(secuencia_pell.lista(8))",
  "print(pell_sequence.list(8))"
 ],
 "secuencia-jacobsthal": [
  "imprimir(secuencia_jacobsthal.lista(8))",
  "print(jacobsthal_sequence.list(8))"
 ],
 "secuencia-catalan": [
  "imprimir(secuencia_catalan.termino(6))",
  "print(catalan_sequence.term(6))"
 ],
 "numeros-triangulares": [
  "imprimir(numeros_triangulares.termino(6))",
  "print(triangular_numbers.term(6))"
 ],
 "numeros-cuadrados": [
  "imprimir(numeros_cuadrados.termino(6))",
  "print(square_numbers.term(6))"
 ],
 "numeros-cubicos": [
  "imprimir(numeros_cubicos.termino(6))",
  "print(cube_numbers.term(6))"
 ],
 "numeros-pentagonales": [
  "imprimir(numeros_pentagonales.termino(6))",
  "print(pentagonal_numbers.term(6))"
 ],
 "numeros-hexagonales": [
  "imprimir(numeros_hexagonales.termino(6))",
  "print(hexagonal_numbers.term(6))"
 ],
 "numeros-tetraedricos": [
  "imprimir(numeros_tetraedricos.termino(6))",
  "print(tetrahedral_numbers.term(6))"
 ],
 "potencias-de-dos": [
  "imprimir(potencias_de_dos.termino(6))",
  "print(powers_of_two.term(6))"
 ],
 "potencias-de-tres": [
  "imprimir(potencias_de_tres.termino(6))",
  "print(powers_of_three.term(6))"
 ],
 "secuencia-factorial": [
  "imprimir(secuencia_factorial.termino(6))",
  "print(factorial_sequence.term(6))"
 ],
 "secuencia-primorial": [
  "imprimir(secuencia_primorial.termino(6))",
  "print(primorial_sequence.term(6))"
 ],
 "numeros-de-mersenne": [
  "imprimir(numeros_de_mersenne.termino(6))",
  "print(mersenne_numbers.term(6))"
 ],
 "numeros-de-fermat": [
  "imprimir(numeros_de_fermat.termino(4))",
  "print(fermat_numbers.term(4))"
 ],
 "secuencia-recaman": [
  "imprimir(secuencia_recaman.termino(6))",
  "print(recaman_sequence.term(6))"
 ],
 "secuencia-stern": [
  "imprimir(secuencia_stern.termino(6))",
  "print(stern_sequence.term(6))"
 ],
 "secuencia-particiones": [
  "imprimir(secuencia_particiones.termino(6))",
  "print(partition_sequence.term(6))"
 ],
 "numeros-de-bell": [
  "imprimir(numeros_de_bell.termino(6))",
  "print(bell_numbers.term(6))"
 ],
 "secuencia-motzkin": [
  "imprimir(secuencia_motzkin.termino(6))",
  "print(motzkin_sequence.term(6))"
 ],
 "constante-pi": [
  "imprimir(constante_pi.multiplo(2))",
  "print(pi_constant.multiple(2))"
 ],
 "constante-e": [
  "imprimir(constante_e.multiplo(2))",
  "print(e_constant.multiple(2))"
 ],
 "constante-tau": [
  "imprimir(constante_tau.multiplo(2))",
  "print(tau_constant.multiple(2))"
 ],
 "numero-aureo": [
  "imprimir(numero_aureo.multiplo(2))",
  "print(golden_ratio.multiple(2))"
 ],
 "raiz-de-dos": [
  "imprimir(raiz_de_dos.multiplo(2))",
  "print(square_root_of_two.multiple(2))"
 ],
 "raiz-de-tres": [
  "imprimir(raiz_de_tres.multiplo(2))",
  "print(square_root_of_three.multiple(2))"
 ],
 "constante-de-euler-mascheroni": [
  "imprimir(constante_de_euler_mascheroni.multiplo(2))",
  "print(euler_mascheroni_constant.multiple(2))"
 ],
 "constante-de-catalan": [
  "imprimir(constante_de_catalan.multiplo(2))",
  "print(catalan_constant.multiple(2))"
 ],
 "constante-de-apery": [
  "imprimir(constante_de_apery.multiplo(2))",
  "print(apery_constant.multiple(2))"
 ],
 "constante-de-khinchin": [
  "imprimir(constante_de_khinchin.multiplo(2))",
  "print(khinchin_constant.multiple(2))"
 ],
 "numero-plastico": [
  "imprimir(numero_plastico.multiplo(2))",
  "print(plastic_number.multiple(2))"
 ],
 "constante-de-feigenbaum": [
  "imprimir(constante_de_feigenbaum.multiplo(2))",
  "print(feigenbaum_constant.multiple(2))"
 ],
 "constante-de-champernowne": [
  "imprimir(constante_de_champernowne.multiplo(2))",
  "print(champernowne_constant.multiple(2))"
 ],
 "constante-de-mills": [
  "imprimir(constante_de_mills.multiplo(2))",
  "print(mills_constant.multiple(2))"
 ],
 "base-dos": [
  "imprimir(base_dos.a_base(255))",
  "print(base_two.to_base(255))"
 ],
 "base-tres": [
  "imprimir(base_tres.a_base(255))",
  "print(base_three.to_base(255))"
 ],
 "base-cuatro": [
  "imprimir(base_cuatro.a_base(255))",
  "print(base_four.to_base(255))"
 ],
 "base-cinco": [
  "imprimir(base_cinco.a_base(255))",
  "print(base_five.to_base(255))"
 ],
 "base-seis": [
  "imprimir(base_seis.a_base(255))",
  "print(base_six.to_base(255))"
 ],
 "base-siete": [
  "imprimir(base_siete.a_base(255))",
  "print(base_seven.to_base(255))"
 ],
 "base-ocho": [
  "imprimir(base_ocho.a_base(255))",
  "print(base_eight.to_base(255))"
 ],
 "base-nueve": [
  "imprimir(base_nueve.a_base(255))",
  "print(base_nine.to_base(255))"
 ],
 "base-once": [
  "imprimir(base_once.a_base(255))",
  "print(base_eleven.to_base(255))"
 ],
 "base-doce": [
  "imprimir(base_doce.a_base(255))",
  "print(base_twelve.to_base(255))"
 ],
 "base-dieciseis": [
  "imprimir(base_dieciseis.a_base(255))",
  "print(base_sixteen.to_base(255))"
 ],
 "base-veinte": [
  "imprimir(base_veinte.a_base(255))",
  "print(base_twenty.to_base(255))"
 ],
 "base-treinta-y-dos": [
  "imprimir(base_treinta_y_dos.a_base(255))",
  "print(base_thirty_two.to_base(255))"
 ],
 "base-treinta-y-seis": [
  "imprimir(base_treinta_y_seis.a_base(255))",
  "print(base_thirty_six.to_base(255))"
 ],
 "suavizado-cuadratico-entrada": [
  "imprimir(suavizado_cuadratico_entrada.aplicar(0.5))",
  "print(ease_in_quad.apply(0.5))"
 ],
 "suavizado-cuadratico-salida": [
  "imprimir(suavizado_cuadratico_salida.aplicar(0.5))",
  "print(ease_out_quad.apply(0.5))"
 ],
 "suavizado-cuadratico-ambos": [
  "imprimir(suavizado_cuadratico_ambos.aplicar(0.5))",
  "print(ease_in_out_quad.apply(0.5))"
 ],
 "suavizado-cubico-entrada": [
  "imprimir(suavizado_cubico_entrada.aplicar(0.5))",
  "print(ease_in_cubic.apply(0.5))"
 ]
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-08');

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
console.log('100/100 librerías tanda-08 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1175');
