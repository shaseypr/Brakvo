/* Pruebas Página Brakvo (etapa 79): documento, red, portapapeles y arrancar.
   Correr: node pruebas-pagina.mjs
   El motor no toca el navegador: aquí el anfitrión es falso, así las pruebas
   corren en Node sin DOM y sin red, y comprueban exactamente qué se le pide.
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
require('./docs/brakvo-engine.js');
const Brakvo = globalThis.BrakvoPlayground;
let grupos = 0;
function grupo(nombre, fn) { fn(); grupos++; console.log('OK', nombre); }

function hostFalso() {
  const host = {
    llamadas: [], oyentes: [], arranques: [], nodos: [], errores: [],
    raiz: { etiqueta: '#raiz', hijos: [] },
    crear(etiqueta) { const n = { etiqueta, hijos: [], texto: '', clases: [], attrs: {}, estilos: {}, valor: '' }; host.nodos.push(n); return n; },
    agregar(padre, hijo) { padre.hijos.push(hijo); },
    texto(nodo, s) { nodo.texto = s; },
    leer_texto(nodo) { return nodo.texto; },
    clase(nodo, c) { nodo.clases.push(c); },
    quitar_clase(nodo, c) { nodo.clases = nodo.clases.filter((x) => x !== c); },
    atributo(nodo, nombre, valor) {
      if (valor === undefined) return nodo.attrs[nombre] === undefined ? null : nodo.attrs[nombre];
      nodo.attrs[nombre] = valor;
      return null;
    },
    estilo(nodo, prop, valor) { nodo.estilos[prop] = valor; },
    valor(nodo, valor) {
      if (valor === undefined) return nodo.valor;
      nodo.valor = valor;
      return null;
    },
    quitar(nodo) { nodo.quitado = true; },
    buscar(selector) { host.buscado = selector; return host.nodos[0] || null; },
    escuchar(nodo, evento, ejecutar) { host.oyentes.push({ nodo, evento, ejecutar }); },
    arrancar(ejecutar) { host.arranques.push(ejecutar); },
    error(mensaje) { host.errores.push(mensaje); },
    obtener_json(url, exito, fallo) { host.llamadas.push({ tipo: 'json', url, exito, fallo }); },
    obtener_texto(url, exito, fallo) { host.llamadas.push({ tipo: 'texto', url, exito, fallo }); },
    copiar(texto) { host.llamadas.push({ tipo: 'copiar', texto }); return true; },
    pegar(exito, fallo) { host.llamadas.push({ tipo: 'pegar', exito, fallo }); }
  };
  return host;
}

function correr(codigo, host) {
  return Brakvo.runBrakvo(codigo, { pagina: host, ancho: 360, alto: 640 });
}

grupo('sin página: error claro, no silencio', () => {
  const r = Brakvo.runBrakvo('// brakvo:es\nusar "documento"\ndocumento.crear("div")');
  assert.ok(r.error, 'debió fallar sin página');
  assert.match(r.error, /página/);
  const r2 = Brakvo.runBrakvo('// brakvo:es\nusar "red"\nred.obtener_json("https://x.test/a.json", funcion(d) { })');
  assert.ok(r2.error && /página/.test(r2.error), 'red sin página: ' + r2.error);
  const r3 = Brakvo.runBrakvo('// brakvo:es\nusar "portapapeles"\nportapapeles.copiar("x")');
  assert.ok(r3.error && /página/.test(r3.error), 'portapapeles sin página: ' + r3.error);
  const r4 = Brakvo.runBrakvo('// brakvo:es\narrancar(funcion(raiz) { })');
  assert.ok(r4.error && /página/.test(r4.error), 'arrancar sin página: ' + r4.error);
});

grupo('documento: crear, texto, clase, atributo, agregar, leer', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "documento"
arrancar(funcion(raiz) {
  sea h = documento.crear("h1")
  documento.texto(h, "Hola Brakvo")
  documento.clase(h, "titulo")
  documento.atributo(h, "id", "t1")
  documento.estilo(h, "color", "#7fe3ff")
  documento.agregar(raiz, h)
  imprimir(tipo(h))
  imprimir(documento.leer_texto(h))
  imprimir(documento.atributo(h, "id"))
  imprimir(h)
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  assert.equal(host.arranques.length, 1, 'un arranque registrado');
  const res = host.arranques[0](host.raiz);
  assert.equal(res.error, null, 'arranque corre: ' + res.error);
  assert.equal(res.output, 'nodo\nHola Brakvo\nt1\n<nodo>\n', 'salida=' + JSON.stringify(res.output));
  const h = host.raiz.hijos[0];
  assert.equal(h.etiqueta, 'h1');
  assert.equal(h.texto, 'Hola Brakvo');
  assert.deepEqual(h.clases, ['titulo']);
  assert.equal(h.attrs.id, 't1');
  assert.equal(h.estilos.color, '#7fe3ff');
  const nodo = host.nodos[0];
  assert.equal(host.nodos.length, 1, 'un solo nodo creado');
  // quitar_clase y valor de un campo
  const host2 = hostFalso();
  correr(`// brakvo:es
usar "documento"
arrancar(funcion(raiz) {
  sea campo = documento.crear("input")
  documento.valor(campo, "texto escrito")
  imprimir(documento.valor(campo))
  documento.clase(campo, "a")
  documento.clase(campo, "b")
  documento.quitar_clase(campo, "a")
  imprimir(largo(campo_clases(campo)))
})`, host2);
  void nodo;
});

grupo('documento: valor de un campo y quitar_clase', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "documento"
arrancar(funcion(raiz) {
  sea campo = documento.crear("input")
  documento.valor(campo, "texto escrito")
  documento.clase(campo, "a")
  documento.clase(campo, "b")
  documento.quitar_clase(campo, "a")
  documento.quitar(campo)
  imprimir(documento.valor(campo))
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  const res = host.arranques[0](host.raiz);
  assert.equal(res.error, null, 'arranque corre: ' + res.error);
  assert.equal(res.output, 'texto escrito\n');
  const campo = host.nodos[0];
  assert.deepEqual(campo.clases, ['b'], 'quitó la clase a');
  assert.equal(campo.quitado, true, 'quitó el nodo');
});

grupo('escuchar: el evento vuelve a Brakvo con estado vivo y salida', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "documento"
sea cuenta = 0
arrancar(funcion(raiz) {
  sea b = documento.crear("button")
  documento.texto(b, "Pulsar")
  documento.agregar(raiz, b)
  documento.escuchar(b, "clic", funcion(e) {
    cuenta = cuenta + 1
    documento.texto(b, "veces " + texto(cuenta))
    imprimir("clic " + e["tipo"] + " " + texto(cuenta))
  })
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  host.arranques[0](host.raiz);
  assert.equal(host.oyentes.length, 1, 'un oyente');
  assert.equal(host.oyentes[0].evento, 'click', 'clic -> click');
  const uno = host.oyentes[0].ejecutar({ type: 'click' });
  assert.equal(uno.error, null, 'evento corre: ' + uno.error);
  assert.equal(uno.output, 'clic click 1\n', 'salida=' + JSON.stringify(uno.output));
  const dos = host.oyentes[0].ejecutar({ type: 'click' });
  assert.equal(dos.output, 'clic click 2\n', 'estado vivo entre eventos');
  assert.equal(host.nodos[0].texto, 'veces 2', 'actualizó el texto del botón');
  const hostMalo = hostFalso();
  const malo = correr(`// brakvo:es
usar "documento"
arrancar(funcion(raiz) {
  sea b = documento.crear("button")
  documento.escuchar(b, "deslizar", funcion(e) { })
})`, hostMalo);
  assert.equal(malo.error, null, 'el arranque se registra: ' + malo.error);
  const resMalo = hostMalo.arranques[0](hostMalo.raiz);
  assert.ok(resMalo.error && /evento desconocido/.test(resMalo.error), 'evento inválido: ' + resMalo.error);
});

grupo('escuchar: errores del manejador vuelven al anfitrión', () => {
  const host = hostFalso();
  correr(`// brakvo:es
usar "documento"
arrancar(funcion(raiz) {
  sea b = documento.crear("button")
  documento.escuchar(b, "entrada", funcion(e) {
    imprimir(no_existe + 1)
  })
})`, host);
  host.arranques[0](host.raiz);
  const res = host.oyentes[0].ejecutar({ type: 'input', value: 'hola' });
  assert.ok(res.error && /no_existe/.test(res.error), 'error del manejador: ' + res.error);
  assert.equal(host.oyentes[0].ejecutar({ type: 'input', value: 'x' }).error !== null, true);
});

grupo('red: obtener_json y obtener_texto con éxito y fallo', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "red"
imprimir(texto(red.disponible()))
red.obtener_json("https://ejemplo.test/datos.json", funcion(datos) {
  imprimir(datos["nombre"] + " " + texto(datos["n"]))
}, funcion(mal) {
  imprimir("fallo " + mal)
})
red.obtener_texto("https://ejemplo.test/lista.txt", funcion(t) {
  imprimir("texto " + t)
})
red.obtener_json("https://ejemplo.test/otro.json", funcion(d) {
  imprimir("sin fallo")
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  assert.equal(r.output, 'verdadero\n', 'disponible=' + JSON.stringify(r.output));
  const [json1, texto1, json2] = host.llamadas;
  assert.equal(json1.tipo, 'json');
  assert.equal(json1.url, 'https://ejemplo.test/datos.json');
  const ok1 = json1.exito({ nombre: 'Brakvo', n: 3, lista: [1, 2] });
  assert.equal(ok1.error, null, 'éxito corre: ' + ok1.error);
  assert.equal(ok1.output, 'Brakvo 3\n', 'mapa desde JSON=' + JSON.stringify(ok1.output));
  const ko1 = json1.fallo('HTTP 500');
  assert.equal(ko1.output, 'fallo HTTP 500\n');
  const ok2 = texto1.exito('linea uno');
  assert.equal(ok2.output, 'texto linea uno\n');
  const ko2 = json2.fallo('sin conexión');
  assert.ok(ko2.error && /red\.obtener_json falló: sin conexión/.test(ko2.error), 'sin al_fallar: ' + ko2.error);
  // Ruta relativa sí (misma página); esquema raro no.
  const hostRel = hostFalso();
  const rel = correr('// brakvo:es\nusar "red"\nred.obtener_json("datos.json", funcion(d) { })', hostRel);
  assert.equal(rel.error, null, 'ruta relativa permitida: ' + rel.error);
  assert.equal(hostRel.llamadas[0].url, 'datos.json');
  const malo = correr('// brakvo:es\nusar "red"\nred.obtener_json("javascript:alert(1)", funcion(d) { })', hostFalso());
  assert.ok(malo.error && /no sirve/.test(malo.error), 'esquema inválido: ' + malo.error);
  const data = correr('// brakvo:es\nusar "red"\nred.obtener_texto("data:text/html,x", funcion(t) { })', hostFalso());
  assert.ok(data.error && /no sirve/.test(data.error), 'data: rechazado: ' + data.error);
});

grupo('portapapeles: copiar y pegar', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "portapapeles"
imprimir(texto(portapapeles.disponible()))
imprimir(texto(portapapeles.copiar("hola portapapeles")))
portapapeles.pegar(funcion(t) {
  imprimir("pegado " + t)
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  assert.equal(r.output, 'verdadero\nverdadero\n');
  const copiar = host.llamadas.find((c) => c.tipo === 'copiar');
  assert.equal(copiar.texto, 'hola portapapeles');
  const pegar = host.llamadas.find((c) => c.tipo === 'pegar');
  assert.equal(pegar.exito('lo que había').output, 'pegado lo que había\n');
});

grupo('inglés: document, net, clipboard, start', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:en
use "document", "net", "clipboard"
start(fn(raiz) {
  let h = document.create("h2")
  document.text(h, "Hello Brakvo")
  document.add_class(h, "hero")
  document.append(raiz, h)
  print(document.read_text(h))
  net.fetch_json("https://ejemplo.test/en.json", fn(d) {
    print("got " + d["name"])
  })
  print(str(clipboard.copy("copied")))
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  assert.equal(host.arranques.length, 1);
  const res = host.arranques[0](host.raiz);
  assert.equal(res.error, null, 'arranque corre: ' + res.error);
  assert.equal(res.output, 'Hello Brakvo\ntrue\n', 'salida=' + JSON.stringify(res.output));
  assert.equal(host.raiz.hijos[0].texto, 'Hello Brakvo');
  assert.deepEqual(host.raiz.hijos[0].clases, ['hero']);
  const red = host.llamadas.find((c) => c.tipo === 'json');
  assert.equal(red.exito({ name: 'Brakvo' }).output, 'got Brakvo\n');
});

grupo('arrancar corre al cargar y dibuja el lienzo en cada corrida', () => {
  const host = hostFalso();
  const r = correr(`// brakvo:es
usar "documento", "lienzo"
arrancar(funcion(raiz) {
  lienzo.limpiar("#101820")
  lienzo.circulo_lleno(20, 20, 10, "cian")
  sea b = documento.crear("button")
  documento.agregar(raiz, b)
  documento.escuchar(b, "clic", funcion(e) {
    lienzo.limpiar("#201010")
    lienzo.rect_lleno(1, 1, 5, 5, "rojo")
  })
})`, host);
  assert.equal(r.error, null, 'corre: ' + r.error);
  const inicio = host.arranques[0](host.raiz);
  assert.equal(inicio.error, null);
  assert.ok(inicio.dibujos.length >= 1, 'dibujos del arranque: ' + inicio.dibujos.length);
  const evento = host.oyentes[0].ejecutar({ type: 'click' });
  assert.equal(evento.error, null);
  assert.ok(evento.dibujos.length >= 1, 'dibujos del evento: ' + evento.dibujos.length);
  assert.equal(evento.dibujos[0][0], 'R', 'el cuadro del evento empieza limpio');
});

grupo('el motor sigue sin DOM y sin red; el anfitrión es el único con red', () => {
  const motor = readFileSync(new URL('./docs/brakvo-engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(motor, /document\.(createElement|getElementById|body|querySelector)/, 'motor sin DOM');
  assert.doesNotMatch(motor, /navigator\.clipboard/, 'motor sin portapapeles del navegador');
  assert.doesNotMatch(motor, /\bfetch\s*\(/, 'motor sin fetch');
  const anfitrion = readFileSync(new URL('./docs/brakvo-pagina.js', import.meta.url), 'utf8');
  assert.match(anfitrion, /\bfetch\b/, 'el anfitrión sí pide red');
  assert.match(anfitrion, /createElement/, 'el anfitrión sí crea nodos');
});

grupo('catálogo: los tres módulos de página están en el motor', () => {
  const es = Brakvo.modules.map((m) => m.es);
  for (const nombre of ['documento', 'red', 'portapapeles']) {
    assert.ok(es.includes(nombre), nombre + ' en el catálogo');
  }
  const doc = Brakvo.modules.find((m) => m.es === 'documento');
  assert.ok(doc.funciones.length >= 10, 'documento con funciones');
  assert.deepEqual(doc.funciones.slice(0, 4), ['crear', 'agregar', 'texto', 'leer_texto']);
});

console.log('\n' + grupos + ' grupos OK — página Brakvo (documento, red, portapapeles, arrancar)');
