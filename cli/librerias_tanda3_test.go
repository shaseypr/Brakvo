package main

// Tanda-03: 25 librerías escritas en Brakvo puro, embebidas en el CLI.
// Mismas sondas que librerias/tanda-03/pruebas.mjs (web): paridad
// CLI = web, ES = EN, con el resultado exacto esperado.

import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda3Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 875 {
		t.Fatalf("catálogo: %d módulos, quiero 50 (25 tanda-01 + 25 tanda-03)", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"expresiones", "regex", "imprimir(expresiones.extraer(\"[0-9]+\", \"hay 123\"))", "print(regex.extract(\"[0-9]+\", \"hay 123\"))", "123"},
		{"xml", "xml", "imprimir(xml.etiqueta(\"nombre\", \"Israel\"))", "print(xml.tag(\"nombre\", \"Israel\"))", "<nombre>Israel</nombre>"},
		{"codificacion", "encoding", "imprimir(codificacion.base64(\"Hola\"))", "print(encoding.base64(\"Hola\"))", "SG9sYQ=="},
		{"compresion", "compression", "imprimir(compresion.comprimir(\"aaabbc\"))", "print(compression.compress(\"aaabbc\"))", "3#a2#b1#c"},
		{"cache", "cache", "sea c = cache.cache_nueva(2)\ncache.poner(c, \"a\", 1)\nimprimir(cache.obtener(c, \"a\"))", "let c = cache.new_cache(2)\ncache.put(c, \"a\", 1)\nprint(cache.get(c, \"a\"))", "1"},
		{"indices", "indexes", "sea i = indices.indice_nuevo()\nindices.agregar_documento(i, 1, \"hola pana\")\nimprimir(indices.buscar(i, \"pana\"))", "let i = indexes.new_index()\nindexes.add_document(i, 1, \"hola pana\")\nprint(indexes.search(i, \"pana\"))", "[1]"},
		{"limpieza", "data-cleaning", "imprimir(limpieza.sin_nulos([1, nulo, 2]))", "print(data_cleaning.remove_nulls([1, null, 2]))", "[1, 2]"},
		{"series", "time-series", "imprimir(series.promedio_movil([1, 2, 3, 4], 2))", "print(time_series.moving_average([1, 2, 3, 4], 2))", "[1.5, 2.5, 3.5]"},
		{"consultas", "queries", "imprimir(consultas.seleccionar([{\"n\": \"Ana\"}], \"n\")[0])", "print(queries.select_fields([{\"n\": \"Ana\"}], \"n\")[0])", "Ana"},
		{"urls", "urls", "imprimir(urls.dominio(\"https://brakvo.pages.dev/tienda\"))", "print(urls.domain(\"https://brakvo.pages.dev/tienda\"))", "brakvo.pages.dev"},
		{"html", "html-tools", "imprimir(html.etiqueta(\"p\", \"Hola\"))", "print(html_tools.tag(\"p\", \"Hola\"))", "<p>Hola</p>"},
		{"markdown", "markdown", "imprimir(markdown.a_html(\"# Hola\"))", "print(markdown.to_html(\"# Hola\"))", "<h1>Hola</h1>"},
		{"rutas-web", "web-routes", "imprimir(rutas_web.parametros_de(\"/usuario/:id\", \"/usuario/7\")[\"id\"])", "print(web_routes.params_of(\"/usuario/:id\", \"/usuario/7\")[\"id\"])", "7"},
		{"estado-web", "web-state", "sea e = estado_web.estado_nuevo(0)\nestado_web.poner(e, 5)\nimprimir(estado_web.obtener(e))", "let e = web_state.new_state(0)\nweb_state.set(e, 5)\nprint(web_state.get(e))", "5"},
		{"tablas", "tables", "imprimir(tablas.celda(\"x\"))", "print(tables.cell(\"x\"))", "<td>x</td>"},
		{"notificaciones", "notifications", "sea c = notificaciones.cola_nueva()\nnotificaciones.avisar(c, \"info\", \"hola\")\nimprimir(notificaciones.sin_leer(c))", "let c = notifications.new_queue()\nnotifications.notify(c, \"info\", \"hola\")\nprint(notifications.unread(c))", "1"},
		{"accesibilidad", "accessibility", "imprimir(accesibilidad.cumple_wcag(\"#000000\", \"#FFFFFF\", falso))", "print(accessibility.meets_wcag(\"#000000\", \"#FFFFFF\", false))", "verdadero"},
		{"seo", "seo", "imprimir(seo.slug(\"Hola Pana\"))", "print(seo.slug(\"Hola Pana\"))", "hola-pana"},
		{"almacenamiento", "storage", "sea a = almacenamiento.almacen_nuevo()\nalmacenamiento.guardar(a, \"x\", 1)\nimprimir(almacenamiento.leer(a, \"x\", 0))", "let a = storage.new_store()\nstorage.save(a, \"x\", 1)\nprint(storage.load(a, \"x\", 0))", "1"},
		{"facturas", "invoices", "imprimir(facturas.total([{\"descripcion\": \"web\", \"cantidad\": 1, \"precio\": 100}], 11.5))", "print(invoices.total([{\"descripcion\": \"web\", \"cantidad\": 1, \"precio\": 100}], 11.5))", "111.5"},
		{"clientes", "customers", "imprimir(clientes.nivel({\"nombre\": \"Ana\", \"compras\": 1200}))", "print(customers.level({\"nombre\": \"Ana\", \"compras\": 1200}))", "oro"},
		{"ventas", "sales", "imprimir(ventas.total_dia([{\"producto\": \"KAIRO\", \"monto\": 10}]))", "print(sales.day_total([{\"producto\": \"KAIRO\", \"monto\": 10}]))", "10"},
		{"impuestos", "taxes", "imprimir(impuestos.con_impuesto(100, impuestos.ivu_pr()))", "print(taxes.with_tax(100, taxes.pr_sales_tax()))", "111.5"},
		{"nomina", "payroll", "imprimir(nomina.pago_bruto(45, 10))", "print(payroll.gross_pay(45, 10))", "475"},
		{"prestamos", "loans", "imprimir(prestamos.cuota_mensual(1200, 0, 12))", "print(loans.monthly_payment(1200, 0, 12))", "100"},
	}
	if len(casos) != 25 {
		t.Fatalf("sondas tanda-03: %d, quiero 25", len(casos))
	}
	for _, c := range casos {
		for _, ruta := range []struct{ nombre, src string }{
			{"ES", "// brakvo:es\nusar \"" + c.es + "\"\n" + c.codigoES},
			{"EN", "use \"" + c.en + "\"\n" + c.codigoEN},
		} {
			var salida, errores bytes.Buffer
			codigo, err := runSource(ruta.src, &salida, &errores, nil)
			if err != nil || codigo != 0 {
				t.Errorf("%s %s: codigo=%d err=%v salida=%q", c.es, ruta.nombre, codigo, err, salida.String())
				continue
			}
			if got := strings.TrimSpace(salida.String()); got != c.esperado {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
