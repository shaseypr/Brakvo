// Genera el embebido de la tanda-09 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda9.go y la
// sección <tanda9-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-09/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (576..675).
const ORDEN = ["suavizado-cubico-salida", "suavizado-cubico-ambos", "suavizado-seno-entrada", "suavizado-seno-salida", "suavizado-seno-ambos", "suavizado-exponencial-salida", "suavizado-circular-salida", "suavizado-rebote-salida", "suavizado-elastico-salida", "suavizado-retroceso-salida", "figura-circulo", "figura-elipse", "figura-triangulo-equilatero", "figura-rectangulo", "figura-rombo", "figura-trapecio", "figura-pentagono-regular", "figura-hexagono-regular", "figura-octagono-regular", "figura-sector-circular", "solido-esfera", "solido-cilindro", "solido-cono", "solido-cubo", "solido-piramide-cuadrada", "solido-toro", "conversion-millas-kilometros", "conversion-pies-metros", "conversion-pulgadas-centimetros", "conversion-libras-kilogramos", "conversion-galones-litros", "conversion-fahrenheit-celsius", "distribucion-normal", "distribucion-exponencial", "distribucion-poisson", "distribucion-uniforme", "distribucion-laplace", "distribucion-logistica", "distribucion-cauchy", "distribucion-weibull", "distribucion-gamma", "distribucion-beta", "distribucion-geometrica", "distribucion-pareto", "cifrado-cesar-1", "cifrado-cesar-2", "cifrado-cesar-3", "cifrado-cesar-4", "cifrado-cesar-5", "cifrado-cesar-6", "cifrado-cesar-7", "cifrado-cesar-8", "cifrado-cesar-9", "cifrado-cesar-10", "cifrado-cesar-11", "cifrado-cesar-12", "cifrado-cesar-13", "codificacion-base32", "codificacion-base58", "codificacion-base62", "codificacion-base64", "codificacion-base85", "codificacion-base45", "codigo-morse", "texto-binario", "texto-hexadecimal", "texto-octal", "codificacion-url", "entidades-html", "cifrado-rot47", "cifrado-atbash", "texto-braille", "texto-leet", "cifrado-vigenere", "cifrado-afin", "caso-camel", "caso-pascal", "caso-kebab", "caso-serpiente", "caso-constante", "caso-titulo", "caso-oracion", "caso-alternado", "caso-invertido", "caso-tren", "caso-punto", "caso-ruta", "validador-isbn-10", "validador-isbn-13", "validador-issn", "validador-imei", "validador-mac", "validador-uuid", "validador-ipv4", "validador-ipv6", "validador-iban", "validador-vin", "validador-isin", "validador-ean-8", "validador-doi"];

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
let go = `// Code generated by librerias/tanda-09/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-09 escritas en Brakvo (librerias/tanda-09/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda9LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda9.go'), go);

// --- JS ---
let js = 'const TANDA9_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda9-defs>[\s\S]*?\/\/ <\/tanda9-defs>/,
  '// <tanda9-defs>\n' + js + '\n// </tanda9-defs>');
if (nuevo === engine && !engine.includes('const TANDA9_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda9-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-09 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
