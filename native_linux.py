#!/usr/bin/env python3
"""Native Linux Desktop Window for GP-200 Mod Studio (GTK3 + WebKit2GTK 4.1, Wayland/Hyprland ready)."""
import os
import signal
import subprocess
import sys
import time
import urllib.request

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
try:
    gi.require_version("WebKit2", "4.1")
except ValueError:
    gi.require_version("WebKit2", "4.0")
from gi.repository import Gdk, Gio, GLib, Gtk, WebKit2  # noqa: E402

APP_ID = "live-studio"
APP_TITLE = "Live Studio"
PORT = int(os.environ.get("GP200_PORT", "18420"))
BASE_URL = f"http://127.0.0.1:{PORT}/"
DATA_DIR = os.path.expanduser("~/.local/share/live-studio/webkit")
PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
ICON_CANDIDATES = [
    os.path.expanduser("~/.local/share/icons/hicolor/scalable/apps/live-studio.svg"),
    os.path.join(PROJECT_DIR, "web", "icon.svg"),
    os.path.expanduser("~/.local/share/icons/hicolor/scalable/apps/gp200-mod-studio.svg"),
]
ICON_PATH = next((p for p in ICON_CANDIDATES if os.path.isfile(p)), "")


def ensure_backend_running():
    def healthy() -> bool:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=1.0) as r:
                return r.status == 200
        except Exception:
            return False

    if healthy():
        return

    try:
        rc = subprocess.run(
            ["systemctl", "--user", "start", "gp200-mod-studio.service"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=3,
        ).returncode
    except Exception:
        rc = 1

    if rc != 0:
        subprocess.Popen(
            [sys.executable, os.path.join(PROJECT_DIR, "app.py")],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )

    for _ in range(40):
        if healthy():
            return
        time.sleep(0.12)


class Gp200Window(Gtk.ApplicationWindow):
    def __init__(self, app: Gtk.Application):
        super().__init__(application=app, title=APP_TITLE)
        self.set_default_size(1440, 860)
        self._is_fullscreen = False

        if os.path.isfile(ICON_PATH):
            try:
                self.set_icon_from_file(ICON_PATH)
            except Exception:
                pass

        # Dark background via Gtk.CssProvider (zero deprecation warnings, no white flash)
        css = Gtk.CssProvider()
        css.load_from_data(b"window { background-color: #000000; }")
        Gtk.StyleContext.add_provider_for_screen(
            Gdk.Screen.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )
        rgba = Gdk.RGBA()
        rgba.parse("#000000")

        os.makedirs(DATA_DIR, exist_ok=True)
        data_mgr = WebKit2.WebsiteDataManager(
            base_data_directory=os.path.join(DATA_DIR, "data"),
            base_cache_directory=os.path.join(DATA_DIR, "cache"),
        )
        ctx = WebKit2.WebContext.new_with_website_data_manager(data_mgr)
        ctx.set_cache_model(WebKit2.CacheModel.WEB_BROWSER)
        ctx.connect("download-started", self._on_download_started)

        settings = WebKit2.Settings()
        settings.set_enable_javascript(True)
        settings.set_enable_webgl(True)
        settings.set_enable_smooth_scrolling(True)
        settings.set_javascript_can_open_windows_automatically(True)
        settings.set_enable_developer_extras(True)

        ucm = WebKit2.UserContentManager()
        ucm.register_script_message_handler("setZoom")
        ucm.connect("script-message-received::setZoom", self._on_js_set_zoom)

        self.webview = WebKit2.WebView(web_context=ctx, user_content_manager=ucm)
        self.webview.set_settings(settings)
        self.webview.set_background_color(rgba)
        self.webview.connect("decide-policy", self._on_decide_policy)
        self.webview.connect("create", self._on_create_popup)

        self.add(self.webview)
        self.connect("key-press-event", self._on_key_press)
        self.webview.load_uri(BASE_URL)
        self.show_all()

    def _on_js_set_zoom(self, _ucm, js_result):
        try:
            val = js_result.get_js_value().to_double()
            if 0.65 <= val <= 1.5:
                self.webview.set_zoom_level(val)
        except Exception:
            pass

    def _step_zoom(self, delta_pct: int | None):
        if delta_pct is None:
            next_pct = 100
        else:
            cur_pct = round(self.webview.get_zoom_level() * 100 / 5) * 5
            next_pct = max(75, min(130, cur_pct + delta_pct))
        self.webview.set_zoom_level(next_pct / 100.0)
        try:
            self.webview.run_javascript(f"window.setPcUiScale && window.setPcUiScale({next_pct}, true);", None, None, None)
        except Exception:
            pass

    def _on_key_press(self, _win, event):
        keyval = event.keyval
        ctrl = bool(event.state & Gdk.ModifierType.CONTROL_MASK)
        if keyval == Gdk.KEY_F11:
            if self._is_fullscreen:
                self.unfullscreen()
            else:
                self.fullscreen()
            self._is_fullscreen = not self._is_fullscreen
            return True
        if keyval == Gdk.KEY_F5 or (ctrl and keyval in (Gdk.KEY_r, Gdk.KEY_R)):
            self.webview.reload_bypass_cache()
            return True
        if ctrl and keyval in (Gdk.KEY_plus, Gdk.KEY_equal, Gdk.KEY_KP_Add):
            self._step_zoom(5)
            return True
        if ctrl and keyval in (Gdk.KEY_minus, Gdk.KEY_underscore, Gdk.KEY_KP_Subtract):
            self._step_zoom(-5)
            return True
        if ctrl and keyval in (Gdk.KEY_0, Gdk.KEY_KP_0):
            self._step_zoom(None)
            return True
        if ctrl and keyval in (Gdk.KEY_q, Gdk.KEY_Q):
            self.close()
            return True
        return False

    def _on_decide_policy(self, _webview, decision, decision_type):
        if decision_type in (
            WebKit2.PolicyDecisionType.NAVIGATION_ACTION,
            WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION,
        ):
            nav = decision.get_navigation_action()
            uri = nav.get_request().get_uri() if nav else ""
            if uri and not uri.startswith((f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}", "about:", "blob:", "data:")):
                if decision_type == WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION:
                    subprocess.Popen(["xdg-open", uri], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    decision.ignore()
                    return True
        return False

    def _on_create_popup(self, _webview, navigation_action):
        uri = navigation_action.get_request().get_uri()
        if uri:
            subprocess.Popen(["xdg-open", uri], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return None

    def _on_download_started(self, _ctx, download):
        download.connect("decide-destination", self._on_decide_destination)

    def _on_decide_destination(self, download, suggested_filename):
        downloads_dir = os.path.expanduser("~/Descargas")
        if not os.path.isdir(downloads_dir):
            downloads_dir = os.path.expanduser("~/Downloads")
        if not os.path.isdir(downloads_dir):
            downloads_dir = os.path.expanduser("~")
        fname = suggested_filename or "gp200-export.bin"
        dest = os.path.join(downloads_dir, fname)
        # Avoid silent overwrite if same filename exists
        base, ext = os.path.splitext(dest)
        n = 1
        while os.path.exists(dest):
            dest = f"{base}_{n}{ext}"
            n += 1
        download.set_destination("file://" + dest)
        return True


class Gp200App(Gtk.Application):
    def __init__(self):
        super().__init__(application_id="com.gp200.modstudio", flags=Gio.ApplicationFlags.FLAGS_NONE)
        self.win = None

    def do_activate(self):
        if self.win is None:
            ensure_backend_running()
            self.win = Gp200Window(self)
        self.win.present()


def main():
    signal.signal(signal.SIGINT, signal.SIG_DFL)
    GLib.set_prgname(APP_ID)
    GLib.set_application_name(APP_TITLE)
    app = Gp200App()
    sys.exit(app.run(sys.argv))


if __name__ == "__main__":
    main()
