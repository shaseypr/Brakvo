| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | intérp. / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib | 110.4 | 1.7 | 1.7 | 1.4 | 64.7x |
| 02-loop | 96.5 | 1.7 | 1.5 | 1.6 | 62.7x |
| 03-strings | 339.3 | 314.4 | 299.3 | 1.4 | 1.1x |
| 04-arrays | 121.5 | 32.7 | 3.3 | 2.7 | 36.3x |
| 05-allocs | 190.7 | 34.1 | 13.6 | 25.3 | 14.0x |
| 06-parse | 269.6 | 27.7 | 20.4 | 13.0 | 13.2x |

Arranque del proceso (mediana, ms): brakvo-int 2.12 · brakvo-nat 0.92 · go 0.81 · rust 0.92
