package main

import (
	"bytes"
	"strings"
	"testing"
)

// Tanda-18 (31 módulos, prioridad 1476-1508): paridad ES/EN en CLI y
// catálogo exacto 1508. Los 8 extras del catálogo quedan fuera.
func TestLibreriasTanda18Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1508 {
		t.Fatalf("catálogo: %d módulos, quiero 1508", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN string }{
		{es: "cocina-sustituciones", en: "ingredient-substitutions", codigoES: "imprimir(cocina_sustituciones.sustituto(\"huevo\"))", codigoEN: "print(ingredient_substitutions.substitute(\"huevo\"))"},
		{es: "cocina-pesos-ingredientes", en: "ingredient-weights", codigoES: "imprimir(cocina_pesos_ingredientes.gramos(\"azucar\", 2))", codigoEN: "print(ingredient_weights.grams(\"azucar\", 2))"},
		{es: "musica-tempo-bpm", en: "tempo-bpm", codigoES: "imprimir(musica_tempo_bpm.ms_por_pulso(120))", codigoEN: "print(tempo_bpm.ms_per_beat(120))"},
		{es: "musica-compases", en: "musical-measures", codigoES: "imprimir(musica_compases.segundos_totales(8, 4, 60))", codigoEN: "print(musical_measures.total_seconds(8, 4, 60))"},
		{es: "musica-afinacion-instrumentos", en: "instrument-tuning", codigoES: "imprimir(musica_afinacion_instrumentos.cantidad_cuerdas(\"cuatro\"))", codigoEN: "print(instrument_tuning.string_count(\"cuatro\"))"},
		{es: "musica-transponer-notas", en: "note-transposition", codigoES: "imprimir(musica_transponer_notas.transponer(\"C\", 7))", codigoEN: "print(note_transposition.transpose(\"C\", 7))"},
		{es: "musica-escala-mayor-notas", en: "major-scale-notes", codigoES: "imprimir(musica_escala_mayor_notas.grado(\"G\", 7))", codigoEN: "print(major_scale_notes.degree(\"G\", 7))"},
		{es: "musica-lectura-ritmica", en: "rhythm-reading", codigoES: "imprimir(musica_lectura_ritmica.total_compas([\"blanca\", \"negra\", \"negra\"]))", codigoEN: "print(rhythm_reading.measure_total([\"blanca\", \"negra\", \"negra\"]))"},
		{es: "idiomas-saludos-viaje", en: "travel-greetings", codigoES: "imprimir(idiomas_saludos_viaje.saludo(\"fr\"))", codigoEN: "print(travel_greetings.greeting(\"fr\"))"},
		{es: "geografia-capitales-caribe", en: "caribbean-capitals-study", codigoES: "imprimir(geografia_capitales_caribe.capital(\"puerto rico\"))", codigoEN: "print(caribbean_capitals_study.capital(\"puerto rico\"))"},
		{es: "historia-fechas-pr", en: "pr-history-dates", codigoES: "imprimir(historia_fechas_pr.anos_desde(1898, 2026))", codigoEN: "print(pr_history_dates.years_since(1898, 2026))"},
		{es: "ciencias-diluciones-laboratorio", en: "lab-dilutions", codigoES: "imprimir(ciencias_diluciones_laboratorio.volumen_final(10, 50, 2))", codigoEN: "print(lab_dilutions.final_volume(10, 50, 2))"},
		{es: "matematicas-dinero-escolar", en: "school-money-math", codigoES: "imprimir(matematicas_dinero_escolar.cambio(20, 13.5))", codigoEN: "print(school_money_math.change(20, 13.5))"},
		{es: "lectura-velocidad-libros", en: "reading-speed-books", codigoES: "imprimir(lectura_velocidad_libros.horas_libro(300, 250, 250))", codigoEN: "print(reading_speed_books.book_hours(300, 250, 250))"},
		{es: "nube-respaldo-fotos", en: "photo-backup-planning", codigoES: "imprimir(nube_respaldo_fotos.fotos_caben(1, 4))", codigoEN: "print(photo_backup_planning.photos_that_fit(1, 4))"},
		{es: "nube-archivos-plan", en: "cloud-storage-plan-fit", codigoES: "imprimir(nube_archivos_plan.plan_sugerido(90))", codigoEN: "print(cloud_storage_plan_fit.suggested_plan_gb(90))"},
		{es: "nube-sincronizacion-conflictos", en: "sync-conflict-tools", codigoES: "imprimir(nube_sincronizacion_conflictos.mas_reciente(\"a\", 600, \"b\", 660))", codigoEN: "print(sync_conflict_tools.newest(\"a\", 600, \"b\", 660))"},
		{es: "nube-carpetas-organizacion", en: "folder-organization", codigoES: "imprimir(nube_carpetas_organizacion.ruta_fecha(2026, 3))", codigoEN: "print(folder_organization.date_path(2026, 3))"},
		{es: "nube-nombres-archivo-seguros", en: "safe-file-names", codigoES: "imprimir(nube_nombres_archivo_seguros.limpiar(\"Mi Foto\"))", codigoEN: "print(safe_file_names.clean(\"Mi Foto\"))"},
		{es: "productividad-lista-tareas-prioridad", en: "task-priority-list", codigoES: "imprimir(productividad_lista_tareas_prioridad.puntaje(verdadero, verdadero))", codigoEN: "print(task_priority_list.score(verdadero, verdadero))"},
		{es: "productividad-pomodoro-plan", en: "pomodoro-planning", codigoES: "imprimir(productividad_pomodoro_plan.total_minutos(5))", codigoEN: "print(pomodoro_planning.total_minutes(5))"},
		{es: "productividad-bloques-tiempo", en: "time-blocking", codigoES: "imprimir(productividad_bloques_tiempo.libre_min(480, 135))", codigoEN: "print(time_blocking.free_minutes(480, 135))"},
		{es: "productividad-reunion-agenda", en: "meeting-agenda-tools", codigoES: "imprimir(productividad_reunion_agenda.total_minutos([10, 15, 5]))", codigoEN: "print(meeting_agenda_tools.total_minutes([10, 15, 5]))"},
		{es: "productividad-notas-accion", en: "action-notes", codigoES: "imprimir(productividad_notas_accion.progreso_pct([\"[x] a\", \"[ ] b\"]))", codigoEN: "print(action_notes.progress_percent([\"[x] a\", \"[ ] b\"]))"},
		{es: "documentos-carta-formal", en: "formal-letter-tools", codigoES: "imprimir(documentos_carta_formal.saludo(\"Ana\"))", codigoEN: "print(formal_letter_tools.greeting(\"Ana\"))"},
		{es: "documentos-resume-secciones", en: "resume-sections", codigoES: "imprimir(documentos_resume_secciones.anos_experiencia(2018, 2026))", codigoEN: "print(resume_sections.years_experience(2018, 2026))"},
		{es: "documentos-recibo-digital", en: "digital-receipt-text", codigoES: "imprimir(documentos_recibo_digital.numero(7))", codigoEN: "print(digital_receipt_text.number(7))"},
		{es: "documentos-acuerdo-simple-lista", en: "simple-agreement-checklist", codigoES: "imprimir(documentos_acuerdo_simple_lista.completo([\"partes\", \"alcance\", \"pago\", \"fecha\", \"firmas\"]))", codigoEN: "print(simple_agreement_checklist.is_complete([\"partes\", \"alcance\", \"pago\", \"fecha\", \"firmas\"]))"},
		{es: "nube-correo-archivo-busqueda", en: "email-archive-search", codigoES: "imprimir(nube_correo_archivo_busqueda.contar([{\"remitente\": \"a@x.com\", \"ano\": 2026, \"asunto\": \"Hola\"}]))", codigoEN: "print(email_archive_search.count([{\"remitente\": \"a@x.com\", \"ano\": 2026, \"asunto\": \"Hola\"}]))"},
		{es: "nube-calendario-respaldo-ics", en: "calendar-backup-ics", codigoES: "imprimir(nube_calendario_respaldo_ics.contar_eventos(nube_calendario_respaldo_ics.crear(\"Cita\", \"20261230\")))", codigoEN: "print(calendar_backup_ics.count_events(calendar_backup_ics.create(\"Cita\", \"20261230\")))"},
		{es: "nube-contactos-respaldo", en: "contacts-backup-tools", codigoES: "imprimir(nube_contactos_respaldo.duplicados([{\"nombre\": \"Ana\", \"telefono\": \"1\"}, {\"nombre\": \"Ana2\", \"telefono\": \"1\"}]))", codigoEN: "print(contacts_backup_tools.duplicates([{\"nombre\": \"Ana\", \"telefono\": \"1\"}, {\"nombre\": \"Ana2\", \"telefono\": \"1\"}]))"},
	}
	if len(casos) != 31 {
		t.Fatalf("sondas tanda-18: %d, quiero 31", len(casos))
	}
	for _, c := range casos {
		var salidas [2]string
		for i, ruta := range []struct{ nombre, src string }{
			{"ES", "// brakvo:es\nusar \"" + c.es + "\"\n" + c.codigoES},
			{"EN", "use \"" + c.en + "\"\n" + c.codigoEN},
		} {
			var salida, errores bytes.Buffer
			codigo, err := runSource(ruta.src, &salida, &errores, nil)
			if err != nil || codigo != 0 {
				t.Errorf("%s %s: codigo=%d err=%v salida=%q errores=%q", c.es, ruta.nombre, codigo, err, salida.String(), errores.String())
				continue
			}
			salidas[i] = strings.TrimSpace(salida.String())
			if salidas[i] == "" {
				t.Errorf("%s %s: sonda sin salida", c.es, ruta.nombre)
			}
		}
		if salidas[0] != salidas[1] {
			t.Errorf("%s paridad ES/EN: %q vs %q", c.es, salidas[0], salidas[1])
		}
	}
}
