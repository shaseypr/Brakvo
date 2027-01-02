// Brakvo — una sola compuerta antes de publicar (plan Instinct 30 dic 2026).
// Corre: conteos desde los datos, pruebas de librerías, ejemplos, entradas
// Instinct (D), rendimiento fijo (A; amarillo >10% avisa, no bloquea) y go test.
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
  // 26 módulos oficiales con ejemplos viven en el HTML; el resto en el catálogo.
  paso("catálogo /librerias vs anunciado", catalogo.length + 26 === anunciado, `${catalogo.length} catálogo + 26 HTML = ${catalogo.length + 26}, anunciado ${anunciado}`);
  const sync = spawnSync("node", ["sincronizar-conteo.mjs", "--verificar"], { encoding: "utf8", timeout: 60000 });
  paso("conteo público sincronizado (sincronizar-conteo.mjs)", sync.status === 0, (sync.stdout || sync.stderr || "").trim().split("\n").pop() || "");
} catch (e) {
  paso("conteos desde los datos", false, String(e.message || e));
}

// 2) Pruebas de la biblioteca estándar.
{
  const r = spawnSync("node", ["pruebas-librerias.mjs"], { encoding: "utf8", timeout: 300000 });
  paso("node pruebas-librerias.mjs", r.status === 0, (r.stdout || "").trim().split("\n").pop() || "");
  if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
}

// 2a) Página viva: documento, red, portapapeles y arrancar (etapa 79).
{
  const r = spawnSync("node", ["pruebas-pagina.mjs"], { encoding: "utf8", timeout: 120000 });
  paso("node pruebas-pagina.mjs", r.status === 0, (r.stdout || "").trim().split("\n").pop() || "");
  if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
}

// 2b) Paridad del sonido de juego: motor web contra binario en Go (etapa D).
// El patrón lo escribe la web (pruebas-sonido-paridad.mjs --actualizar) y el
// binario lo verifica en cli/sonido_juego_test.go. Si se desvían, rojo.
{
  const r = spawnSync("node", ["pruebas-sonido-paridad.mjs"], { encoding: "utf8", timeout: 120000 });
  paso("node pruebas-sonido-paridad.mjs", r.status === 0, (r.stdout || "").trim().split("\n").pop() || "");
  if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
}

// 3) Ejemplos presentes (los de servidor no se ejecutan aquí: bloquearían).
{
  const ejemplos = readdirSync("ejemplos").filter((f) => f.endsWith(".brakvo"));
  paso("ejemplos/*.brakvo", ejemplos.length >= 15, `${ejemplos.length} ejemplos`);
  // Humo binario en 3 estados (Instinct): local / BRAKVO_BIN / NO VERIFICADO.
  const binLocal = "docs/descargas/nativo/brakvo-linux-amd64";
  const bin = existsSync(binLocal) ? binLocal : (process.env.BRAKVO_BIN || "");
  if (!bin) {
    const version = (readFileSync("cli/main.go", "utf8").match(/Brakvo ([0-9][^ ]*)/) || [])[1] || "0.4.0-dev.4";
    console.log(`NO VERIFICADO humo binario 01-hola — sin binario local ni BRAKVO_BIN; bájalo: curl -L -o brakvo-linux-amd64 https://github.com/shaseypr/Brakvo/releases/download/v${version}/brakvo-linux-amd64 && chmod +x brakvo-linux-amd64 && BRAKVO_BIN=./brakvo-linux-amd64 node verificar-todo.mjs`);
  } else {
    const r = spawnSync(bin, ["ejecutar", "ejemplos/01-hola.brakvo"], { encoding: "utf8", timeout: 30000 });
    const via = bin === binLocal ? binLocal : `BRAKVO_BIN=${bin}`;
    paso("humo binario 01-hola", r.status === 0 && /Hola/.test(r.stdout || ""), `${via}: ${(r.stdout || r.stderr || "").trim().split("\n")[0] || ""}`);
  }
}

// 4) Entradas Instinct (D): casos de pruebas-entradas/entradas.json en el motor.
// Rojo si una salida no es la esperada o una caída no trae mensaje claro.
{
  const r = spawnSync("node", ["pruebas-entradas/correr.mjs"], { encoding: "utf8", timeout: 120000 });
  const lineas = (r.stdout || "").trim().split("\n");
  paso("entradas Instinct (pruebas-entradas/correr.mjs)", r.status === 0, lineas[lineas.length - 2] || "");
  if (r.status !== 0) console.log((r.stdout || "") + (r.stderr || ""));
}

// 5) Rendimiento fijo (A): 3 programas, mediana de 5, guarda resultados.json.
// Amarillo >10% vs anterior se imprime pero no bloquea; rojo solo si un
// programa se cae o da salida distinta a la esperada.
{
  const r = spawnSync("node", ["pruebas-rendimiento/medir.mjs"], { encoding: "utf8", timeout: 180000 });
  console.log((r.stdout || "").trim());
  if (r.stderr) console.log(r.stderr);
  paso("rendimiento fijo (pruebas-rendimiento/medir.mjs)", r.status === 0,
    /AMARILLO/.test(r.stdout || "") ? "con amarillo(s) >10% vs anterior (aviso, no bloquea)" : "sin amarillo");
}

// 6) Pruebas Go (la compuerta de verdad antes de publicar).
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
