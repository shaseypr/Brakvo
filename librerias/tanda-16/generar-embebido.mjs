// Genera el embebido de la tanda-16 desde las fuentes .brakvo (única
// fuente de verdad, escritas en Brakvo): cli/librerias_tanda16.go y la
// sección <tanda16-defs> de docs/brakvo-engine.js. Correr tras editar
// cualquier .brakvo de esta carpeta:
//   node librerias/tanda-16/generar-embebido.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');

// Orden de prioridad de la lista (1276..1375).
const ORDEN = ["cola-publicacion-suscripcion", "cola-por-lotes", "limite-por-minuto", "limite-por-hora", "limite-por-dia", "limite-ventana-deslizante", "limite-cubeta-tokens", "limite-cubeta-fugas", "region-norte-nube", "region-sur-nube", "region-este-nube", "region-oeste-nube", "region-central-nube", "multirregion", "cabeceras-seguridad", "politica-contrasenas", "expiracion-tokens", "rotacion-claves", "cifrado-en-transito", "lista-permitidos-ip", "presupuesto-mensual-nube", "alerta-gasto-50-porciento", "alerta-gasto-80-porciento", "alerta-gasto-100-porciento", "pronostico-gasto-nube", "alerta-anomalia-costo", "reintento-exponencial", "reintento-lineal", "reintento-fijo", "reintento-con-variacion", "cortocircuito", "tiempo-espera-servicio", "chequeo-salud", "sonda-listo", "sonda-vivo", "drenaje-conexiones", "apagado-ordenado", "versionado-api-url", "versionado-api-cabecera", "deprecacion-api", "medidas-cocina", "medidas-hogar", "temperatura-cotidiana", "tiempo-cocina", "porcentajes-cotidianos", "proporciones-receta", "velocidad-viaje", "consumo-gasolina", "distancias-mapa", "coordenadas-gps", "reloj-24h", "calendario-lunar-practico", "amanecer-atardecer", "indice-calor", "sensacion-frio", "punto-rocio", "lluvia-medidas", "viento-escala", "presion-atmosferica", "mareas-practicas", "fases-sueno", "hidratacion-diaria", "pasos-actividad", "ritmo-corredor", "energia-hogar", "foto-exposicion", "foto-distancia-focal", "foto-profundidad-campo", "foto-resolucion-impresion", "video-tasa-bits", "video-resoluciones", "pantalla-aspecto", "color-rgb-hsl-practico", "texto-sobre-fondo", "paleta-foto-temperatura", "impresion-papel", "foto-tamanos-redes", "miniatura-video", "audio-niveles-db", "audio-frecuencias-notas", "audio-muestreo", "luz-lumenes-hogar", "sombra-solar", "cartel-letras", "foto-encuadre-tercios", "video-cuadros-segundo", "imagen-peso-archivo", "color-imprenta-cmyk", "pantalla-ppi", "foto-regla-sunny16", "beisbol-estadisticas", "baloncesto-tiros", "futbol-puntos-liga", "voleibol-marcador", "tenis-marcador", "golf-handicap-practico", "boliche-puntuacion", "domino-parejas-pr", "baraja-espanola-puntos", "ajedrez-reloj"];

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
let go = `// Code generated by librerias/tanda-16/generar-embebido.mjs. DO NOT EDIT.
// Librerías tanda-16 escritas en Brakvo (librerias/tanda-16/*.brakvo),
// embebidas tal cual: misma fuente en CLI, compilado y web.
package main

var tanda16LibDefs = []*libDef{
`;
for (const d of defs) {
  go += `\t{es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, aliases: []string{${d.alias.map(a => JSON.stringify(a)).join(', ')}}, fuente: ${goStr(d.fuente)}},\n`;
}
go += '}\n';
writeFileSync(join(raiz, 'cli', 'librerias_tanda16.go'), go);

// --- JS ---
let js = 'const TANDA16_DEFS = [\n';
for (const d of defs) {
  js += `  { es: ${JSON.stringify(d.es)}, en: ${JSON.stringify(d.en)}, alias: ${JSON.stringify(d.alias)},\n`;
  js += `    funciones: ${JSON.stringify(d.funciones)},\n`;
  js += `    fuente: ${JSON.stringify(d.fuente)} },\n`;
}
js += '];';
const enginePath = join(raiz, 'docs', 'brakvo-engine.js');
const engine = readFileSync(enginePath, 'utf8');
const nuevo = engine.replace(/\/\/ <tanda16-defs>[\s\S]*?\/\/ <\/tanda16-defs>/,
  '// <tanda16-defs>\n' + js + '\n// </tanda16-defs>');
if (nuevo === engine && !engine.includes('const TANDA16_DEFS = [\n  {'))
  throw new Error('no encontré la sección <tanda16-defs> en brakvo-engine.js');
writeFileSync(enginePath, nuevo);

const totalFunciones = defs.reduce((n, d) => n + d.funciones.length, 0);
console.log(`tanda-16 embebida: ${defs.length} librerías, ${totalFunciones} funciones ES/EN`);
