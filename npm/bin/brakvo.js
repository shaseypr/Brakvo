#!/usr/bin/env node
// Brakvo en npm: descarga gratis el binario oficial de GitHub Releases y lo ejecuta.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const VERSION = '0.4.0-dev.1';
const ASSETS = {
  'win32-x64': 'brakvo-' + VERSION + '-windows-amd64.zip',
  'linux-x64': 'brakvo-' + VERSION + '-linux-amd64.zip',
  'linux-arm64': 'brakvo-' + VERSION + '-linux-arm64.zip',
  'darwin-x64': 'brakvo-' + VERSION + '-macos-intel.zip',
  'darwin-arm64': 'brakvo-' + VERSION + '-macos-apple-silicon.zip'
};
async function main() {
  const key = process.platform + '-' + process.arch;
  const asset = ASSETS[key];
  if (!asset) { console.error('Brakvo: plataforma no soportada ' + key + '. Descarga manual: https://brakvo.pages.dev'); process.exit(1); }
  const dir = path.join(os.homedir(), '.cache', 'brakvo', VERSION);
  const exe = path.join(dir, process.platform === 'win32' ? 'brakvo.exe' : 'brakvo');
  if (!fs.existsSync(exe)) {
    fs.mkdirSync(dir, { recursive: true });
    const url = 'https://github.com/shaseypr/Brakvo/releases/download/v' + VERSION + '/' + asset;
    console.error('Descargando Brakvo ' + VERSION + ' gratis desde ' + url);
    const res = await fetch(url);
    if (!res.ok) { console.error('No se pudo descargar: HTTP ' + res.status); process.exit(1); }
    const zip = path.join(dir, asset);
    fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
    const unzip = process.platform === 'win32'
      ? spawnSync('powershell', ['-NoProfile', '-Command', 'Expand-Archive -Force "' + zip + '" "' + dir + '"'], { stdio: 'inherit' })
      : spawnSync('python3', ['-m', 'zipfile', '-e', zip, dir], { stdio: 'inherit' });
    if (unzip.status !== 0) { console.error('No se pudo descomprimir ' + asset); process.exit(1); }
    if (process.platform !== 'win32' && fs.existsSync(exe)) fs.chmodSync(exe, 0o755);
  }
  const run = spawnSync(exe, process.argv.slice(2), { stdio: 'inherit' });
  process.exit(run.status === null ? 1 : run.status);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
