// Genera el embebido de la tanda-14 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda14.go y la
// sección <tanda14-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-14/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (1076..1175).
const ORDEN = ["hechizo-fuego", "hechizo-hielo", "hechizo-rayo", "hechizo-tierra", "hechizo-agua", "hechizo-viento", "hechizo-luz", "hechizo-sombra", "rareza-comun", "rareza-poco-comun", "rareza-rara", "rareza-epica", "rareza-legendaria", "rareza-mitica", "botin-cofre", "botin-jefe", "botin-mazmorra", "mision-caza", "mision-recoleccion", "mision-escolta", "mision-entrega", "mision-exploracion", "mision-defensa", "logro-combate", "logro-exploracion", "logro-coleccion", "logro-velocidad", "logro-artesania", "puntuacion-beisbol", "puntuacion-tenis", "puntuacion-voleibol", "puntuacion-poker", "puntuacion-blackjack", "puntuacion-bolos", "generador-nivel-bosque", "generador-nivel-desierto", "generador-nivel-nieve", "generador-nivel-volcan", "generador-nivel-playa", "generador-nivel-cueva", "generador-nivel-pantano", "palabras-animales-domesticos", "palabras-animales-salvajes", "palabras-aves", "palabras-peces", "palabras-insectos", "palabras-frutas", "palabras-vegetales", "palabras-comidas", "palabras-bebidas", "palabras-cuerpo", "palabras-ropa", "palabras-habitaciones-casa", "palabras-utiles-escuela", "palabras-transporte", "palabras-profesiones", "palabras-clima", "palabras-naturaleza", "palabras-deportes", "palabras-instrumentos", "palabras-tecnologia-basica", "palabras-emociones", "palabras-familia", "palabras-dias-y-meses", "palabras-herramientas", "palabras-mar-y-playa", "palabras-granja", "palabras-espacio", "palabras-colores-basicos", "verbos-irregulares-ingles", "antonimos", "tabla-del-2", "tabla-del-3", "tabla-del-4", "tabla-del-5", "tabla-del-6", "tabla-del-7", "tabla-del-8", "tabla-del-9", "tabla-del-10", "planeta-mercurio", "planeta-venus", "planeta-tierra", "planeta-marte", "planeta-jupiter", "planeta-saturno", "planeta-urano", "planeta-neptuno", "capitales-caribe", "capitales-norte-y-centroamerica", "capitales-america-del-sur", "capitales-europa", "capitales-asia", "capitales-africa", "municipios-metro-pr", "municipios-norte-pr", "municipios-oeste-pr", "municipios-sur-pr", "municipios-este-pr", "municipios-centro-pr"];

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
let go = `// Code generated by librerias/tanda-14/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-14 escritas en Brakvo (librerias/tanda-14/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda14LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda14.go'), go);

// --- JS ---
let js = 'const TANDA14_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda14-defs>[\s\S]*?\/\/ <\/tanda14-defs>/,
  '// <tanda14-defs>\n' + js + '\n// </tanda14-defs>');
if (nuevo === engine && !engine.includes('const TANDA14_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda14-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-14 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
