/* Pruebas tanda-15: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 1275, sonda real ES+EN mismo resultado. */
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
 "elementos-ligeros": [
  "imprimir(elementos_ligeros.lista())",
  "print(light_elements.list())"
 ],
 "elementos-comunes": [
  "imprimir(elementos_comunes.lista())",
  "print(common_elements.list())"
 ],
 "elementos-metales-conocidos": [
  "imprimir(elementos_metales_conocidos.lista())",
  "print(well_known_metals.list())"
 ],
 "elementos-gases-nobles": [
  "imprimir(elementos_gases_nobles.lista())",
  "print(noble_gases.list())"
 ],
 "elementos-halogenos": [
  "imprimir(elementos_halogenos.lista())",
  "print(halogens.list())"
 ],
 "elementos-alcalinos": [
  "imprimir(elementos_alcalinos.lista())",
  "print(alkali_metals.list())"
 ],
 "elementos-alcalinoterreos": [
  "imprimir(elementos_alcalinoterreos.lista())",
  "print(alkaline_earth_metals.list())"
 ],
 "elementos-metaloides": [
  "imprimir(elementos_metaloides.lista())",
  "print(metalloids.list())"
 ],
 "acorde-do-mayor": [
  "imprimir(acorde_do_mayor.notas())",
  "print(c_major_chord.notes())"
 ],
 "acorde-do-menor": [
  "imprimir(acorde_do_menor.notas())",
  "print(c_minor_chord.notes())"
 ],
 "acorde-re-mayor": [
  "imprimir(acorde_re_mayor.notas())",
  "print(d_major_chord.notes())"
 ],
 "acorde-re-menor": [
  "imprimir(acorde_re_menor.notas())",
  "print(d_minor_chord.notes())"
 ],
 "acorde-mi-mayor": [
  "imprimir(acorde_mi_mayor.notas())",
  "print(e_major_chord.notes())"
 ],
 "acorde-mi-menor": [
  "imprimir(acorde_mi_menor.notas())",
  "print(e_minor_chord.notes())"
 ],
 "acorde-fa-mayor": [
  "imprimir(acorde_fa_mayor.notas())",
  "print(f_major_chord.notes())"
 ],
 "acorde-fa-menor": [
  "imprimir(acorde_fa_menor.notas())",
  "print(f_minor_chord.notes())"
 ],
 "acorde-sol-mayor": [
  "imprimir(acorde_sol_mayor.notas())",
  "print(g_major_chord.notes())"
 ],
 "acorde-sol-menor": [
  "imprimir(acorde_sol_menor.notas())",
  "print(g_minor_chord.notes())"
 ],
 "acorde-la-mayor": [
  "imprimir(acorde_la_mayor.notas())",
  "print(a_major_chord.notes())"
 ],
 "acorde-la-menor": [
  "imprimir(acorde_la_menor.notas())",
  "print(a_minor_chord.notes())"
 ],
 "acorde-si-mayor": [
  "imprimir(acorde_si_mayor.notas())",
  "print(b_major_chord.notes())"
 ],
 "acorde-si-menor": [
  "imprimir(acorde_si_menor.notas())",
  "print(b_minor_chord.notes())"
 ],
 "escala-do-mayor": [
  "imprimir(escala_do_mayor.notas())",
  "print(c_major_scale.notes())"
 ],
 "escala-re-mayor": [
  "imprimir(escala_re_mayor.notas())",
  "print(d_major_scale.notes())"
 ],
 "escala-mi-mayor": [
  "imprimir(escala_mi_mayor.notas())",
  "print(e_major_scale.notes())"
 ],
 "escala-fa-mayor": [
  "imprimir(escala_fa_mayor.notas())",
  "print(f_major_scale.notes())"
 ],
 "escala-sol-mayor": [
  "imprimir(escala_sol_mayor.notas())",
  "print(g_major_scale.notes())"
 ],
 "escala-la-mayor": [
  "imprimir(escala_la_mayor.notas())",
  "print(a_major_scale.notes())"
 ],
 "escala-si-mayor": [
  "imprimir(escala_si_mayor.notas())",
  "print(b_major_scale.notes())"
 ],
 "ejercicios-sumas": [
  "imprimir(ejercicios_sumas.tipo())",
  "print(addition_exercises.type())"
 ],
 "ejercicios-restas": [
  "imprimir(ejercicios_restas.tipo())",
  "print(subtraction_exercises.type())"
 ],
 "ejercicios-multiplicaciones": [
  "imprimir(ejercicios_multiplicaciones.tipo())",
  "print(multiplication_exercises.type())"
 ],
 "ejercicios-divisiones": [
  "imprimir(ejercicios_divisiones.tipo())",
  "print(division_exercises.type())"
 ],
 "ejercicios-fracciones": [
  "imprimir(ejercicios_fracciones.tipo())",
  "print(fraction_exercises.type())"
 ],
 "ejercicios-porcentajes": [
  "imprimir(ejercicios_porcentajes.tipo())",
  "print(percentage_exercises.type())"
 ],
 "ejercicios-ecuaciones": [
  "imprimir(ejercicios_ecuaciones.tipo())",
  "print(equation_exercises.type())"
 ],
 "ejercicios-geometria": [
  "imprimir(ejercicios_geometria.tipo())",
  "print(geometry_exercises.type())"
 ],
 "ejercicios-potencias": [
  "imprimir(ejercicios_potencias.tipo())",
  "print(power_exercises.type())"
 ],
 "ejercicios-raices": [
  "imprimir(ejercicios_raices.tipo())",
  "print(root_exercises.type())"
 ],
 "ejercicios-promedios": [
  "imprimir(ejercicios_promedios.tipo())",
  "print(average_exercises.type())"
 ],
 "ejercicios-secuencias": [
  "imprimir(ejercicios_secuencias.tipo())",
  "print(sequence_exercises.type())"
 ],
 "sla-99": [
  "imprimir(sla_99.disponibilidad())",
  "print(sla_99_percent.availability())"
 ],
 "sla-99-5": [
  "imprimir(sla_99_5.disponibilidad())",
  "print(sla_99_5_percent.availability())"
 ],
 "sla-99-9": [
  "imprimir(sla_99_9.disponibilidad())",
  "print(sla_99_9_percent.availability())"
 ],
 "sla-99-95": [
  "imprimir(sla_99_95.disponibilidad())",
  "print(sla_99_95_percent.availability())"
 ],
 "sla-99-99": [
  "imprimir(sla_99_99.disponibilidad())",
  "print(sla_99_99_percent.availability())"
 ],
 "sla-99-999": [
  "imprimir(sla_99_999.disponibilidad())",
  "print(sla_99_999_percent.availability())"
 ],
 "costo-servidor-pequeno": [
  "imprimir(costo_servidor_pequeno.precio_base())",
  "print(small_server_cost.base_price())"
 ],
 "costo-servidor-mediano": [
  "imprimir(costo_servidor_mediano.precio_base())",
  "print(medium_server_cost.base_price())"
 ],
 "costo-servidor-grande": [
  "imprimir(costo_servidor_grande.precio_base())",
  "print(large_server_cost.base_price())"
 ],
 "costo-base-datos": [
  "imprimir(costo_base_datos.precio_base())",
  "print(database_cost.base_price())"
 ],
 "costo-almacenamiento-objetos": [
  "imprimir(costo_almacenamiento_objetos.precio_base())",
  "print(object_storage_cost.base_price())"
 ],
 "costo-transferencia-salida": [
  "imprimir(costo_transferencia_salida.precio_base())",
  "print(egress_cost.base_price())"
 ],
 "costo-balanceador": [
  "imprimir(costo_balanceador.precio_base())",
  "print(load_balancer_cost.base_price())"
 ],
 "costo-cache": [
  "imprimir(costo_cache.precio_base())",
  "print(cache_cost.base_price())"
 ],
 "costo-funciones-sin-servidor": [
  "imprimir(costo_funciones_sin_servidor.precio_base())",
  "print(serverless_functions_cost.base_price())"
 ],
 "despliegue-azul-verde": [
  "imprimir(despliegue_azul_verde.pasos())",
  "print(blue_green_deployment.steps())"
 ],
 "despliegue-canario": [
  "imprimir(despliegue_canario.pasos())",
  "print(canary_deployment.steps())"
 ],
 "despliegue-progresivo": [
  "imprimir(despliegue_progresivo.pasos())",
  "print(progressive_deployment.steps())"
 ],
 "despliegue-recrear": [
  "imprimir(despliegue_recrear.pasos())",
  "print(recreate_deployment.steps())"
 ],
 "despliegue-sombra": [
  "imprimir(despliegue_sombra.pasos())",
  "print(shadow_deployment.steps())"
 ],
 "despliegue-con-banderas": [
  "imprimir(despliegue_con_banderas.pasos())",
  "print(feature_flag_deployment.steps())"
 ],
 "escalado-por-cpu": [
  "imprimir(escalado_por_cpu.objetivo())",
  "print(cpu_based_scaling.target())"
 ],
 "escalado-por-memoria": [
  "imprimir(escalado_por_memoria.objetivo())",
  "print(memory_based_scaling.target())"
 ],
 "escalado-por-cola": [
  "imprimir(escalado_por_cola.objetivo())",
  "print(queue_based_scaling.target())"
 ],
 "escalado-por-peticiones": [
  "imprimir(escalado_por_peticiones.objetivo())",
  "print(request_based_scaling.target())"
 ],
 "escalado-por-latencia": [
  "imprimir(escalado_por_latencia.objetivo())",
  "print(latency_based_scaling.target())"
 ],
 "escalado-por-errores": [
  "imprimir(escalado_por_errores.objetivo())",
  "print(error_based_scaling.target())"
 ],
 "balanceo-round-robin": [
  "imprimir(balanceo_round_robin.algoritmo())",
  "print(round_robin_balancing.algorithm())"
 ],
 "balanceo-menos-conexiones": [
  "imprimir(balanceo_menos_conexiones.algoritmo())",
  "print(least_connections_balancing.algorithm())"
 ],
 "balanceo-hash-ip": [
  "imprimir(balanceo_hash_ip.algoritmo())",
  "print(ip_hash_balancing.algorithm())"
 ],
 "balanceo-ponderado": [
  "imprimir(balanceo_ponderado.algoritmo())",
  "print(weighted_balancing.algorithm())"
 ],
 "balanceo-aleatorio-con-semilla": [
  "imprimir(balanceo_aleatorio_con_semilla.algoritmo())",
  "print(seeded_random_balancing.algorithm())"
 ],
 "balanceo-menor-latencia": [
  "imprimir(balanceo_menor_latencia.algoritmo())",
  "print(least_latency_balancing.algorithm())"
 ],
 "estrategia-cache-aside": [
  "imprimir(estrategia_cache_aside.latencia_media(90))",
  "print(cache_aside_strategy.average_latency_ms(90))"
 ],
 "cache-lectura-directa": [
  "imprimir(cache_lectura_directa.latencia_media(90))",
  "print(read_through_cache.average_latency_ms(90))"
 ],
 "cache-escritura-directa": [
  "imprimir(cache_escritura_directa.latencia_media(90, 10))",
  "print(write_through_cache.average_latency_ms(90, 10))"
 ],
 "cache-escritura-diferida": [
  "imprimir(cache_escritura_diferida.latencia_media(90, 10))",
  "print(write_back_cache.average_latency_ms(90, 10))"
 ],
 "cache-escritura-alrededor": [
  "imprimir(cache_escritura_alrededor.latencia_media(90, 10))",
  "print(write_around_cache.average_latency_ms(90, 10))"
 ],
 "cache-con-ttl": [
  "imprimir(cache_con_ttl.latencia_media(90))",
  "print(ttl_cache.average_latency_ms(90))"
 ],
 "respaldo-completo": [
  "imprimir(respaldo_completo.retencion_dias(4))",
  "print(full_backup.retention_days(4))"
 ],
 "respaldo-incremental": [
  "imprimir(respaldo_incremental.retencion_dias(4))",
  "print(incremental_backup.retention_days(4))"
 ],
 "respaldo-diferencial": [
  "imprimir(respaldo_diferencial.retencion_dias(4))",
  "print(differential_backup.retention_days(4))"
 ],
 "respaldo-espejo": [
  "imprimir(respaldo_espejo.retencion_dias(4))",
  "print(mirror_backup.retention_days(4))"
 ],
 "respaldo-3-2-1": [
  "imprimir(respaldo_3_2_1.retencion_dias(4))",
  "print(backup_3_2_1.retention_days(4))"
 ],
 "respaldo-instantaneas": [
  "imprimir(respaldo_instantaneas.retencion_dias(4))",
  "print(snapshot_backup.retention_days(4))"
 ],
 "metrica-latencia-p95": [
  "imprimir(metrica_latencia_p95.umbrales())",
  "print(p95_latency_metric.thresholds())"
 ],
 "metrica-tasa-errores": [
  "imprimir(metrica_tasa_errores.umbrales())",
  "print(error_rate_metric.thresholds())"
 ],
 "metrica-uso-cpu-servidor": [
  "imprimir(metrica_uso_cpu_servidor.umbrales())",
  "print(server_cpu_metric.thresholds())"
 ],
 "metrica-uso-memoria-servidor": [
  "imprimir(metrica_uso_memoria_servidor.umbrales())",
  "print(server_memory_metric.thresholds())"
 ],
 "metrica-uso-disco": [
  "imprimir(metrica_uso_disco.umbrales())",
  "print(disk_usage_metric.thresholds())"
 ],
 "metrica-conexiones-activas": [
  "imprimir(metrica_conexiones_activas.umbrales())",
  "print(active_connections_metric.thresholds())"
 ],
 "metrica-profundidad-cola": [
  "imprimir(metrica_profundidad_cola.umbrales())",
  "print(queue_depth_metric.thresholds())"
 ],
 "metrica-peticiones-por-segundo": [
  "imprimir(metrica_peticiones_por_segundo.umbrales())",
  "print(requests_per_second_metric.thresholds())"
 ],
 "metrica-saturacion-hilos": [
  "imprimir(metrica_saturacion_hilos.umbrales())",
  "print(thread_saturation_metric.thresholds())"
 ],
 "metrica-tiempo-respuesta-db": [
  "imprimir(metrica_tiempo_respuesta_db.umbrales())",
  "print(db_response_time_metric.thresholds())"
 ],
 "cola-fifo": [
  "imprimir(cola_fifo.capacidad_recomendada(100, 10))",
  "print(fifo_queue.recommended_capacity(100, 10))"
 ],
 "cola-de-prioridad": [
  "imprimir(cola_de_prioridad.capacidad_recomendada(100, 10))",
  "print(priority_queue.recommended_capacity(100, 10))"
 ],
 "cola-con-retraso": [
  "imprimir(cola_con_retraso.capacidad_recomendada(100, 10))",
  "print(delay_queue.recommended_capacity(100, 10))"
 ],
 "cola-de-muertos": [
  "imprimir(cola_de_muertos.capacidad_recomendada(100, 10))",
  "print(dead_letter_queue.recommended_capacity(100, 10))"
 ]
};
const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-15');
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
console.log('100/100 librerías tanda-15 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1375');
