// Pruebas Brakvo Lucha Suprema: estructura, assets y código Brakvo.
// La pelea completa se prueba en navegador con lucha.html?prueba=1
import { readFileSync, existsSync, statSync } from 'node:fs';
const html = readFileSync('docs/lucha.html', 'utf8');
let ok = 0, total = 0;
function check(nombre, cond) { total++; if (cond) ok++; else console.log('FALLA:', nombre); }
check('titulo exacto', html.includes('BRAKVO LUCHA SUPREMA') || html.includes('Brakvo Lucha Suprema'));
check('boton atras', html.includes('← Atrás'));
check('4 luchadores en Brakvo', (html.match(/crear_luchador\(/g) || []).length >= 4);
check('remate propio', html.includes('Sello de la Fortaleza'));
check('createSession', html.includes('createSession'));
check('controles J K L U', ['KeyJ','KeyK','KeyL','KeyU'].every(k => html.includes(k)));
check('gamepad', html.includes('getGamepads'));
check('sin marcas ajenas', !/mortal|netherrealm|warner|fatality/i.test(html));
for (const a of ['kael','amanita','guardian','robot','arena-fortaleza','arena-cueva','arena-volcan']) {
  const p = `docs/lucha/${a}.webp`;
  check('asset ' + a, existsSync(p) && statSync(p).size > 20000);
}
check('logo', existsSync('docs/lucha-logo.webp'));
check('enlaces juegos', readFileSync('docs/juegos.html','utf8').includes('lucha.html'));
check('enlaces consola', readFileSync('docs/consola.html','utf8').includes('lucha.html'));
console.log(`lucha ${ok}/${total}`);
if (ok !== total) process.exit(1);
