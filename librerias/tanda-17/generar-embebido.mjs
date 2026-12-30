// Genera el embebido de la tanda-17 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda17.go y la
// sección <tanda17-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-17/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (1376..1475).
const ORDEN = ["carrera-5k-plan", "maraton-ritmos", "ciclismo-velocidad", "natacion-ritmo", "boxeo-cronometro-asaltos", "artes-marciales-cinturones", "pesca-medidas", "senderismo-ruta", "camping-equipo-peso", "kayak-remada", "surf-olas-practico", "patineta-trucos-puntos", "curva-niveles-rpg", "llave-eliminacion-directa", "liga-calendario-partidos", "calendario-contenido-redes", "texto-redes-limites", "hashtags-utiles", "enlaces-codigo-corto", "formulario-solicitud-servicio", "accesibilidad-lectura-web", "accesibilidad-teclado", "contraste-botones-web", "imagenes-alt-texto", "video-subtitulos-tiempos", "audio-podcast-web", "boletin-correo-asuntos", "pagina-aterrizaje-secciones", "moderacion-comentarios-web", "reservas-mesa-web", "menu-restaurante-web", "catalogo-productos-web", "opiniones-clientes-web", "preguntas-frecuentes-web", "enlace-direccion-mapa", "enlace-mensaje-comercio", "qr-contenido-practico", "vcard-contacto", "calendario-evento-web", "encuesta-rapida-web", "finanzas-presupuesto-503020", "finanzas-fondo-emergencia", "finanzas-interes-compuesto", "finanzas-tarjeta-pago-minimo", "finanzas-credito-utilizacion", "comercio-ivu-pr", "pago-movil-pr-registro", "comercio-precio-venta-local", "comercio-inventario-reorden", "comercio-turnos-empleados-horas", "comercio-nomina-horas-extra", "cuenta-grupo-restaurante", "finanzas-alquiler-vs-comprar", "finanzas-auto-costo-milla", "finanzas-seguro-deducible", "comercio-citas-recordatorio", "comercio-lista-espera", "comercio-entrega-zonas-pr", "horario-negocio-semana", "finanzas-metas-viaje", "finanzas-deuda-bola-nieve", "finanzas-deuda-avalancha", "comercio-descuento-volumen", "comercio-costo-receta-venta", "comercio-feria-artesanal", "municipios-pr-coordenadas", "municipios-pr-distancias", "playas-pr-datos", "montanas-pr-datos", "clima-escala-huracan", "clima-lluvia-acumulada", "astro-fase-lunar-datos", "astro-planetas-datos", "astro-constelaciones-mes", "astro-eclipses-conceptos", "mapas-rumbo-compas", "mapas-escala-distancia", "documentos-lista-verificacion", "documentos-vencimientos", "hogar-despensa-caducidad", "hogar-lista-compra", "hogar-consumo-agua", "hogar-limpieza-calendario", "hogar-plantas-riego", "hogar-mascotas-edad", "hogar-mascotas-comida", "viajes-equipaje-peso", "ciudades-diferencia-horaria", "viajes-presupuesto-diario", "datos-telefonos-pr-area", "salud-imc-educativo", "salud-frecuencia-cardiaca-zonas", "salud-calorias-mantenimiento", "salud-proteina-diaria", "fitness-repeticion-maxima", "fitness-volumen-entrenamiento", "fitness-flexiones-progreso", "fitness-estiramientos-tiempos", "cocina-temperaturas-horno", "cocina-tiempos-coccion"];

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
let go = `// Code generated by librerias/tanda-17/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-17 escritas en Brakvo (librerias/tanda-17/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda17LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda17.go'), go);

// --- JS ---
let js = 'const TANDA17_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda17-defs>[\s\S]*?\/\/ <\/tanda17-defs>/,
  '// <tanda17-defs>\n' + js + '\n// </tanda17-defs>');
if (nuevo === engine && !engine.includes('const TANDA17_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda17-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-17 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
