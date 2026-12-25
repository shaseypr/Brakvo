# Gramática formal de Brakvo (EBNF, subconjunto implementado en 0.4)

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**
© 2026 Israel Requena Arzuaga. Todos los derechos reservados.

Gramática del subconjunto que el parser de la CLI (`cli/core.go`) realmente
acepta en 0.4.0-dev.1. Notación EBNF: `|` alternativa, `[ x ]` opcional,
`{ x }` cero o más, `"..."` literal. Las palabras clave en español e inglés
son equivalentes; la gramática usa la forma española y la tabla final da el
equivalente inglés. Guía técnica: [ia.md](ia.md).

## Léxico

```ebnf
comentario   = "//" { cualquier-caracter } fin-de-linea
             | "/*" { cualquier-caracter } "*/" ;   (* anidable *)
identificador = ( letra | "_" ) { letra | digito | "_" } ;
entero       = digito { digito } [ "u8" | "u16" | "u32" | "u64" | "i64" ] ;
decimal      = digito { digito } "." digito { digito } [ "f64" ] ;
texto        = '"' { caracter | escape | interpolacion } '"' ;
escape       = "\" ( "n" | "t" | "r" | "0" | '"' | "\" | "$" ) ;
interpolacion = "${" expresion "}" | "$$" ;   (* $$ = $ literal *)
```

- Encabezado opcional `// brakvo:es` en la primera línea marca español
  (errores y `verdadero/falso/nulo` al imprimir). Sin él, inglés. Ambos
  conjuntos de palabras clave se aceptan siempre.
- En textos, dentro de `${...}` las comillas van sin escapar:
  `"${bd.obtener("clave")}"`.
- Operadores: `+ - * / % == != < > <= >= && || ! = += -= *= /= %= .. ..= -> => ? . , : ;`

## Programa y declaraciones

```ebnf
programa     = { declaracion | instruccion } ;
declaracion  = [ visibilidad ] ( funcion | estructura | prueba )
             | anotacion declaracion
             | "namespace" identificador ";" ;        (* legado, se ignora *)
visibilidad  = "publico" | "privado" | "pub" | "priv" ;
anotacion    = "@" identificador [ "(" ... ")" ] ;    (* ej. @export("x") *)

funcion      = "funcion" identificador "(" [ parametros ] ")"
               [ "->" tipo ] [ clausulas-legado ] bloque ;
parametros   = parametro { "," parametro } ;
parametro    = [ "mutable" | "mueve" ] identificador [ ":" tipo ] ;
clausulas-legado = { ("needs" | "fails") "{" ... "}" } ;  (* legado, se ignora *)

estructura   = "estructura" identificador "{" campos "}" ;
campos       = campo { ( "," | ";" ) campo } [ "," | ";" ] ;
campo        = [ visibilidad ] identificador [ ":" tipo ] ;

prueba       = "prueba" texto bloque ;

tipo         = "texto" | "entero" | "decimal" | "booleano" | "lista"
             | "mapa" | "cualquiera" | "nulo"
             | "string" | "str" | "int" | "float" | "bool" | "array"
             | "map" | "any" | "u8" | "u16" | "u32" | "u64" | "i64" | "f64"
             | "[" "]" tipo
             | identificador ;   (* nombre de estructura declarada *)
```

Las estructuras se declaran solo al nivel superior. `enumeracion`/`enum` se
acepta y se ignora el cuerpo (sin semántica completa todavía).

## Instrucciones

```ebnf
bloque       = "{" { instruccion } "}" ;
instruccion  = declaracion-variable | asignacion | retorno | condicional
             | segun | mientras | bucle | para | romper | continua
             | afirma | falla | intenta | bloque | expresion [ ";" ] ;

declaracion-variable = ( "sea" | "constante" ) [ "mutable" ] identificador
                       [ ":" tipo ] [ "=" expresion ] ;
asignacion   = destino ( "=" | "+=" | "-=" | "*=" | "/=" | "%=" ) expresion ;
destino      = identificador | expresion "[" expresion "]"
             | expresion "." identificador ;
retorno      = "retorna" [ expresion ] ;
condicional  = "si" expresion bloque
               [ "sino" ( condicional | bloque ) ] ;
segun        = "segun" expresion "{" { caso } "}" ;
caso         = ( "cuando" expresion { "," expresion }
               | "sino" | "defecto" | "otro" | "default" )
               [ "=>" | ":" ] bloque ;
mientras     = "mientras" expresion bloque ;
bucle        = "bucle" bloque ;
para         = "para" identificador "en" expresion bloque ;
romper       = "romper" ;
continua     = "continua" ;
afirma       = "afirma" expresion ;
falla        = "falla" expresion ;
intenta      = "intenta" bloque [ "captura" [ identificador ] bloque ] ;
```

`segun` es instrucción, no expresión. `para` recorre rangos, listas, textos
(caracteres) y mapas (claves ordenadas). Punto y coma opcional en todas.

## Expresiones (precedencia de menor a mayor)

```ebnf
expresion    = or ;
or           = and { "||" and } ;
and          = igualdad { "&&" igualdad } ;
igualdad     = comparacion { ( "==" | "!=" ) comparacion } ;
comparacion  = rango { ( "<" | ">" | "<=" | ">=" ) rango } ;
rango        = aditiva [ ( ".." | "..=" ) aditiva ] ;
aditiva      = multiplicativa { ( "+" | "-" ) multiplicativa } ;
multiplicativa = unaria { ( "*" | "/" | "%" ) unaria } ;
unaria       = ( "-" | "!" | "+" | "mutable" | "mueve" ) unaria | postfija ;
postfija     = primaria { llamada | indice | miembro | "?" } ;
llamada      = "(" [ expresion { "," expresion } ] ")" ;
indice       = "[" expresion "]" ;
miembro      = "." identificador ;

primaria     = entero | decimal | texto
             | "verdadero" | "falso" | "nulo" | "nada"
             | "true" | "false" | "nil" | "null"
             | identificador
             | literal-estructura
             | "(" expresion ")"
             | lista | mapa | funcion-anonima
             | "." identificador ;   (* variante legado, ej. .None = nulo *)

lista        = "[" [ expresion { "," expresion } ] "]" ;
mapa         = "{" [ par { "," par } ] "}" ;
par          = ( texto | identificador ) ":" expresion ;
literal-estructura = NombreEstructura "{" [ par { "," par } ] "}"
                   | NombreEstructura "(" [ argumentos ] ")" ;
                   (* la segunda forma es llamada al constructor:
                      posicional o con un mapa *)
funcion-anonima = "funcion" "(" [ parametros ] ")" [ "->" tipo ] bloque ;
```

Notas semánticas mínimas: división de enteros es entera; `+` con texto
concatena; `&&`/`||` cortocircuitan y devuelven booleano; la verdad de un
valor (`si/mientras`) es: `falso`, `nulo`, `0`, `0.0`, `""`, `[]` y `{}`
son falsos, todo lo demás verdadero. Límites de seguridad: pasos de
ejecución, recursión ≤1000, rangos/listas ≤1,000,000, textos generados
≤10,000,000 caracteres, fuente ≤8 MiB.

## Palabras clave ES = EN

`funcion=fn`, `sea=let`, `si=if`, `sino=else`, `retorna=return`,
`verdadero=true`, `falso=false`, `prueba=test`, `afirma=assert`,
`publico=pub`, `privado=priv`, `constante=const`, `estructura=struct`,
`enumeracion=enum`, `mientras=while`, `para=for`, `en=in`, `segun=match`,
`cuando=case`, `caso=case`, `defecto=default`, `romper=break`,
`continua=continue`, `mutable=mut`, `mueve=move`, `bucle=loop`, `falla=fail`,
`intenta=try`, `captura=catch`, `nulo/nada=nil`.
