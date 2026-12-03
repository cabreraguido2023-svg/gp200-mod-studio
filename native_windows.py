#!/usr/bin/env python3
"""Windows native launcher for Live Studio (runs local server + app window)."""
import ctypes
import os
import shutil
import subprocess
import sys
import threading
import time
import traceback
import urllib.request
import webbrowser

PORT = int(os.environ.get("GP200_PORT", "18420"))
URL = f"http://127.0.0.1:{PORT}/"


def _app_data_dir() -> str:
    base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
    path = os.path.join(base, "LiveStudio")
    os.makedirs(path, exist_ok=True)
    return path


def _setup_windowed_stdio() -> str:
    log_path = os.path.join(_app_data_dir(), "livestudio.log")
    if sys.stdout is None or sys.stderr is None:
        try:
            f = open(log_path, "a", encoding="utf-8", buffering=1)
            if sys.stdout is None:
                sys.stdout = f
            if sys.stderr is None:
                sys.stderr = f
        except Exception:
            devnull = open(os.devnull, "w", encoding="utf-8")
            if sys.stdout is None:
                sys.stdout = devnull
            if sys.stderr is None:
                sys.stderr = devnull
    return log_path


def _msgbox(title: str, text: str, flags: int = 0x10):
    try:
        ctypes.windll.user32.MessageBoxW(0, str(text), str(title), flags)
    except Exception:
        pass


def _resource_root() -> str:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.abspath(__file__))


def _wait_health(timeout: float = 10.0) -> bool:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=0.8) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.18)
    return False


def _find_chromium_app_browser() -> str | None:
    local = os.environ.get("LOCALAPPDATA", "")
    candidates = [
        shutil.which("msedge"),
        shutil.which("chrome"),
        shutil.which("brave"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.join(local, r"Google\Chrome\Application\chrome.exe") if local else None,
        r"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe",
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def _launch_ui(wait_for_close: bool) -> None:
    browser = _find_chromium_app_browser()
    if browser:
        profile_dir = os.path.join(_app_data_dir(), "WebProfile")
        os.makedirs(profile_dir, exist_ok=True)
        proc = subprocess.Popen([
            browser,
            f"--app={URL}",
            f"--user-data-dir={profile_dir}",
            "--window-size=1360,860",
            "--no-first-run",
            "--no-default-browser-check",
        ])
        if wait_for_close:
            try:
                proc.wait()
            except KeyboardInterrupt:
                pass
    else:
        webbrowser.open(URL)
        if wait_for_close:
            try:
                while True:
                    time.sleep(1.0)
            except KeyboardInterrupt:
                pass


def main():
    log_path = _setup_windowed_stdio()

    # If Live Studio is already running, just open a window pointing to it
    if _wait_health(0.45):
        _launch_ui(wait_for_close=False)
        return

    root = _resource_root()
    os.chdir(root)
    if root not in sys.path:
        sys.path.insert(0, root)

    server_err: list[str] = []

    def _run_server():
        try:
            import app as gp_app
            gp_app.main()
        except Exception:
            err = traceback.format_exc()
            server_err.append(err)
            try:
                sys.stderr.write(err + "\n")
                sys.stderr.flush()
            except Exception:
                pass

    t = threading.Thread(target=_run_server, daemon=True)
    t.start()

    if not _wait_health(15.0):
        detail = server_err[0].strip().splitlines()[-1] if server_err else f"No respondió http://127.0.0.1:{PORT}/api/health"
        _msgbox(
            "Live Studio - Error de inicio",
            f"No se pudo iniciar el servidor local de Live Studio.\n\nDetalle: {detail}\n\nLog: {log_path}",
        )
        sys.exit(1)

    _launch_ui(wait_for_close=True)


if __name__ == "__main__":
    main()
