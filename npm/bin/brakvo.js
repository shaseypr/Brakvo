#!/usr/bin/env node
// Brakvo en npm: descarga gratis el binario oficial de GitHub Releases y lo ejecuta.
// No publica nada ni pide cuenta: solo baja el binario público y lo corre.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const REPO = 'shaseypr/Brakvo';
// Si GitHub no responde o no hay release nuevo, se usa esta versión conocida.
const RESPALDO = 'v0.4.0-dev.6';
// Nombre exacto del binario dentro del release, por plataforma y arquitectura.
const BINARIOS = {
  'win32-x64': 'brakvo-windows-amd64.exe',
  'win32-arm64': 'brakvo-windows-arm64.exe',
  'linux-x64': 'brakvo-linux-amd64',
  'linux-arm64': 'brakvo-linux-arm64',
  'darwin-x64': 'brakvo-macos-intel',
  'darwin-arm64': 'brakvo-macos-arm64'
};
// Releases viejos publicaban un ZIP por sistema en vez del binario suelto.
const ZIPS = {
  'win32-x64': 'Brakvo-Windows.zip',
  'linux-x64': 'Brakvo-Linux.zip',
  'linux-arm64': 'Brakvo-Linux.zip',
  'darwin-x64': 'Brakvo-Mac.zip',
  'darwin-arm64': 'Brakvo-Mac.zip'
};

const clave = process.platform + '-' + process.arch;
const asset = BINARIOS[clave];
if (!asset) {
  console.error('Brakvo: plataforma no soportada ' + clave + '. Descarga manual: https://brakvo.pages.dev');
  process.exit(1);
}

const cache = path.join(os.homedir(), '.cache', 'brakvo');
const exe = process.platform === 'win32' ? 'brakvo.exe' : 'brakvo';
// El paquete puede traer los binarios incluidos (CI los copia a binarios/):
// si está el de esta plataforma se usa directo, sin tocar la red.
const incluido = path.join(__dirname, '..', 'binarios', asset);

function leerCache() {
  try { return JSON.parse(fs.readFileSync(path.join(cache, 'releases.json'), 'utf8')); } catch (e) { return null; }
}
function guardarCache(datos) {
  try {
    fs.mkdirSync(cache, { recursive: true });
    fs.writeFileSync(path.join(cache, 'releases.json'), JSON.stringify(datos));
  } catch (e) { /* sin caché se sigue igual */ }
}

// Devuelve el release más nuevo que traiga el binario de esta plataforma.
async function elegirRelease() {
  const forzada = process.env.BRAKVO_VERSION;
  if (forzada) return { tag: forzada, asset: asset };
  const guardado = leerCache();
  if (guardado && guardado.cuando && Date.now() - guardado.cuando < 6 * 3600 * 1000) return guardado.elegido;
  try {
    const res = await fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=30', {
      headers: { 'User-Agent': 'brakvo-npm', Accept: 'application/vnd.github+json' }
    });
    if (res.ok) {
      const lista = await res.json();
      // GitHub no garantiza el orden: el más nuevo es el de created_at mayor.
      lista.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      for (const rel of lista) {
        if (rel.draft) continue;
        const nombres = (rel.assets || []).map((a) => a.name);
        if (nombres.indexOf(asset) >= 0) {
          const elegido = { tag: rel.tag_name, asset: asset };
          guardarCache({ cuando: Date.now(), elegido: elegido });
          return elegido;
        }
        const zip = ZIPS[clave];
        if (zip && nombres.indexOf(zip) >= 0) {
          const elegido = { tag: rel.tag_name, asset: zip, zip: true };
          guardarCache({ cuando: Date.now(), elegido: elegido });
          return elegido;
        }
      }
    }
  } catch (e) { /* red caída: se usa el respaldo */ }
  return { tag: RESPALDO, asset: asset };
}

function descomprimir(zip, dir) {
  const r = process.platform === 'win32'
    ? spawnSync('powershell', ['-NoProfile', '-Command', 'Expand-Archive -Force "' + zip + '" "' + dir + '"'], { stdio: 'inherit' })
    : spawnSync('python3', ['-m', 'zipfile', '-e', zip, dir], { stdio: 'inherit' });
  return r.status === 0;
}

async function main() {
  if (fs.existsSync(incluido)) {
    if (process.platform !== 'win32') {
      try { fs.chmodSync(incluido, 0o755); } catch (e) { /* ya es ejecutable */ }
    }
    const run = spawnSync(incluido, process.argv.slice(2), { stdio: 'inherit' });
    process.exit(run.status === null ? 1 : run.status);
  }
  const rel = await elegirRelease();
  const dir = path.join(cache, rel.tag);
  const destino = path.join(dir, exe);
  if (!fs.existsSync(destino)) {
    fs.mkdirSync(dir, { recursive: true });
    const url = 'https://github.com/' + REPO + '/releases/download/' + rel.tag + '/' + rel.asset;
    console.error('Descargando Brakvo ' + rel.tag + ' gratis desde ' + url);
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
      console.error('No se pudo descargar: HTTP ' + res.status + '. Descarga manual: https://brakvo.pages.dev');
      process.exit(1);
    }
    const bytes = Buffer.from(await res.arrayBuffer());
    if (rel.zip) {
      const zip = path.join(dir, rel.asset);
      fs.writeFileSync(zip, bytes);
      if (!descomprimir(zip, dir)) { console.error('No se pudo descomprimir ' + rel.asset); process.exit(1); }
    } else {
      fs.writeFileSync(destino, bytes);
      if (process.platform !== 'win32') fs.chmodSync(destino, 0o755);
    }
    if (!fs.existsSync(destino)) { console.error('El release no trae ' + exe + ' para ' + clave); process.exit(1); }
  }
  const run = spawnSync(destino, process.argv.slice(2), { stdio: 'inherit' });
  process.exit(run.status === null ? 1 : run.status);
}
main().catch((e) => { console.error('Brakvo: ' + e.message); process.exit(1); });
