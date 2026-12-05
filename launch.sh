#!/usr/bin/env bash
set -euo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}" 2>/dev/null || echo "${BASH_SOURCE[0]}")"
DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"
PORT="${GP200_PORT:-18420}"
URL="http://127.0.0.1:${PORT}"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/live-studio"
LOG_FILE="${STATE_DIR}/server.log"

mkdir -p "$STATE_DIR"

is_healthy() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsS --max-time 1 "${URL}/api/health" >/dev/null 2>&1
  else
    python3 -c "import urllib.request; urllib.request.urlopen('${URL}/api/health', timeout=1)" >/dev/null 2>&1
  fi
}

if ! is_healthy; then
  if command -v systemctl >/dev/null 2>&1 && systemctl --user list-unit-files gp200-mod-studio.service >/dev/null 2>&1; then
    systemctl --user start gp200-mod-studio.service >/dev/null 2>&1 || true
  fi
  if ! is_healthy; then
    if command -v setsid >/dev/null 2>&1; then
      setsid -f python3 "${DIR}/app.py" > "${LOG_FILE}" 2>&1 < /dev/null
    else
      nohup python3 "${DIR}/app.py" > "${LOG_FILE}" 2>&1 < /dev/null &
    fi
  fi
  for _ in $(seq 1 40); do
    if is_healthy; then
      break
    fi
    sleep 0.15
  done
fi

if [[ "${1:-}" == "--server-only" ]]; then
  echo "Live Studio servidor activo en ${URL}"
  exit 0
fi

# Prefer native GTK3 + WebKit2GTK desktop app unless --browser is passed
if [[ "${1:-}" != "--browser" ]] && python3 -c "
import gi
gi.require_version('Gtk', '3.0')
try:
    gi.require_version('WebKit2', '4.1')
except ValueError:
    gi.require_version('WebKit2', '4.0')
from gi.repository import Gtk, WebKit2
" 2>/dev/null; then
  exec python3 "${DIR}/native_linux.py"
fi

# Fallback: clean app-mode Chromium/Chrome/Brave/Edge window
for browser in google-chrome-stable google-chrome chromium chromium-browser brave brave-browser vivaldi microsoft-edge; do
  if command -v "$browser" >/dev/null 2>&1; then
    exec "$browser" --app="${URL}" --class=live-studio
  fi
done

if command -v xdg-open >/dev/null 2>&1; then
  exec xdg-open "${URL}"
fi

echo "Abrí Live Studio en tu navegador: ${URL}"
