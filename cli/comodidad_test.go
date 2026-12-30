// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import "testing"

// Etapa 2 — comodidad (2026-12-29): en/in, rebanadas, comprensiones,
// encadenar |> y desestructuración en segun/match. ES y EN, misma salida
// que el playground (docs/pruebas-comodidad.mjs).
func TestComodidadEtapa2ES(t *testing.T) {
	src := `// brakvo:es
sea mapa = {"clave": 42}
si "clave" en mapa { imprimir(mapa["clave"]) }
sea lista = [1, 2, 3, 4, 5]
imprimir(3 en lista)
imprimir(9 en lista)
imprimir("un" en "Juncos")
imprimir(lista[1..3])
imprimir(lista[1..=3])
imprimir(lista[-2..5])
imprimir(lista[3..0])
imprimir(lista[0..99])
imprimir("Juncos"[0..3])
sea dobles = [x * 2 para x en lista si x > 2]
imprimir(dobles)
imprimir([n * n para n en 1..=4])
funcion esPar(n) { retorna n % 2 == 0 }
funcion doble(n) { retorna n * 2 }
sea total = lista |> filtrar(esPar) |> mapear(doble) |> suma
imprimir(total)
estructura Persona { nombre, edad }
sea p = Persona{nombre: "Ana", edad: 30}
segun p {
  cuando Persona{nombre, edad} { imprimir("${nombre} tiene ${edad}") }
  sino { imprimir("otro") }
}
sea m = {"nombre": "Luis", "edad": 41}
segun m {
  cuando {nombre, edad} { imprimir("${nombre} tiene ${edad}") }
  sino { imprimir("otro") }
}
segun 7 {
  cuando Persona{nombre} { imprimir("persona") }
  sino { imprimir("otro") }
}
`
	want := "42\nverdadero\nfalso\nverdadero\n[2, 3]\n[2, 3, 4]\n[4, 5]\n" +
		"[4, 3, 2]\n[1, 2, 3, 4, 5]\nJun\n[6, 8, 10]\n[1, 4, 9, 16]\n12\n" +
		"Ana tiene 30\nLuis tiene 41\notro\n"
	if got := runOK(t, src); got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestComodidadEtapa2EN(t *testing.T) {
	src := `// brakvo:en
let list = [1, 2, 3, 4, 5]
print(3 in list)
print(list[1..3])
print([x * 2 for x in list if x > 2])
fn isEven(n) { return n % 2 == 0 }
print(list |> filter(isEven) |> sum)
struct Person { name, age }
let p = Person{name: "Ana", age: 30}
match p {
  case Person{name, age} { print("${name} is ${age}") }
  default { print("other") }
}
`
	// La CLI imprime booleanos en español siempre (brecha previa, no Etapa 2).
	want := "verdadero\n[2, 3]\n[6, 8, 10]\n6\nAna is 30\n"
	if got := runOK(t, src); got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}
