// Genera el embebido de la tanda-10 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda10.go y la
// sección <tanda10-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-10/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (676..775).
const ORDEN = ["validador-orcid", "ordenamiento-burbuja", "ordenamiento-insercion", "ordenamiento-seleccion", "ordenamiento-mezcla", "ordenamiento-rapido", "ordenamiento-monticulo", "ordenamiento-concha", "ordenamiento-conteo", "ordenamiento-radix", "ordenamiento-cubetas", "ordenamiento-gnomo", "ordenamiento-coctel", "ordenamiento-peine", "ordenamiento-panqueque", "busqueda-lineal", "busqueda-binaria", "busqueda-salto", "busqueda-interpolacion", "busqueda-exponencial", "busqueda-fibonacci", "busqueda-ternaria", "busqueda-centinela", "crc-32", "crc-16", "adler-32", "fnv1a-32", "fnv1-32", "djb2", "sdbm", "jenkins", "murmur3-32", "fletcher-16", "xxhash-32", "fecha-americana", "fecha-europea", "fecha-larga", "fecha-rfc-2822", "fecha-unix", "fecha-juliana", "fecha-ordinal", "hora-12-horas", "semana-iso", "etiqueta-enlace", "etiqueta-imagen", "etiqueta-boton", "etiqueta-entrada", "etiqueta-formulario", "etiqueta-tabla", "etiqueta-lista", "etiqueta-lista-ordenada", "etiqueta-titulo", "etiqueta-parrafo", "etiqueta-division", "etiqueta-seccion", "etiqueta-articulo", "etiqueta-encabezado-pagina", "etiqueta-pie-pagina", "etiqueta-navegacion", "etiqueta-principal", "etiqueta-lateral", "etiqueta-figura", "etiqueta-video", "etiqueta-audio", "etiqueta-lienzo", "etiqueta-seleccion", "etiqueta-area-texto", "estado-http-200", "estado-http-201", "estado-http-204", "estado-http-301", "estado-http-302", "estado-http-304", "estado-http-308", "estado-http-400", "estado-http-401", "estado-http-403", "estado-http-404", "estado-http-405", "estado-http-409", "estado-http-418", "estado-http-422", "estado-http-429", "estado-http-500", "estado-http-502", "estado-http-503", "estado-http-504", "tipo-mime-html", "tipo-mime-css", "tipo-mime-javascript", "tipo-mime-json", "tipo-mime-png", "tipo-mime-jpeg", "tipo-mime-gif", "tipo-mime-svg", "tipo-mime-webp", "tipo-mime-pdf", "tipo-mime-texto", "tipo-mime-csv", "tipo-mime-xml"];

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
let go = `// Code generated by librerias/tanda-10/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-10 escritas en Brakvo (librerias/tanda-10/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda10LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda10.go'), go);

// --- JS ---
let js = 'const TANDA10_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda10-defs>[\s\S]*?\/\/ <\/tanda10-defs>/,
  '// <tanda10-defs>\n' + js + '\n// </tanda10-defs>');
if (nuevo === engine && !engine.includes('const TANDA10_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda10-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-10 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
