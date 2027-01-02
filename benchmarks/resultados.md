| Prueba | Brakvo intérprete | Brakvo compilado | Go | Rust | intérp. / Go |
|---|---:|---:|---:|---:|---:|
| 01-fib | 139.7 | 4.0 | 3.8 | 2.5 | 36.5x |
| 02-loop | 121.4 | 3.7 | 3.4 | 2.3 | 35.7x |
| 03-strings | 345.0 | 299.5 | 321.0 | 2.2 | 1.1x |
| 04-arrays | 153.0 | 36.1 | 5.7 | 3.5 | 26.6x |
| 05-allocs | 213.0 | 35.7 | 15.5 | 25.6 | 13.7x |
| 06-parse | 294.0 | 33.4 | 22.8 | 14.1 | 12.9x |

Arranque del proceso (mediana, ms): brakvo-int 20.29 · brakvo-nat 2.67 · go 2.39 · rust 1.61
