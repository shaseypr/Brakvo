// Brakvo — rendimiento fijo (plan A, 30 dic 2026).
// 3 programas fijos en esta carpeta, mediana de 5 corridas en el motor
// existente (docs/brakvo-engine.js). Guarda resultados.json con fecha y
// commit si hay repo git; AMARILLO (no bloquea) si una mediana sube >10%
// contra la anterior guardada. ROJO solo si un programa se cae o su salida
// no es la esperada; en ese caso no se pisa el resultados.json anterior.
// Detalle anti-caché: repetir la fuente idéntica da ~0.02 ms (caché del
// motor), así que cada corrida lleva un comentario distinto al frente; el
// programa medido es el mismo. Una corrida de calentamiento no se cuenta.
// Correr: node pruebas-rendimiento/medir.mjs [--sin-guardar]
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, hostname, totalmem } from "node:os";
import { createHash } from "node:crypto";

const require = createRequire(import.meta.url);
require("../docs/brakvo-engine.js");
const Brakvo = globalThis.BrakvoPlayground;

const PROGRAMAS = [
  { id: "bucle-1m", archivo: "01-bucle-1m.brakvo", esperado: "166666833333" },
  { id: "suma-serie", archivo: "02-suma-serie.brakvo", esperado: "12.0901461299" },
  { id: "tabla-1000-filas", archivo: "03-tabla-1000-filas.brakvo", esperado: "1000\n333833500\nfila1000" },
];
const CORRIDAS = 5;
const UMBRAL_AMARILLO_PCT = 10;
const guardar = !process.argv.includes("--sin-guardar");
const rutaResultados = new URL("./resultados.json", import.meta.url);

/* Rendimiento entre máquinas (30 dic 2026): el amarillo solo significa
   algo comparando la MISMA máquina. Cada corrida guarda su huella
   (host+CPU+plataforma+Node mayor, hasheada, sin datos personales);
   si la anterior es de otra máquina, estado BASE y el número queda
   como dato, sin amarillo falso ni juicio en la compuerta. */
const huellaMaquina = createHash("sha256")
  .update([hostname(), cpus()[0]?.model || "", process.platform, process.arch,
    process.version.split(".")[0], String(Math.round(totalmem() / 2 ** 30))].join("|"))
  .digest("hex").slice(0, 12);

let anterior = null;
if (existsSync(rutaResultados)) {
  try {
    anterior = JSON.parse(readFileSync(rutaResultados, "utf8"));
  } catch (e) {
    console.log(`AMARILLO resultados.json anterior ilegible (${e.message || e}); se mide sin comparar`);
  }
}

const git = spawnSync("git", ["rev-parse", "HEAD"], {
  cwd: new URL("..", import.meta.url), encoding: "utf8", timeout: 10000,
});
const commit = git.status === 0 && git.stdout.trim() ? git.stdout.trim() : null;

let fallos = 0, amarillos = 0;
const programas = {};

for (const prog of PROGRAMAS) {
  const codigo = readFileSync(new URL("./" + prog.archivo, import.meta.url), "utf8");
  const correr = (n) => Brakvo.runBrakvo(`// corrida ${n} (anti-caché, mismo programa)\n` + codigo);

  correr(0); // calentamiento, no cuenta
  const tiempos = [];
  let error = null;
  for (let i = 1; i <= CORRIDAS; i++) {
    const t0 = performance.now();
    const r = correr(i);
    tiempos.push(performance.now() - t0);
    const salida = (r.output || "").replace(/\n$/, "");
    if (r.error || salida !== prog.esperado) {
      error = r.error || `salida ${JSON.stringify(salida)}, esperado ${JSON.stringify(prog.esperado)}`;
      break;
    }
  }
  if (error) {
    fallos++;
    console.log(`ROJO ${prog.id} (${prog.archivo}) — ${error}`);
    continue;
  }

  const ordenados = [...tiempos].sort((a, b) => a - b);
  const mediana = ordenados[Math.floor(CORRIDAS / 2)];
  const mismaMaquina = anterior?.maquina === huellaMaquina;
  const previa = mismaMaquina ? anterior?.programas?.[prog.id]?.mediana_ms : undefined;
  let estado = "BASE", cambioPct = null;
  if (typeof previa === "number" && previa > 0) {
    cambioPct = ((mediana - previa) / previa) * 100;
    if (cambioPct > UMBRAL_AMARILLO_PCT) { estado = "AMARILLO"; amarillos++; }
    else estado = "OK";
  }
  programas[prog.id] = {
    archivo: prog.archivo,
    esperado: prog.esperado,
    mediana_ms: Number(mediana.toFixed(3)),
    corridas_ms: tiempos.map((t) => Number(t.toFixed(3))),
    anterior_ms: typeof previa === "number" ? previa : null,
    cambio_pct: cambioPct === null ? null : Number(cambioPct.toFixed(1)),
    estado,
  };
  console.log(
    `${estado.padEnd(8)} ${prog.id} mediana ${mediana.toFixed(2)} ms` +
    (cambioPct === null
      ? (anterior && anterior.maquina !== huellaMaquina
          ? " (otra máquina: dato sin comparar, sin amarillo)"
          : " (sin anterior guardado)")
      : ` vs anterior ${previa.toFixed(2)} ms (${cambioPct >= 0 ? "+" : ""}${cambioPct.toFixed(1)}%${estado === "AMARILLO" ? ", >10% más lento" : ""})`)
  );
}

if (fallos > 0) {
  console.log(`ROJO rendimiento: ${fallos} programa(s) mal; no se guardó resultados.json`);
  process.exit(1);
}

if (guardar) {
  writeFileSync(rutaResultados, JSON.stringify({
    fecha: new Date().toISOString(),
    commit,
    node: process.version,
    plataforma: `${process.platform}-${process.arch}`,
    maquina: huellaMaquina,
    nota: "Mediana de 5 en docs/brakvo-engine.js; amarillo solo misma máquina (huella); comentario distinto por corrida contra la caché de fuente idéntica; 1 calentamiento no contado.",
    programas,
  }, null, 2) + "\n");
}
console.log(
  `rendimiento: ${PROGRAMAS.length} programas, mediana de ${CORRIDAS}, commit ${commit || "no disponible (sin repo git)"}, ` +
  `${amarillos} amarillo(s)${guardar ? ", guardado en pruebas-rendimiento/resultados.json" : ", sin guardar (--sin-guardar)"}`
);
process.exit(0);
