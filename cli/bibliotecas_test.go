// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import "testing"

// Etapa 4 bibliotecas propias (2026-12-29): patrones, datos, vectores,
// csv, hash y fechas con zona. Misma salida que el playground.
func TestEtapa4Bibliotecas(t *testing.T) {
	src := "// brakvo:es\n" +
		"usar \"patrones\", \"datos\", \"vectores\", \"csv\", \"hash\", \"fechas\"\n" +
		"imprimir(patrones.coincide(\"^[0-9]+$\", \"123\"))\n" +
		"imprimir(patrones.buscar(\"[0-9]+\", \"abc42def\"))\n" +
		"imprimir(patrones.buscar_todos(\"[0-9]+\", \"a1 b22 c333\"))\n" +
		"imprimir(patrones.reemplazar(\"[0-9]\", \"a1b2\", \"#\"))\n" +
		"imprimir(patrones.grupos(\"^([a-z]+)-([0-9]+)$\", \"juncos-787\"))\n" +
		"sea productos = [{\"nombre\": \"pan\", \"precio\": 2}, {\"nombre\": \"cafe\", \"precio\": 9}, {\"nombre\": \"leche\", \"precio\": 5}]\n" +
		"sea caros = datos.donde(productos, funcion(p) { retorna p[\"precio\"] > 3 })\n" +
		"imprimir(datos.suma_por(caros, \"precio\"))\n" +
		"imprimir(datos.ordenar_por(productos, \"precio\")[0][\"nombre\"])\n" +
		"imprimir(datos.promedio_por(productos, \"precio\") > 5)\n" +
		"imprimir(vectores.multiplicar([1, 2, 3], 2))\n" +
		"imprimir(vectores.sumar([1, 2], [10, 20]))\n" +
		"imprimir(vectores.punto([1, 2, 3], [4, 5, 6]))\n" +
		"imprimir(vectores.magnitud([3, 4]))\n" +
		"sea filas = csv.a_mapas(\"nombre,ciudad\\nIsrael,Juncos\\nAna,Ponce\")\n" +
		"imprimir(filas[1][\"ciudad\"])\n" +
		"imprimir(csv.generar([[\"a\", \"b,c\"], [\"1\", \"2\"]]))\n" +
		"imprimir(hash.sha256(\"brakvo\") == hash.sha256(\"brakvo\"))\n" +
		"imprimir(largo(hash.sha256(\"brakvo\")))\n" +
		"imprimir(fechas.en_zona(\"2026-12-29T17:51:18Z\", \"America/Puerto_Rico\"))\n"
	got := runOK(t, src)
	want := "verdadero\n42\n[1, 22, 333]\na#b#\n[juncos-787, juncos, 787]\n14\npan\nverdadero\n" +
		"[2, 4, 6]\n[11, 22]\n32\n5\nPonce\na,\"b,c\"\n1,2\nverdadero\n64\n2026-12-29T13:51:18.000-04:00\n"
	if got != want {
		t.Fatalf("got %q\nwant %q", got, want)
	}
}

func TestEtapa4Errores(t *testing.T) {
	casos := []string{
		"// brakvo:es\nusar \"patrones\"\nimprimir(patrones.coincide(\"[\", \"x\"))\n",
		"// brakvo:es\nusar \"vectores\"\nimprimir(vectores.sumar([1, 2], [1]))\n",
		"// brakvo:es\nusar \"datos\"\nimprimir(datos.suma_por([{\"a\": 1}], \"precio\"))\n",
		"// brakvo:es\nusar \"fechas\"\nimprimir(fechas.en_zona(\"2026-12-29T17:51:18Z\", \"Marte/Olimpo\"))\n",
	}
	for _, src := range casos {
		var out = &testBuffer{}
		if _, err := runSource(src, out, out, nil); err == nil {
			t.Fatalf("src %q: esperaba error", src)
		}
	}
}

type testBuffer struct{ b []byte }

func (t *testBuffer) Write(p []byte) (int, error) { t.b = append(t.b, p...); return len(p), nil }
