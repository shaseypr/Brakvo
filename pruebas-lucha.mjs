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
check('controles J K L U O I', ['KeyJ','KeyK','KeyL','KeyU','KeyO','KeyI'].every(k => html.includes(k)));
check('poses por luchador', ['kael-poses','amanita-poses','guardian-poses','robot-poses'].every(a => html.includes(a)));
check('magia unica', ['Onda del Sol','Esporas Reales','Bola de Magma','Láser Visor','Teletransporte Sello','Enredadera Hongo','Suelo de Lava','Misil Teledirigido'].every(a => html.includes(a)));
check('remates por luchador', ['Sello de la Fortaleza','Jardín de Amanita','Corazón del Volcán','Sobrecarga Total'].every(a => html.includes(a)));
check('sangre ajustable', html.includes('btn-sangre') && html.includes('sea sangre = 1'));
check('brazo sale y vuelve', html.includes('arrancarBrazo') && html.includes('brazosVolando') && html.includes('Pegado otra vez'));
check('gritos sintetizados', html.includes('function grito'));
check('entorno vivo', html.includes('dibujarEntorno') && html.includes('ambiente'));
check('apk 1.4', html.includes('Brakvo-Lucha-1.4.apk'));
check('controles solo en pelea', html.includes('controlesPermitidosPorEstado') && html.includes("pantalla === 'pelea'") && html.includes('controlesEl.hidden = !mostrar'));
check('seleccion sin intercepcion', html.includes('controlesOcultosSeleccion') && html.includes('seleccionSinIntercepcion') && html.includes('pelearSinIntercepcion'));
check('controles ocultos pausa creditos', html.includes('controlesOcultosPausa') && html.includes('controlesOcultosCreditos'));
check('anunciador arcade', html.includes('VOCES_ANUNCIADOR') && html.includes("anunciarVoz('pelea')") && html.includes("anunciarVoz('remate')") && html.includes('sea voz_anunciador = 1'));
check('joystick tactil', html.includes('id="joystick"') && html.includes('aplicarJoystick') && html.includes('sea joystick = 1'));
for (const v of ['preparate','round-uno','round-dos','ultimo-round','pelea','fuera-de-combate','remate','combo-brutal','excelente','kael-gana','amanita-gana','guardian-gana','robot-gana','tres','dos','uno']) {
  const pv = `docs/lucha-voces/${v}.mp3`;
  check('voz ' + v, existsSync(pv) && statSync(pv).size > 3000);
}
for (const a of ['kael-poses','amanita-poses','guardian-poses','robot-poses','brazo-kael','brazo-amanita','brazo-guardian','brazo-robot']) {
  const p2 = `docs/lucha/${a}.webp`;
  check('asset ' + a, existsSync(p2) && statSync(p2).size > 1000);
}
check('gamepad', html.includes('getGamepads'));
check('sin marcas ajenas', !/mortal|netherrealm|warner|fatality/i.test(html));
for (const a of ['kael','amanita','guardian','robot','arena-fortaleza','arena-cueva','arena-volcan']) {
  const p = `docs/lucha/${a}.webp`;
  check('asset ' + a, existsSync(p) && statSync(p).size > 20000);
}
check('logo', existsSync('docs/lucha-logo.webp'));
check('enlaces juegos', readFileSync('docs/juegos.html','utf8').includes('lucha.html'));
check('enlaces consola', readFileSync('docs/consola.html','utf8').includes('lucha.html'));
check('carga por demanda', html.includes('cargarAssetsPelea') && html.includes('mini-kael') && html.includes('Cargando pelea'));
check('calidad auto', html.includes('btn-calidad') && html.includes('aplicarCalidad') && html.includes('factorParticulas'));
check('engine diferido', html.includes('cargarEngine') && !html.includes('<script src="brakvo-engine.js">'));
console.log(`lucha ${ok}/${total}`);
if (ok !== total) process.exit(1);
