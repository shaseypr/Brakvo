// Genera el embebido de la tanda-08 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda8.go y la
// sección <tanda8-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-08/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (476..575).
const ORDEN = ["roles-nube", "permisos", "claves-api", "secretos-util", "cifrado-nube-util", "copias-extra", "restauracion", "migraciones-nube", "bases-nube", "cache-nube", "cdn-util", "almacenamiento-nube", "archivos-nube", "imagenes-nube", "correos-nube", "facturacion-nube", "notificaciones-nube", "trabajos-fondo", "cron-util", "programacion-tareas", "alertas-nube", "metricas", "trazas", "errores-nube", "costos-nube", "presupuestos-nube", "regiones", "latencias", "disponibilidad", "seguridad-nube", "cortafuegos-util", "cuotas", "variables-entorno", "compatibilidad-total", "componentes", "concurrencia", "estilo-matematico", "interop", "correos", "documentos-word", "hojas-excel", "presentaciones", "pdf", "convertir-documentos", "secuencia-fibonacci", "secuencia-lucas", "secuencia-tribonacci", "secuencia-padovan", "secuencia-pell", "secuencia-jacobsthal", "secuencia-catalan", "numeros-triangulares", "numeros-cuadrados", "numeros-cubicos", "numeros-pentagonales", "numeros-hexagonales", "numeros-tetraedricos", "potencias-de-dos", "potencias-de-tres", "secuencia-factorial", "secuencia-primorial", "numeros-de-mersenne", "numeros-de-fermat", "secuencia-recaman", "secuencia-stern", "secuencia-particiones", "numeros-de-bell", "secuencia-motzkin", "constante-pi", "constante-e", "constante-tau", "numero-aureo", "raiz-de-dos", "raiz-de-tres", "constante-de-euler-mascheroni", "constante-de-catalan", "constante-de-apery", "constante-de-khinchin", "numero-plastico", "constante-de-feigenbaum", "constante-de-champernowne", "constante-de-mills", "base-dos", "base-tres", "base-cuatro", "base-cinco", "base-seis", "base-siete", "base-ocho", "base-nueve", "base-once", "base-doce", "base-dieciseis", "base-veinte", "base-treinta-y-dos", "base-treinta-y-seis", "suavizado-cuadratico-entrada", "suavizado-cuadratico-salida", "suavizado-cuadratico-ambos", "suavizado-cubico-entrada"];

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
    .filter(x => x !== es && x !== en);
  defs.push({ es, en, alias, funciones, fuente: sinPruebas(fuente) });
}
if (archivos.length !== ORDEN.length)
  throw new Error('archivos .brakvo=' + archivos.length + ' orden=' + ORDEN.length);

// --- Go ---
const goStr = s => '`' + s.replace(/`/g, '` + "`" + `') + '`';
let go = `// Code generated by librerias/tanda-08/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-08 escritas en Brakvo (librerias/tanda-08/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda8LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda8.go'), go);

// --- JS ---
let js = 'const TANDA8_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda8-defs>[\s\S]*?\/\/ <\/tanda8-defs>/,
  '// <tanda8-defs>\n' + js + '\n// </tanda8-defs>');
if (nuevo === engine && !engine.includes('const TANDA8_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda8-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-08 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
