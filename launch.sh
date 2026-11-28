#!/usr/bin/env bash
set -euo pipefail

DIR="$HOME/Proyectos/gp200-linux-editor"
PORT="${GP200_PORT:-18420}"
URL="http://127.0.0.1:${PORT}"

if ! curl -fsS "${URL}/api/health" >/dev/null 2>&1; then
  if systemctl --user list-unit-files gp200-mod-studio.service >/dev/null 2>&1; then
    systemctl --user start gp200-mod-studio.service
  else
    setsid -f python3 "${DIR}/app.py" > "${DIR}/server.log" 2>&1 < /dev/null
  fi
  for _ in $(seq 1 30); do
    if curl -fsS "${URL}/api/health" >/dev/null 2>&1; then
      break
    fi
    sleep 0.15
  done
fi

# Prefer native GTK3 + WebKit2GTK desktop app (zero Chrome!) unless --browser is passed
if [[ "${1:-}" != "--browser" ]] && python3 -c "import gi; gi.require_version('Gtk','3.0'); gi.require_version('WebKit2','4.1')" 2>/dev/null; then
  exec python3 "${DIR}/native_linux.py"
fi

for browser in google-chrome-stable google-chrome chromium chromium-browser brave; do
  if command -v "$browser" >/dev/null 2>&1; then
    exec "$browser" --app="${URL}" --class=gp200-mod-studio
  fi
done

exec xdg-open "${URL}"
