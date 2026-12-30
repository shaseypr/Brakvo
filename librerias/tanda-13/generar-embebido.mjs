// Genera el embebido de la tanda-13 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda13.go y la
// sección <tanda13-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-13/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (976..1075).
const ORDEN = ["material-plata", "material-cobre", "material-bronce", "material-cromo", "material-vidrio", "material-hielo", "material-goma", "material-cuero", "material-ceramica", "material-hormigon", "material-arena", "material-obsidiana", "material-perla", "luz-amanecer", "luz-manana", "luz-mediodia", "luz-tarde", "luz-atardecer", "luz-crepusculo", "luz-noche", "luz-tormenta", "gradiente-amanecer", "gradiente-oceano", "gradiente-bosque", "gradiente-desierto", "gradiente-aurora", "gradiente-lava", "gradiente-hielo", "gradiente-atardecer-rosa", "textura-vetas-marmol", "textura-anillos-madera", "textura-grano-arena", "textura-nube-suave", "textura-lava-fluida", "textura-cristal-hielo", "textura-tejido-tela", "textura-piedra-rugosa", "proyeccion-perspectiva", "proyeccion-ortografica", "proyeccion-isometrica", "proyeccion-ojo-pez", "proyeccion-panoramica", "dado-d3", "dado-d4", "dado-d6", "dado-d8", "dado-d10", "dado-d12", "dado-d20", "dado-d30", "xp-guerrero", "xp-mago", "xp-arquero", "xp-sanador", "xp-explorador", "xp-alquimista", "xp-bardo", "xp-guardian", "xp-invocador", "xp-artesano", "enemigo-lobo-ceniza", "enemigo-golem-sal", "enemigo-sombra-rio", "enemigo-arana-cristal", "enemigo-cuervo-hueso", "enemigo-sapo-lava", "enemigo-espectro-faro", "enemigo-tortuga-coraza", "enemigo-murcielago-cueva", "enemigo-serpiente-duna", "enemigo-cangrejo-magma", "enemigo-buho-vigia", "jefe-reina-bruma", "jefe-rey-salitre", "jefe-corazon-volcan", "jefe-guardian-faro", "jefe-madre-raices", "jefe-espejo-vacio", "arma-espada-corta", "arma-espada-larga", "arma-hacha-guerra", "arma-lanza", "arma-arco-largo", "arma-ballesta", "arma-daga", "arma-maza", "arma-baston-arcano", "arma-cimitarra", "armadura-tela", "armadura-cuero", "armadura-escamas", "armadura-malla", "armadura-placas", "armadura-obsidiana", "pocion-vida", "pocion-mana", "pocion-velocidad", "pocion-fuerza", "pocion-escudo", "pocion-antidoto"];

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
let go = `// Code generated by librerias/tanda-13/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-13 escritas en Brakvo (librerias/tanda-13/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda13LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda13.go'), go);

// --- JS ---
let js = 'const TANDA13_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda13-defs>[\s\S]*?\/\/ <\/tanda13-defs>/,
  '// <tanda13-defs>\n' + js + '\n// </tanda13-defs>');
if (nuevo === engine && !engine.includes('const TANDA13_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda13-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-13 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
