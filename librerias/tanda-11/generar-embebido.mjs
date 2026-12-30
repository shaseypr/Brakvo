// Genera el embebido de la tanda-11 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda11.go y la
// sección <tanda11-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-11/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (776..875).
const ORDEN = ["tipo-mime-mp4", "tipo-mime-mp3", "tipo-mime-zip", "cabecera-content-type", "cabecera-cache-control", "cabecera-accept", "cabecera-authorization", "cabecera-user-agent", "cabecera-referer", "cabecera-host", "cabecera-origin", "cabecera-content-length", "cabecera-etag", "cabecera-location", "cabecera-set-cookie", "cabecera-accept-language", "cabecera-if-none-match", "metodo-http-get", "metodo-http-post", "metodo-http-put", "metodo-http-patch", "metodo-http-delete", "metodo-http-head", "metodo-http-options", "metodo-http-trace", "propiedad-css-color", "propiedad-css-fondo", "propiedad-css-margen", "propiedad-css-relleno", "propiedad-css-ancho", "propiedad-css-alto", "propiedad-css-fuente", "propiedad-css-tamano-fuente", "propiedad-css-borde-redondeado", "propiedad-css-opacidad", "aria-etiqueta", "aria-etiquetado-por", "aria-descrito-por", "aria-oculto", "aria-expandido", "aria-marcado", "aria-seleccionado", "aria-deshabilitado", "panaderia", "restaurante", "cafeteria", "barberia", "salon-belleza", "taller-mecanico", "lavanderia", "farmacia", "ferreteria", "colmado", "tienda-ropa", "joyeria", "floreria", "gimnasio", "hotel-pequeno", "servicio-limpieza", "plomeria", "electricista", "jardineria", "fotografia", "diseno-web", "food-truck", "reposteria", "veterinaria", "costo-receta", "rendimiento-cocina", "ocupacion-hotelera", "ingreso-por-habitacion", "costo-adquisicion-cliente", "valor-vida-cliente", "rotacion-inventario", "dias-inventario", "costo-envio-peso", "comision-tarjeta", "descuento-volumen", "precio-mayorista", "alquiler-comercial", "costo-empleado", "hora-facturable", "comision-fija-por-venta", "comision-escalonada", "comision-doble-nivel", "oferta-2x1", "segunda-mitad-precio", "descuento-cantidad", "descuento-pronto-pago", "recargo-tardio", "precio-paquete", "suscripcion-anual", "prueba-gratis", "pago-referido", "prestamo-12-meses", "prestamo-24-meses", "prestamo-36-meses", "prestamo-48-meses", "prestamo-60-meses", "prestamo-72-meses"];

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
let go = `// Code generated by librerias/tanda-11/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-11 escritas en Brakvo (librerias/tanda-11/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda11LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda11.go'), go);

// --- JS ---
let js = 'const TANDA11_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda11-defs>[\s\S]*?\/\/ <\/tanda11-defs>/,
  '// <tanda11-defs>\n' + js + '\n// </tanda11-defs>');
if (nuevo === engine && !engine.includes('const TANDA11_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda11-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-11 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
