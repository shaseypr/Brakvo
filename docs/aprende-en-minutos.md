# Aprende Brakvo en minutos / Learn Brakvo in Minutes

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Brakvo se programa en español o inglés, en el navegador o en la terminal.
Hoy trae **1,511 módulos listos hoy**. Uso gratis sin registro; perfil gratis
solo para comprar o vender. Licencia MIT: gratis usarlo, vender tus
programas hechos en Brakvo y también leer, copiar o forkear su código.

Brakvo is programmed in Spanish or English, in the browser or terminal. It
ships **1,511 modules ready** today. Free to use without registration; a free
profile is only for buying or selling. MIT license: free to use, to sell
your programs made in Brakvo, and to read, copy or fork its source code.

Sitio / Website: https://brakvo.pages.dev/ · Repo: https://github.com/shaseypr/Brakvo

## Español

```brakvo
// brakvo:es
// Comentarios con dos barras. Imprimir:
imprimir("Hola, Puerto Rico")

// Variables con sea:
sea nombre = "Israel"
sea puntos = 10
puntos = puntos + 5
imprimir("${nombre} tiene ${puntos} puntos")

// Condicionales:
si puntos >= 15 {
    imprimir("Ganaste")
} sino {
    imprimir("Sigue jugando")
}

// Bucles: rangos, listas y mientras:
para i en 1..=3 { imprimir(i) }
sea frutas = ["mango", "piña", "quenepa"]
para fruta en frutas { imprimir(fruta) }
sea cuenta = 3
mientras cuenta > 0 {
    imprimir(cuenta)
    cuenta = cuenta - 1
}

// Funciones:
funcion doble(n) { retorna n * 2 }
imprimir(doble(21))

// Listas, mapas y comodidades:
sea numeros = [1, 2, 3, 4, 5]
imprimir(3 en numeros)
imprimir(numeros[1..3])
sea persona = {"nombre": "Ana", "pueblo": "Juncos"}
imprimir(persona["pueblo"])

// Estructuras:
estructura Jugador { nombre, nivel }
sea j = Jugador{nombre: "Mari", nivel: 7}
imprimir("${j.nombre} nivel ${j.nivel}")

// segun (como match):
segun j.nivel {
    cuando 7 { imprimir("Nivel siete") }
    sino { imprimir("Otro nivel") }
}

// Errores con intenta/captura:
intenta {
    falla "ejemplo"
} captura e {
    imprimir("Capturado: ${e}")
}

// Módulos de los 1,509 con usar:
usar "racional"
imprimir(racional.a_texto(racional.crear(2, 4)))

// Dinero: montos en dólares (100 = $100.00), por ciento en puntos
// (11.5 = 11.5%, no 0.115) y centavos enteros (11150 = $111.50):
usar "dinero"
imprimir(dinero.formatear(dinero.con_impuesto(100, 11.5)))
imprimir(dinero.a_centavos(111.50))
imprimir(dinero.desde_centavos(11150))

```

Correlo con `brakvo ejecutar archivo.brakvo` y prueba con
`brakvo probar archivo.brakvo`. Sin banderas corre en sandbox: sin shell, red
ni archivos por defecto.

## English

```brakvo
// Comments with two slashes. Print:
print("Hello, Puerto Rico")

// Variables with let:
let name = "Israel"
let points = 10
points = points + 5
print("${name} has ${points} points")

// Conditionals:
if points >= 15 {
    print("You win")
} else {
    print("Keep playing")
}

// Loops: ranges, lists and while:
for i in 1..=3 { print(i) }
let fruits = ["mango", "pineapple", "quenepa"]
for fruit in fruits { print(fruit) }
let count = 3
while count > 0 {
    print(count)
    count = count - 1
}

// Functions:
fn double(n) { return n * 2 }
print(double(21))

// Lists, maps and comforts:
let numbers = [1, 2, 3, 4, 5]
print(3 in numbers)
print(numbers[1..3])
let person = {"name": "Ana", "town": "Juncos"}
print(person["town"])

// Structs:
struct Player { name, level }
let p = Player{name: "Mari", level: 7}
print("${p.name} level ${p.level}")

// match:
match p.level {
    case 7 { print("Level seven") }
    default { print("Another level") }
}

// Errors with try/catch:
try {
    fail "example"
} catch e {
    print("Caught: ${e}")
}

// Modules from the 1,509 with usar/use:
usar "racional"
print(racional.a_texto(racional.crear(2, 4)))

// Money: amounts in dollars (100 = $100.00), percent in points
// (11.5 = 11.5%, not 0.115), cents as integers (11150 = $111.50):
use "money"
print(money.format(money.with_tax(100, 11.5)))
print(money.to_cents(111.50))
print(money.from_cents(11150))

```

Run it with `brakvo ejecutar file.brakvo` and test with
`brakvo probar file.brakvo`. With no flags it runs sandboxed: no shell,
network or files by default.
