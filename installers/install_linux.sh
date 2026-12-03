#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$HOME/.local/share/live-studio"
BIN_DIR="$HOME/.local/bin"
DESKTOP_DIR="$HOME/.local/share/applications"
REPO_URL="https://github.com/livestage-labs/gp200-mod-studio.git"

echo "=========================================="
echo "   Live Studio · Instalador para Linux"
echo "=========================================="

command -v python3 >/dev/null 2>&1 || { echo "Error: necesitás python3 instalado."; exit 1; }
command -v git >/dev/null 2>&1 || { echo "Error: necesitás git instalado."; exit 1; }

mkdir -p "$BIN_DIR" "$DESKTOP_DIR"

if [ -d "$APP_DIR/.git" ]; then
  echo "→ Actualizando Live Studio en $APP_DIR..."
  git -C "$APP_DIR" pull --ff-only
else
  echo "→ Descargando Live Studio en $APP_DIR..."
  rm -rf "$APP_DIR"
  git clone --depth 1 "$REPO_URL" "$APP_DIR"
fi

cat > "$BIN_DIR/live-studio" <<'EOF'
#!/usr/bin/env bash
cd "$HOME/.local/share/live-studio"
exec python3 app.py "$@"
EOF
chmod +x "$BIN_DIR/live-studio"

cat > "$DESKTOP_DIR/live-studio.desktop" <<EOF
[Desktop Entry]
Name=Live Studio
Comment=Editor profesional para Valeton GP-200 (Stock y MX42/MX43)
Exec=$BIN_DIR/live-studio
Icon=$APP_DIR/web/icon.svg
Terminal=false
Type=Application
Categories=AudioVideo;Audio;Music;
EOF

echo "✓ Live Studio instalado correctamente."
echo "  Podés abrirlo desde tu menú de aplicaciones o ejecutando: live-studio"
