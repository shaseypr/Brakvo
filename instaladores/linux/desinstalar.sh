#!/usr/bin/env bash
# Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
rm -f "$HOME/.local/bin/brakvo"
rm -f "$HOME/.local/share/applications/brakvo.desktop"
rm -f "$HOME/.local/share/mime/packages/brakvo.xml"
command -v update-mime-database >/dev/null 2>&1 && update-mime-database "$HOME/.local/share/mime" >/dev/null 2>&1 || true
echo "Brakvo fue desinstalado. Tus archivos .brakvo se quedan donde estan."
