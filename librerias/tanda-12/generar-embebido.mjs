// Genera el embebido de la tanda-12 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda12.go y la
// sección <tanda12-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-12/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (876..975).
const ORDEN = ["ahorro-6-meses", "ahorro-12-meses", "ahorro-24-meses", "ahorro-36-meses", "ahorro-60-meses", "fondo-emergencia", "presupuesto-alquiler", "presupuesto-nomina", "presupuesto-mercadeo", "presupuesto-inventario", "presupuesto-servicios", "presupuesto-transporte", "presupuesto-seguros", "presupuesto-equipo", "presupuesto-capacitacion", "presupuesto-impuestos", "presupuesto-mantenimiento", "presupuesto-eventos", "inventario-perecedero", "inventario-congelado", "inventario-seco", "inventario-ropa", "inventario-electronica", "inventario-herramientas", "inventario-limpieza", "inventario-oficina", "inventario-bebidas", "inventario-cosmeticos", "inventario-repuestos", "inventario-mascotas", "nomina-semanal", "nomina-quincenal", "nomina-mensual", "horas-extra", "precio-99", "precio-redondo", "precio-ancla", "precio-premium", "embudo-correo", "embudo-redes", "embudo-tienda", "embudo-llamadas", "paleta-tono-rojo", "paleta-tono-naranja", "paleta-tono-amarillo", "paleta-tono-lima", "paleta-tono-verde", "paleta-tono-turquesa", "paleta-tono-cian", "paleta-tono-azul", "paleta-tono-violeta", "paleta-tono-magenta", "paleta-complementaria", "paleta-analoga", "paleta-triadica", "paleta-tetradica", "paleta-dividida", "paleta-monocromatica", "paleta-cuadrada", "paleta-doble-complementaria", "suavizado-cuadratica-entrada", "suavizado-cuadratica-salida", "suavizado-cuadratica-ambas", "suavizado-cubica-entrada", "suavizado-cubica-salida", "suavizado-cubica-ambas", "efecto-seno-entrada", "efecto-seno-salida", "suavizado-seno-ambas", "suavizado-exponencial-entrada", "efecto-exponencial-salida", "efecto-circular-salida", "efecto-retroceso-salida", "efecto-rebote-salida", "suavizado-elastica-salida", "forma-estrella", "forma-corazon", "forma-poligono-regular", "forma-engranaje", "forma-flecha", "forma-rayo", "forma-gota", "forma-luna-creciente", "forma-flor", "forma-hoja", "forma-escudo", "forma-corona", "forma-diamante", "forma-espiral", "patron-puntos", "patron-rayas", "patron-cuadricula", "patron-rombos", "patron-hexagonos", "patron-ladrillos", "patron-chevron", "patron-ondas", "patron-cruces", "patron-triangulos", "material-oro"];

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
let go = `// Code generated by librerias/tanda-12/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-12 escritas en Brakvo (librerias/tanda-12/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda12LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda12.go'), go);

// --- JS ---
let js = 'const TANDA12_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda12-defs>[\s\S]*?\/\/ <\/tanda12-defs>/,
  '// <tanda12-defs>\n' + js + '\n// </tanda12-defs>');
if (nuevo === engine && !engine.includes('const TANDA12_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda12-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-12 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
