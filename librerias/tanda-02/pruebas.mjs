/* Pruebas tanda-02: 25 librerías escritas en Brakvo puro
   (librerias/tanda-02/*.brakvo), embebidas en web/CLI/compilado.
   Verifica catálogo (375 módulos), que cada módulo importa en ES y EN
   y que una sonda real da el mismo resultado en ambos idiomas.
   Las pruebas de cada librería viven en su .brakvo: brakvo probar. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;

assert.equal(Brakvo.modules.length, 1175, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-03');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
  'graficas-matematicas': ['imprimir(graficas_matematicas.altura_terreno(0, 0, 0))',
    'print(math_graphics.terrain_height(0, 0, 0))'],
  'motor-juegos': ['imprimir(motor_juegos.plantilla_nivel(42)["monedas"])',
    'print(game_engine.level_template(42)["monedas"])'],
  'ultra': ['imprimir(ultra.niebla(2, 0.5))', 'print(ultra.fog(2, 0.5))'],
  'fisica': ['imprimir(fisica.impulso(2, 3))', 'print(physics.momentum(2, 3))'],
  'sonido': ['imprimir(sonido.frecuencia_nota(69))', 'print(sound.note_frequency(69))'],
  'formularios': ['imprimir(formularios.resumen_errores([]))', 'print(forms.error_summary([]))'],
  'base-datos': ['sea t = base_datos.insertar(base_datos.tabla_nueva("c"), {"id": 1})\nimprimir(base_datos.contar(t))',
    'let t = database.insert(database.new_table("c"), {"id": 1})\nprint(database.count_rows(t))'],
  'mapas-lugares': ['imprimir(mapas_lugares.punto_medio(18, -66, 19, -65)["lat"])',
    'print(places.midpoint(18, -66, 19, -65)["lat"])'],
  'nube-funciones': ['imprimir(nube_funciones.reintento_espera(3))',
    'print(cloud_functions.retry_wait(3))'],
  'malla-continua': ['imprimir(largo(malla_continua.huesos()))', 'print(largo(continuous_mesh.bones()))'],
  'animacion-huesos': ['imprimir(animacion_huesos.pose_apuntar(0)["hombro"])',
    'print(bone_animation.aim_pose(0)["hombro"])'],
  'ik': ['imprimir(ik.resolver_dos_huesos(1, 0, 1, 1)["mano"]["x"])',
    'print(inverse_kinematics.solve_two_bones(1, 0, 1, 1)["mano"]["x"])'],
  'cara-viva': ['imprimir(cara_viva.parpadeo(1, 7)["apertura"])', 'print(living_face.blink(1, 7)["apertura"])'],
  'fisica-secundaria': ['imprimir(fisica_secundaria.rebote_ropa(2, 0.5)["velocidad"])',
    'print(secondary_physics.cloth_bounce(2, 0.5)["velocidad"])'],
  'exportar': ['imprimir(exportar.nombre_archivo("Mi Juego", "apk"))',
    'print(export.file_name("Mi Juego", "apk"))'],
  'conjuntos': ['imprimir(conjuntos.union([1, 2], [2, 3]))', 'print(sets.union([1, 2], [2, 3]))'],
  'colas': ['sea c = colas.encolar(colas.cola_nueva(), 7)\nimprimir(colas.frente(c))',
    'let c = queues.enqueue(queues.new_queue(), 7)\nprint(queues.front(c))'],
  'pilas': ['sea p = pilas.apilar(pilas.pila_nueva(), 9)\nimprimir(pilas.cima(p))',
    'let p = stacks.push(stacks.new_stack(), 9)\nprint(stacks.top(p))'],
  'grafos': ['sea g = grafos.grafo_nuevo()\ngrafos.agregar_arista(g, "a", "b")\nimprimir(grafos.grado(g, "a"))',
    'let g = graphs.new_graph()\ngraphs.add_edge(g, "a", "b")\nprint(graphs.degree(g, "a"))'],
  'busqueda': ['imprimir(busqueda.binaria([1, 3, 5], 3))', 'print(searching.binary_search([1, 3, 5], 3))'],
  'geometria': ['imprimir(geometria.hipotenusa(3, 4))', 'print(geometry.hypotenuse(3, 4))'],
  'matrices': ['imprimir(matrices.identidad(2)[1][1])', 'print(matrix.identity(2)[1][1])'],
  'fracciones': ['imprimir(fracciones.simplificar(6, 8)["numerador"])',
    'print(fractions.simplify(6, 8)["numerador"])'],
  'unidades': ['imprimir(unidades.celsius_a_fahrenheit(100))', 'print(units.celsius_to_fahrenheit(100))'],
  'duracion': ['imprimir(duracion.formato_reloj(3723))', 'print(duration.clock_format(3723))'],
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 25, '25 fuentes .brakvo en tanda-02');

let funciones = 0;
for (const archivo of archivos) {
  const fuente = readFileSync(join(aqui, archivo), 'utf8');
  const m = fuente.match(/\/\/ modulo:\s*(\S+)\s*\|\s*(\S+)\s*\|\s*funciones:\s*(.+)/);
  assert.ok(m, archivo + ': encabezado modulo');
  const [, es, en, lista] = m;
  const pares = lista.split(',').map(x => x.trim().split('=').map(y => y.trim()));
  funciones += pares.length;
  const def = Brakvo.modules.find(x => x.es === es);
  assert.ok(def, es + ' en catálogo web');
  assert.equal(def.en, en, es + ' nombre EN');
  assert.deepEqual(def.funciones, pares.map(p => p[0]), es + ' funciones ES en catálogo');
  assert.deepEqual(def.functions, pares.map(p => p[1]), es + ' funciones EN en catálogo');
  assert.ok(SONDAS[es], es + ' tiene sonda');
  const rEs = Brakvo.runBrakvo('// brakvo:es\nusar "' + es + '"\n' + SONDAS[es][0]);
  assert.equal(rEs.error, null, es + ' ES: ' + rEs.error);
  const rEn = Brakvo.runBrakvo('use "' + en + '"\n' + SONDAS[es][1]);
  assert.equal(rEn.error, null, es + ' EN: ' + rEn.error);
  assert.equal(rEn.output, rEs.output, es + ' paridad ES/EN: ' + rEs.output + ' vs ' + rEn.output);
  assert.ok(rEs.output.trim().length > 0, es + ' sonda con salida');
  console.log('OK ' + es + ' / ' + en + ' -> ' + rEs.output.trim());
}
console.log('25/25 librerías tanda-02 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1175');
