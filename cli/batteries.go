// Copyright © 2026 Israel Requena Arzuaga. Licencia MIT.
package main

import "errors"

// Las baterías opcionales (SQLite/HTTP/UI) de la etapa derivada de Blood no
// forman parte del núcleo independiente de Brakvo 0.3. Este archivo existe
// solo para dejar constancia en el repo: no hay acceso a red, archivos ni
// shell desde programas .brakvo en el núcleo. Ver ../SECURITY.md y
// ../docs/roadmap.md.
var errBatteriesNotInCore = errors.New("baterías opcionales fuera del núcleo independiente")
