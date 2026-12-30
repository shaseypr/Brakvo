/* Genera LISTA-1506.md/json y tanda-01/manifiesto.json.
   Fuentes (sin tocar CLI/engine):
   - registro/catalogo.json ......... las 1,506 entradas del registro.
   - docs/librerias.html ............ los 25 módulos reales del editor
     (bloque JSON #datos-librerias), verificados por pruebas-librerias.mjs
     contra docs/brakvo-engine.js.
   Estado real: SOLO esos 25 están implementados (tanda-01). Todo lo demás
   del catálogo queda "pendiente", aunque catalogo.json diga "listo":
   ese campo no es evidencia de implementación en el editor.
   Uso: node librerias/generar-lista.mjs */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
   del catálogo (núcleo primero, variantes al final), en tandas de 25. */
const nombresEditor = new Set(editor.map(m => m.es));
const pendientes = catalogo.paquetes
  .map((p, i) => ({ ...p, posicion_catalogo: i + 1 }))
  .filter(p => !nombresEditor.has(p.es))
  .map((p, i) => ({
    prioridad: 25 + i + 1,
    tanda: `tanda-${String(2 + Math.floor(i / 25)).padStart(2, '0')}`,
    es: p.es,
    en: p.en,
    categoria: p.categoria,
    categoria_es: categorias[p.categoria].es,
    categoria_en: categorias[p.categoria].en,
    para_que_es: p.descEs,
    para_que_en: p.descEn,
    funciones: p.funciones,
    estado_real: 'pendiente',
    en_catalogo: true,
    posicion_catalogo: p.posicion_catalogo,
    estado_en_catalogo: p.estado,
    evidencia: null,
  }));

const lista = [...tanda01, ...pendientes];
const resumen = {
  catalogo_total: catalogo.paquetes.length,
  implementadas_editor_tanda01: tanda01.length,
  solape_editor_en_catalogo: tanda01.filter(m => m.en_catalogo).length,
  editor_fuera_de_catalogo: tanda01.filter(m => !m.en_catalogo).map(m => m.es),
  pendientes_del_catalogo: pendientes.length,
  total_entradas_unicas: lista.length,
  nota: 'El nombre LISTA-1506 viene del claim/catálogo (1,506 entradas en registro/catalogo.json). ' +
    'La lista tiene 1,514 filas únicas porque 8 módulos reales del editor no están en el catálogo: ' +
    '25 implementadas + 1,489 pendientes del catálogo. Ninguna pendiente se marca implementada.',
};

const salida = {
  generado_desde: ['registro/catalogo.json', 'docs/librerias.html#datos-librerias'],
  criterio_prioridad: '1) 25 módulos del editor (tanda-01, orden del editor). 2) Resto del catálogo en su orden original, en tandas de 25.',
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

> **Estado real: 25 implementadas** (los módulos del editor, tanda-01).
> Todo lo demás está **pendiente**, aunque \`registro/catalogo.json\` diga
> \`estado: "listo"\` en sus 1,506 entradas: ese campo no prueba que el
> módulo exista en el editor.

- Catálogo (\`registro/catalogo.json\`): **${resumen.catalogo_total}** entradas.
- Implementadas en el editor (tanda-01): **25** — de ellas
  ${resumen.solape_editor_en_catalogo} están en el catálogo y
  ${resumen.editor_fuera_de_catalogo.length} **no** (${resumen.editor_fuera_de_catalogo.map(n => '`' + n + '`').join(', ')}).
- Pendientes del catálogo: **${resumen.pendientes_del_catalogo}**.
- Filas únicas en esta lista: **${resumen.total_entradas_unicas}**
  (25 + ${resumen.pendientes_del_catalogo}); por eso no son 1,506 filas.
- Prioridad: primero la tanda-01 en orden del editor; después el resto
  del catálogo en su orden original, agrupado en tandas de 25.
- Regenerar: \`node librerias/generar-lista.mjs\` · Datos: \`LISTA-1506.json\`
  · Auditoría de claims: \`AUDITORIA-CLAIMS-1506.md\`

| # | Nombre ES | Name EN | Categoría | Para qué | Estado real | Tanda | Pos. catálogo |
|---:|---|---|---|---|---|---|---:|
${filas.join('\n')}
`;
writeFileSync(join(raiz, 'librerias/LISTA-1506.md'), md);
console.log(`OK lista=${lista.length} tanda01=${tanda01.length} pendientes=${pendientes.length} fuera_de_catalogo=${resumen.editor_fuera_de_catalogo.join(',')}`);
