# Extensión VS Code de Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Resaltado de sintaxis en español e inglés, snippets y configuración de
editor para archivos `.brakvo`. Sin publicar al marketplace todavía.

## Instalarla local (gratis)

1. En VS Code: `Ctrl+Shift+P` → "Extensions: Install from VSIX..." si tienes
   el `.vsix`, o copia esta carpeta `vscode-brakvo/` a
   `~/.vscode/extensions/brakvo-0.4.0/` y reinicia VS Code.
2. Abre cualquier `.brakvo` (ej. `cli/ejemplo2.brakvo`): verás colores para
   `funcion/sea/si/segun/estructura`, tipos, baterías (`archivos/http/bd/ui`)
   e interpolación `${...}`.
3. Snippets: escribe `brakvo-es`, `funcion`, `segun`, `estructura`, `para`,
   `prueba` o `bd` y pulsa Tab.

Formatear desde terminal: `brakvo formatear archivo.brakvo --escribir`.

© 2026 Israel Requena Arzuaga. Licencia MIT (ver ../LICENSE y ../TRADEMARK.md): puedes usar, copiar, modificar y redistribuir la extensión conservando el aviso de copyright y el texto de la licencia.
