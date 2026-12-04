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

# Win32 DWM attributes for sleek Windows 10/11 native titlebar styling
_DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1 = 19
_DWMWA_USE_IMMERSIVE_DARK_MODE = 20
_DWMWA_WINDOW_CORNER_PREFERENCE = 33
_DWMWA_BORDER_COLOR = 34
_DWMWA_CAPTION_COLOR = 35
_DWMWA_TEXT_COLOR = 36
_DWMWCP_ROUND = 2

_CURRENT_WINDOW_STYLE = {"dark": True, "bg": "#0b0e14", "text": "#eef2ff", "accent": "#e11d48"}
_STYLE_LOCK = threading.Lock()


def _hex_to_colorref(hex_color: str, fallback: int = 0x00140E0B) -> int:
    s = str(hex_color or "").strip().lstrip("#")
    if len(s) == 3:
        s = "".join(c * 2 for c in s)
    if len(s) != 6:
        return fallback
    try:
        r = int(s[0:2], 16)
        g = int(s[2:4], 16)
        b = int(s[4:6], 16)
        return (b << 16) | (g << 8) | r
    except ValueError:
        return fallback


def _set_app_user_model_id() -> None:
    if os.name != "nt":
        return
    try:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("LiveStageLabs.LiveStudio")
    except Exception:
        pass


def _find_live_studio_hwnds() -> list[int]:
    if os.name != "nt":
        return []
    hwnds: list[int] = []
    try:
        user32 = ctypes.windll.user32
        WNDENUMPROC = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)

        def _cb(hwnd, _lparam):
            if not user32.IsWindowVisible(hwnd):
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value
            if "Live Studio" in title:
                cls_buf = ctypes.create_unicode_buffer(128)
                user32.GetClassNameW(hwnd, cls_buf, 128)
                cls = cls_buf.value
                if cls.startswith("Chrome_WidgetWin") or "Edge" in cls or "Mozilla" in cls or cls == "":
                    hwnds.append(int(hwnd))
            return True

        user32.EnumWindows(WNDENUMPROC(_cb), 0)
    except Exception:
        pass
    return hwnds


def _apply_dwm_style_to_hwnd(hwnd: int, style: dict) -> bool:
    if os.name != "nt" or not hwnd:
        return False
    try:
        dwmapi = ctypes.windll.dwmapi
        dark_val = ctypes.c_int(1 if style.get("dark", True) else 0)
        hr = dwmapi.DwmSetWindowAttribute(
            ctypes.c_void_p(hwnd),
            ctypes.c_uint(_DWMWA_USE_IMMERSIVE_DARK_MODE),
            ctypes.byref(dark_val),
            ctypes.sizeof(dark_val),
        )
        if hr != 0:
            dwmapi.DwmSetWindowAttribute(
                ctypes.c_void_p(hwnd),
                ctypes.c_uint(_DWMWA_USE_IMMERSIVE_DARK_MODE_BEFORE_20H1),
                ctypes.byref(dark_val),
                ctypes.sizeof(dark_val),
            )

        # Windows 11 22000+ custom caption, text, accent border & rounded corners
        caption_cr = ctypes.c_uint(_hex_to_colorref(style.get("bg", "#0b0e14"), 0x00140E0B))
        text_cr = ctypes.c_uint(_hex_to_colorref(style.get("text", "#eef2ff"), 0x00FFF2EE))
        border_cr = ctypes.c_uint(_hex_to_colorref(style.get("accent", "#e11d48"), 0x00481DE1))
        corner = ctypes.c_int(_DWMWCP_ROUND)

        for attr, val in (
            (_DWMWA_CAPTION_COLOR, caption_cr),
            (_DWMWA_TEXT_COLOR, text_cr),
            (_DWMWA_BORDER_COLOR, border_cr),
            (_DWMWA_WINDOW_CORNER_PREFERENCE, corner),
        ):
            try:
                dwmapi.DwmSetWindowAttribute(
                    ctypes.c_void_p(hwnd),
                    ctypes.c_uint(attr),
                    ctypes.byref(val),
                    ctypes.sizeof(val),
                )
            except Exception:
                pass
        return True
    except Exception:
        return False


def _apply_dwm_style_all(style: dict | None = None) -> int:
    if os.name != "nt":
        return 0
    with _STYLE_LOCK:
        if style is not None:
            _CURRENT_WINDOW_STYLE.update(style)
        snap = dict(_CURRENT_WINDOW_STYLE)
    hwnds = _find_live_studio_hwnds()
    applied = 0
    for h in hwnds:
        if _apply_dwm_style_to_hwnd(h, snap):
            applied += 1
    return applied


def _start_titlebar_watcher(duration: float = 14.0) -> None:
    if os.name != "nt":
        return

    def _watch():
        deadline = time.monotonic() + duration
        styled_once = False
        while time.monotonic() < deadline:
            count = _apply_dwm_style_all()
            if count > 0:
                if not styled_once:
                    styled_once = True
                    # Re-apply once more shortly after Chromium finishes painting its frame
                    time.sleep(0.45)
                    _apply_dwm_style_all()
                    return
            time.sleep(0.22)

    threading.Thread(target=_watch, daemon=True).start()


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
        _start_titlebar_watcher(16.0)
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
    _set_app_user_model_id()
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
            if hasattr(gp_app, "register_window_style_callback"):
                gp_app.register_window_style_callback(_apply_dwm_style_all)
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
