#!/bin/bash
# Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
cd "$(dirname "$0")" || exit 1
echo "============================================================"
echo "  Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico."
echo "============================================================"
echo
BIN_DIR="$HOME/.local/bin"
mkdir -p "$BIN_DIR"
chmod +x ./brakvo
xattr -dr com.apple.quarantine ./brakvo 2>/dev/null || true
cp ./brakvo "$BIN_DIR/brakvo"
chmod +x "$BIN_DIR/brakvo"
# PATH en zsh (terminal normal de Mac), sin duplicar
if ! grep -qs '\.local/bin' "$HOME/.zshrc" 2>/dev/null; then
  echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.zshrc"
fi
# Ejemplo en el Escritorio, sin sobrescribir
if [ ! -f "$HOME/Desktop/hola.brakvo" ]; then
  cp ./hola.brakvo "$HOME/Desktop/hola.brakvo" 2>/dev/null || cp ./hola.brakvo "$HOME/hola.brakvo"
fi
echo "Brakvo quedo instalado en: $BIN_DIR/brakvo"
echo
echo "Prueba ahora mismo:"
"$BIN_DIR/brakvo" ejecutar ./hola.brakvo
echo
if [ ! -f "$HOME/Desktop/Brakvo-Facil.html" ]; then cp ./Brakvo-Facil.html "$HOME/Desktop/Brakvo-Facil.html" 2>/dev/null || true; fi
echo "PRINCIPIANTE: doble clic en Brakvo-Facil.html en tu Escritorio (editor visual, sin terminal)."
echo "Como usarlo:"
echo "  Abre una terminal NUEVA y escribe:  brakvo ejecutar hola.brakvo"
echo "  Curso gratis: https://brakvo.pages.dev/aprende.html"
echo
read -r -p "Toca Enter para cerrar..."
