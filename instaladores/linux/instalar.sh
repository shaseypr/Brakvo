#!/usr/bin/env bash
# Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
set -e
cd "$(dirname "$0")"
echo "============================================================"
echo "  Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico."
echo "============================================================"
ARQ="$(uname -m)"
if [ "$ARQ" != "x86_64" ] && [ "$ARQ" != "amd64" ]; then
  echo "Aviso: este paquete es para x86_64 y tu maquina es $ARQ."
  echo "Para ARM64 baja el ZIP completo de binarios en:"
  echo "  https://github.com/shaseypr/Brakvo/releases/tag/v0.4.0-dev.1"
fi
BIN_DIR="$HOME/.local/bin"
mkdir -p "$BIN_DIR"
install -m 755 ./brakvo "$BIN_DIR/brakvo"
# PATH sin duplicar
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *)
    for rc in "$HOME/.bashrc" "$HOME/.profile"; do
      if [ -f "$rc" ] && ! grep -qs '\.local/bin' "$rc"; then
        echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$rc"
      fi
    done
    ;;
esac
# Asociacion .brakvo (si el sistema lo permite; si no, no pasa nada)
APPS="$HOME/.local/share/applications"
MIME="$HOME/.local/share/mime/packages"
mkdir -p "$APPS" "$MIME" 2>/dev/null || true
cat > "$MIME/brakvo.xml" <<'XML' 2>/dev/null || true
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="text/x-brakvo">
    <comment>Programa Brakvo</comment>
    <glob pattern="*.brakvo"/>
  </mime-type>
</mime-info>
XML
cat > "$APPS/brakvo.desktop" <<DESKTOP 2>/dev/null || true
[Desktop Entry]
Type=Application
Name=Brakvo
Comment=Ejecutar programa Brakvo
Exec=$BIN_DIR/brakvo ejecutar %f
Terminal=true
MimeType=text/x-brakvo;
Categories=Development;
DESKTOP
command -v update-mime-database >/dev/null 2>&1 && update-mime-database "$HOME/.local/share/mime" >/dev/null 2>&1 || true
command -v xdg-mime >/dev/null 2>&1 && xdg-mime default brakvo.desktop text/x-brakvo >/dev/null 2>&1 || true
# Ejemplo, sin sobrescribir
if [ -d "$HOME/Desktop" ] && [ ! -f "$HOME/Desktop/hola.brakvo" ]; then
  cp ./hola.brakvo "$HOME/Desktop/hola.brakvo"
elif [ ! -f "$HOME/hola.brakvo" ]; then
  cp ./hola.brakvo "$HOME/hola.brakvo"
fi
echo "Brakvo quedo instalado en: $BIN_DIR/brakvo"
echo
echo "Prueba ahora mismo:"
"$BIN_DIR/brakvo" ejecutar ./hola.brakvo
echo
if [ -d "$HOME/Desktop" ] && [ ! -f "$HOME/Desktop/Brakvo-Facil.html" ]; then cp ./Brakvo-Facil.html "$HOME/Desktop/Brakvo-Facil.html"; fi
echo "PRINCIPIANTE: doble clic en Brakvo-Facil.html (editor visual, sin terminal), o abrelo desde esta carpeta."
echo "Como usarlo:"
echo "  Abre una terminal NUEVA y escribe:  brakvo ejecutar hola.brakvo"
echo "  Curso gratis: https://brakvo.pages.dev/aprende.html"
