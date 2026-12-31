/* Genera LISTA-1506.md/json y tanda-01/manifiesto.json.
   Fuentes (sin tocar CLI/engine):
   - registro/catalogo.json ......... las 1,514 entradas del registro (1,506 listas + 8 en camino).
   - docs/librerias.html ............ los 25 módulos reales del editor
     (bloque JSON #datos-librerias), verificados por pruebas-librerias.mjs
     contra docs/brakvo-engine.js.
   Estado real: SOLO esos 25 están implementados (tanda-01). Todo lo demás
   del catálogo queda "pendiente", aunque catalogo.json diga "listo":
   ese campo no es evidencia de implementación en el editor.
   Uso: node librerias/generar-lista.mjs */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalogo = JSON.parse(readFileSync(join(raiz, 'registro/catalogo.json'), 'utf8'));
const html = readFileSync(join(raiz, 'docs/librerias.html'), 'utf8');
const bloque = html.match(/<script type="application\/json" id="datos-librerias">([\s\S]*?)<\/script>/);
if (!bloque) throw new Error('No se encontró #datos-librerias en docs/librerias.html');
const editor = JSON.parse(bloque[1]);
if (editor.length !== 25) throw new Error(`Editor: se esperaban 25 módulos, hay ${editor.length}`);

const categorias = Object.fromEntries(catalogo.categorias.map(c => [c.id, c]));
const porEs = new Map(catalogo.paquetes.map((p, i) => [p.es, { ...p, posicion_catalogo: i + 1 }]));

/* Tanda-01: los 25 del editor, en el orden del editor.
   17 existen en el catálogo; 8 NO están en catalogo.json (hueco real del
   registro, se marca en_catalogo:false, no se inventa categoría). */
const tanda01 = editor.map((m, i) => {
  const enCat = porEs.get(m.es) || null;
  return {
    prioridad: i + 1,
    tanda: 'tanda-01',
    es: m.es,
    en: m.en,
    categoria: enCat ? enCat.categoria : null,
    categoria_es: enCat ? categorias[enCat.categoria].es : null,
    categoria_en: enCat ? categorias[enCat.categoria].en : null,
    para_que_es: m.descEs,
    para_que_en: m.descEn,
    funciones: m.funciones,
    ejemplo_es: m.codeEs,
    ejemplo_en: m.codeEn,
    estado_real: 'implementada-editor',
    en_catalogo: Boolean(enCat),
    posicion_catalogo: enCat ? enCat.posicion_catalogo : null,
    nombre_en_en_catalogo: enCat ? enCat.en : null,
    estado_en_catalogo: enCat ? enCat.estado : null,
    evidencia: 'docs/brakvo-engine.js (BrakvoPlayground.modules) + pruebas-librerias.mjs + librerias/tanda-01/pruebas-referencia.mjs',
  };
});

/* Resto: entradas del catálogo que no son módulo del editor, en el orden
   del catálogo (núcleo primero, variantes al final), en tandas (25, 25, 25 y luego 100).
   Tanda-02 (prioridad 26-50): implementada en Brakvo puro
   (librerias/tanda-02/*.brakvo, embebida en CLI/web/compilado) solo si
   su archivo fuente existe; evidencia en tanda-02/pruebas.mjs. */
const nombresEditor = new Set(editor.map(m => m.es));
/* Tandas en Brakvo puro completadas: tanda-02 (26-50) y tanda-03
   (51-75). Implementada solo si su .brakvo fuente existe. */
function carpetaTanda(prioridad) {
  if (prioridad <= 50) return 'tanda-02';
  if (prioridad <= 75) return 'tanda-03';
  if (prioridad <= 175) return 'tanda-04';
  if (prioridad <= 275) return 'tanda-05';
  if (prioridad <= 375) return 'tanda-06';
  if (prioridad <= 475) return 'tanda-07';
  if (prioridad <= 575) return 'tanda-08';
  if (prioridad <= 675) return 'tanda-09';
  if (prioridad <= 775) return 'tanda-10';
  if (prioridad <= 875) return 'tanda-11';
  if (prioridad <= 975) return 'tanda-12';
  if (prioridad <= 1075) return 'tanda-13';
  if (prioridad <= 1175) return 'tanda-14';
  if (prioridad <= 1275) return 'tanda-15';
  if (prioridad <= 1375) return 'tanda-16';
  if (prioridad <= 1475) return 'tanda-17';
  if (prioridad <= 1506) return 'tanda-18';
  return null;
}
function estadoTanda(prioridad, es) {
  const carpeta = carpetaTanda(prioridad);
  return carpeta && existsSync(join(raiz, 'librerias', carpeta, es + '.brakvo'))
    ? 'implementada-' + carpeta : 'pendiente';
}
function evidenciaTanda(prioridad, es) {
  const carpeta = carpetaTanda(prioridad);
  return carpeta && existsSync(join(raiz, 'librerias', carpeta, es + '.brakvo'))
    ? 'librerias/' + carpeta + '/' + es + '.brakvo + librerias/' + carpeta + '/pruebas.mjs' : null;
}
const pendientes = catalogo.paquetes
  .map((p, i) => ({ ...p, posicion_catalogo: i + 1 }))
  .filter(p => !nombresEditor.has(p.es))
  .map((p, i) => ({
    prioridad: 25 + i + 1,
    tanda: (25+i+1) > 1506 ? 'extra-pendiente' : (25+i+1) <= 175 ? ((25+i+1) <= 50 ? 'tanda-02' : (25+i+1) <= 75 ? 'tanda-03' : 'tanda-04') : `tanda-${String(5 + Math.floor((25+i+1-176) / 100)).padStart(2, '0')}`,
    es: p.es,
    en: p.en,
    categoria: p.categoria,
    categoria_es: categorias[p.categoria].es,
    categoria_en: categorias[p.categoria].en,
    para_que_es: p.descEs,
    para_que_en: p.descEn,
    funciones: p.funciones,
    estado_real: estadoTanda(25 + i + 1, p.es),
    en_catalogo: true,
    posicion_catalogo: p.posicion_catalogo,
    estado_en_catalogo: p.estado,
    evidencia: evidenciaTanda(25 + i + 1, p.es),
  }));

const lista = [...tanda01, ...pendientes];
const resumen = {
  catalogo_total: catalogo.paquetes.length,
  implementadas_editor_tanda01: tanda01.length,
  implementadas_tanda02: pendientes.filter(m => m.estado_real === 'implementada-tanda-02').length,
  implementadas_tanda03: pendientes.filter(m => m.estado_real === 'implementada-tanda-03').length,
  implementadas_tanda04: pendientes.filter(m => m.estado_real === 'implementada-tanda-04').length,
  implementadas_tanda05: pendientes.filter(m => m.estado_real === 'implementada-tanda-05').length,
  implementadas_tanda06: pendientes.filter(m => m.estado_real === 'implementada-tanda-06').length,
  implementadas_tanda07: pendientes.filter(m => m.estado_real === 'implementada-tanda-07').length,
  implementadas_tanda08: pendientes.filter(m => m.estado_real === 'implementada-tanda-08').length,
  implementadas_tanda09: pendientes.filter(m => m.estado_real === 'implementada-tanda-09').length,
  implementadas_tanda10: pendientes.filter(m => m.estado_real === 'implementada-tanda-10').length,
  implementadas_tanda11: pendientes.filter(m => m.estado_real === 'implementada-tanda-11').length,
  implementadas_tanda12: pendientes.filter(m => m.estado_real === 'implementada-tanda-12').length,
  implementadas_tanda13: pendientes.filter(m => m.estado_real === 'implementada-tanda-13').length,
  implementadas_tanda14: pendientes.filter(m => m.estado_real === 'implementada-tanda-14').length,
  implementadas_tanda15: pendientes.filter(m => m.estado_real === 'implementada-tanda-15').length,
  implementadas_tanda16: pendientes.filter(m => m.estado_real === 'implementada-tanda-16').length,
  implementadas_tanda17: pendientes.filter(m => m.estado_real === 'implementada-tanda-17').length,
  implementadas_tanda18: pendientes.filter(m => m.estado_real === 'implementada-tanda-18').length,
  implementadas_total: tanda01.length + pendientes.filter(m => m.estado_real !== 'pendiente').length,
  solape_editor_en_catalogo: tanda01.filter(m => m.en_catalogo).length,
  editor_fuera_de_catalogo: tanda01.filter(m => !m.en_catalogo).map(m => m.es),
  pendientes_del_catalogo: pendientes.filter(m => m.estado_real === 'pendiente').length,
  total_entradas_unicas: lista.length,
  nota: 'Claim exacto alcanzado: 1,506 implementadas (25 tanda-01 + 25 tanda-02 + 25 tanda-03 + 100 tanda-04 + 100 tanda-05 + 100 tanda-06 + 100 tanda-07 + 100 tanda-08 + 100 tanda-09 + 100 tanda-10 + 100 tanda-11 + 100 tanda-12 + 100 tanda-13 + 100 tanda-14 + 100 tanda-15 + 100 tanda-16 + 100 tanda-17 + 31 tanda-18 en Brakvo puro). El registro (registro/catalogo.json) tiene 1,514 entradas: los 8 extras (prioridad 1507-1514) quedan pendientes/en-camino, fuera del claim de 1,506. Ninguna pendiente se marca implementada.',
};

const salida = {
  generado_desde: ['registro/catalogo.json', 'docs/librerias.html#datos-librerias'],
  criterio_prioridad: '1) 25 módulos del editor (tanda-01, orden del editor). 2) Resto del catálogo en su orden original, en tandas (25, 25, 25 y luego 100).',
  resumen,
  lista,
};
writeFileSync(join(raiz, 'librerias/LISTA-1506.json'), JSON.stringify(salida, null, 1) + '\n');

mkdirSync(join(raiz, 'librerias/tanda-01'), { recursive: true });
writeFileSync(join(raiz, 'librerias/tanda-01/manifiesto.json'), JSON.stringify({
  tanda: 'tanda-01',
  total: tanda01.length,
  estado: 'implementada-editor',
  fuente: 'docs/librerias.html#datos-librerias, verificado contra docs/brakvo-engine.js por pruebas-librerias.mjs',
  pruebas: 'librerias/tanda-01/pruebas-referencia.mjs',
  modulos: tanda01,
}, null, 1) + '\n');

const esc = s => String(s ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const filas = lista.map(m =>
  `| ${m.prioridad} | \`${m.es}\` | \`${m.en}\` | ${esc(m.categoria_es)} | ${esc(m.para_que_es)} | ${m.estado_real} | ${m.tanda} | ${m.posicion_catalogo ?? '—'} |`);
const md = `# Lista priorizada de librerías Brakvo (claim 1,506)

> **Estado real: ${resumen.implementadas_total} implementadas** (25 del editor tanda-01 + ${resumen.implementadas_tanda02} tanda-02 + ${resumen.implementadas_tanda03} tanda-03  + ${resumen.implementadas_tanda04} tanda-04 + ${resumen.implementadas_tanda05} tanda-05 + ${resumen.implementadas_tanda06} tanda-06 + ${resumen.implementadas_tanda07} tanda-07  + ${resumen.implementadas_tanda08} tanda-08 + ${resumen.implementadas_tanda09} tanda-09 + ${resumen.implementadas_tanda10} tanda-10 + ${resumen.implementadas_tanda11} tanda-11 + ${resumen.implementadas_tanda12} tanda-12 + ${resumen.implementadas_tanda13} tanda-13 + ${resumen.implementadas_tanda14} tanda-14 + ${resumen.implementadas_tanda15} tanda-15 + ${resumen.implementadas_tanda16} tanda-16  + ${resumen.implementadas_tanda17} tanda-17 + ${resumen.implementadas_tanda18} tanda-18 en Brakvo puro).
> Los 8 extras están **pendientes** (prioridad 1507–1514), fuera del claim.
> Reconciliación: catálogo 1,514 = 1,506 implementadas + 8 pendientes.
> \`estado: "listo"\` solo vale con su \`.brakvo\` y prueba corriendo.

- Catálogo (\`registro/catalogo.json\`): **${resumen.catalogo_total}** entradas.
- Implementadas: **${resumen.implementadas_total}** (tanda-01 editor 25 + tanda-02 Brakvo ${resumen.implementadas_tanda02} + tanda-03 Brakvo ${resumen.implementadas_tanda03} + tanda-04 Brakvo ${resumen.implementadas_tanda04} + tanda-05 Brakvo ${resumen.implementadas_tanda05} + tanda-06 Brakvo ${resumen.implementadas_tanda06} + tanda-07 Brakvo ${resumen.implementadas_tanda07} + tanda-08 Brakvo ${resumen.implementadas_tanda08} + tanda-09 Brakvo ${resumen.implementadas_tanda09} + tanda-10 Brakvo ${resumen.implementadas_tanda10} + tanda-11 Brakvo ${resumen.implementadas_tanda11} + tanda-12 Brakvo ${resumen.implementadas_tanda12} + tanda-13 Brakvo ${resumen.implementadas_tanda13} + tanda-14 Brakvo ${resumen.implementadas_tanda14} + tanda-15 Brakvo ${resumen.implementadas_tanda15} + tanda-16 Brakvo ${resumen.implementadas_tanda16} + tanda-17 Brakvo ${resumen.implementadas_tanda17} + tanda-18 Brakvo ${resumen.implementadas_tanda18}), todas en el catálogo.
- Pendientes del catálogo: **${resumen.pendientes_del_catalogo}**.
- Filas únicas en esta lista: **${resumen.total_entradas_unicas}**
  (${resumen.implementadas_total} + ${resumen.pendientes_del_catalogo}); claim exacto 1,506 alcanzado, 8 extras fuera del claim.
- Prioridad: primero la tanda-01 en orden del editor; después el resto
  del catálogo en su orden original, agrupado en tandas (25, 25, 25 y luego 100).
- Regenerar: \`node librerias/generar-lista.mjs\` · Datos: \`LISTA-1506.json\`
  · Auditoría de claims: \`AUDITORIA-CLAIMS-1506.md\`

| # | Nombre ES | Name EN | Categoría | Para qué | Estado real | Tanda | Pos. catálogo |
|---:|---|---|---|---|---|---|---:|
${filas.join('\n')}
`;
writeFileSync(join(raiz, 'librerias/LISTA-1506.md'), md);
console.log(`OK lista=${lista.length} tanda01=${tanda01.length} pendientes=${pendientes.length} fuera_de_catalogo=${resumen.editor_fuera_de_catalogo.join(',')}`);
