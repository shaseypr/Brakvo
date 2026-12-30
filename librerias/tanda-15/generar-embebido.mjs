// Genera el embebido de la tanda-15 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda15.go y la
// sección <tanda15-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-15/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (1176..1275).
const ORDEN = ["elementos-ligeros", "elementos-comunes", "elementos-metales-conocidos", "elementos-gases-nobles", "elementos-halogenos", "elementos-alcalinos", "elementos-alcalinoterreos", "elementos-metaloides", "acorde-do-mayor", "acorde-do-menor", "acorde-re-mayor", "acorde-re-menor", "acorde-mi-mayor", "acorde-mi-menor", "acorde-fa-mayor", "acorde-fa-menor", "acorde-sol-mayor", "acorde-sol-menor", "acorde-la-mayor", "acorde-la-menor", "acorde-si-mayor", "acorde-si-menor", "escala-do-mayor", "escala-re-mayor", "escala-mi-mayor", "escala-fa-mayor", "escala-sol-mayor", "escala-la-mayor", "escala-si-mayor", "ejercicios-sumas", "ejercicios-restas", "ejercicios-multiplicaciones", "ejercicios-divisiones", "ejercicios-fracciones", "ejercicios-porcentajes", "ejercicios-ecuaciones", "ejercicios-geometria", "ejercicios-potencias", "ejercicios-raices", "ejercicios-promedios", "ejercicios-secuencias", "sla-99", "sla-99-5", "sla-99-9", "sla-99-95", "sla-99-99", "sla-99-999", "costo-servidor-pequeno", "costo-servidor-mediano", "costo-servidor-grande", "costo-base-datos", "costo-almacenamiento-objetos", "costo-transferencia-salida", "costo-balanceador", "costo-cache", "costo-funciones-sin-servidor", "despliegue-azul-verde", "despliegue-canario", "despliegue-progresivo", "despliegue-recrear", "despliegue-sombra", "despliegue-con-banderas", "escalado-por-cpu", "escalado-por-memoria", "escalado-por-cola", "escalado-por-peticiones", "escalado-por-latencia", "escalado-por-errores", "balanceo-round-robin", "balanceo-menos-conexiones", "balanceo-hash-ip", "balanceo-ponderado", "balanceo-aleatorio-con-semilla", "balanceo-menor-latencia", "estrategia-cache-aside", "cache-lectura-directa", "cache-escritura-directa", "cache-escritura-diferida", "cache-escritura-alrededor", "cache-con-ttl", "respaldo-completo", "respaldo-incremental", "respaldo-diferencial", "respaldo-espejo", "respaldo-3-2-1", "respaldo-instantaneas", "metrica-latencia-p95", "metrica-tasa-errores", "metrica-uso-cpu-servidor", "metrica-uso-memoria-servidor", "metrica-uso-disco", "metrica-conexiones-activas", "metrica-profundidad-cola", "metrica-peticiones-por-segundo", "metrica-saturacion-hilos", "metrica-tiempo-respuesta-db", "cola-fifo", "cola-de-prioridad", "cola-con-retraso", "cola-de-muertos"];

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));

// Quita los bloques prueba "..." { ... } de la fuente embebida: las
// pruebas viven en el .brakvo (brakvo probar) y no pesan en el runtime.
function sinPruebas(fuente) {
  let out = '', i = 0;
  while (i < fuente.length) {
    const m = fuente.slice(i).match(/^prueba\s+"/m);
    const idx = fuente.indexOf('\nprueba "', i);
    const inicio = fuente.startsWith('prueba "', i) ? i : (idx === -1 ? -1 : idx + 1);
    if (inicio === -1) { out += fuente.slice(i); break; }
    out += fuente.slice(i, inicio);
    let j = fuente.indexOf('{', inicio), profundidad = 0, enTexto = false;
    for (; j < fuente.length; j++) {
      const c = fuente[j];
      if (enTexto) { if (c === '\\') j++; else if (c === '"') enTexto = false; continue; }
      if (c === '"') enTexto = true;
      else if (c === '{') profundidad++;
      else if (c === '}' && --profundidad === 0) { j++; break; }
    }
    i = j;
  }
  return out.trimEnd() + '\n';
}
const defs = [];
for (const es of ORDEN) {
  const archivo = es + '.brakvo';
  if (!archivos.includes(archivo)) throw new Error('falta ' + archivo);
  const fuente = readFileSync(join(aqui, archivo), 'utf8');
  const m = fuente.match(/\/\/ modulo:\s*(\S+)\s*\|\s*(\S+)\s*\|\s*funciones:\s*(.+)/);
  if (!m) throw new Error(archivo + ': falta encabezado // modulo: es | en | funciones: a=b,...');
  if (m[1] !== es) throw new Error(archivo + ': modulo es=' + m[1] + ' no coincide con el archivo');
  const en = m[2];
  const funciones = m[3].split(',').map(par => {
    const [a, b] = par.trim().split('=').map(x => x.trim());
    if (!a || !b) throw new Error(archivo + ': par de funciones malo: ' + par);
    if (!new RegExp('funcion\\s+' + a + '\\s*\\(').test(fuente))
      throw new Error(archivo + ': no existe funcion ' + a);
    if (a !== b && !new RegExp('sea\\s+' + b + '\\s*=\\s*' + a + '\\b').test(fuente) && !new RegExp('funcion\\s+' + b + '\\s*\\(').test(fuente))
      throw new Error(archivo + ': falta alias sea ' + b + ' = ' + a);
    return [a, b];
  });
  if (funciones.length < 3) throw new Error(archivo + ': menos de 3 funciones');
  if (!/prueba\s+"/.test(fuente)) throw new Error(archivo + ': falta bloque prueba');
  const alias = [...new Set([es.replace(/-/g, '_'), en.replace(/-/g, '_')])]
    .filter(x => x !== es && x !== en)
    // Alias que empieza con dígito (12-month-loan) no es identificador
    // válido: se añade la forma rotada (month_loan_12).
    .flatMap(x => /^[0-9]/.test(x) ? [x, x.split('_').slice(1).concat(x.split('_')[0]).join('_')] : [x]);
  defs.push({ es, en, alias, funciones, fuente: sinPruebas(fuente) });
}
if (archivos.length !== ORDEN.length)
  throw new Error('archivos .brakvo=' + archivos.length + ' orden=' + ORDEN.length);

// --- Go ---
const goStr = s => '`' + s.replace(/`/g, '` + "`" + `') + '`';
let go = `// Code generated by librerias/tanda-15/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-15 escritas en Brakvo (librerias/tanda-15/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda15LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda15.go'), go);

// --- JS ---
let js = 'const TANDA15_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda15-defs>[\s\S]*?\/\/ <\/tanda15-defs>/,
  '// <tanda15-defs>\n' + js + '\n// </tanda15-defs>');
if (nuevo === engine && !engine.includes('const TANDA15_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda15-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-15 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
