| Prueba | Brakvo intérprete | Python | Brakvo compilado | Go | Rust | intérp. / Go | intérp. / Python |
|---|---:|---:|---:|---:|---:|---:|---:|
| 01-fib | 116.1 | 38.2 | 1.8 | 1.7 | 1.4 | 67.9x | 3.04x |
| 02-loop | 99.4 | 68.2 | 1.6 | 1.5 | 1.6 | 66.3x | 1.46x |
| 03-strings | 371.4 | 234.9 | 300.2 | 313.7 | 1.4 | 1.2x | 1.58x |
| 04-arrays | 125.6 | 104.9 | 18.8 | 3.2 | 2.7 | 38.9x | 1.20x |
| 05-allocs | 189.4 | 66.8 | 33.4 | 13.4 | 25.3 | 14.1x | 2.83x |
| 06-parse | 277.8 | 140.4 | 27.2 | 18.4 | 12.9 | 15.1x | 1.98x |

Arranque del proceso (mediana, ms): brakvo-int 2.24 · brakvo-nat 0.86 · go 0.79 · rust 0.89 · python3 9.09
