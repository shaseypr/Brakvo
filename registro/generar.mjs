// Registro Brakvo — generador de shards estáticos ($0, sin servidor).
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
//
// Cómo escala a miles/millones sin gastar en servidores:
// - La fuente de verdad es catalogo.json (un archivo, revisable en Git).
// - Este generador valida y parte el catálogo en shards por categoría.
//   Si una categoría pasa de LIMITE_SHARD paquetes, se sub-parte por
//   primera letra (graficas-a.json, graficas-b.json, ...).
// - docs/registro/indice.json es pequeño siempre: conteos + mapa de shards.
//   El navegador descarga SOLO el shard que necesita, no el registro entero.
// - Todo es JSON estático en Cloudflare Pages: CDN lo cachea, costo $0.
// - Cada paquete lleva sha256 de su entrada canónica: si cambia, cambia el hash.
//
// Uso: node registro/generar.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIMITE_SHARD = 500;
const catalogo = JSON.parse(readFileSync(join(raiz, 'registro/catalogo.json'), 'utf8'));

const errores = [];
const vistos = new Set();
const categorias = new Set(catalogo.categorias.map(c => c.id));
for (const p of catalogo.paquetes) {
  for (const campo of ['es', 'en', 'categoria', 'version', 'estado', 'descEs', 'descEn'])
    if (!p[campo]) errores.push(`${p.es || '?'}: falta ${campo}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.es || '')) errores.push(`${p.es}: nombre ES inválido (minúsculas y guiones)`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.en || '')) errores.push(`${p.en}: nombre EN inválido`);
  if (!/^\d+\.\d+\.\d+$/.test(p.version || '')) errores.push(`${p.es}: versión no es semver X.Y.Z`);
  if (!categorias.has(p.categoria)) errores.push(`${p.es}: categoría desconocida ${p.categoria}`);
  if (!['listo', 'en-camino'].includes(p.estado)) errores.push(`${p.es}: estado debe ser listo|en-camino`);
  for (const nombre of new Set([p.es, p.en])) {
    if (vistos.has(nombre)) errores.push(`nombre duplicado: ${nombre}`);
    vistos.add(nombre);
  }
  // Solo lo 'listo' debe existir hoy; en 'en-camino' el archivo es plan.
  if (p.estado === 'listo' && p.archivo && !existsSync(join(raiz, 'docs', p.archivo)))
    errores.push(`${p.es}: archivo docs/${p.archivo} no existe`);
}
if (errores.length) { console.error('ERRORES:\n' + errores.join('\n')); process.exit(1); }

function canonico(p) {
  const copia = {};
  for (const k of Object.keys(p).sort()) copia[k] = p[k];
  return JSON.stringify(copia);
}
for (const p of catalogo.paquetes) {
  p.sha256 = createHash('sha256').update(canonico(p)).digest('hex').slice(0, 16);
  p.instalar = `usar "${p.es}"`;
  p.install = `use "${p.en}"`;
  if (p.archivo && existsSync(join(raiz, 'docs', p.archivo))) p.bytes = statSync(join(raiz, 'docs', p.archivo)).size;
}

const salida = join(raiz, 'docs/registro');
rmSync(salida, { recursive: true, force: true });
mkdirSync(salida, { recursive: true });

const indice = {
  registro: 'Brakvo', version_formato: 1,
  dueno: 'Israel Requena Arzuaga, de Juncos, Puerto Rico',
  generado: new Date().toISOString().slice(0, 10),
  meta: catalogo.meta ?? 1506,
  total: catalogo.paquetes.length,
  listos: catalogo.paquetes.filter(p => p.estado === 'listo').length,
  en_camino: catalogo.paquetes.filter(p => p.estado === 'en-camino').length,
  limite_shard: LIMITE_SHARD,
  categorias: [], shards: {}
};
for (const cat of catalogo.categorias) {
  const paquetes = catalogo.paquetes.filter(p => p.categoria === cat.id)
    .sort((a, b) => a.es.localeCompare(b.es));
  const archivos = [];
  if (paquetes.length <= LIMITE_SHARD) {
    const nombre = `${cat.id}.json`;
    writeFileSync(join(salida, nombre), JSON.stringify({ categoria: cat.id, paquetes }));
    archivos.push(nombre);
  } else {
    const porLetra = {};
    for (const p of paquetes) (porLetra[p.es[0]] ||= []).push(p);
    for (const [letra, lista] of Object.entries(porLetra)) {
      const nombre = `${cat.id}-${letra}.json`;
      writeFileSync(join(salida, nombre), JSON.stringify({ categoria: cat.id, letra, paquetes: lista }));
      archivos.push(nombre);
    }
  }
  indice.categorias.push({ ...cat, total: paquetes.length, listos: paquetes.filter(p => p.estado === 'listo').length });
  indice.shards[cat.id] = archivos;
}
writeFileSync(join(salida, 'indice.json'), JSON.stringify(indice, null, 1));
console.log(`Registro Brakvo: ${indice.listos} módulos listos hoy, meta ${indice.meta} en construcción (${indice.total} entradas catalogadas, ${indice.en_camino} en camino), ${Object.values(indice.shards).flat().length} shards + indice.json`);
