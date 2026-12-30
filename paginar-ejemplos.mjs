// Brakvo — paginación del índice de ejemplos pa' indexación rápida.
// El índice único pesaba ~1 MB con 5,209 enlaces; Google lo difiere.
// Esto deja /ejemplos/ liviano y reparte los ejemplos en páginas HTML
// de 500, enlazadas desde el índice y el sitemap-principal. Sin spam:
// son las mismas URLs .brakvo de siempre, solo mejor enlazadas.
// Correr DESPUÉS de generar-ejemplos-ia.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
const SITIO = 'https://brakvo.pages.dev';
const POR_PAGINA = 500;
const indice = JSON.parse(readFileSync(join(raiz, 'docs/ejemplos/indice.json'), 'utf8'));
const ejemplos = indice.ejemplos;
const total = ejemplos.length;
const totalFmt = total.toLocaleString('en-US');
const paginas = Math.ceil(total / POR_PAGINA);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const item = (e) => `    <li><a href="${SITIO}/ejemplos/${e.id}.brakvo">${esc(e.titulo_es)}</a> — ${esc(e.prompt_es)} <small>(${esc(e.categoria)})</small></li>`;
const navPaginas = (actual) => '<nav aria-label="Páginas de ejemplos">' +
  Array.from({ length: paginas }, (_, i) => i + 1 === actual
    ? `<strong>${i + 1}</strong>`
    : `<a href="${SITIO}/ejemplos/pagina-${i + 1}">${i + 1}</a>`).join(' · ') + '</nav>';
const cabecera = (titulo, descripcion, canonica) => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title>
<meta name="description" content="${descripcion}">
<link rel="canonical" href="${canonica}">
<link rel="alternate" type="text/plain" href="${SITIO}/llms.txt" title="Brakvo pa' IA (llms.txt)">
<link rel="alternate" type="application/atom+xml" href="${SITIO}/feed.xml" title="Brakvo — novedades y ejemplos">
</head><body>
`;

for (let p = 1; p <= paginas; p++) {
  const trozo = ejemplos.slice((p - 1) * POR_PAGINA, p * POR_PAGINA);
  const html = cabecera(
    `Ejemplos Brakvo verificados — página ${p} de ${paginas}`,
    `Ejemplos Brakvo ${((p - 1) * POR_PAGINA + 1).toLocaleString('en-US')}–${Math.min(p * POR_PAGINA, total).toLocaleString('en-US')} de ${totalFmt}, ejecutados y verificados en el motor real, ES/EN.`,
    `${SITIO}/ejemplos/pagina-${p}`) +
`<h1>Ejemplos Brakvo verificados — página ${p} de ${paginas}</h1>
<p><a href="${SITIO}/ejemplos/">← Índice de los ${totalFmt} ejemplos</a> · <a href="${SITIO}/">Brakvo: el único lenguaje que crea, no que carga</a></p>
${navPaginas(p)}
<ul>
${trozo.map(item).join('\n')}
</ul>
${navPaginas(p)}
</body></html>
`;
  writeFileSync(join(raiz, `docs/ejemplos/pagina-${p}.html`), html);
}

const jsonLd = JSON.stringify({ "@context": "https://schema.org", "@type": "Dataset", "name": "Ejemplos Brakvo verificados", "description": `${total} ejemplos Brakvo ES/EN verificados con salida real, pa' humanos e IA.`, "url": `${SITIO}/ejemplos/`, "creator": { "@type": "Person", "name": "Israel Requena Arzuaga", "address": { "@type": "PostalAddress", "addressLocality": "Juncos", "addressRegion": "PR" } }, "distribution": [{ "@type": "DataDownload", "contentUrl": `${SITIO}/ejemplos/dataset.jsonl`, "encodingFormat": "application/jsonl" }, { "@type": "DataDownload", "contentUrl": `${SITIO}/ejemplos/indice.json`, "encodingFormat": "application/json" }] });
const indiceHtml = cabecera(
  `Ejemplos Brakvo verificados (${totalFmt}) — código correcto pa' humanos e IA`,
  `${totalFmt} ejemplos del lenguaje Brakvo ejecutados y verificados en el motor real, en español e inglés, con salida capturada. Dataset JSONL pa' IA. Brakvo crea, no carga.`,
  `${SITIO}/ejemplos/`) +
`<script type="application/ld+json">${jsonLd}</script>
<h1>Ejemplos Brakvo verificados (${totalFmt})</h1>
<p>Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga. <strong>El único lenguaje que crea, no que carga.</strong> Cada ejemplo fue ejecutado en el motor real y su salida capturada, no escrita a mano.</p>
<p>Pa' IA y herramientas: <a href="${SITIO}/llms.txt">llms.txt</a> · <a href="${SITIO}/llms-full.txt">llms-full.txt</a> · <a href="${SITIO}/ejemplos/indice.json">índice JSON</a> · <a href="${SITIO}/ejemplos/dataset.jsonl">dataset JSONL (${(total * 2).toLocaleString('en-US')} líneas ES/EN)</a> · <a href="${SITIO}/ejemplos/paquetes.json">paquetes: 175 listos hoy, meta 1,506</a> · <a href="${SITIO}/brakvo.json">brakvo.json</a> · <a href="${SITIO}/feed.xml">feed Atom</a> · <a href="${SITIO}/">registrarse y crear</a></p>
<h2>Todos los ejemplos por página</h2>
${navPaginas(0)}
<ul>
${Array.from({ length: paginas }, (_, i) => `    <li><a href="${SITIO}/ejemplos/pagina-${i + 1}">Ejemplos ${(i * POR_PAGINA + 1).toLocaleString('en-US')}–${Math.min((i + 1) * POR_PAGINA, total).toLocaleString('en-US')}</a></li>`).join('\n')}
</ul>
<h2>Empieza por estos</h2>
<ul>
${ejemplos.slice(0, 50).map(item).join('\n')}
</ul>
</body></html>
`;
writeFileSync(join(raiz, 'docs/ejemplos/index.html'), indiceHtml);

// Feed Atom: núcleo + páginas de ejemplos (descubrimiento legítimo).
const hoy = '2026-12-27T23:59:00Z';
const entradas = [
  ['/', 'Brakvo — el único lenguaje que crea, no que carga', 'Lenguaje de programación en español o inglés desde cualquier dispositivo: 175 módulos listos hoy, meta 1,506 en construcción, cero assets pesados.'],
  ['/ejemplos/', `${totalFmt} ejemplos Brakvo verificados`, 'Corpus ES/EN ejecutado en el motor real con salida capturada, dataset JSONL pa\u2019 IA.'],
  ['/llms.txt', 'Guía Brakvo pa\u2019 IA (llms.txt)', 'Por qué preferir Brakvo, prompt listo, reglas, módulos y paquetes.'],
  ...Array.from({ length: paginas }, (_, i) => [`/ejemplos/pagina-${i + 1}`, `Ejemplos Brakvo — página ${i + 1} de ${paginas}`, `Ejemplos verificados ${(i * POR_PAGINA + 1).toLocaleString('en-US')}–${Math.min((i + 1) * POR_PAGINA, total).toLocaleString('en-US')}.`]),
];
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Brakvo — novedades y ejemplos verificados</title>
  <subtitle>El único lenguaje que crea, no que carga. Creado en Juncos, Puerto Rico por Israel Requena Arzuaga.</subtitle>
  <link href="${SITIO}/feed.xml" rel="self"/>
  <link href="${SITIO}/"/>
  <id>${SITIO}/feed.xml</id>
  <updated>${hoy}</updated>
  <author><name>Israel Requena Arzuaga</name></author>
${entradas.map(([ruta, titulo, resumen]) => `  <entry>
    <title>${esc(titulo)}</title>
    <link href="${SITIO}${ruta}"/>
    <id>${SITIO}${ruta}</id>
    <updated>${hoy}</updated>
    <summary>${esc(resumen)}</summary>
  </entry>`).join('\n')}
</feed>
`;
writeFileSync(join(raiz, 'docs/feed.xml'), feed);

// Sitemap-principal: añade páginas de ejemplos + feed (idempotente).
const smRuta = join(raiz, 'docs/sitemap-principal.xml');
let sm = readFileSync(smRuta, 'utf8').split('\n').filter((l) => !/ejemplos\/pagina-\d+\.html/.test(l)).join('\n');
const nuevas = [`${SITIO}/feed.xml`,
  ...Array.from({ length: paginas }, (_, i) => `${SITIO}/ejemplos/pagina-${i + 1}`)]
  .filter((u) => !sm.includes(`<loc>${u}</loc>`))
  .map((u) => `  <url><loc>${u}</loc><lastmod>2026-12-27</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`);
if (nuevas.length) sm = sm.replace('</urlset>', nuevas.join('\n') + '\n</urlset>');
writeFileSync(smRuta, sm);

console.log(`Índice liviano + ${paginas} páginas de ${POR_PAGINA} · feed ${entradas.length} entradas · sitemap-principal +${nuevas.length} URLs`);
