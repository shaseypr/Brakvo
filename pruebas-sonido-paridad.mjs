/* Pruebas de paridad del sonido de juego: motor web contra binario en Go.
   Correr: node pruebas-sonido-paridad.mjs            (verifica)
           node pruebas-sonido-paridad.mjs --actualizar (regenera el patrón)

   El patrón vive en cli/testdata/sonido-paridad.json y lo usa
   cli/sonido_juego_test.go: cada programa tiene que dar la misma salida y
   los mismos comandos de sonido en la web y en el binario. Así el port de la
   etapa D no se puede desviar sin que la compuerta se ponga roja.

   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico. */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
require('./docs/brakvo-engine.js');
const Brakvo = globalThis.BrakvoPlayground;

const RUTA = new URL('./cli/testdata/sonido-paridad.json', import.meta.url);
const actualizar = process.argv.includes('--actualizar');

/* Cada caso termina pidiendo la lista de comandos en JSON, así la salida
   prueba a la vez lo que imprimió el programa y lo que el host tocaría. */
const COLA = '\nimprimir(json.codificar(sonido.comandos_sonido()))';

const casos = [
  {
    nombre: 'efecto, nota, tono, secuencia y silencio (el caso de las pruebas de librerías)',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.efecto_sonido("moneda")\nsonido.nota(60, 200, 0.4, "triangular")\nsonido.tono(880, 100, 0.5, "seno")\nsonido.secuencia(["do4", "mi4", "sol4"], 180)\nsonido.silencio(100)\nimprimir(sonido.cuantos_sonidos() + "|" + sonido.duracion_sonido())' + COLA,
  },
  {
    nombre: 'los trece efectos de juego',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\npara e en sonido.efectos() {\n    sonido.efecto_sonido(e)\n}\nimprimir(largo(sonido.efectos()) + " efectos")' + COLA,
  },
  {
    nombre: 'efectos con volumen encogido',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.efecto_sonido("victoria", 0.5)\nsonido.efecto_sonido("ficha", 0.33)\nimprimir(sonido.duracion_sonido())' + COLA,
  },
  {
    nombre: 'notas con inicio absoluto, volumen y formas',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.nota(72, 150, 0.6, "sierra")\nsonido.nota(64, 150, 0.4, "cuadrada", 400)\nsonido.tono(440, 90, 0.25, "ruido")\nsonido.tono(1760, 40, 0.2, "triangular", 250)\nimprimir(sonido.cuantos_sonidos(), sonido.duracion_sonido())' + COLA,
  },
  {
    nombre: 'secuencia por nombres y por números MIDI',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.secuencia(["la4", "do#5", "mi5"], 200, 0.4, "triangular")\nsonido.secuencia([60, 62, 64, 65, 67], 90)\nimprimir(sonido.cuantos_sonidos(), sonido.duracion_sonido())' + COLA,
  },
  {
    nombre: 'volumen, silencios y parar',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.volumen(0.5)\nsonido.silencio(250)\nsonido.nota(69, 100)\nsonido.silencio(50)\nsonido.parar()\nimprimir(sonido.cuantos_sonidos(), sonido.duracion_sonido())' + COLA,
  },
  {
    nombre: 'música de fondo y pararla',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.musica(0.2, 96)\nsonido.nota(48, 300)\nsonido.musica()\nsonido.musica_parar()\nimprimir(sonido.cuantos_sonidos())' + COLA,
  },
  {
    nombre: 'frecuencia y midi: las cuentas puras del módulo',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nimprimir(sonido.frecuencia(69), sonido.frecuencia(60), sonido.midi("la4"), sonido.midi("do#5"), sonido.midi("C4"))' + COLA,
  },
  {
    nombre: 'las cinco puras siguen igual en el binario',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nimprimir(sonido.frecuencia_nota(69), sonido.envolvente(0.5, 1, 2), sonido.melodia_semilla(42, 6), sonido.ritmo(120, 1), sonido.efecto(5, "eco")["retraso"])' + COLA,
  },
  {
    nombre: 'un juego completo: victoria con música y monedas',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.musica(0.15, 100)\npara i en 0..4 {\n    sonido.efecto_sonido("moneda")\n}\nsonido.silencio(120)\nsonido.efecto_sonido("victoria")\nsonido.musica_parar()\nimprimir("comandos: " + sonido.cuantos_sonidos())' + COLA,
  },
  {
    nombre: 'tope de comandos y errores claros',
    codigo: '// brakvo:es\nusar "sonido"\nusar "json"\nsonido.nota(60, 100)\nimprimir(sonido.cuantos_sonidos())' + COLA,
    errores: [
      ['usar "sonido"\nsonido.nota(200, 100)', /va de 0 a 127/],
      ['usar "sonido"\nsonido.nota(60, 100, 0.5, "flauta")', /forma no válida/],
      ['usar "sonido"\nsonido.efecto_sonido("explosion")', /no existe el efecto/],
      ['usar "sonido"\nsonido.midi("do9x")', /no entiendo la nota/],
      ['usar "sonido"\nsonido.secuencia(["do4", "zz"])', /cada nota es un número MIDI/],
      ['usar "sonido"\nsonido.musica(0.5, 400)', /va de 40 a 200/],
    ],
  },
];

const patron = JSON.parse(readFileSync(RUTA, 'utf8').toString());
const nuevo = { nota: 'Patrón de paridad del sonido: lo genera el motor web (node pruebas-sonido-paridad.mjs --actualizar) y lo verifica el binario en cli/sonido_juego_test.go. No editar a mano.', casos: [] };

let fallos = 0;
for (const caso of casos) {
  const r = Brakvo.runBrakvo(caso.codigo);
  if (r.error) {
    console.error('ROJO', caso.nombre, '->', r.error);
    fallos++;
    continue;
  }
  const salida = r.output.trim();
  // La última línea es la lista de comandos: tiene que ser exactamente la
  // que el host tocaría en esta corrida.
  const lineas = salida.split('\n');
  const comandos = JSON.parse(lineas[lineas.length - 1]);
  try {
    assert.deepEqual(comandos, r.sonidos, 'la lista pedida por el programa no es la que el host toca');
  } catch (e) {
    console.error('ROJO', caso.nombre, '->', e.message);
    fallos++;
    continue;
  }
  for (const [codigo, patronError] of caso.errores || []) {
    const mal = Brakvo.runBrakvo(codigo);
    if (!mal.error || !patronError.test(mal.error)) {
      console.error('ROJO', caso.nombre, '-> error esperado', patronError, 'dio', JSON.stringify(mal.error));
      fallos++;
    }
  }
  nuevo.casos.push({ nombre: caso.nombre, codigo: caso.codigo, salida });
}

const texto = JSON.stringify(nuevo, null, 2) + '\n';
if (actualizar) {
  mkdirSync(dirname(new URL(RUTA).pathname), { recursive: true });
  writeFileSync(RUTA, texto);
  console.log('patrón actualizado:', nuevo.casos.length, 'casos');
} else {
  const guardado = JSON.stringify(patron, null, 2) + '\n';
  if (guardado !== texto) {
    console.error('ROJO el patrón guardado no es lo que da el motor web hoy. Corre: node pruebas-sonido-paridad.mjs --actualizar');
    fallos++;
  } else {
    console.log('OK paridad sonido: patrón igual al motor web,', nuevo.casos.length, 'casos');
  }
}

if (fallos) {
  console.error('ROJO paridad sonido:', fallos, 'fallo(s)');
  process.exit(1);
}
console.log('OK paridad sonido: la web y el patrón coinciden');
