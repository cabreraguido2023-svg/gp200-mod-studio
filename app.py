#!/usr/bin/env python3
"""Local HTTP API + static server for GP-200 Linux Mod Studio (stdlib only)."""
import base64
import gzip
import html as html_mod
import json
import mimetypes
import os
import re
import sys
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

from gp200.bt_bridge import BtDiscoveryBridge
from gp200.device import Gp200Device
from gp200 import firmware as fw
from gp200 import fw_customizer as fw_custom
from gp200.remote import RemoteManager, is_local_client
from gp200.tone3000 import Tone3000Manager

BASE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "refs", "data")
WEB_DIR = os.path.join(BASE_DIR, "web")
ARTWORK_DIR = os.path.join(WEB_DIR, "assets", "Editor", "Data", "OfficialImages")
PORT = int(os.environ.get("GP200_PORT", "18420"))
HOST = os.environ.get("GP200_HOST", "0.0.0.0")

DEVICE = Gp200Device(DATA_DIR, artwork_root=ARTWORK_DIR)
T3K = Tone3000Manager(DEVICE.catalog)
REMOTE = RemoteManager(port=PORT)
BT_BRIDGE = BtDiscoveryBridge(PORT, REMOTE)
_SONGBOOK_LOCK = threading.Lock()
_RIFFS_LOCK = threading.Lock()
_WINDOW_STYLE_LOCK = threading.Lock()
_WINDOW_STYLE = {"dark": True, "bg": "#0b0e14", "text": "#eef2ff", "accent": "#e11d48"}
_WINDOW_STYLE_CALLBACKS = []
_COMPRESSIBLE_TYPES = ("application/json", "application/javascript", "text/", "image/svg+xml")


def register_window_style_callback(cb):
    with _WINDOW_STYLE_LOCK:
        if cb not in _WINDOW_STYLE_CALLBACKS:
            _WINDOW_STYLE_CALLBACKS.append(cb)
        snap = dict(_WINDOW_STYLE)
    try:
        cb(snap)
    except Exception:
        pass


def get_window_style():
    with _WINDOW_STYLE_LOCK:
        return dict(_WINDOW_STYLE)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        # Keep stdout clean; print only errors
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(fmt, *args)

    def _send_cors_headers(self):
        origin = self.headers.get("Origin")
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Credentials", "true")
        else:
            self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-GP200-Pin")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _maybe_gzip(self, data: bytes, ctype: str) -> tuple[bytes, bool]:
        if len(data) < 1024:
            return data, False
        if not any(ctype.startswith(p) for p in _COMPRESSIBLE_TYPES):
            return data, False
        ae = (self.headers.get("Accept-Encoding") or "").lower()
        if "gzip" not in ae:
            return data, False
        return gzip.compress(data, compresslevel=5), True

    def _send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        ctype = "application/json; charset=utf-8"
        body, is_gz = self._maybe_gzip(body, ctype)
        try:
            self.send_response(code)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype)
            if is_gz:
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_bytes(self, data: bytes, ctype: str, filename: str | None = None, cache: bool = False):
        data, is_gz = self._maybe_gzip(data, ctype)
        try:
            self.send_response(200)
            self._send_cors_headers()
            self.send_header("Content-Type", ctype)
            if is_gz:
                self.send_header("Content-Encoding", "gzip")
                self.send_header("Vary", "Accept-Encoding")
            self.send_header("Content-Length", str(len(data)))
            if filename:
                safe_fn = re.sub(r'["\\\r\n]', "_", filename)
                self.send_header("Content-Disposition", f'attachment; filename="{safe_fn}"')
            self.send_header("Cache-Control", "public, max-age=86400" if cache else "no-store")
            self.end_headers()
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _client_ip(self) -> str:
        return self.client_address[0] if self.client_address else ""

    def _is_local(self) -> bool:
        return is_local_client(self._client_ip())

    def _check_remote_access(self, path: str, qs: dict) -> bool:
        """Localhost and LAN/Hotspot mobile clients connect directly without requiring a PIN."""
        if self._is_local():
            return True
        if not REMOTE.enabled:
            self._send_json({"error": "Control Móvil Wi-Fi desactivado en el editor de PC."}, 403)
            return False
        return True

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        try:
            if not self._check_remote_access(path, qs):
                return
            if path == "/api/health":
                return self._send_json({"ok": True, "connected": DEVICE.connected})
            if path == "/manifest.webmanifest":
                st = get_window_style()
                bg = st.get("bg") or "#0b0e14"
                manifest = {
                    "name": "Live Studio",
                    "short_name": "Live Studio",
                    "start_url": "/",
                    "display": "standalone",
                    "background_color": bg,
                    "theme_color": bg,
                    "icons": [
                        {"src": "/icon.svg", "sizes": "any", "type": "image/svg+xml"}
                    ],
                }
                return self._send_bytes(
                    json.dumps(manifest).encode("utf-8"),
                    "application/manifest+json; charset=utf-8",
                )
            if path == "/api/remote/status":
                if not self._is_local():
                    return self._send_json({"enabled": REMOTE.enabled, "localIp": REMOTE.status()["localIp"]})
                st = REMOTE.status()
                st["btBridge"] = BT_BRIDGE.info()
                return self._send_json(st)
            if path == "/api/sync/version":
                since = int(qs.get("since", ["0"])[0])
                return self._send_json(DEVICE.get_sync_update(since=since))
            if path == "/api/catalog":
                return self._send_json(DEVICE.catalog.export_families_summary())
            if path == "/api/state":
                return self._send_json(DEVICE.get_full_state())
            if path == "/api/poll":
                return self._send_json(DEVICE.poll_live_state())
            if path == "/api/nam/slots":
                return self._send_json({"slots": DEVICE.list_nam_slots()})
            if path == "/api/ir/slots":
                return self._send_json(DEVICE.list_user_irs())
            if path == "/api/scenes/export":
                fname, data = DEVICE.export_scene_bundle()
                return self._send_bytes(data, "application/json; charset=utf-8", filename=fname)
            if path == "/api/scenes/footswitches":
                return self._send_json(DEVICE.get_scene_footswitches())
            if path == "/api/settings":
                return self._send_json(DEVICE.get_settings())
            if path == "/api/library":
                start = int(qs.get("start", ["0"])[0])
                count = int(qs.get("count", ["32"])[0])
                return self._send_json({"presets": DEVICE.read_library_range(start, count)})
            if path == "/api/presets/names":
                refresh = qs.get("refresh", ["0"])[0] in ("1", "true")
                start = int(qs["start"][0]) if "start" in qs else None
                count = int(qs["count"][0]) if "count" in qs else None
                return self._send_json(DEVICE.get_preset_names(refresh=refresh, start=start, count=count))
            if path == "/api/offline/list":
                return self._send_json(DEVICE.list_offline_presets())
            if path == "/api/offline/read":
                fn = qs.get("filename", [""])[0]
                return self._send_json(DEVICE.read_offline_preset_dict(fn))
            if path == "/api/songbook":
                sb_file = os.path.join(os.path.expanduser("~"), "Documentos", "GP200", "songbook.json")
                if not os.path.isfile(sb_file):
                    return self._send_json({"songs": [], "setlists": [], "path": sb_file})
                with open(sb_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                songs = data.get("songs", []) if isinstance(data, dict) else (data if isinstance(data, list) else [])
                setlists = data.get("setlists", []) if isinstance(data, dict) else []
                return self._send_json({"songs": songs, "setlists": setlists, "path": sb_file})
            if path == "/api/riffs":
                riffs_dir = os.path.join(os.path.expanduser("~"), "Documentos", "GP200", "riffs")
                idx_file = os.path.join(riffs_dir, "riffs.json")
                if not os.path.isfile(idx_file):
                    return self._send_json({"riffs": [], "dir": riffs_dir})
                with _RIFFS_LOCK:
                    with open(idx_file, "r", encoding="utf-8") as f:
                        items = json.load(f)
                if not isinstance(items, list):
                    items = []
                items = [it for it in items if os.path.isfile(os.path.join(riffs_dir, os.path.basename(str(it.get("filename", "")))))]
                return self._send_json({"riffs": items, "dir": riffs_dir})
            if path == "/api/riffs/file":
                riffs_dir = os.path.join(os.path.expanduser("~"), "Documentos", "GP200", "riffs")
                fn = os.path.basename(qs.get("name", [""])[0])
                if not fn or fn.startswith("."):
                    return self._send_json({"error": "Archivo inválido"}, 400)
                fp = os.path.join(riffs_dir, fn)
                if not os.path.isfile(fp):
                    return self._send_json({"error": "Riff no encontrado"}, 404)
                ctype, _ = mimetypes.guess_type(fp)
                if not ctype:
                    ctype = "audio/webm" if fn.endswith(".webm") else ("audio/ogg" if fn.endswith(".ogg") else "audio/wav")
                with open(fp, "rb") as f:
                    raw = f.read()
                return self._send_bytes(raw, ctype, cache=True)
            if path == "/api/mobile/version":
                import hashlib

                def _file_sha(p: str) -> str:
                    if not os.path.isfile(p):
                        return ""
                    h = hashlib.sha256()
                    with open(p, "rb") as f:
                        for chunk in iter(lambda: f.read(65536), b""):
                            h.update(chunk)
                    return h.hexdigest()[:12]

                ui_h = hashlib.sha256()
                for rel_f in ("mobile.html", "pedal-art.js", "songbook.js", "cloud-sync.js", "icon.svg"):
                    fp = os.path.join(WEB_DIR, rel_f)
                    if os.path.isfile(fp):
                        with open(fp, "rb") as f:
                            ui_h.update(f.read())
                apk_path = os.path.join(BASE_DIR, "GP200-Mod-Studio.apk")
                if not os.path.isfile(apk_path):
                    apk_path = os.path.join(BASE_DIR, "android-app", "app", "build", "outputs", "apk", "debug", "app-debug.apk")
                apk_exists = os.path.isfile(apk_path)
                apk_vc = 0
                apk_vn = ""
                gradle_path = os.path.join(BASE_DIR, "android-app", "app", "build.gradle.kts")
                if os.path.isfile(gradle_path):
                    try:
                        with open(gradle_path, "r", encoding="utf-8") as gf:
                            gtxt = gf.read()
                        m_vc = re.search(r"versionCode\s*=\s*(\d+)", gtxt)
                        m_vn = re.search(r'versionName\s*=\s*"([^"]+)"', gtxt)
                        if m_vc:
                            apk_vc = int(m_vc.group(1))
                        if m_vn:
                            apk_vn = m_vn.group(1)
                    except Exception:
                        pass
                return self._send_json(
                    {
                        "uiHash": ui_h.hexdigest()[:12],
                        "apkReady": apk_exists,
                        "apkHash": _file_sha(apk_path) if apk_exists else "",
                        "apkSize": os.path.getsize(apk_path) if apk_exists else 0,
                        "apkMtime": int(os.path.getmtime(apk_path)) if apk_exists else 0,
                        "apkVersionCode": apk_vc,
                        "apkVersionName": apk_vn,
                    }
                )
            if path == "/api/mobile/catalog.js":
                cat_json = json.dumps(DEVICE.catalog.export_families_summary(), ensure_ascii=False)
                js = f"window.__EMBEDDED_CATALOG__ = {cat_json};\n"
                return self._send_bytes(js.encode("utf-8"), "application/javascript; charset=utf-8")
            if path == "/api/mobile/apk":
                apk_path = os.path.join(BASE_DIR, "GP200-Mod-Studio.apk")
                if not os.path.isfile(apk_path):
                    apk_path = os.path.join(BASE_DIR, "android-app", "app", "build", "outputs", "apk", "debug", "app-debug.apk")
                if not os.path.isfile(apk_path):
                    return self._send_json({"error": "APK aún no compilado."}, 404)
                with open(apk_path, "rb") as f:
                    return self._send_bytes(
                        f.read(),
                        "application/vnd.android.package-archive",
                        filename="GP200-Mod-Studio.apk",
                    )
            if path == "/api/mobile/offline-app":
                with open(os.path.join(WEB_DIR, "mobile.html"), "r", encoding="utf-8") as f:
                    html = f.read()
                icon_b64 = ""
                icon_path = os.path.join(WEB_DIR, "icon.svg")
                if os.path.isfile(icon_path):
                    with open(icon_path, "rb") as f:
                        icon_b64 = "data:image/svg+xml;base64," + base64.b64encode(f.read()).decode("ascii")
                cat_json = json.dumps(DEVICE.catalog.export_families_summary(), ensure_ascii=False).replace("</", "<\\/")
                host_hdr = self.headers.get("Host") or ""
                if not host_hdr or host_hdr.startswith(("127.", "localhost")):
                    host_hdr = f"{REMOTE.status()['localIp']}:{PORT}"
                pc_info = json.dumps(
                    {
                        "baseUrl": f"http://{host_hdr}",
                        "pin": REMOTE.pin,
                        "standalone": True,
                        "iconDataUrl": icon_b64,
                    },
                    ensure_ascii=False,
                ).replace("</", "<\\/")
                pedal_art_js = ""
                pa_path = os.path.join(WEB_DIR, "pedal-art.js")
                if os.path.isfile(pa_path):
                    with open(pa_path, "r", encoding="utf-8") as f:
                        pedal_art_js = f.read().replace("</", "<\\/")
                songbook_js = ""
                sb_path = os.path.join(WEB_DIR, "songbook.js")
                if os.path.isfile(sb_path):
                    with open(sb_path, "r", encoding="utf-8") as f:
                        songbook_js = f.read().replace("</", "<\\/")
                inject = (
                    f"<script>window.__EMBEDDED_CATALOG__={cat_json};"
                    f"window.__PC_SERVER__={pc_info};</script>\n"
                    f"<script>{pedal_art_js}</script>\n"
                    f"<script>{songbook_js}</script>\n</head>"
                )
                bundled = (
                    html.replace("</head>", inject, 1)
                    .replace('<script src="/pedal-art.js" onerror="void 0"></script>', "")
                    .replace('<script src="/songbook.js" onerror="void 0"></script>', "")
                )
                if icon_b64:
                    bundled = bundled.replace('src="/icon.svg"', f'src="{icon_b64}"').replace('href="/icon.svg"', f'href="{icon_b64}"')
                return self._send_bytes(
                    bundled.encode("utf-8"),
                    "text/html; charset=utf-8",
                    filename="GP200-Studio-Offline.html",
                )
            if path == "/api/preset/export":
                fname, data = DEVICE.export_active_prst()
                return self._send_bytes(data, "application/octet-stream", filename=fname)
            if path == "/api/firmware/local":
                return self._send_json(fw.list_local_firmware())
            if path == "/api/firmware/updates":
                return self._send_json(fw.check_goaltoday_updates())
            if path == "/api/firmware/custom/status":
                return self._send_json(fw_custom.get_status())
            if path == "/api/firmware/custom/preview":
                theme = qs.get("theme", ["glyph"])[0]
                tint = qs.get("tint", ["#d71921"])[0]
                sc = int(qs.get("saveColor", ["2"])[0])
                bstyle = qs.get("blockStyle", ["stock"])[0]
                screen = qs.get("screen", ["play"])[0]
                fs_raw = qs.get("fsColors", [""])[0]
                fs_list = [x.strip() for x in fs_raw.split(",")] if fs_raw else None
                png = fw_custom.render_preview_png(theme=theme, tint_hex=tint, save_color=sc, block_style=bstyle, screen=screen, fs_colors=fs_list)
                return self._send_bytes(png, "image/png", cache=False)
            if path == "/api/firmware/custom/download":
                fn = os.path.basename(qs.get("name", [""])[0])
                fp = os.path.join(fw.MOD_DIR, fn)
                if not fn.lower().endswith(".bin") or not os.path.isfile(fp):
                    return self._send_json({"error": "Archivo .bin no encontrado"}, 404)
                with open(fp, "rb") as bf:
                    return self._send_bytes(bf.read(), "application/octet-stream", filename=fn)
            if path == "/api/nam/library":
                only_compat = qs.get("compatible", ["0"])[0] in ("1", "true")
                return self._send_json({"files": T3K.list_local_library(only_compatible=only_compat), "dir": T3K.status()["libraryDir"]})
            if path == "/api/tone3000/status":
                return self._send_json(T3K.status())
            if path == "/api/tone3000/callback":
                ok, msg = T3K.handle_callback(qs)
                safe_msg = html_mod.escape(str(msg))
                html = f"""<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>TONE3000 · GP-200 Mod Studio</title>
                <style>body{{background:#000;color:#f2f2f2;font-family:Space Grotesk,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;}}
                .box{{background:#0e0e0e;border:1px solid #2a2a2a;border-radius:24px;padding:28px 32px;max-width:460px;text-align:center;}}
                h2{{margin:0 0 10px;}}p{{color:#8c8c8c;line-height:1.5;}}a{{display:inline-block;margin-top:16px;padding:10px 20px;border-radius:999px;background:#f2f2f2;color:#000;text-decoration:none;font-weight:700;}}</style></head>
                <body><div class="box"><h2>{'✓ Listo' if ok else 'Error TONE3000'}</h2><p>{safe_msg}</p><a href="http://127.0.0.1:{PORT}/">Volver a GP-200 Mod Studio</a></div>
                <script>try{{if(window.opener){{window.opener.postMessage({{type:'t3k-callback',ok:{'true' if ok else 'false'}}},'*');setTimeout(()=>window.close(),1200);}}}}catch(e){{}}</script></body></html>"""
                return self._send_bytes(html.encode("utf-8"), "text/html; charset=utf-8")
            if path == "/api/tone3000/browse":
                mode = qs.get("mode", ["trending"])[0]
                query = qs.get("query", [""])[0]
                gear = qs.get("gear", ["all"])[0]
                page = int(qs.get("page", ["1"])[0])
                only_lite = qs.get("only_lite", ["1"])[0] in ("1", "true")
                return self._send_json(T3K.browse_tones(mode=mode, query=query, gear=gear, page=page, only_lite=only_lite))
            if path == "/api/tone3000/models":
                tone_id = qs.get("tone_id", [""])[0]
                only_lite = qs.get("only_lite", ["1"])[0] in ("1", "true")
                return self._send_json(T3K.get_tone_models(tone_id, only_a2_lite=only_lite))
            if path.startswith("/firmware/patcher/"):
                fname = os.path.basename(unquote(path[len("/firmware/patcher/") :]))
                full = os.path.join(fw.PATCHER_DIR, fname)
                if not os.path.isfile(full):
                    return self._send_json({"error": "Patcher no encontrado."}, 404)
                with open(full, "rb") as f:
                    return self._send_bytes(f.read(), "text/html; charset=utf-8")
            if path.startswith("/artwork/"):
                rel_art = unquote(path[len("/artwork/") :]).lstrip("/")
                full = os.path.normpath(os.path.join(ARTWORK_DIR, rel_art))
                if not full.startswith(ARTWORK_DIR) or not os.path.isfile(full):
                    return self._send_json({"error": "Artwork not found"}, 404)
                ctype, _ = mimetypes.guess_type(full)
                with open(full, "rb") as f:
                    return self._send_bytes(f.read(), ctype or "image/png", cache=True)

            # Static files from web/
            if path in ("/mobile", "/mobile/"):
                rel = "mobile.html"
            elif path == "/favicon.ico":
                rel = "icon.svg"
            elif path in ("/", ""):
                rel = "index.html" if self._is_local() else "mobile.html"
            else:
                rel = path.lstrip("/")
            full = os.path.normpath(os.path.join(WEB_DIR, rel))
            if not full.startswith(WEB_DIR) or not os.path.isfile(full):
                return self._send_json({"error": "Not found"}, 404)
            ctype, _ = mimetypes.guess_type(full)
            with open(full, "rb") as f:
                return self._send_bytes(f.read(), ctype or "application/octet-stream")
        except FileNotFoundError as e:
            return self._send_json({"error": str(e), "disconnected": True}, 503)
        except (ValueError, RuntimeError) as e:
            return self._send_json({"error": str(e)}, 400)
        except Exception as e:
            traceback.print_exc()
            return self._send_json({"error": str(e)}, 500)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)
        try:
            if not self._check_remote_access(path, qs):
                return
            body = self._read_json()
            if path == "/api/remote/config":
                if not self._is_local():
                    return self._send_json({"error": "Solo modificable desde la PC local."}, 403)
                return self._send_json(
                    REMOTE.set_config(
                        enabled=body.get("enabled"),
                        regenerate_pin=bool(body.get("regeneratePin", False)),
                    )
                )
            if path == "/api/remote/hotspot/start":
                if not self._is_local():
                    return self._send_json({"error": "Solo modificable desde la PC local."}, 403)
                return self._send_json(
                    REMOTE.start_hotspot(ssid=body.get("ssid"), password=body.get("password"))
                )
            if path == "/api/remote/hotspot/stop":
                if not self._is_local():
                    return self._send_json({"error": "Solo modificable desde la PC local."}, 403)
                return self._send_json(REMOTE.stop_hotspot())
            if path == "/api/remote/auth":
                pin = str(body.get("pin", "")).strip()
                if not REMOTE.verify_pin(pin):
                    return self._send_json({"error": "PIN incorrecto."}, 401)
                data = json.dumps({"ok": True}).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Set-Cookie", f"gp200_pin={pin}; Path=/; SameSite=Lax; Max-Age=2592000")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
                return
            if path == "/api/connect":
                return self._send_json(DEVICE.connect())
            if path == "/api/window/style":
                if not self._is_local():
                    return self._send_json({"ok": False}, 403)
                dark = bool(body.get("dark", True))
                bg = str(body.get("bg", "#0b0e14")).strip()[:16] or "#0b0e14"
                text = str(body.get("text", "#eef2ff")).strip()[:16] or "#eef2ff"
                accent = str(body.get("accent", "#e11d48")).strip()[:16] or "#e11d48"
                with _WINDOW_STYLE_LOCK:
                    _WINDOW_STYLE.update({"dark": dark, "bg": bg, "text": text, "accent": accent})
                    snap = dict(_WINDOW_STYLE)
                    cbs = list(_WINDOW_STYLE_CALLBACKS)
                for cb in cbs:
                    try:
                        cb(snap)
                    except Exception:
                        pass
                return self._send_json({"ok": True, "style": snap})
            if path == "/api/preset/select":
                return self._send_json(DEVICE.select_preset(int(body["slot"])))
            if path == "/api/preset/save":
                return self._send_json(DEVICE.save_preset(int(body["slot"]), str(body["name"])))
            if path == "/api/preset/general":
                return self._send_json(
                    DEVICE.set_general(
                        name=body.get("name"),
                        volume=body.get("volume"),
                        tempo=body.get("tempo"),
                    )
                )
            if path == "/api/effect/bypass":
                return self._send_json(DEVICE.set_bypass(int(body["module"]), bool(body["enabled"])))
            if path == "/api/effect/param":
                return self._send_json(
                    DEVICE.set_param(int(body["module"]), int(body["slot"]), float(body["value"]))
                )
            if path == "/api/effect/algorithm":
                return self._send_json(
                    DEVICE.set_algorithm(int(body["module"]), int(body["family"]), int(body["ordinal"]))
                )
            if path == "/api/effect/paste":
                return self._send_json(
                    DEVICE.apply_block_snapshot(
                        int(body["module"]),
                        int(body["family"]),
                        int(body["ordinal"]),
                        bool(body["enabled"]),
                        list(body.get("parameters") or []),
                    )
                )
            if path == "/api/chain/order":
                return self._send_json(DEVICE.set_chain_order([int(x) for x in body["order"]]))
            if path == "/api/chain/dual":
                return self._send_json(
                    DEVICE.set_dual_chain(
                        enabled=bool(body["enabled"]),
                        start=int(body["start"]),
                        split=int(body["split"]),
                        end=int(body["end"]),
                        blend=float(body["blend"]),
                        align=int(body["align"]),
                        inverted=bool(body["inverted"]),
                    )
                )
            if path == "/api/scenes/action":
                return self._send_json(
                    DEVICE.scene_action(str(body["action"]), body.get("scene"))
                )
            if path == "/api/scenes/footswitch":
                return self._send_json(
                    DEVICE.set_scene_footswitch(int(body["slot"]), int(body["action"]))
                )
            if path == "/api/scenes/import":
                raw = base64.b64decode(body["contentBase64"])
                return self._send_json(DEVICE.import_scene_bundle(raw))
            if path == "/api/settings/auto-cab":
                return self._send_json(DEVICE.set_auto_cab_match(bool(body["enabled"])))
            if path == "/api/settings/global":
                return self._send_json(DEVICE.set_global_setting(int(body["selector"]), int(body["value"])))
            if path == "/api/settings/eq":
                return self._send_json(DEVICE.set_eq_setting(int(body["selector"]), float(body["value"])))
            if path == "/api/settings/footswitch-mode":
                return self._send_json(DEVICE.set_footswitch_mode(int(body["mode"])))
            if path == "/api/settings/footswitch":
                return self._send_json(
                    DEVICE.set_global_footswitch(int(body["template"]), int(body["slot"]), int(body["action"]))
                )
            if path == "/api/settings/footswitch-reset":
                return self._send_json(DEVICE.reset_footswitch_template(int(body["template"])))
            if path == "/api/settings/drum":
                return self._send_json(
                    DEVICE.set_drum(
                        pattern=body.get("pattern"),
                        volume=body.get("volume"),
                        tempo=body.get("tempo"),
                        playing=body.get("playing"),
                    )
                )
            if path == "/api/preset/ctrl":
                return self._send_json(DEVICE.set_preset_ctrl(int(body["slot"]), int(body["mask"])))
            if path == "/api/preset/expression":
                return self._send_json(
                    DEVICE.set_preset_expression(
                        slot=int(body["slot"]),
                        module=int(body["module"]),
                        parameter=int(body["parameter"]),
                        min_val=body.get("min"),
                        max_val=body.get("max"),
                    )
                )
            if path == "/api/preset/quick":
                return self._send_json(
                    DEVICE.set_preset_quick(
                        slot=int(body["slot"]),
                        module=int(body["module"]),
                        parameter=int(body["parameter"]),
                    )
                )
            if path == "/api/ir/preview":
                raw = base64.b64decode(body["contentBase64"])
                return self._send_json(DEVICE.preview_user_ir(raw, str(body.get("name", "User_IR"))))
            if path == "/api/ir/upload":
                raw = base64.b64decode(body["contentBase64"])
                return self._send_json(
                    DEVICE.upload_user_ir(
                        int(body["slot"]),
                        str(body["name"]),
                        raw,
                        str(body.get("filename", "ir.wav")),
                    )
                )
            if path == "/api/ir/rename":
                return self._send_json(DEVICE.rename_user_ir(int(body["slot"]), str(body["name"])))
            if path == "/api/ir/clear":
                return self._send_json(DEVICE.clear_user_ir(int(body["slot"])))
            if path == "/api/preset/options":
                return self._send_json(
                    DEVICE.set_preset_patch_options(
                        pan=body.get("pan"),
                        send_level=body.get("sendLevel"),
                        return_level=body.get("returnLevel"),
                        loop_mode=body.get("loopMode"),
                    )
                )
            if path == "/api/nam/upload":
                raw = base64.b64decode(body["contentBase64"])
                res = DEVICE.upload_nam(int(body["slot"]), str(body["name"]), raw)
                return self._send_json(res)
            if path == "/api/nam/library/save":
                raw = base64.b64decode(body["contentBase64"])
                return self._send_json(T3K.save_local_nam(str(body["filename"]), raw))
            if path == "/api/nam/library/upload-to-device":
                raw = T3K.read_local_nam_bytes(str(body["filename"]))
                res = DEVICE.upload_nam(int(body["slot"]), str(body["name"]), raw)
                return self._send_json(res)
            if path == "/api/ir/library/upload-to-device":
                fname = str(body["filename"])
                raw = T3K.read_local_nam_bytes(fname)
                res = DEVICE.upload_user_ir(int(body["slot"]), str(body["name"]), raw, fname)
                return self._send_json(res)
            if path == "/api/tone3000/key":
                return self._send_json(T3K.set_publishable_key(str(body.get("key", ""))))
            if path == "/api/tone3000/disconnect":
                return self._send_json(T3K.disconnect())
            if path == "/api/tone3000/oauth-start":
                return self._send_json(T3K.start_oauth(prompt=body.get("prompt"), gear=body.get("gear")))
            if path == "/api/tone3000/download":
                return self._send_json(
                    T3K.download_model_to_library(
                        str(body["modelUrl"]),
                        str(body.get("filename", "model.nam")),
                        str(body.get("toneTitle", "")),
                    )
                )
            if path == "/api/backup/presets":
                start = int(body.get("start", 0))
                count = int(body.get("count", 256))
                return self._send_json(DEVICE.backup_presets(start, count))
            if path == "/api/offline/enter":
                return self._send_json(
                    DEVICE.enter_offline(
                        mode=str(body.get("mode", "new")),
                        filename=body.get("filename"),
                        name=body.get("name"),
                    )
                )
            if path == "/api/offline/exit":
                return self._send_json(DEVICE.exit_offline())
            if path == "/api/offline/save":
                return self._send_json(
                    DEVICE.save_offline(filename=body.get("filename"), name=body.get("name"))
                )
            if path == "/api/offline/import":
                raw = base64.b64decode(body["contentBase64"])
                fname = str(body.get("filename", "import.prst"))
                if fname.lower().endswith(".json") or raw.lstrip().startswith((b"{", b"[")):
                    parsed_obj = json.loads(raw.decode("utf-8"))
                    if isinstance(parsed_obj, list):
                        presets_list = parsed_obj
                    elif isinstance(parsed_obj, dict) and isinstance(parsed_obj.get("presets"), list):
                        presets_list = parsed_obj["presets"]
                    elif isinstance(parsed_obj, dict):
                        presets_list = [parsed_obj]
                    else:
                        raise ValueError("Archivo JSON de presets inválido.")
                    res = DEVICE.save_mobile_offline_presets(presets_list)
                    first_fn = res["saved"][0]["filename"] if res["saved"] else None
                    st_payload = DEVICE.enter_offline(mode="open", filename=first_fn) if (first_fn and bool(body.get("openNow", True))) else None
                    return self._send_json({
                        "ok": True,
                        "filename": first_fn or fname,
                        "name": f"{res['count']} preset(s) importado(s)" if res["count"] != 1 else res["saved"][0]["name"],
                        "count": res["count"],
                        "state": st_payload,
                        "list": res["list"],
                    })
                return self._send_json(
                    DEVICE.import_offline_prst(
                        filename=fname,
                        raw_bytes=raw,
                        open_now=bool(body.get("openNow", True)),
                    )
                )
            if path == "/api/offline/sync-mobile":
                presets_list = body.get("presets")
                if not isinstance(presets_list, list):
                    single = body.get("preset")
                    presets_list = [single] if isinstance(single, dict) else []
                res = DEVICE.save_mobile_offline_presets(presets_list)
                if body.get("pushFirst") and res["saved"] and DEVICE.connected:
                    DEVICE.push_offline_to_device(filename=res["saved"][0]["filename"])
                    res["pushed"] = True
                return self._send_json(res)
            if path == "/api/offline/push":
                slot = body.get("saveSlot")
                return self._send_json(
                    DEVICE.push_offline_to_device(
                        filename=body.get("filename"),
                        save_slot=int(slot) if slot is not None and slot != "" else None,
                    )
                )
            if path == "/api/songbook":
                sb_dir = os.path.join(os.path.expanduser("~"), "Documentos", "GP200")
                os.makedirs(sb_dir, exist_ok=True)
                sb_file = os.path.join(sb_dir, "songbook.json")
                songs = body.get("songs")
                setlists = body.get("setlists", [])
                if not isinstance(songs, list):
                    raise ValueError("Formato inválido: se esperaba una lista 'songs'.")
                if not isinstance(setlists, list):
                    setlists = []
                with _SONGBOOK_LOCK:
                    tmp = sb_file + ".tmp"
                    with open(tmp, "w", encoding="utf-8") as f:
                        json.dump({"app": "gp200-mod-studio", "songs": songs, "setlists": setlists}, f, ensure_ascii=False, indent=2)
                    os.replace(tmp, sb_file)
                return self._send_json({"ok": True, "count": len(songs), "setlists": len(setlists), "path": sb_file})
            if path == "/api/riffs/save":
                import time as _time
                riffs_dir = os.path.join(os.path.expanduser("~"), "Documentos", "GP200", "riffs")
                os.makedirs(riffs_dir, exist_ok=True)
                idx_file = os.path.join(riffs_dir, "riffs.json")
                b64 = str(body.get("contentBase64", "")).strip()
                if not b64:
                    raise ValueError("Audio vacío.")
                if "," in b64 and b64.startswith("data:"):
                    b64 = b64.split(",", 1)[1]
                raw = base64.b64decode(b64)
                if len(raw) > 25 * 1024 * 1024:
                    raise ValueError("El riff excede el límite de 25 MB.")
                mime = str(body.get("mime", "audio/webm")).split(";")[0].strip().lower()
                ext = "ogg" if "ogg" in mime else ("wav" if "wav" in mime else ("mp4" if "mp4" in mime or "m4a" in mime else "webm"))
                rid = f"riff_{int(_time.time() * 1000)}"
                fn = f"{rid}.{ext}"
                fp = os.path.join(riffs_dir, fn)
                item = {
                    "id": rid,
                    "title": str(body.get("title") or "Riff sin título")[:80],
                    "songId": str(body.get("songId") or ""),
                    "songTitle": str(body.get("songTitle") or "")[:80],
                    "presetSlot": body.get("presetSlot", None),
                    "presetName": str(body.get("presetName") or "")[:60],
                    "durationSec": float(body.get("durationSec") or 0),
                    "mime": mime,
                    "filename": fn,
                    "sizeBytes": len(raw),
                    "createdAt": int(_time.time() * 1000),
                }
                with _RIFFS_LOCK:
                    with open(fp, "wb") as af:
                        af.write(raw)
                    items = []
                    if os.path.isfile(idx_file):
                        try:
                            with open(idx_file, "r", encoding="utf-8") as rf:
                                items = json.load(rf)
                            if not isinstance(items, list):
                                items = []
                        except Exception:
                            items = []
                    items.insert(0, item)
                    tmp = idx_file + ".tmp"
                    with open(tmp, "w", encoding="utf-8") as wf:
                        json.dump(items, wf, ensure_ascii=False, indent=2)
                    os.replace(tmp, idx_file)
                return self._send_json({"ok": True, "riff": item})
            if path == "/api/riffs/delete":
                riffs_dir = os.path.join(os.path.expanduser("~"), "Documentos", "GP200", "riffs")
                idx_file = os.path.join(riffs_dir, "riffs.json")
                rid = str(body.get("id", "")).strip()
                if not rid:
                    raise ValueError("Falta id del riff.")
                with _RIFFS_LOCK:
                    items = []
                    if os.path.isfile(idx_file):
                        with open(idx_file, "r", encoding="utf-8") as rf:
                            items = json.load(rf)
                    kept = []
                    for it in items:
                        if it.get("id") == rid:
                            fn = os.path.basename(str(it.get("filename", "")))
                            if fn:
                                fp = os.path.join(riffs_dir, fn)
                                if os.path.isfile(fp):
                                    os.remove(fp)
                        else:
                            kept.append(it)
                    tmp = idx_file + ".tmp"
                    with open(tmp, "w", encoding="utf-8") as wf:
                        json.dump(kept, wf, ensure_ascii=False, indent=2)
                    os.replace(tmp, idx_file)
                return self._send_json({"ok": True, "count": len(kept)})
            if path == "/api/songbook/import-url":
                import html as html_mod
                import re as re_mod
                import urllib.request

                url = str(body.get("url", "")).strip()
                if not url.startswith(("http://", "https://")):
                    raise ValueError("Pegá una URL válida que empiece con https://")
                CERTIFIED_DOMAINS = (
                    "cifraclub.com", "cifraclub.com.br", "lacuerda.net", "acordes.lacuerda.net",
                    "tabs.ultimate-guitar.com", "ultimate-guitar.com", "worshiptogether.com",
                    "praisecharts.com", "multitracks.com", "e-chords.com", "acordesweb.com", "cifras.com.br",
                )
                host_dom = (urlparse(url).hostname or "").lower().removeprefix("www.")
                certified = any(host_dom == d or host_dom.endswith("." + d) for d in CERTIFIED_DOMAINS)
                only_certified = bool(body.get("onlyCertified", False))
                if only_certified and not certified:
                    raise ValueError(f"Fuente no certificada ({host_dom}). Usá CifraClub, LaCuerda, Ultimate Guitar o WorshipTogether.")
                req = urllib.request.Request(
                    url,
                    headers={
                        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
                        "Accept-Language": "es-AR,es;q=0.9,pt;q=0.8,en;q=0.7",
                    },
                )
                try:
                    with urllib.request.urlopen(req, timeout=12) as resp:
                        raw_html = resp.read(2_500_000).decode("utf-8", errors="replace")
                except Exception as exc:
                    raise ValueError(f"No se pudo leer esa página directamente ({exc}). Copiá la letra/acordes y pegala abajo.")
                if re_mod.search(r"cf-turnstile|g-recaptcha|captcha|Just a moment", raw_html, re_mod.I):
                    raise ValueError("Ese sitio pide verificación humana en el navegador. Abrilo en tu navegador, copiá la cifra y pegala acá.")
                # Extract optional star rating from JSON-LD / meta
                rating = None
                rat_m = re_mod.search(r'"ratingValue"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?', raw_html)
                if rat_m:
                    try:
                        rating = float(rat_m.group(1))
                    except ValueError:
                        rating = None
                # Extract title & artist
                title_m = re_mod.search(r"<h1[^>]*>(.*?)</h1>", raw_html, re_mod.S | re_mod.I)
                artist_m = re_mod.search(r"<h2[^>]*class=[\"'][^\"']*t3[^\"']*[\"'][^>]*>(.*?)</h2>", raw_html, re_mod.S | re_mod.I)
                if not artist_m:
                    artist_m = re_mod.search(r"<h2[^>]*>(.*?)</h2>", raw_html, re_mod.S | re_mod.I)
                def _clean_tag(s: str) -> str:
                    return html_mod.unescape(re_mod.sub(r"<[^>]+>", "", s or "")).strip()
                title = _clean_tag(title_m.group(1)) if title_m else ""
                artist = _clean_tag(artist_m.group(1)) if artist_m else ""
                if not title:
                    t_m = re_mod.search(r"<title[^>]*>(.*?)</title>", raw_html, re_mod.S | re_mod.I)
                    if t_m:
                        title = _clean_tag(t_m.group(1)).split(" - ")[0].strip()
                # Extract largest <pre> block (CifraClub / LaCuerda / tab sites)
                pres = re_mod.findall(r"<pre[^>]*>(.*?)</pre>", raw_html, re_mod.S | re_mod.I)
                if not pres:
                    raise ValueError("No se encontró un bloque de acordes legible en esa URL. Copiá el texto de la página y pegalo directo.")
                best_pre = max(pres, key=len)
                best_pre = re_mod.sub(r"<br\s*/?>", "\n", best_pre, flags=re_mod.I)
                best_pre = re_mod.sub(r"<[^>]+>", "", best_pre)
                raw_body = html_mod.unescape(best_pre).replace("\r\n", "\n").replace("\r", "\n")
                # Clean tabs & ad/footer junk while preserving exact column alignment
                junk_re = re_mod.compile(r"^(?:descargar|imprimir|compartir|cifra club|la cuerda|enviad[oa] por|transcripci[oó]n|www\.|https?://)", re_mod.I)
                cleaned_lines = [ln.replace("\t", "    ").rstrip() for ln in raw_body.split("\n") if not junk_re.match(ln.strip())]
                body_txt = re_mod.sub(r"\n{3,}", "\n\n", "\n".join(cleaned_lines)).strip("\n")
                chord_hits = len(re_mod.findall(r"(?:^|[\s|(\[])([A-G][#b]?(?:m|maj|min|dim|aug|sus|add)?[0-9]?(?:/[A-G][#b]?)?)(?=$|[\s|)\]])", body_txt))
                has_sec = bool(re_mod.search(r"^\[[^\]]+\]", body_txt, re_mod.M))
                quality_score = min(100, (35 if certified else 15) + (35 if chord_hits >= 4 else 15) + (15 if has_sec else 5) + (15 if (rating is None or rating >= 4.0) else 0))
                key_m = re_mod.search(r"cifra_tom[^>]*>.*?<a[^>]*>([^<]+)</a>", raw_html, re_mod.S | re_mod.I)
                key_txt = _clean_tag(key_m.group(1)) if key_m else ""
                return self._send_json({
                    "ok": True, "title": title, "artist": artist, "key": key_txt, "body": body_txt,
                    "certified": certified, "domain": host_dom, "rating": rating, "qualityScore": quality_score,
                })
            if path == "/api/firmware/download-patcher":
                return self._send_json(fw.download_patcher(str(body["filename"])))
            if path == "/api/firmware/upload-bin":
                raw = base64.b64decode(body["contentBase64"])
                res = fw.save_uploaded_bin(str(body["category"]), str(body["filename"]), raw)
                return self._send_json(res)
            if path == "/api/firmware/custom/build":
                res = fw_custom.build_custom_firmware(
                    name=str(body.get("name") or "GP200_Custom"),
                    theme=str(body.get("theme") or "glyph"),
                    tint_hex=str(body.get("tint") or "#d71921"),
                    save_color=int(body.get("saveColor") or 2),
                    tnt_mods=list(body.get("tntMods") or []),
                    block_style=str(body.get("blockStyle") or "stock"),
                )
                return self._send_json(res)
            return self._send_json({"error": f"Ruta desconocida: {path}"}, 404)
        except FileNotFoundError as e:
            return self._send_json({"error": str(e), "disconnected": True}, 503)
        except (ValueError, RuntimeError) as e:
            return self._send_json({"error": str(e)}, 400)
        except Exception as e:
            traceback.print_exc()
            return self._send_json({"error": str(e)}, 500)


class QuietThreadingHTTPServer(ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        import sys
        exc = sys.exc_info()[1]
        if isinstance(exc, (BrokenPipeError, ConnectionResetError)):
            return
        super().handle_error(request, client_address)


def main():
    fw.ensure_dirs()
    BT_BRIDGE.start()
    server = QuietThreadingHTTPServer((HOST, PORT), Handler)
    print(f"GP-200 Mod Studio corriendo en http://{HOST}:{PORT} (local: http://127.0.0.1:{PORT})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        DEVICE.midi.close()
        server.server_close()


if __name__ == "__main__":
    main()
