#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$HOME/.local/share/live-studio"
BIN_DIR="$HOME/.local/bin"
DESKTOP_DIR="$HOME/.local/share/applications"
ICON_DIR="$HOME/.local/share/icons/hicolor/scalable/apps"
REPO_URL="https://github.com/livestage-labs/Live-Studio.git"
TAR_URL="https://github.com/livestage-labs/Live-Studio/archive/refs/heads/main.tar.gz"

echo "=========================================="
echo "   Live Studio · Instalador para Linux"
echo "=========================================="

if [[ "${1:-}" == "--uninstall" ]]; then
  echo "→ Desinstalando Live Studio..."
  rm -rf "$APP_DIR"
  rm -f "$BIN_DIR/live-studio" "$DESKTOP_DIR/live-studio.desktop" "$ICON_DIR/live-studio.svg"
  command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$DESKTOP_DIR" >/dev/null 2>&1 || true
  echo "✓ Live Studio desinstalado."
  exit 0
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: necesitás Python 3 instalado (python3)."
  echo "  Ubuntu/Debian: sudo apt install python3"
  echo "  Arch/Manjaro:  sudo pacman -S python"
  echo "  Fedora:        sudo dnf install python3"
  exit 1
fi

mkdir -p "$BIN_DIR" "$DESKTOP_DIR" "$ICON_DIR"

if command -v git >/dev/null 2>&1; then
  if [ -d "$APP_DIR/.git" ]; then
    echo "→ Actualizando Live Studio en $APP_DIR..."
    if ! (git -C "$APP_DIR" -c http.version=HTTP/1.1 fetch --depth 1 origin main && git -C "$APP_DIR" reset --hard origin/main); then
      echo "→ Re-clonando copia limpia..."
      rm -rf "$APP_DIR"
      git -c http.version=HTTP/1.1 clone --depth 1 --branch main "$REPO_URL" "$APP_DIR"
    fi
  else
    echo "→ Descargando Live Studio en $APP_DIR..."
    rm -rf "$APP_DIR"
    git -c http.version=HTTP/1.1 clone --depth 1 --branch main "$REPO_URL" "$APP_DIR"
  fi
else
  echo "→ Descargando Live Studio (sin git) en $APP_DIR..."
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "$TMP_DIR"' EXIT
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$TAR_URL" -o "$TMP_DIR/live-studio.tar.gz"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$TMP_DIR/live-studio.tar.gz" "$TAR_URL"
  else
    echo "Error: necesitás git, curl o wget para descargar Live Studio."
    exit 1
  fi
  tar -xzf "$TMP_DIR/live-studio.tar.gz" -C "$TMP_DIR"
  EXTRACTED="$(find "$TMP_DIR" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
  rm -rf "$APP_DIR"
  mv "$EXTRACTED" "$APP_DIR"
fi

chmod +x "$APP_DIR/launch.sh" "$APP_DIR/app.py"
[ -f "$APP_DIR/native_linux.py" ] && chmod +x "$APP_DIR/native_linux.py"

if [ -f "$APP_DIR/web/icon.svg" ]; then
  cp -f "$APP_DIR/web/icon.svg" "$ICON_DIR/live-studio.svg"
fi

cat > "$BIN_DIR/live-studio" <<'EOF'
#!/usr/bin/env bash
exec "$HOME/.local/share/live-studio/launch.sh" "$@"
EOF
chmod +x "$BIN_DIR/live-studio"

cat > "$DESKTOP_DIR/live-studio.desktop" <<EOF
[Desktop Entry]
Version=1.0
Name=Live Studio
Comment=Editor profesional para Valeton GP-200 (Stock y MX42/MX43)
Exec=$BIN_DIR/live-studio
Icon=live-studio
StartupWMClass=live-studio
Terminal=false
Type=Application
Categories=AudioVideo;Audio;Music;
Keywords=Valeton;GP-200;Guitar;MIDI;Pedal;Effects;
EOF

command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$DESKTOP_DIR" >/dev/null 2>&1 || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -f -t "$HOME/.local/share/icons/hicolor" >/dev/null 2>&1 || true

echo ""
echo "✓ Live Studio instalado correctamente."
echo "  • Menú de aplicaciones: buscá «Live Studio»"
echo "  • Terminal:             live-studio"
if [[ ":$PATH:" != *":$BIN_DIR:"* ]]; then
  echo ""
  echo "Nota: $BIN_DIR no está en tu PATH actual. Podés ejecutarlo con:"
  echo "  $BIN_DIR/live-studio"
  echo "O agregar esta línea a ~/.bashrc / ~/.zshrc:"
  echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
fi
