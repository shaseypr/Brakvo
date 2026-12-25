# Benchmarks de rendimiento (Go)

Programas: `fib25.brakvo` (fib recursivo), `bucle.brakvo` (suma 1..=1_000_000;
5_000_000 excede el límite de rango/pasos del intérprete, el compilado
transpilado sí lo corre: 4.02 ms), `primos.brakvo` (primos hasta 10000),
`listas-strings.brakvo` (50k vueltas indexando lista/mapa + interpolación).

Método: mediana de pared de proceso completo (incluye arranque ~2.6 ms),
intérprete 5 corridas, compilado 7–11 corridas, misma máquina
(Linux x86_64, Go 1.27.5), salidas verificadas idénticas antes/después.
Reproducir: `brakvo ejecutar benchdata/fib25.brakvo` y
`brakvo compilar benchdata/fib25.brakvo -o /tmp/fib && /tmp/fib`.

## Antes / después (ms, mediana)

| Programa | Interp. antes | Interp. después | x interp. | Compilado antes (embebido) | Compilado después (transpilado) | x compilado |
|---|---:|---:|---:|---:|---:|---:|
| fib25 | 220.6 | 73.6 | 3.0x | 206.0 | 2.87 | 71.8x |
| bucle | 731.3 | 109.9 | 6.7x | 753.6 | 2.72 | 277x |
| primos | 91.7 | 44.5 | 2.1x | 73.5 | 2.79 | 26.3x |
| listas-strings | 67.3 | 33.5 | 2.0x | 53.5 | 9.28 | 5.8x |

Notas honestas: el compilado transpilado de fib/bucle/primos está dominado
por el arranque del proceso (~2.6–2.9 ms); el cómputo puro es menor.
listas-strings compilado sigue en `any` (indexar lista/mapa + formatear
interpolación por vuelta), por eso solo 5.8x. Una re-corrida final dio
interp. 74.1/115.7/49.1/43.3 ms y compilado 2.63/2.75/2.89/10.98 ms
(ruido de máquina con agentes en paralelo).
