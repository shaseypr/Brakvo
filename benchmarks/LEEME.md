# Benchmarks de Brakvo

Suite de cómputo clásico para medir a Brakvo contra Go y Rust con el mismo
trabajo, la misma máquina y la misma salida verificada. Los resultados y la
explicación están en [`../BENCHMARKS.md`](../BENCHMARKS.md).

## Programas

| Archivo | Qué mide |
|---|---|
| `00-arranque` | costo de iniciar el proceso (main vacío); se resta para ver el cómputo neto |
| `01-fib` | fibonacci recursivo `fib(27)`: llamadas de función y recursión |
| `02-loop` | bucle aritmético `1..=1_000_000` con `(i*3)%7` |
| `03-strings` | 20,000 concatenaciones de texto interpolado |
| `04-arrays` | 600,000 celdas: llenar y sumar |
| `05-allocs` | 400,000 mapas de 2 claves |
| `06-parse` | 600,000 enteros: número → texto → número |

Cada prueba está escrita tres veces: `.brakvo` (Brakvo), `.go` (Go) y `.rs`
(Rust). Las cuatro salidas (intérprete Brakvo, Brakvo compilado, Go y Rust)
tienen que ser idénticas; `build.sh` lo verifica y aborta si alguna difiere.

El tamaño de cada prueba está topado por el límite de 10 millones de pasos
del intérprete de Brakvo, para que las cuatro puedan correr el mismo trabajo.

## Cómo correr

```sh
sh benchmarks/build.sh          # compila los 4 motores en benchmarks/bin/
python3 benchmarks/run.py       # mide y escribe resultados.json + resultados.md
CORRIDAS=21 python3 benchmarks/run.py   # más corridas, mediana más estable
```

Requiere Go y Rust (`rustc`) instalados. `run.py` no necesita nada más que
Python 3.

## Reglas de honestidad

- No se publican números que no salgan de `run.py` con salida verificada.
- Si una prueba pierde, se publica tal cual y se ataca después.
- Cada cifra lleva fecha, máquina, versiones y comandos.
