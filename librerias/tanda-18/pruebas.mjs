/* Pruebas tanda-18: 31 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 1506, sonda real ES+EN mismo resultado. */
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
 "cocina-sustituciones": [
  "imprimir(cocina_sustituciones.sustituto(\"huevo\"))",
  "print(ingredient_substitutions.substitute(\"huevo\"))"
 ],
 "cocina-pesos-ingredientes": [
  "imprimir(cocina_pesos_ingredientes.gramos(\"azucar\", 2))",
  "print(ingredient_weights.grams(\"azucar\", 2))"
 ],
 "musica-tempo-bpm": [
  "imprimir(musica_tempo_bpm.ms_por_pulso(120))",
  "print(tempo_bpm.ms_per_beat(120))"
 ],
 "musica-compases": [
  "imprimir(musica_compases.segundos_totales(8, 4, 60))",
  "print(musical_measures.total_seconds(8, 4, 60))"
 ],
 "musica-afinacion-instrumentos": [
  "imprimir(musica_afinacion_instrumentos.cantidad_cuerdas(\"cuatro\"))",
  "print(instrument_tuning.string_count(\"cuatro\"))"
 ],
 "musica-transponer-notas": [
  "imprimir(musica_transponer_notas.transponer(\"C\", 7))",
  "print(note_transposition.transpose(\"C\", 7))"
 ],
 "musica-escala-mayor-notas": [
  "imprimir(musica_escala_mayor_notas.grado(\"G\", 7))",
  "print(major_scale_notes.degree(\"G\", 7))"
 ],
 "musica-lectura-ritmica": [
  "imprimir(musica_lectura_ritmica.total_compas([\"blanca\", \"negra\", \"negra\"]))",
  "print(rhythm_reading.measure_total([\"blanca\", \"negra\", \"negra\"]))"
 ],
 "idiomas-saludos-viaje": [
  "imprimir(idiomas_saludos_viaje.saludo(\"fr\"))",
  "print(travel_greetings.greeting(\"fr\"))"
 ],
 "geografia-capitales-caribe": [
  "imprimir(geografia_capitales_caribe.capital(\"puerto rico\"))",
  "print(caribbean_capitals_study.capital(\"puerto rico\"))"
 ],
 "historia-fechas-pr": [
  "imprimir(historia_fechas_pr.anos_desde(1898, 2026))",
  "print(pr_history_dates.years_since(1898, 2026))"
 ],
 "ciencias-diluciones-laboratorio": [
  "imprimir(ciencias_diluciones_laboratorio.volumen_final(10, 50, 2))",
  "print(lab_dilutions.final_volume(10, 50, 2))"
 ],
 "matematicas-dinero-escolar": [
  "imprimir(matematicas_dinero_escolar.cambio(20, 13.5))",
  "print(school_money_math.change(20, 13.5))"
 ],
 "lectura-velocidad-libros": [
  "imprimir(lectura_velocidad_libros.horas_libro(300, 250, 250))",
  "print(reading_speed_books.book_hours(300, 250, 250))"
 ],
 "nube-respaldo-fotos": [
  "imprimir(nube_respaldo_fotos.fotos_caben(1, 4))",
  "print(photo_backup_planning.photos_that_fit(1, 4))"
 ],
 "nube-archivos-plan": [
  "imprimir(nube_archivos_plan.plan_sugerido(90))",
  "print(cloud_storage_plan_fit.suggested_plan_gb(90))"
 ],
 "nube-sincronizacion-conflictos": [
  "imprimir(nube_sincronizacion_conflictos.mas_reciente(\"a\", 600, \"b\", 660))",
  "print(sync_conflict_tools.newest(\"a\", 600, \"b\", 660))"
 ],
 "nube-carpetas-organizacion": [
  "imprimir(nube_carpetas_organizacion.ruta_fecha(2026, 3))",
  "print(folder_organization.date_path(2026, 3))"
 ],
 "nube-nombres-archivo-seguros": [
  "imprimir(nube_nombres_archivo_seguros.limpiar(\"Mi Foto\"))",
  "print(safe_file_names.clean(\"Mi Foto\"))"
 ],
 "productividad-lista-tareas-prioridad": [
  "imprimir(productividad_lista_tareas_prioridad.puntaje(verdadero, verdadero))",
  "print(task_priority_list.score(verdadero, verdadero))"
 ],
 "productividad-pomodoro-plan": [
  "imprimir(productividad_pomodoro_plan.total_minutos(5))",
  "print(pomodoro_planning.total_minutes(5))"
 ],
 "productividad-bloques-tiempo": [
  "imprimir(productividad_bloques_tiempo.libre_min(480, 135))",
  "print(time_blocking.free_minutes(480, 135))"
 ],
 "productividad-reunion-agenda": [
  "imprimir(productividad_reunion_agenda.total_minutos([10, 15, 5]))",
  "print(meeting_agenda_tools.total_minutes([10, 15, 5]))"
 ],
 "productividad-notas-accion": [
  "imprimir(productividad_notas_accion.progreso_pct([\"[x] a\", \"[ ] b\"]))",
  "print(action_notes.progress_percent([\"[x] a\", \"[ ] b\"]))"
 ],
 "documentos-carta-formal": [
  "imprimir(documentos_carta_formal.saludo(\"Ana\"))",
  "print(formal_letter_tools.greeting(\"Ana\"))"
 ],
 "documentos-resume-secciones": [
  "imprimir(documentos_resume_secciones.anos_experiencia(2018, 2026))",
  "print(resume_sections.years_experience(2018, 2026))"
 ],
 "documentos-recibo-digital": [
  "imprimir(documentos_recibo_digital.numero(7))",
  "print(digital_receipt_text.number(7))"
 ],
 "documentos-acuerdo-simple-lista": [
  "imprimir(documentos_acuerdo_simple_lista.completo([\"partes\", \"alcance\", \"pago\", \"fecha\", \"firmas\"]))",
  "print(simple_agreement_checklist.is_complete([\"partes\", \"alcance\", \"pago\", \"fecha\", \"firmas\"]))"
 ],
 "nube-correo-archivo-busqueda": [
  "imprimir(nube_correo_archivo_busqueda.contar([{\"remitente\": \"a@x.com\", \"ano\": 2026, \"asunto\": \"Hola\"}]))",
  "print(email_archive_search.count([{\"remitente\": \"a@x.com\", \"ano\": 2026, \"asunto\": \"Hola\"}]))"
 ],
 "nube-calendario-respaldo-ics": [
  "imprimir(nube_calendario_respaldo_ics.contar_eventos(nube_calendario_respaldo_ics.crear(\"Cita\", \"20261230\")))",
  "print(calendar_backup_ics.count_events(calendar_backup_ics.create(\"Cita\", \"20261230\")))"
 ],
 "nube-contactos-respaldo": [
  "imprimir(nube_contactos_respaldo.duplicados([{\"nombre\": \"Ana\", \"telefono\": \"1\"}, {\"nombre\": \"Ana2\", \"telefono\": \"1\"}]))",
  "print(contacts_backup_tools.duplicates([{\"nombre\": \"Ana\", \"telefono\": \"1\"}, {\"nombre\": \"Ana2\", \"telefono\": \"1\"}]))"
 ]
};
const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 31, '31 fuentes .brakvo en tanda-18');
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
console.log('31/31 librerías tanda-18 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1506');
