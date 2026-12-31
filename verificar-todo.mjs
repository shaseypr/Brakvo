// Brakvo — una sola compuerta antes de publicar (plan Instinct 30 dic 2026).
// Corre: conteos desde los datos, pruebas de librerías, ejemplos y go test.
// Verde = todo pasa. Rojo = algo falló (incluye Go ausente: no se finge verde).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";

let fallos = 0;
const paso = (nombre, ok, detalle = "") => {
  console.log(`${ok ? "OK  " : "ROJO"} ${nombre}${detalle ? " — " + detalle : ""}`);
  if (!ok) fallos++;
};

// 1) Conteos desde los datos, no escritos a mano.
try {
  const palabras = JSON.parse(readFileSync("cli/palabras.json", "utf8"));
  const alias = Object.keys(palabras).length;
  paso("alias en palabras.json", alias >= 32 && ["asincrono", "esperar", "lanzar"].every((k) => k in palabras), `${alias} alias`);

  const catalogo = JSON.parse(readFileSync("docs/librerias-catalogo.js", "utf8").replace(/^window\.BRAKVO_CATALOGO=/, "").replace(/;\s*$/, ""));
  const html = readFileSync("docs/librerias.html", "utf8");
  const titulo = html.match(/([\d,]+) módulos listos hoy/);
  const anunciado = titulo ? Number(titulo[1].replace(/,/g, "")) : NaN;
  // 25 módulos oficiales con ejemplos viven en el HTML; el resto en el catálogo.
  paso("catálogo /librerias vs anunciado", catalogo.length + 25 === anunciado, `${catalogo.length} catálogo + 25 HTML = ${catalogo.length + 25}, anunciado ${anunciado}`);
} catch (e) {
  paso("conteos desde los datos", false, String(e.message || e));
}

// 2) Pruebas de la biblioteca estándar.
{
  const r = spawnSync("node", ["pruebas-librerias.mjs"], { encoding: "utf8", timeout: 300000 });
  paso("node pruebas-librerias.mjs", r.status === 0, (r.stdout || "").trim().split("\n").pop() || "");
  if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
}

// 3) Ejemplos presentes (los de servidor no se ejecutan aquí: bloquearían).
{
  const ejemplos = readdirSync("ejemplos").filter((f) => f.endsWith(".brakvo"));
  paso("ejemplos/*.brakvo", ejemplos.length >= 15, `${ejemplos.length} ejemplos`);
  const bin = "docs/descargas/nativo/brakvo-linux-amd64";
  if (!existsSync(bin)) {
    paso("humo binario 01-hola", false, `falta ${bin}; no se salta en silencio`);
  } else {
    const r = spawnSync(bin, ["ejecutar", "ejemplos/01-hola.brakvo"], { encoding: "utf8", timeout: 30000 });
    paso("humo binario 01-hola", r.status === 0, (r.stdout || "").trim().split("\n")[0] || "");
  }
}

// 4) Pruebas Go (la compuerta de verdad antes de publicar).
{
  const r = spawnSync("go", ["test", "./..."], { cwd: "cli", encoding: "utf8", timeout: 600000 });
  if (r.error && r.error.code === "ENOENT") paso("go test ./...", false, "Go no está en PATH en esta máquina");
  else {
    paso("go test ./...", r.status === 0);
    if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
  }
}

console.log(fallos === 0 ? "VERDE: listo pa' publicar" : `ROJO: ${fallos} paso(s) en rojo, no publicar`);
process.exit(fallos === 0 ? 0 : 1);
