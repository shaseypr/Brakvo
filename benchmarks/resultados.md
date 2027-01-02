| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | intérp. / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib | 111.6 | 1.7 | 1.7 | 1.4 | 66.5x |
| 02-loop | 99.0 | 1.7 | 1.9 | 2.0 | 51.3x |
| 03-strings | 370.8 | 318.0 | 333.6 | 1.4 | 1.1x |
| 04-arrays | 121.8 | 18.6 | 3.2 | 2.7 | 38.1x |
| 05-allocs | 186.6 | 33.6 | 13.4 | 25.1 | 13.9x |
| 06-parse | 275.0 | 29.6 | 18.5 | 12.9 | 14.9x |

Arranque del proceso (mediana, ms): brakvo-int 2.43 · brakvo-nat 1.05 · go 1.15 · rust 0.99
