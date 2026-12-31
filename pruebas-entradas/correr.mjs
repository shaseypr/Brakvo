// Brakvo — pruebas de entradas Instinct (plan D, 30 dic 2026).
// Corre los casos de entradas.json en el motor existente (docs/brakvo-engine.js,
// el mismo de pruebas-librerias.mjs) y reporta módulos, llamadas y caídas.
// ROJO si: la salida no es la esperada, el caso se cae, o la caída no trae un
// mensaje claro (vacío, "undefined", jerga interna de JS, etc.).
// Correr: node pruebas-entradas/correr.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
require("../docs/brakvo-engine.js");
const Brakvo = globalThis.BrakvoPlayground;

// Un mensaje claro dice qué pasó en palabras, sin filtrar el interior de JS.
const SIN_CLARIDAD = [
  /undefined/i, /\bnull\b/i, /\[object/i, /TypeError|ReferenceError|SyntaxError|RangeError/,
  /Cannot read|is not a function|is not defined/i, /^\s*Error\s*$/i, /^\s*NaN\s*$/,
  /\bat\s+[\w$.]+\s*\(/, // línea de stack trace
];
export function mensajeClaro(mensaje) {
  if (typeof mensaje !== "string") return false;
  const m = mensaje.trim();
  if (m.length < 12) return false;
  if ((m.match(/[a-záéíóúñ]{2,}/gi) || []).length < 2) return false; // al menos dos palabras
  return !SIN_CLARIDAD.some((patron) => patron.test(m));
}

// Chequeo interno del clasificador: si esto se rompe, el ROJO de arriba no vale.
const chequeos = [
  ["Línea 1: raiz de un número negativo", true],
  ["Línea 1: La librería 'fechas' no tiene 'diferencia'", true],
  ["", false],
  ["undefined", false],
  ["[object Object]", false],
  ["TypeError: Cannot read properties of undefined (reading 'x')", false],
];
let fallos = 0;
for (const [mensaje, esperado] of chequeos) {
  if (mensajeClaro(mensaje) !== esperado) {
    console.log(`ROJO chequeo mensajeClaro(${JSON.stringify(mensaje)}) debió ser ${esperado}`);
    fallos++;
  }
}

let casos;
try {
  casos = JSON.parse(readFileSync(new URL("./entradas.json", import.meta.url), "utf8")).casos;
  if (!Array.isArray(casos) || casos.length === 0) throw new Error("entradas.json sin casos");
  const ids = new Set();
  for (const c of casos) {
    for (const campo of ["id", "modulo", "llamada", "codigo"])
      if (typeof c[campo] !== "string" || !c[campo]) throw new Error(`caso sin ${campo}: ${JSON.stringify(c)}`);
    if (typeof c.esperado !== "string" && typeof c.espera_error_contiene !== "string")
      throw new Error(`caso ${c.id} sin esperado ni espera_error_contiene`);
    if (ids.has(c.id)) throw new Error(`id duplicado: ${c.id}`);
    ids.add(c.id);
  }
} catch (e) {
  console.log(`ROJO entradas.json — ${e.message || e}`);
  process.exit(1);
}

const modulos = new Set();
let llamadas = 0, caidas = 0, caidasClaras = 0, caidasSinMensaje = 0, pasaron = 0;

for (const caso of casos) {
  modulos.add(caso.modulo);
  llamadas++;
  let salida = "", error = null;
  try {
    const r = Brakvo.runBrakvo(caso.codigo);
    salida = (r.output || "").replace(/\n$/, "");
    error = r.error || null;
  } catch (e) {
    error = e && e.message ? String(e.message) : String(e);
  }

  if (error !== null) {
    caidas++;
    const claro = mensajeClaro(error);
    if (claro) caidasClaras++; else caidasSinMensaje++;
    if (typeof caso.espera_error_contiene === "string" && claro && error.includes(caso.espera_error_contiene)) {
      pasaron++;
      console.log(`OK   ${caso.id} — ${caso.llamada} se cayó con mensaje claro: ${error}`);
    } else if (!claro) {
      fallos++;
      console.log(`ROJO ${caso.id} — ${caso.llamada} se cayó SIN mensaje claro: ${JSON.stringify(error)}`);
    } else {
      fallos++;
      console.log(`ROJO ${caso.id} — ${caso.llamada} se cayó (mensaje claro): ${error}`);
    }
    continue;
  }

  if (typeof caso.espera_error_contiene === "string") {
    fallos++;
    console.log(`ROJO ${caso.id} — ${caso.llamada} debió caerse y dio ${JSON.stringify(salida)}`);
  } else if (salida === caso.esperado) {
    pasaron++;
    console.log(`OK   ${caso.id} — ${caso.llamada} = ${salida}`);
  } else {
    fallos++;
    console.log(`ROJO ${caso.id} — ${caso.llamada} dio ${JSON.stringify(salida)}, esperado ${JSON.stringify(caso.esperado)}`);
  }
}

console.log(
  `entradas: ${pasaron}/${casos.length} casos OK | módulos ${modulos.size} (${[...modulos].join(", ")}) | ` +
  `llamadas ${llamadas} | caídas ${caidas} (con mensaje claro ${caidasClaras}, sin mensaje claro ${caidasSinMensaje})`
);
console.log(fallos === 0 ? "VERDE entradas" : `ROJO entradas: ${fallos} fallo(s)`);
process.exit(fallos === 0 ? 0 : 1);
