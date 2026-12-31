// Candidatos a mensaje claro (Instinct): recorre librerias/*.brakvo, llama
// cada función pública con números y con texto, y lista las caídas con
// mensaje interno del motor. Son candidatos, no fallos: el esperado se
// decide a mano. Correr desde la raíz: node pruebas-entradas/generar-candidatos.mjs
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
require('../docs/brakvo-engine.js');
const B = globalThis.BrakvoPlayground;
const interna = (e) => /El operador|No se puede comparar|largo\/len no aplica|no se puede aplicar|No se puede indexar|No se puede recorrer|índice debe ser/.test(e);
function walk(dir, out = []) { for (const f of readdirSync(dir)) { const p = path.join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (f.endsWith('.brakvo')) out.push(p); } return out; }
const filas = [];
for (const archivo of walk('librerias')) {
  const src = readFileSync(archivo, 'utf8');
  const m = src.split('\n').slice(0, 3).join('\n').match(/modulo:\s*([a-z0-9-]+)\s*\|/);
  if (!m) continue;
  const mod = m[1], id = mod.replace(/-/g, '_');
  for (const s of src.matchAll(/^funcion\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/gm)) {
    const fn = s[1];
    if (fn.startsWith('_')) continue;
    const aridad = s[2].trim() ? s[2].split(',').length : 0;
    if (aridad === 0 || aridad > 3) continue;
    for (const lit of ['2', '"hola"']) {
      const llamada = id + '.' + fn + '(' + Array(aridad).fill(lit).join(', ') + ')';
      const r = B.runBrakvo('usar "' + mod + '"\nimprimir(' + llamada + ')');
      if (r.error && interna(r.error)) filas.push({ modulo: mod, funcion: fn, llamada, error: r.error.replace(/\n/g, ' ').slice(0, 120) });
    }
  }
}
console.log(JSON.stringify(filas, null, 1));
console.log('candidatos:', filas.length);
