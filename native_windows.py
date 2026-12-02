#!/usr/bin/env python3
"""Windows native launcher for GP-200 Mod Studio (runs local server + app window)."""
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

PORT = int(os.environ.get("GP200_PORT", "18420"))
URL = f"http://127.0.0.1:{PORT}/"


def _resource_root() -> str:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


def _wait_health(timeout: float = 10.0) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=1.0) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.2)
    return False


def _find_chromium_app_browser() -> str | None:
    candidates = [
        shutil.which("msedge"),
        shutil.which("chrome"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def main():
    root = _resource_root()
    os.chdir(root)
    if root not in sys.path:
        sys.path.insert(0, root)

    import app as gp_app

    t = threading.Thread(target=gp_app.main, daemon=True)
    t.start()

    if not _wait_health(12.0):
        print("Error: no pudo iniciar el servidor local de GP-200 Mod Studio.")
        sys.exit(1)

    browser = _find_chromium_app_browser()
    if browser:
        profile_dir = os.path.join(os.environ.get("LOCALAPPDATA", root), "GP200ModStudio", "WebProfile")
        os.makedirs(profile_dir, exist_ok=True)
        proc = subprocess.Popen([
            browser,
            f"--app={URL}",
            f"--user-data-dir={profile_dir}",
            "--window-size=1360,860",
        ])
        try:
            proc.wait()
        except KeyboardInterrupt:
            pass
    else:
        webbrowser.open(URL)
        print(f"GP-200 Mod Studio corriendo en {URL} (Ctrl+C para cerrar)")
        try:
            while True:
                time.sleep(1.0)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
