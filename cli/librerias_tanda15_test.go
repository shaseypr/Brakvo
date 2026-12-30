package main

// Tanda-15: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-15/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"sort"
	"strings"
	"testing"
)

func TestLibreriasTanda15Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1375 {
		t.Fatalf("catálogo: %d módulos, quiero 1375", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"acorde-do-mayor", "c-major-chord", "imprimir(acorde_do_mayor.notas())", "print(c_major_chord.notes())", "[\"Do\", \"Mi\", \"Sol\"]"},
		{"acorde-do-menor", "c-minor-chord", "imprimir(acorde_do_menor.notas())", "print(c_minor_chord.notes())", "[\"Do\", \"Mib\", \"Sol\"]"},
		{"acorde-fa-mayor", "f-major-chord", "imprimir(acorde_fa_mayor.notas())", "print(f_major_chord.notes())", "[\"Fa\", \"La\", \"Do\"]"},
		{"acorde-fa-menor", "f-minor-chord", "imprimir(acorde_fa_menor.notas())", "print(f_minor_chord.notes())", "[\"Fa\", \"Lab\", \"Do\"]"},
		{"acorde-la-mayor", "a-major-chord", "imprimir(acorde_la_mayor.notas())", "print(a_major_chord.notes())", "[\"La\", \"Do#\", \"Mi\"]"},
		{"acorde-la-menor", "a-minor-chord", "imprimir(acorde_la_menor.notas())", "print(a_minor_chord.notes())", "[\"La\", \"Do\", \"Mi\"]"},
		{"acorde-mi-mayor", "e-major-chord", "imprimir(acorde_mi_mayor.notas())", "print(e_major_chord.notes())", "[\"Mi\", \"Sol#\", \"Si\"]"},
		{"acorde-mi-menor", "e-minor-chord", "imprimir(acorde_mi_menor.notas())", "print(e_minor_chord.notes())", "[\"Mi\", \"Sol\", \"Si\"]"},
		{"acorde-re-mayor", "d-major-chord", "imprimir(acorde_re_mayor.notas())", "print(d_major_chord.notes())", "[\"Re\", \"Fa#\", \"La\"]"},
		{"acorde-re-menor", "d-minor-chord", "imprimir(acorde_re_menor.notas())", "print(d_minor_chord.notes())", "[\"Re\", \"Fa\", \"La\"]"},
		{"acorde-si-mayor", "b-major-chord", "imprimir(acorde_si_mayor.notas())", "print(b_major_chord.notes())", "[\"Si\", \"Re#\", \"Fa#\"]"},
		{"acorde-si-menor", "b-minor-chord", "imprimir(acorde_si_menor.notas())", "print(b_minor_chord.notes())", "[\"Si\", \"Re\", \"Fa#\"]"},
		{"acorde-sol-mayor", "g-major-chord", "imprimir(acorde_sol_mayor.notas())", "print(g_major_chord.notes())", "[\"Sol\", \"Si\", \"Re\"]"},
		{"acorde-sol-menor", "g-minor-chord", "imprimir(acorde_sol_menor.notas())", "print(g_minor_chord.notes())", "[\"Sol\", \"Sib\", \"Re\"]"},
		{"balanceo-aleatorio-con-semilla", "seeded-random-balancing", "imprimir(balanceo_aleatorio_con_semilla.algoritmo())", "print(seeded_random_balancing.algorithm())", "aleatorio-con-semilla"},
		{"balanceo-hash-ip", "ip-hash-balancing", "imprimir(balanceo_hash_ip.algoritmo())", "print(ip_hash_balancing.algorithm())", "hash-ip"},
		{"balanceo-menor-latencia", "least-latency-balancing", "imprimir(balanceo_menor_latencia.algoritmo())", "print(least_latency_balancing.algorithm())", "menor-latencia"},
		{"balanceo-menos-conexiones", "least-connections-balancing", "imprimir(balanceo_menos_conexiones.algoritmo())", "print(least_connections_balancing.algorithm())", "menos-conexiones"},
		{"balanceo-ponderado", "weighted-balancing", "imprimir(balanceo_ponderado.algoritmo())", "print(weighted_balancing.algorithm())", "ponderado"},
		{"balanceo-round-robin", "round-robin-balancing", "imprimir(balanceo_round_robin.algoritmo())", "print(round_robin_balancing.algorithm())", "round-robin"},
		{"cache-con-ttl", "ttl-cache", "imprimir(cache_con_ttl.latencia_media(90))", "print(ttl_cache.average_latency_ms(90))", "3"},
		{"cache-escritura-alrededor", "write-around-cache", "imprimir(cache_escritura_alrededor.latencia_media(90, 10))", "print(write_around_cache.average_latency_ms(90, 10))", "4.7"},
		{"cache-escritura-diferida", "write-back-cache", "imprimir(cache_escritura_diferida.latencia_media(90, 10))", "print(write_back_cache.average_latency_ms(90, 10))", "2.8"},
		{"cache-escritura-directa", "write-through-cache", "imprimir(cache_escritura_directa.latencia_media(90, 10))", "print(write_through_cache.average_latency_ms(90, 10))", "4.8"},
		{"cache-lectura-directa", "read-through-cache", "imprimir(cache_lectura_directa.latencia_media(90))", "print(read_through_cache.average_latency_ms(90))", "3"},
		{"cola-con-retraso", "delay-queue", "imprimir(cola_con_retraso.capacidad_recomendada(100, 10))", "print(delay_queue.recommended_capacity(100, 10))", "1000"},
		{"cola-de-muertos", "dead-letter-queue", "imprimir(cola_de_muertos.capacidad_recomendada(100, 10))", "print(dead_letter_queue.recommended_capacity(100, 10))", "70"},
		{"cola-de-prioridad", "priority-queue", "imprimir(cola_de_prioridad.capacidad_recomendada(100, 10))", "print(priority_queue.recommended_capacity(100, 10))", "1250"},
		{"cola-fifo", "fifo-queue", "imprimir(cola_fifo.capacidad_recomendada(100, 10))", "print(fifo_queue.recommended_capacity(100, 10))", "1500"},
		{"costo-almacenamiento-objetos", "object-storage-cost", "imprimir(costo_almacenamiento_objetos.precio_base())", "print(object_storage_cost.base_price())", "0.023"},
		{"costo-balanceador", "load-balancer-cost", "imprimir(costo_balanceador.precio_base())", "print(load_balancer_cost.base_price())", "18"},
		{"costo-base-datos", "database-cost", "imprimir(costo_base_datos.precio_base())", "print(database_cost.base_price())", "15"},
		{"costo-cache", "cache-cost", "imprimir(costo_cache.precio_base())", "print(cache_cost.base_price())", "12"},
		{"costo-funciones-sin-servidor", "serverless-functions-cost", "imprimir(costo_funciones_sin_servidor.precio_base())", "print(serverless_functions_cost.base_price())", "0.2"},
		{"costo-servidor-grande", "large-server-cost", "imprimir(costo_servidor_grande.precio_base())", "print(large_server_cost.base_price())", "80"},
		{"costo-servidor-mediano", "medium-server-cost", "imprimir(costo_servidor_mediano.precio_base())", "print(medium_server_cost.base_price())", "20"},
		{"costo-servidor-pequeno", "small-server-cost", "imprimir(costo_servidor_pequeno.precio_base())", "print(small_server_cost.base_price())", "5"},
		{"costo-transferencia-salida", "egress-cost", "imprimir(costo_transferencia_salida.precio_base())", "print(egress_cost.base_price())", "0.09"},
		{"despliegue-azul-verde", "blue-green-deployment", "imprimir(despliegue_azul_verde.pasos())", "print(blue_green_deployment.steps())", "[0, 100]"},
		{"despliegue-canario", "canary-deployment", "imprimir(despliegue_canario.pasos())", "print(canary_deployment.steps())", "[1, 5, 25, 50, 100]"},
		{"despliegue-con-banderas", "feature-flag-deployment", "imprimir(despliegue_con_banderas.pasos())", "print(feature_flag_deployment.steps())", "[0, 10, 50, 100]"},
		{"despliegue-progresivo", "progressive-deployment", "imprimir(despliegue_progresivo.pasos())", "print(progressive_deployment.steps())", "[10, 25, 50, 75, 100]"},
		{"despliegue-recrear", "recreate-deployment", "imprimir(despliegue_recrear.pasos())", "print(recreate_deployment.steps())", "[0, 100]"},
		{"despliegue-sombra", "shadow-deployment", "imprimir(despliegue_sombra.pasos())", "print(shadow_deployment.steps())", "[0, 0, 100]"},
		{"ejercicios-divisiones", "division-exercises", "imprimir(ejercicios_divisiones.tipo())", "print(division_exercises.type())", "divisiones exactas"},
		{"ejercicios-ecuaciones", "equation-exercises", "imprimir(ejercicios_ecuaciones.tipo())", "print(equation_exercises.type())", "ecuaciones de un paso"},
		{"ejercicios-fracciones", "fraction-exercises", "imprimir(ejercicios_fracciones.tipo())", "print(fraction_exercises.type())", "suma de fracciones con igual denominador"},
		{"ejercicios-geometria", "geometry-exercises", "imprimir(ejercicios_geometria.tipo())", "print(geometry_exercises.type())", "área de rectángulos"},
		{"ejercicios-multiplicaciones", "multiplication-exercises", "imprimir(ejercicios_multiplicaciones.tipo())", "print(multiplication_exercises.type())", "multiplicaciones"},
		{"ejercicios-porcentajes", "percentage-exercises", "imprimir(ejercicios_porcentajes.tipo())", "print(percentage_exercises.type())", "porcentajes"},
		{"ejercicios-potencias", "power-exercises", "imprimir(ejercicios_potencias.tipo())", "print(power_exercises.type())", "potencias"},
		{"ejercicios-promedios", "average-exercises", "imprimir(ejercicios_promedios.tipo())", "print(average_exercises.type())", "promedios de tres números"},
		{"ejercicios-raices", "root-exercises", "imprimir(ejercicios_raices.tipo())", "print(root_exercises.type())", "raíces cuadradas exactas"},
		{"ejercicios-restas", "subtraction-exercises", "imprimir(ejercicios_restas.tipo())", "print(subtraction_exercises.type())", "restas"},
		{"ejercicios-secuencias", "sequence-exercises", "imprimir(ejercicios_secuencias.tipo())", "print(sequence_exercises.type())", "secuencias aritméticas"},
		{"ejercicios-sumas", "addition-exercises", "imprimir(ejercicios_sumas.tipo())", "print(addition_exercises.type())", "sumas"},
		{"elementos-alcalinos", "alkali-metals", "imprimir(elementos_alcalinos.lista())", "print(alkali_metals.list())", "[[\"Litio\", \"Li\", 3], [\"Sodio\", \"Na\", 11], [\"Potasio\", \"K\", 19], [\"Rubidio\", \"Rb\", 37], [\"Cesio\", \"Cs\", 55], [\"Francio\", \"Fr\", 87]]"},
		{"elementos-alcalinoterreos", "alkaline-earth-metals", "imprimir(elementos_alcalinoterreos.lista())", "print(alkaline_earth_metals.list())", "[[\"Berilio\", \"Be\", 4], [\"Magnesio\", \"Mg\", 12], [\"Calcio\", \"Ca\", 20], [\"Estroncio\", \"Sr\", 38], [\"Bario\", \"Ba\", 56], [\"Radio\", \"Ra\", 88]]"},
		{"elementos-comunes", "common-elements", "imprimir(elementos_comunes.lista())", "print(common_elements.list())", "[[\"Hidrógeno\", \"H\", 1], [\"Carbono\", \"C\", 6], [\"Nitrógeno\", \"N\", 7], [\"Oxígeno\", \"O\", 8], [\"Sodio\", \"Na\", 11], [\"Magnesio\", \"Mg\", 12], [\"Aluminio\", \"Al\", 13], [\"Silicio\", \"Si\", 14], [\"Fósforo\", \"P\", 15], [\"Azufre\", \"S\", 16], [\"Cloro\", \"Cl\", 17], [\"Potasio\", \"K\", 19], [\"Calcio\", \"Ca\", 20], [\"Hierro\", \"Fe\", 26], [\"Cobre\", \"Cu\", 29], [\"Zinc\", \"Zn\", 30], [\"Plata\", \"Ag\", 47], [\"Oro\", \"Au\", 79]]"},
		{"elementos-gases-nobles", "noble-gases", "imprimir(elementos_gases_nobles.lista())", "print(noble_gases.list())", "[[\"Helio\", \"He\", 2], [\"Neón\", \"Ne\", 10], [\"Argón\", \"Ar\", 18], [\"Kriptón\", \"Kr\", 36], [\"Xenón\", \"Xe\", 54], [\"Radón\", \"Rn\", 86]]"},
		{"elementos-halogenos", "halogens", "imprimir(elementos_halogenos.lista())", "print(halogens.list())", "[[\"Flúor\", \"F\", 9], [\"Cloro\", \"Cl\", 17], [\"Bromo\", \"Br\", 35], [\"Yodo\", \"I\", 53], [\"Astato\", \"At\", 85]]"},
		{"elementos-ligeros", "light-elements", "imprimir(elementos_ligeros.lista())", "print(light_elements.list())", "[[\"Hidrógeno\", \"H\", 1], [\"Helio\", \"He\", 2], [\"Litio\", \"Li\", 3], [\"Berilio\", \"Be\", 4], [\"Boro\", \"B\", 5], [\"Carbono\", \"C\", 6], [\"Nitrógeno\", \"N\", 7], [\"Oxígeno\", \"O\", 8], [\"Flúor\", \"F\", 9], [\"Neón\", \"Ne\", 10]]"},
		{"elementos-metales-conocidos", "well-known-metals", "imprimir(elementos_metales_conocidos.lista())", "print(well_known_metals.list())", "[[\"Litio\", \"Li\", 3], [\"Sodio\", \"Na\", 11], [\"Magnesio\", \"Mg\", 12], [\"Aluminio\", \"Al\", 13], [\"Potasio\", \"K\", 19], [\"Calcio\", \"Ca\", 20], [\"Cromo\", \"Cr\", 24], [\"Manganeso\", \"Mn\", 25], [\"Hierro\", \"Fe\", 26], [\"Níquel\", \"Ni\", 28], [\"Cobre\", \"Cu\", 29], [\"Zinc\", \"Zn\", 30], [\"Plata\", \"Ag\", 47], [\"Estaño\", \"Sn\", 50], [\"Oro\", \"Au\", 79], [\"Mercurio\", \"Hg\", 80], [\"Plomo\", \"Pb\", 82]]"},
		{"elementos-metaloides", "metalloids", "imprimir(elementos_metaloides.lista())", "print(metalloids.list())", "[[\"Boro\", \"B\", 5], [\"Silicio\", \"Si\", 14], [\"Germanio\", \"Ge\", 32], [\"Arsénico\", \"As\", 33], [\"Antimonio\", \"Sb\", 51], [\"Telurio\", \"Te\", 52]]"},
		{"escala-do-mayor", "c-major-scale", "imprimir(escala_do_mayor.notas())", "print(c_major_scale.notes())", "[\"Do\", \"Re\", \"Mi\", \"Fa\", \"Sol\", \"La\", \"Si\"]"},
		{"escala-fa-mayor", "f-major-scale", "imprimir(escala_fa_mayor.notas())", "print(f_major_scale.notes())", "[\"Fa\", \"Sol\", \"La\", \"Si bemol\", \"Do\", \"Re\", \"Mi\"]"},
		{"escala-la-mayor", "a-major-scale", "imprimir(escala_la_mayor.notas())", "print(a_major_scale.notes())", "[\"La\", \"Si\", \"Do sostenido\", \"Re\", \"Mi\", \"Fa sostenido\", \"Sol sostenido\"]"},
		{"escala-mi-mayor", "e-major-scale", "imprimir(escala_mi_mayor.notas())", "print(e_major_scale.notes())", "[\"Mi\", \"Fa#\", \"Sol#\", \"La\", \"Si\", \"Do#\", \"Re#\"]"},
		{"escala-re-mayor", "d-major-scale", "imprimir(escala_re_mayor.notas())", "print(d_major_scale.notes())", "[\"Re\", \"Mi\", \"Fa#\", \"Sol\", \"La\", \"Si\", \"Do#\"]"},
		{"escala-si-mayor", "b-major-scale", "imprimir(escala_si_mayor.notas())", "print(b_major_scale.notes())", "[\"Si\", \"Do sostenido\", \"Re sostenido\", \"Mi\", \"Fa sostenido\", \"Sol sostenido\", \"La sostenido\"]"},
		{"escala-sol-mayor", "g-major-scale", "imprimir(escala_sol_mayor.notas())", "print(g_major_scale.notes())", "[\"Sol\", \"La\", \"Si\", \"Do\", \"Re\", \"Mi\", \"Fa sostenido\"]"},
		{"escalado-por-cola", "queue-based-scaling", "imprimir(escalado_por_cola.objetivo())", "print(queue_based_scaling.target())", "100"},
		{"escalado-por-cpu", "cpu-based-scaling", "imprimir(escalado_por_cpu.objetivo())", "print(cpu_based_scaling.target())", "70"},
		{"escalado-por-errores", "error-based-scaling", "imprimir(escalado_por_errores.objetivo())", "print(error_based_scaling.target())", "1"},
		{"escalado-por-latencia", "latency-based-scaling", "imprimir(escalado_por_latencia.objetivo())", "print(latency_based_scaling.target())", "300"},
		{"escalado-por-memoria", "memory-based-scaling", "imprimir(escalado_por_memoria.objetivo())", "print(memory_based_scaling.target())", "75"},
		{"escalado-por-peticiones", "request-based-scaling", "imprimir(escalado_por_peticiones.objetivo())", "print(request_based_scaling.target())", "500"},
		{"estrategia-cache-aside", "cache-aside-strategy", "imprimir(estrategia_cache_aside.latencia_media(90))", "print(cache_aside_strategy.average_latency_ms(90))", "5.9"},
		{"metrica-conexiones-activas", "active-connections-metric", "imprimir(metrica_conexiones_activas.umbrales())", "print(active_connections_metric.thresholds())", "{\"aviso\": 800, \"critico\": 1000, \"unidad\": \"conexiones\"}"},
		{"metrica-latencia-p95", "p95-latency-metric", "imprimir(metrica_latencia_p95.umbrales())", "print(p95_latency_metric.thresholds())", "{\"aviso\": 300, \"critico\": 800, \"unidad\": \"ms\"}"},
		{"metrica-peticiones-por-segundo", "requests-per-second-metric", "imprimir(metrica_peticiones_por_segundo.umbrales())", "print(requests_per_second_metric.thresholds())", "{\"aviso\": 800, \"critico\": 1000, \"unidad\": \"rps\"}"},
		{"metrica-profundidad-cola", "queue-depth-metric", "imprimir(metrica_profundidad_cola.umbrales())", "print(queue_depth_metric.thresholds())", "{\"aviso\": 100, \"critico\": 1000, \"unidad\": \"mensajes\"}"},
		{"metrica-saturacion-hilos", "thread-saturation-metric", "imprimir(metrica_saturacion_hilos.umbrales())", "print(thread_saturation_metric.thresholds())", "{\"aviso\": 70, \"critico\": 90, \"unidad\": \"%\"}"},
		{"metrica-tasa-errores", "error-rate-metric", "imprimir(metrica_tasa_errores.umbrales())", "print(error_rate_metric.thresholds())", "{\"aviso\": 1, \"critico\": 5, \"unidad\": \"%\"}"},
		{"metrica-tiempo-respuesta-db", "db-response-time-metric", "imprimir(metrica_tiempo_respuesta_db.umbrales())", "print(db_response_time_metric.thresholds())", "{\"aviso\": 100, \"critico\": 500, \"unidad\": \"ms\"}"},
		{"metrica-uso-cpu-servidor", "server-cpu-metric", "imprimir(metrica_uso_cpu_servidor.umbrales())", "print(server_cpu_metric.thresholds())", "{\"aviso\": 70, \"critico\": 90, \"unidad\": \"%\"}"},
		{"metrica-uso-disco", "disk-usage-metric", "imprimir(metrica_uso_disco.umbrales())", "print(disk_usage_metric.thresholds())", "{\"aviso\": 80, \"critico\": 95, \"unidad\": \"%\"}"},
		{"metrica-uso-memoria-servidor", "server-memory-metric", "imprimir(metrica_uso_memoria_servidor.umbrales())", "print(server_memory_metric.thresholds())", "{\"aviso\": 75, \"critico\": 90, \"unidad\": \"%\"}"},
		{"respaldo-3-2-1", "backup-3-2-1", "imprimir(respaldo_3_2_1.retencion_dias(4))", "print(backup_3_2_1.retention_days(4))", "120"},
		{"respaldo-completo", "full-backup", "imprimir(respaldo_completo.retencion_dias(4))", "print(full_backup.retention_days(4))", "28"},
		{"respaldo-diferencial", "differential-backup", "imprimir(respaldo_diferencial.retencion_dias(4))", "print(differential_backup.retention_days(4))", "4"},
		{"respaldo-espejo", "mirror-backup", "imprimir(respaldo_espejo.retencion_dias(4))", "print(mirror_backup.retention_days(4))", "0"},
		{"respaldo-incremental", "incremental-backup", "imprimir(respaldo_incremental.retencion_dias(4))", "print(incremental_backup.retention_days(4))", "4"},
		{"respaldo-instantaneas", "snapshot-backup", "imprimir(respaldo_instantaneas.retencion_dias(4))", "print(snapshot_backup.retention_days(4))", "0"},
		{"sla-99", "sla-99-percent", "imprimir(sla_99.disponibilidad())", "print(sla_99_percent.availability())", "99"},
		{"sla-99-5", "sla-99-5-percent", "imprimir(sla_99_5.disponibilidad())", "print(sla_99_5_percent.availability())", "99.5"},
		{"sla-99-9", "sla-99-9-percent", "imprimir(sla_99_9.disponibilidad())", "print(sla_99_9_percent.availability())", "99.9"},
		{"sla-99-95", "sla-99-95-percent", "imprimir(sla_99_95.disponibilidad())", "print(sla_99_95_percent.availability())", "99.95"},
		{"sla-99-99", "sla-99-99-percent", "imprimir(sla_99_99.disponibilidad())", "print(sla_99_99_percent.availability())", "99.99"},
		{"sla-99-999", "sla-99-999-percent", "imprimir(sla_99_999.disponibilidad())", "print(sla_99_999_percent.availability())", "99.999"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-15: %d, quiero 100", len(casos))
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
				s = strings.TrimSuffix(s, ".0")
				// Mapas: CLI ordena claves y web no; comparar como conjunto.
				if strings.HasPrefix(s, "{") && strings.HasSuffix(s, "}") {
					partes := strings.Split(s[1:len(s)-1], ", ")
					for i := range partes {
						partes[i] = strings.TrimSpace(partes[i])
					}
					sort.Strings(partes)
					return "{" + strings.Join(partes, ", ") + "}"
				}
				return s
			}
			if norm(got) != norm(c.esperado) {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
