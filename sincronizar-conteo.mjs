// Sincroniza el conteo público desde los datos (fila 16, Instinct).
// Fuente: docs/librerias-catalogo.js (módulos .brakvo) + 25 core del HTML,
// cruzado con docs/registro/indice.json (listos/total/en_camino).
// Uso: node sincronizar-conteo.mjs [--verificar]
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const verificar = process.argv.includes("--verificar");
const catalogo = JSON.parse(readFileSync("docs/librerias-catalogo.js", "utf8").replace(/^window\.BRAKVO_CATALOGO=/, "").replace(/;\s*$/, ""));
const indice = JSON.parse(readFileSync("docs/registro/indice.json", "utf8"));
const listos = catalogo.length + 25;
if (listos !== indice.listos) { console.error(`ROJO conteo: catálogo+25=${listos}, índice listos=${indice.listos}`); process.exit(1); }
const fmt = (n) => n.toLocaleString("en-US");
const L = fmt(listos), T = fmt(indice.total);
const archivos = [...new Set([...readdirSync("docs").filter(f=>f.endsWith(".html")).map(f=>"docs/"+f),"README.md","llms.txt","docs/llms.txt","docs/llms-full.txt","docs/brakvo.json","docs/copiar-ia.html","docs/editor.html","docs/index.html","docs/prensa.html","docs/que-es-brakvo.html","docs/registro.html","docs/ia.md","docs/spanish-programming-language.html","docs/librerias.html","librerias/README.md","docs/ejemplos/paquetes.json"])];
let cambiados = [], malos = [];
for (const p of archivos) {
  let t = readFileSync(p, "utf8"), o = t;
  t = t.replace(/[\d,]+ módulos (listos|implementados)/g, `${L} módulos $1`)
       .replace(/[\d,]+ modules ready/g, `${L} modules ready`)
       .replace(/los 1,506 módulos/g, `los ${L} módulos`)
       .replace(/the 1,506 modules/g, `the ${L} modules`)
       .replace(/\(1,506 módulos;/g, `(${L} módulos;`)
       .replace(/catálogo 1,514/g, `catálogo ${T}`)
       .replace(/catalogo 1,514/g, `catalogo ${T}`)
       .replace(/1,514 entradas/g, `${T} entradas`)
       .replace(/"listas": 1506/g, `"listas": ${listos}`);
  if (p === "librerias/README.md") {
    t = t.replace("25 del editor (tanda-01) + 1,481 escritos", "25 del editor (tanda-01) + 1,483 escritos")
         .replace("tanda-18 1476–1506).", "tanda-18 1476–1506, tanda-19 1507–1508 racional/graficas-svg).")
         .replace("es **1,506 y está alcanzada exacta**; el registro (`registro/catalogo.json`)\ntiene 1,514 entradas: **8 extras están pendientes** (prioridad 1507–1514),",
                  `es **1,506 y está alcanzada** (hoy ${L} listos); el registro\ntiene ${T} entradas: **8 extras están pendientes** (fuera del claim),`)
         .replace("Hoy son exactamente 1506 (catálogo 1,514 = 1,506 + 8 extras pendientes).",
                  `Hoy son exactamente ${listos} (catálogo ${T} = ${L} listos + 8 extras pendientes).`)
         .replace("# catálogo 1506 + motor", `# catálogo ${listos} + motor`);
  }
  // Chequeo: ningún claim actual distinto del calculado (meta 1,506 sí vale).
  for (const m of t.matchAll(/([\d,]+) módulos (?:listos|implementados)/g))
    if (Number(m[1].replace(/,/g, "")) !== listos) malos.push(`${p}: ${m[0]}`);
  for (const m of t.matchAll(/([\d,]+) modules ready/g))
    if (Number(m[1].replace(/,/g, "")) !== listos) malos.push(`${p}: ${m[0]}`);
  if (t !== o) { cambiados.push(p); if (!verificar) writeFileSync(p, t); }
}
if (malos.length) { console.error("ROJO conteo público desincronizado:\n" + malos.join("\n")); process.exit(1); }
if (verificar && cambiados.length) { console.error(`ROJO conteo: ${cambiados.length} archivo(s) por sincronizar: ${cambiados.join(", ")} — corre node sincronizar-conteo.mjs`); process.exit(1); }
console.log(`conteo sincronizado: ${L} listos · catálogo ${T} · ${indice.en_camino} en camino · meta ${fmt(indice.meta)} alcanzada${cambiados.length ? " · actualizados: " + cambiados.join(", ") : ""}`);
