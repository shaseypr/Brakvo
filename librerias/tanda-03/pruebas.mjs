/* Pruebas tanda-03: 25 librerías escritas en Brakvo puro
   (librerias/tanda-03/*.brakvo), embebidas en web/CLI/compilado.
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

assert.equal(Brakvo.modules.length, 1375, 'catálogo: 25 tanda-01 + 25 tanda-02 + 25 tanda-03');

// Sonda por módulo: [código ES, código EN] con el mismo resultado.
const SONDAS = {
  "expresiones": ["imprimir(expresiones.extraer(\"[0-9]+\", \"hay 123\"))", "print(regex.extract(\"[0-9]+\", \"hay 123\"))"],
  "xml": ["imprimir(xml.etiqueta(\"nombre\", \"Israel\"))", "print(xml.tag(\"nombre\", \"Israel\"))"],
  "codificacion": ["imprimir(codificacion.base64(\"Hola\"))", "print(encoding.base64(\"Hola\"))"],
  "compresion": ["imprimir(compresion.comprimir(\"aaabbc\"))", "print(compression.compress(\"aaabbc\"))"],
  "cache": ["sea c = cache.cache_nueva(2)\ncache.poner(c, \"a\", 1)\nimprimir(cache.obtener(c, \"a\"))", "let c = cache.new_cache(2)\ncache.put(c, \"a\", 1)\nprint(cache.get(c, \"a\"))"],
  "indices": ["sea i = indices.indice_nuevo()\nindices.agregar_documento(i, 1, \"hola pana\")\nimprimir(indices.buscar(i, \"pana\"))", "let i = indexes.new_index()\nindexes.add_document(i, 1, \"hola pana\")\nprint(indexes.search(i, \"pana\"))"],
  "limpieza": ["imprimir(limpieza.sin_nulos([1, nulo, 2]))", "print(data_cleaning.remove_nulls([1, null, 2]))"],
  "series": ["imprimir(series.promedio_movil([1, 2, 3, 4], 2))", "print(time_series.moving_average([1, 2, 3, 4], 2))"],
  "consultas": ["imprimir(consultas.seleccionar([{\"n\": \"Ana\"}], \"n\")[0])", "print(queries.select_fields([{\"n\": \"Ana\"}], \"n\")[0])"],
  "urls": ["imprimir(urls.dominio(\"https://brakvo.pages.dev/tienda\"))", "print(urls.domain(\"https://brakvo.pages.dev/tienda\"))"],
  "html": ["imprimir(html.etiqueta(\"p\", \"Hola\"))", "print(html_tools.tag(\"p\", \"Hola\"))"],
  "markdown": ["imprimir(markdown.a_html(\"# Hola\"))", "print(markdown.to_html(\"# Hola\"))"],
  "rutas-web": ["imprimir(rutas_web.parametros_de(\"/usuario/:id\", \"/usuario/7\")[\"id\"])", "print(web_routes.params_of(\"/usuario/:id\", \"/usuario/7\")[\"id\"])"],
  "estado-web": ["sea e = estado_web.estado_nuevo(0)\nestado_web.poner(e, 5)\nimprimir(estado_web.obtener(e))", "let e = web_state.new_state(0)\nweb_state.set(e, 5)\nprint(web_state.get(e))"],
  "tablas": ["imprimir(tablas.celda(\"x\"))", "print(tables.cell(\"x\"))"],
  "notificaciones": ["sea c = notificaciones.cola_nueva()\nnotificaciones.avisar(c, \"info\", \"hola\")\nimprimir(notificaciones.sin_leer(c))", "let c = notifications.new_queue()\nnotifications.notify(c, \"info\", \"hola\")\nprint(notifications.unread(c))"],
  "accesibilidad": ["imprimir(accesibilidad.cumple_wcag(\"#000000\", \"#FFFFFF\", falso))", "print(accessibility.meets_wcag(\"#000000\", \"#FFFFFF\", false))"],
  "seo": ["imprimir(seo.slug(\"Hola Pana\"))", "print(seo.slug(\"Hola Pana\"))"],
  "almacenamiento": ["sea a = almacenamiento.almacen_nuevo()\nalmacenamiento.guardar(a, \"x\", 1)\nimprimir(almacenamiento.leer(a, \"x\", 0))", "let a = storage.new_store()\nstorage.save(a, \"x\", 1)\nprint(storage.load(a, \"x\", 0))"],
  "facturas": ["imprimir(facturas.total([{\"descripcion\": \"web\", \"cantidad\": 1, \"precio\": 100}], 11.5))", "print(invoices.total([{\"descripcion\": \"web\", \"cantidad\": 1, \"precio\": 100}], 11.5))"],
  "clientes": ["imprimir(clientes.nivel({\"nombre\": \"Ana\", \"compras\": 1200}))", "print(customers.level({\"nombre\": \"Ana\", \"compras\": 1200}))"],
  "ventas": ["imprimir(ventas.total_dia([{\"producto\": \"KAIRO\", \"monto\": 10}]))", "print(sales.day_total([{\"producto\": \"KAIRO\", \"monto\": 10}]))"],
  "impuestos": ["imprimir(impuestos.con_impuesto(100, impuestos.ivu_pr()))", "print(taxes.with_tax(100, taxes.pr_sales_tax()))"],
  "nomina": ["imprimir(nomina.pago_bruto(45, 10))", "print(payroll.gross_pay(45, 10))"],
  "prestamos": ["imprimir(prestamos.cuota_mensual(1200, 0, 12))", "print(loans.monthly_payment(1200, 0, 12))"],
};

const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 25, '25 fuentes .brakvo en tanda-03');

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
console.log('25/25 librerías tanda-03 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1375');
