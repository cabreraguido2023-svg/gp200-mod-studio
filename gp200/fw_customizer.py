"""Safe In-Place Custom Firmware Studio for Valeton GP-200 (on top of Custom 0.7.5 / v1.8.2).
Supports:
- 5 real hardware 480x272 LCD screen previews (Play/Chain, Tuner, EQ, Global/FS, Drum/EXP)
- 6 safe in-place LCD UI color themes + custom RGB tint
- 6 safe in-place hardware effect block icon styles (Stock, Realistic 3D Stompbox, Glyph, Rack 19", Neon Wireframe, Boutique Wood)
- SAVE LED RGB bitmask (1..7 at verified offset 0x200EAB)
- All 7 verified TNT optional mods (with strict before-byte check)
- Exact Valeton 8-bit firmware checksum recomputation at byte 14
"""
import base64
import colorsys
import hashlib
import io
import json
import os
import re
import struct
import subprocess
import zlib

from . import firmware as fw_mod

import sys
WEB_DIR = os.path.join(getattr(sys, "_MEIPASS", os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "web")
PEDAL_ART_JS = os.path.join(WEB_DIR, "pedal-art.js")

EXPECTED_BASE_SHA = "e568fa0a5b1d7aaeeb61a093570608fb4f6e54c24661cd7886c83cb9a9fb1a67"
EXPECTED_BASE_SIZE = 6488468
SAVE_COLOR_OFFSET = 2100907  # 0x200EAB (1..7 RGB mask)
VADDR_DELTA = 0x22309        # exact file_off = (vaddr - 0x80000000) + 0x22309

LED_COLORS = [
    {"id": 1, "name": "Rojo",     "hex": "#ef4444"},
    {"id": 2, "name": "Verde",    "hex": "#22c55e"},
    {"id": 3, "name": "Amarillo", "hex": "#eab308"},
    {"id": 4, "name": "Azul",     "hex": "#3b82f6"},
    {"id": 5, "name": "Magenta",  "hex": "#d946ef"},
    {"id": 6, "name": "Cian",     "hex": "#06b6d4"},
    {"id": 7, "name": "Blanco",   "hex": "#f8fafc"},
]

UI_THEMES = [
    {"id": "stock",   "name": "Valeton Stock",        "desc": "Colores de fábrica", "accent": "#3b82f6"},
    {"id": "glyph",   "name": "Glyph Obsidian & Red", "desc": "Monocromo alto contraste + rojo Glyph #D71921", "accent": "#d71921"},
    {"id": "cyber",   "name": "Cyber Cyan",           "desc": "Neón cian/eléctrico para escenario oscuro", "accent": "#06b6d4"},
    {"id": "amber",   "name": "Boutique Amber",       "desc": "Ámbar cálido estilo valvular", "accent": "#f59e0b"},
    {"id": "emerald", "name": "Emerald Studio",       "desc": "Verde consola de estudio", "accent": "#10b981"},
    {"id": "custom",  "name": "Color Propio",         "desc": "Teñido armónico con el color RGB que elijas", "accent": "#a855f7"},
]

BLOCK_STYLES = [
    {"id": "stock",     "name": "GP-200 Stock",      "desc": "Bloques originales de la Valeton GP-200"},
    {"id": "realistic", "name": "Pedal Realista 3D", "desc": "Idéntico al estilo Realista 3D del software editor (stompboxes, CryBaby, VP Jr, Amp, Cab)"},
    {"id": "glyph",     "name": "Glyph Minimal",     "desc": "Estilo Glyph Dark del editor con LED rojo"},
    {"id": "rack",      "name": "Rack 19\" Studio",  "desc": "Módulos de rack del editor con barra VU y perillas"},
    {"id": "neon",      "name": "Neón Wireframe",    "desc": "Contornos neón del editor sobre negro puro"},
    {"id": "boutique",  "name": "Boutique Madera",   "desc": "Laterales de nogal y frente crema vintage del editor"},
]

PREVIEW_SCREENS = [
    {"id": "play",   "name": "Play / Cadena"},
    {"id": "tuner",  "name": "Afinador"},
    {"id": "eq",     "name": "EQ / Edición"},
    {"id": "global", "name": "Global & FS"},
    {"id": "drum",   "name": "Drum & EXP"},
]

TNT_MOD_LABELS = {
    "patch-names":     {"name": "Nombres grandes en footswitches", "desc": "Nombres de presets más claros en las cajas de footswitches"},
    "tap-tempo":       {"name": "Tap Tempo pro",                   "desc": "Conserva el tempo al guardar sin marcar EDITED"},
    "tuner":           {"name": "Afinador mejorado (TNT)",         "desc": "Mejoras de visualización en el afinador de la pedalera"},
    "output-balance":  {"name": "Output Balance",                  "desc": "Mejora el balance de salida en modos de ruteo"},
    "language-unlock": {"name": "Desbloqueo de idiomas",           "desc": "Habilita selección libre de idiomas en Global"},
    "language-pt-br":  {"name": "Idioma Portugués (PT-BR)",        "desc": "Agrega traducción PT-BR en menús"},
    "mod-nv-reset":    {"name": "Reset seguro de NVRAM Mod",       "desc": "Protección extra al alternar firmwares"},
}

# Exact byte-verified catalog of ALL 56 GP-200 effect block bitmaps (struct_off -> family, state, authentic GP-200 RGB)
BLOCK_MAP = {
    # DLY (Hot Magenta Pink)
    0x10df79: ("DLY", "sel", (235, 42, 128)), 0x14f4b1: ("DLY", "on", (235, 42, 128)), 0x10c28d: ("DLY", "off", (119, 34, 72)),
    0x12d19d: ("DLY", "mon", (235, 42, 128)), 0x12c7a5: ("DLY", "moff", (119, 34, 72)),
    # DST (Crimson Red)
    0x1107b5: ("DST", "sel", (242, 38, 69)),  0x150191: ("DST", "on", (242, 38, 69)),  0x10ec39: ("DST", "off", (123, 33, 46)),
    0x12e651: ("DST", "mon", (242, 38, 69)),  0x12dbe5: ("DST", "moff", (123, 33, 46)),
    # EQ (Mint Emerald Green)
    0x112d85: ("EQ",  "sel", (34, 229, 165)), 0x150c29: ("EQ",  "on", (34, 229, 165)), 0x111201: ("EQ",  "off", (33, 111, 89)),
    0x12fb69: ("EQ",  "mon", (34, 229, 165)), 0x12f0cd: ("EQ",  "moff", (33, 111, 89)),
    # MOD (Bright Cyan Sky Blue)
    0x1156c9: ("MOD", "sel", (44, 196, 245)), 0x151975: ("MOD", "on", (44, 196, 245)), 0x113ab5: ("MOD", "off", (40, 105, 122)),
    0x130fe1: ("MOD", "mon", (44, 196, 245)), 0x130595: ("MOD", "moff", (40, 105, 122)),
    # NR (Silver White)
    0x117fe1: ("NR",  "sel", (196, 200, 208)),0x152e21: ("NR",  "on", (196, 200, 208)),0x116551: ("NR",  "off", (76, 76, 80)),
    0x1326bd: ("NR",  "mon", (196, 200, 208)),0x131a79: ("NR",  "moff", (76, 76, 80)),
    # PRE (Electric Royal Blue)
    0x11ac71: ("PRE", "sel", (44, 134, 255)), 0x153971: ("PRE", "on", (44, 134, 255)), 0x119209: ("PRE", "off", (46, 80, 128)),
    0x133bf9: ("PRE", "mon", (44, 134, 255)), 0x133135: ("PRE", "moff", (46, 80, 128)),
    # RVB (Warm Tangerine Orange)
    0x11d659: ("RVB", "sel", (249, 149, 37)), 0x154749: ("RVB", "on", (249, 149, 37)), 0x11ba09: ("RVB", "off", (126, 84, 33)),
    0x13508d: ("RVB", "mon", (249, 149, 37)), 0x134631: ("RVB", "moff", (126, 84, 33)),
    # NAM (Plum Magenta)
    0x17b1ad: ("NAM", "sel", (144, 74, 125)), 0x17b721: ("NAM", "on", (144, 74, 125)),
    # VOL (Electric Violet Indigo)
    0x11f799: ("VOL", "sel", (69, 36, 234)),  0x155345: ("VOL", "on", (69, 36, 234)),  0x11e251: ("VOL", "off", (44, 34, 92)),
    0x1358b5: ("VOL", "mon", (69, 36, 234)),
    # WAH (Golden Amber)
    0x12195d: ("WAH", "sel", (232, 168, 24)), 0x155fc1: ("WAH", "on", (232, 168, 24)), 0x120409: ("WAH", "off", (86, 72, 44)),
    0x136921: ("WAH", "mon", (232, 168, 24)), 0x1360e9: ("WAH", "moff", (86, 72, 44)),
    # AMP (Black & Gold Brass)
    0x108441: ("AMP", "sel", (168, 138, 94)), 0x14d819: ("AMP", "on", (168, 138, 94)), 0x1068c5: ("AMP", "off", (55, 49, 43)),
    0x12a549: ("AMP", "mon", (168, 138, 94)), 0x1299c5: ("AMP", "moff", (55, 49, 43)),
    # CAB (Black & Chrome)
    0x10b6a1: ("CAB", "sel", (90, 86, 82)),   0x14e8b1: ("CAB", "on", (90, 86, 82)),   0x109109: ("CAB", "off", (45, 43, 41)),
    0x12bdc5: ("CAB", "mon", (90, 86, 82)),   0x12afe1: ("CAB", "moff", (45, 43, 41)),
}

_CACHE = {"src_path": "", "src_mtime": 0.0, "base": None, "plans": None, "bitmaps": None}
_EDITOR_SPRITE_CACHE: dict[tuple[str, float], dict[int, bytearray]] = {}


def find_custom_html() -> str | None:
    candidates = [
        os.path.join(fw_mod.PATCHER_DIR, "Custom0.7.5.html"),
        os.path.expanduser("~/Descargas/Custom0.7.5.html"),
        os.path.expanduser("~/Downloads/Custom0.7.5.html"),
    ]
    if os.path.isdir(fw_mod.PATCHER_DIR):
        for fn in sorted(os.listdir(fw_mod.PATCHER_DIR), reverse=True):
            if fn.lower().startswith("custom0.7") and fn.lower().endswith(".html"):
                candidates.insert(0, os.path.join(fw_mod.PATCHER_DIR, fn))
    for p in candidates:
        if os.path.isfile(p):
            return p
    return None


def calc_checksum(buf: bytes | bytearray) -> int:
    return sum(buf[48:]) & 0xFF


def _validate_rle_bitmap(fw: bytes, struct_off: int, w: int, h: int, bpp: int, pdata_vaddr: int):
    start = (pdata_vaddr - 0x80000000) + VADDR_DELTA
    if start < 0 or start >= struct_off:
        return None
    px_bytes = 2 if bpp == 16 else 4
    total = w * h
    pos = start
    px = 0
    while px < total and pos < struct_off:
        cmd = fw[pos]; pos += 1
        if cmd == 0:
            if pos >= struct_off: return None
            cnt = fw[pos]; pos += 1
            if cnt == 0: return None
            pos += cnt * px_bytes
            px += cnt
        else:
            pos += px_bytes
            px += cmd
    if px == total and 0 <= (struct_off - pos) <= 4:
        return {"struct_off": struct_off, "start": start, "end": pos, "cap": struct_off - start, "w": w, "h": h, "bpp": bpp}
    return None


def _load_base_context():
    src = find_custom_html()
    if not src:
        raise FileNotFoundError("No se encontró Custom0.7.5.html en ~/Descargas ni en ~/Documentos/GP200/firmware/patchers.")
    mt = os.path.getmtime(src)
    if _CACHE["base"] is not None and _CACHE["src_path"] == src and _CACHE["src_mtime"] == mt:
        return _CACHE

    txt = open(src, "r", encoding="utf-8", errors="replace").read()
    m_fw = re.search(r'<script[^>]*id=["\']firmware-data["\'][^>]*>([\s\S]*?)</script>', txt, re.I)
    if not m_fw:
        raise ValueError("El HTML no contiene la imagen embebida firmware-data.")
    base = base64.b64decode(m_fw.group(1).strip())
    sha = hashlib.sha256(base).hexdigest()
    if len(base) != EXPECTED_BASE_SIZE or sha != EXPECTED_BASE_SHA:
        raise ValueError(f"Base de firmware inesperada (len={len(base)}, sha={sha[:12]}).")

    scripts = re.findall(r"<script[^>]*>([\s\S]*?)</script>", txt, re.I)
    plans = {}
    if len(scripts) >= 2:
        p_idx = scripts[1].find("plans={")
        if p_idx >= 0:
            plans, _ = json.JSONDecoder().raw_decode(scripts[1], p_idx + 6)

    bitmaps = []
    for off in range(0x422b9, 0x3ff000, 4):
        xs, ys, bpl, bpp = struct.unpack_from("<HHHH", base, off)
        if 16 <= xs <= 480 and 16 <= ys <= 272 and bpp in (16, 32):
            if bpl == xs * (bpp // 8):
                pdata, ppal, pmeth = struct.unpack_from("<III", base, off + 8)
                if 0x80010000 <= pdata <= 0x80400000:
                    info = _validate_rle_bitmap(base, off, xs, ys, bpp, pdata)
                    if info:
                        bitmaps.append(info)

    _CACHE.update({"src_path": src, "src_mtime": mt, "base": base, "plans": plans, "bitmaps": bitmaps})
    return _CACHE


def _parse_hex_rgb(hex_str: str) -> tuple[int, int, int]:
    h = (hex_str or "#d71921").strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return (215, 25, 33)
    try:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return (215, 25, 33)


def _transform_rgb(r: int, g: int, b: int, theme: str, tint_rgb: tuple[int, int, int]) -> tuple[int, int, int]:
    if theme == "stock":
        return (r, g, b)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum < 14:
        return (r, g, b)
    h, s, v = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
    if theme == "glyph":
        if s < 0.18:
            g8 = int(min(255, max(0, lum * 1.05)))
            return (g8, g8, g8)
        if 0.22 <= h <= 0.44 and v > 0.25:
            nr, ng, nb = colorsys.hsv_to_rgb(0.39, min(1.0, s * 0.95), min(1.0, v * 1.08))
            return (int(nr * 255), int(ng * 255), int(nb * 255))
        nr, ng, nb = colorsys.hsv_to_rgb(0.992, min(1.0, s * 0.95), min(1.0, v * 1.06))
        return (int(nr * 255), int(ng * 255), int(nb * 255))
    if theme == "cyber":
        new_h = (0.52 + (h - 0.5) * 0.38) % 1.0
        nr, ng, nb = colorsys.hsv_to_rgb(new_h, min(1.0, max(s, 0.55) if s > 0.12 else s), min(1.0, v * 1.12))
        return (int(nr * 255), int(ng * 255), int(nb * 255))
    if theme == "amber":
        new_h = 0.08 + (h * 0.08)
        nr, ng, nb = colorsys.hsv_to_rgb(new_h, min(1.0, s * 0.92 if s > 0.12 else s * 0.4), min(1.0, v * 1.08))
        return (int(nr * 255), int(ng * 255), int(nb * 255))
    if theme == "emerald":
        new_h = 0.37 + (h * 0.10)
        nr, ng, nb = colorsys.hsv_to_rgb(new_h, min(1.0, s * 0.92 if s > 0.12 else s * 0.35), min(1.0, v * 1.08))
        return (int(nr * 255), int(ng * 255), int(nb * 255))
    if theme == "custom":
        th, ts, _ = colorsys.rgb_to_hsv(tint_rgb[0] / 255.0, tint_rgb[1] / 255.0, tint_rgb[2] / 255.0)
        if s < 0.12:
            return (r, g, b)
        new_h = (th + (h - 0.5) * 0.18) % 1.0
        nr, ng, nb = colorsys.hsv_to_rgb(new_h, min(1.0, max(s, ts * 0.75)), min(1.0, v * 1.08))
        return (int(nr * 255), int(ng * 255), int(nb * 255))
    return (r, g, b)


# ---- TINY 3x5 PIXEL FONT FOR CRISP HARDWARE BLOCK LABELS & PREVIEWS ----
_FONT3X5 = {
    "A": ["010","101","111","101","101"], "B": ["110","101","110","101","110"], "C": ["011","100","100","100","011"],
    "D": ["110","101","101","101","110"], "E": ["111","100","110","100","111"], "F": ["111","100","110","100","100"],
    "G": ["011","100","101","101","011"], "H": ["101","101","111","101","101"], "I": ["111","010","010","010","111"],
    "J": ["001","001","001","101","010"], "K": ["101","101","110","101","101"], "L": ["100","100","100","100","111"],
    "M": ["101","111","111","101","101"], "N": ["111","101","101","101","101"], "O": ["010","101","101","101","010"],
    "P": ["110","101","110","100","100"], "Q": ["010","101","101","111","011"], "R": ["110","101","110","101","101"],
    "S": ["011","100","010","001","110"], "T": ["111","010","010","010","010"], "U": ["101","101","101","101","111"],
    "V": ["101","101","101","101","010"], "W": ["101","101","111","111","101"], "X": ["101","101","010","101","101"],
    "Y": ["101","101","010","010","010"], "Z": ["111","001","010","100","111"], "0": ["111","101","101","101","111"],
    "1": ["010","110","010","010","111"], "2": ["111","001","111","100","111"], "3": ["111","001","111","001","111"],
    "4": ["101","101","111","001","001"], "5": ["111","100","111","001","111"], "6": ["111","100","111","101","111"],
    "7": ["111","001","010","010","010"], "8": ["111","101","111","101","111"], "9": ["111","101","111","001","111"],
    "-": ["000","000","111","000","000"], "+": ["000","010","111","010","000"], "&": ["010","101","010","101","011"],
    "%": ["101","001","010","100","101"], ":": ["000","010","000","010","000"], ".": ["000","000","000","000","010"],
    "/": ["001","001","010","100","100"], " ": ["000","000","000","000","000"],
}


def _draw_px(buf: bytearray, w: int, h: int, x: int, y: int, rgba: tuple[int, int, int, int]):
    if 0 <= x < w and 0 <= y < h:
        i = (y * w + x) * 4
        buf[i] = rgba[0]; buf[i + 1] = rgba[1]; buf[i + 2] = rgba[2]; buf[i + 3] = rgba[3]


def _fill_rect(buf: bytearray, w: int, h: int, x0: int, y0: int, rw: int, rh: int, rgba: tuple[int, int, int, int], r: int = 0):
    x1, y1 = x0 + rw - 1, y0 + rh - 1
    for y in range(max(0, y0), min(h, y0 + rh)):
        for x in range(max(0, x0), min(w, x0 + rw)):
            if r > 0:
                dx = max(0, (x0 + r) - x, x - (x1 - r))
                dy = max(0, (y0 + r) - y, y - (y1 - r))
                if dx * dx + dy * dy > r * r + 1:
                    continue
            _draw_px(buf, w, h, x, y, rgba)


def _stroke_rect(buf: bytearray, w: int, h: int, x0: int, y0: int, rw: int, rh: int, rgba: tuple[int, int, int, int], r: int = 0, thick: int = 1):
    x1, y1 = x0 + rw - 1, y0 + rh - 1
    for y in range(max(0, y0), min(h, y0 + rh)):
        for x in range(max(0, x0), min(w, x0 + rw)):
            if r > 0:
                dx = max(0, (x0 + r) - x, x - (x1 - r))
                dy = max(0, (y0 + r) - y, y - (y1 - r))
                if dx * dx + dy * dy > r * r + 1:
                    continue
            edge = (x < x0 + thick or x > x1 - thick or y < y0 + thick or y > y1 - thick)
            if r > 0 and not edge:
                dx = max(0, (x0 + r) - x, x - (x1 - r))
                dy = max(0, (y0 + r) - y, y - (y1 - r))
                if dx * dx + dy * dy >= max(0, r - thick) ** 2:
                    edge = True
            if edge:
                _draw_px(buf, w, h, x, y, rgba)


def _fill_circle(buf: bytearray, w: int, h: int, cx: int, cy: int, rad: int, rgba: tuple[int, int, int, int]):
    for y in range(max(0, cy - rad), min(h, cy + rad + 1)):
        for x in range(max(0, cx - rad), min(w, cx + rad + 1)):
            if (x - cx) * (x - cx) + (y - cy) * (y - cy) <= rad * rad:
                _draw_px(buf, w, h, x, y, rgba)


def _draw_text(buf: bytearray, w: int, h: int, text: str, cx: int, y0: int, rgba: tuple[int, int, int, int], scale: int = 1):
    t = text.upper()
    tw = len(t) * (4 * scale) - scale
    sx = cx - tw // 2
    for ch in t:
        glyph = _FONT3X5.get(ch, _FONT3X5[" "])
        for ry, row in enumerate(glyph):
            for rx, bit in enumerate(row):
                if bit == "1":
                    for dy in range(scale):
                        for dx in range(scale):
                            _draw_px(buf, w, h, sx + rx * scale + dx, y0 + ry * scale + dy, rgba)
        sx += 4 * scale


def _render_custom_block_rgba(w: int, h: int, fam: str, state: str, base_rgb: tuple[int, int, int], style: str, theme: str, tint_rgb: tuple[int, int, int]) -> bytearray:
    """Render crisp hardware block icon in RGBA matching exact w x h for emWin RLE32 injection."""
    buf = bytearray(w * h * 4)
    is_off = state in ("off", "moff")
    is_sel = state == "sel"
    ar, ag, ab = _transform_rgb(base_rgb[0], base_rgb[1], base_rgb[2], theme, tint_rgb)
    if is_off:
        ar, ag, ab = ar // 2, ag // 2, ab // 2
    rad = 4 if min(w, h) >= 32 else 3
    m = 2 if is_sel else 1
    bw, bh = w - m * 2, h - m * 2
    scale = 2 if w >= 40 and len(fam) <= 3 else 1

    if fam == "NAM":
        # Compact Neural Amp Modeler (NAM) VST-inspired hardware block (fits < 1000B RLE32 in 34x44 & 42x52!)
        hdr = (109, 74, 255, 255) if not is_off else (48, 36, 98, 255)
        bdr = (255, 255, 255, 255) if is_sel else ((146, 108, 255, 255) if not is_off else (64, 56, 92, 255))
        knob_ring = (146, 108, 255, 255) if not is_off else (68, 60, 96, 255)
        _fill_rect(buf, w, h, 0, 0, w, h, (16, 17, 25, 255), 0)
        _stroke_rect(buf, w, h, 0, 0, w, h, bdr, 0, 2 if is_sel else 1)
        # Signature NAM VST electric-violet header bar + crisp NAM text
        hh = max(11, h // 3 - 2)
        _fill_rect(buf, w, h, 2, 2, w - 4, hh, hdr, 0)
        _draw_text(buf, w, h, "NAM", w // 2, 2 + max(2, (hh - 5) // 2), (255, 255, 255, 255), 1)
        # Dark recessed model-loader bar with green status dot
        my = 4 + hh
        _fill_rect(buf, w, h, 3, my, w - 6, 5, (7, 8, 12, 255), 0)
        _fill_rect(buf, w, h, 5, my + 2, max(6, w // 2 - 4), 1, (180, 160, 255, 255), 0)
        _fill_rect(buf, w, h, w - 6, my + 1, 2, 3, (74, 222, 128, 255) if not is_off else (50, 70, 60, 255), 0)
        # 3 Iconic NAM VST violet-ring knobs along bottom
        ky = h - max(10, h // 4)
        for kx in (w // 4, w // 2, (w * 3) // 4):
            _fill_rect(buf, w, h, kx - 3, ky - 3, 6, 6, knob_ring, 0)
            _fill_rect(buf, w, h, kx - 2, ky - 2, 4, 4, (14, 15, 22, 255), 0)
            _fill_rect(buf, w, h, kx, ky - 2, 1, 2, (245, 246, 252, 255), 0)
        return buf

    if style == "realistic":
        # 3D Realistic Stompbox / Amp / Cab / Wah / Vol hardware icon
        if fam == "AMP":
            body = (34, 38, 46, 255) if not is_off else (20, 22, 26, 255)
            _fill_rect(buf, w, h, m, m, bw, bh, body, rad)
            _stroke_rect(buf, w, h, m, m, bw, bh, (150, 160, 175, 255) if is_sel else (86, 94, 108, 255), rad, 2 if is_sel else 1)
            _fill_rect(buf, w, h, m + 3, m + 3, bw - 6, bh // 2 - 2, (12, 12, 16, 255), 0)
            _fill_rect(buf, w, h, m + 3, m + bh // 2 + 2, bw - 6, bh // 2 - 5, (210, 168, 72, 255) if not is_off else (85, 76, 54, 255), 0)
            ky = m + bh // 2 + max(4, (bh // 2 - 5) // 2)
            _fill_rect(buf, w, h, m + 5, ky - 1, 3, 3, (235, 38, 46, 255) if not is_off else (70, 30, 30, 255))
            for ki in range(3):
                kx = m + 12 + ki * max(5, (bw - 18) // 3)
                _fill_rect(buf, w, h, kx, ky - 1, 3, 3, (22, 22, 26, 255))
            _draw_text(buf, w, h, "AMP", w // 2, m + 6, (240, 240, 245, 255), 1)
        elif fam == "CAB":
            _fill_rect(buf, w, h, m, m, bw, bh, (28, 30, 34, 255), rad)
            _stroke_rect(buf, w, h, m, m, bw, bh, (180, 184, 192, 255) if is_sel else (90, 94, 102, 255), rad, 2 if is_sel else 1)
            _fill_rect(buf, w, h, m + 4, m + 4, bw - 8, bh - 8, (15, 16, 19, 255), 2)
            # Dual speaker cones
            sr = max(5, min(bw, bh) // 4 - 1)
            _fill_circle(buf, w, h, w // 2 - sr + 1, h // 2, sr, (48, 52, 60, 255))
            _fill_circle(buf, w, h, w // 2 + sr - 1, h // 2, sr, (48, 52, 60, 255))
            _fill_circle(buf, w, h, w // 2 - sr + 1, h // 2, max(2, sr // 2), (22, 24, 28, 255))
            _fill_circle(buf, w, h, w // 2 + sr - 1, h // 2, max(2, sr // 2), (22, 24, 28, 255))
            _draw_text(buf, w, h, "CAB", w // 2, h // 2 - 2, (245, 245, 245, 255), 1)
        elif fam in ("WAH", "VOL"):
            _fill_rect(buf, w, h, m + 1, m, bw - 2, bh, (ar, ag, ab, 255), rad)
            _stroke_rect(buf, w, h, m + 1, m, bw - 2, bh, (235, 238, 245, 255) if is_sel else (90, 96, 110, 255), rad, 1)
            _fill_rect(buf, w, h, m + 4, m + 4, bw - 8, bh - 12, (16, 18, 22, 255), 2)
            for ry in range(m + 7, m + bh - 12, 4):
                _fill_rect(buf, w, h, m + 6, ry, bw - 12, 2, (46, 50, 58, 255))
            _draw_text(buf, w, h, fam, w // 2, h - m - 7, (255, 255, 255, 255), 1)
        else:
            # Classic realistic stompbox: metallic bevel chassis + top LED + 2-3 knobs + label plate + chrome footswitch!
            hi = (min(255, ar + 34), min(255, ag + 34), min(255, ab + 34), 255)
            lo = (max(0, ar - 44), max(0, ag - 44), max(0, ab - 44), 255)
            _fill_rect(buf, w, h, m, m, bw, bh, (ar, ag, ab, 255), rad)
            _fill_rect(buf, w, h, m + 2, m + 2, bw - 4, max(3, bh // 6), hi, 2)
            _fill_rect(buf, w, h, m + 2, m + bh - max(4, bh // 5), bw - 4, max(3, bh // 5) - 2, lo, 2)
            _stroke_rect(buf, w, h, m, m, bw, bh, (245, 245, 245, 255) if is_sel else (30, 32, 38, 255), rad, 2 if is_sel else 1)
            # Top LED
            led_col = (255, 52, 52, 255) if not is_off else (45, 28, 28, 255)
            _fill_circle(buf, w, h, w // 2, m + 5, 2, led_col)
            # 2 glossy knobs
            kr = 3 if w >= 32 else 2
            ky = m + max(11, bh // 3 - 1)
            _fill_circle(buf, w, h, w // 3, ky, kr, (22, 24, 28, 255))
            _fill_circle(buf, w, h, (w * 2) // 3, ky, kr, (22, 24, 28, 255))
            _draw_px(buf, w, h, w // 3, ky - 1, (240, 240, 240, 255))
            _draw_px(buf, w, h, (w * 2) // 3, ky - 1, (240, 240, 240, 255))
            # Dark plate + family label
            py = m + (bh * 48) // 100
            _fill_rect(buf, w, h, m + 3, py - 2, bw - 6, 9, (14, 16, 20, 255), 2)
            _draw_text(buf, w, h, fam, w // 2, py, (250, 250, 250, 255), 1)
            # Chrome stomp footswitch
            sy = h - m - max(6, bh // 6)
            _fill_circle(buf, w, h, w // 2, sy, 4 if w >= 32 else 3, (195, 202, 214, 255))
            _fill_circle(buf, w, h, w // 2, sy, 2, (245, 248, 252, 255))

    elif style == "glyph":
        # Nothing / Glyph Obsidian minimal style
        _fill_rect(buf, w, h, m, m, bw, bh, (14, 14, 16, 255), rad)
        border = (242, 242, 242, 255) if is_sel else ((110, 110, 118, 255) if not is_off else (48, 48, 54, 255))
        _stroke_rect(buf, w, h, m, m, bw, bh, border, rad, 2 if is_sel else 1)
        led = (215, 25, 33, 255) if not is_off else (54, 54, 58, 255)
        _fill_circle(buf, w, h, w // 2, m + 6, 3 if w >= 34 else 2, led)
        _draw_text(buf, w, h, fam, w // 2, h // 2 - 2, (242, 242, 242, 255) if not is_off else (110, 110, 118, 255), 1)
        _fill_rect(buf, w, h, m + 5, h - m - 6, bw - 10, 2, (ar, ag, ab, 255) if not is_off else (45, 45, 50, 255))

    elif style == "rack":
        # 19" Studio Rack unit
        _fill_rect(buf, w, h, m, m, bw, bh, (28, 32, 40, 255), 3)
        _stroke_rect(buf, w, h, m, m, bw, bh, (ar, ag, ab, 255) if not is_off else (64, 68, 78, 255), 3, 1)
        # Rack screws in 4 corners
        for sx, sy in [(m + 3, m + 3), (w - m - 4, m + 3), (m + 3, h - m - 4), (w - m - 4, h - m - 4)]:
            _draw_px(buf, w, h, sx, sy, (175, 182, 195, 255))
        # VU display bar
        _fill_rect(buf, w, h, m + 4, m + 6, bw - 8, 6, (10, 12, 16, 255), 1)
        bar_w = ((bw - 10) * 3) // 4 if not is_off else (bw - 10) // 4
        _fill_rect(buf, w, h, m + 5, m + 8, max(2, bar_w), 2, (ar, ag, ab, 255))
        _draw_text(buf, w, h, fam, w // 2, h // 2, (240, 244, 250, 255) if not is_off else (115, 120, 130, 255), 1)
        # Mini knobs bottom
        ky = h - m - 6
        _fill_circle(buf, w, h, w // 3, ky, 2, (140, 148, 162, 255))
        _fill_circle(buf, w, h, (w * 2) // 3, ky, 2, (140, 148, 162, 255))

    elif style == "neon":
        # Pitch-black glass with luminous neon perimeter
        _fill_rect(buf, w, h, m, m, bw, bh, (6, 8, 12, 255), rad)
        _stroke_rect(buf, w, h, m, m, bw, bh, (ar, ag, ab, 255), rad, 2 if is_sel or not is_off else 1)
        _fill_circle(buf, w, h, w // 2, m + 6, 2, (ar, ag, ab, 255) if not is_off else (50, 54, 64, 255))
        _draw_text(buf, w, h, fam, w // 2, h // 2 - 2, (ar, ag, ab, 255) if not is_off else (96, 102, 114, 255), 1)
        _stroke_rect(buf, w, h, w // 2 - 3, h - m - 9, 7, 7, (ar, ag, ab, 255), 3, 1)

    elif style == "boutique":
        # Warm walnut wood cheeks + vintage cream faceplate
        wood = (107, 62, 31, 255) if not is_off else (56, 34, 18, 255)
        cream = (238, 226, 202, 255) if not is_off else (120, 112, 98, 255)
        _fill_rect(buf, w, h, m, m, bw, bh, wood, rad)
        _fill_rect(buf, w, h, m + 3, m + 1, bw - 6, bh - 2, cream, max(1, rad - 1))
        _fill_rect(buf, w, h, m + 5, m + 3, bw - 10, max(8, bh // 3), (42, 34, 28, 255), 2)
        _fill_circle(buf, w, h, w // 2, m + 6, 2, (235, 45, 45, 255) if not is_off else (70, 50, 45, 255))
        _draw_text(buf, w, h, fam, w // 2, h // 2, (36, 28, 22, 255), 1)
        _fill_rect(buf, w, h, m + 5, h // 2 + 7, bw - 10, 2, (ar, ag, ab, 255))
        _fill_circle(buf, w, h, w // 2, h - m - 6, 3 if w >= 32 else 2, (186, 192, 202, 255))

    return buf


def _decode_png_rgba(png_bytes: bytes) -> tuple[int, int, bytearray]:
    """Decode an RGBA PNG (from rsvg-convert) into (w, h, rgba bytearray)."""
    try:
        from PIL import Image  # type: ignore
        im = Image.open(io.BytesIO(png_bytes)).convert("RGBA")
        return im.width, im.height, bytearray(im.tobytes())
    except Exception:
        pass
    if png_bytes[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("Invalid PNG header")
    pos = 8
    w = h = 0
    idat = bytearray()
    while pos < len(png_bytes):
        ln = struct.unpack_from(">I", png_bytes, pos)[0]
        tag = png_bytes[pos + 4:pos + 8]
        chunk = png_bytes[pos + 8:pos + 8 + ln]
        pos += 12 + ln
        if tag == b"IHDR":
            w, h, bit_d, ctype = struct.unpack_from(">IIBB", chunk, 0)
            if bit_d != 8 or ctype != 6:
                raise ValueError(f"Unsupported PNG format bit={bit_d} type={ctype}")
        elif tag == b"IDAT":
            idat.extend(chunk)
        elif tag == b"IEND":
            break
    raw = zlib.decompress(bytes(idat))
    stride = w * 4
    out = bytearray(w * h * 4)
    prev = bytearray(stride)
    rpos = 0
    for y in range(h):
        ftype = raw[rpos]; rpos += 1
        row = bytearray(raw[rpos:rpos + stride]); rpos += stride
        if ftype == 1:
            for i in range(4, stride): row[i] = (row[i] + row[i - 4]) & 0xFF
        elif ftype == 2:
            for i in range(stride): row[i] = (row[i] + prev[i]) & 0xFF
        elif ftype == 3:
            for i in range(stride):
                a = row[i - 4] if i >= 4 else 0
                row[i] = (row[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif ftype == 4:
            for i in range(stride):
                a = row[i - 4] if i >= 4 else 0
                b = prev[i]
                c = prev[i - 4] if i >= 4 else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        out[y * stride:(y + 1) * stride] = row
        prev = row
    return w, h, out


_STYLE_TO_EDITOR_MODE = {
    "realistic": "realistic",
    "glyph": "mono-dark",
    "rack": "rack-19",
    "neon": "neon-wire",
    "boutique": "boutique-wood",
}


def _load_editor_sprites(ctx: dict, block_style: str) -> dict[int, bytearray] | None:
    """Batch-rasterize ALL 56 GP-200 block bitmaps directly from web/pedal-art.js using node + rsvg-convert."""
    mode = _STYLE_TO_EDITOR_MODE.get(block_style)
    if not mode or not os.path.isfile(PEDAL_ART_JS):
        return None
    mt = os.path.getmtime(PEDAL_ART_JS)
    key = (block_style, mt)
    if key in _EDITOR_SPRITE_CACHE:
        return _EDITOR_SPRITE_CACHE[key]

    by_off = {b["struct_off"]: b for b in ctx["bitmaps"]}
    entries = []
    for soff, (fam, state, _rgb) in BLOCK_MAP.items():
        bm = by_off.get(soff)
        if not bm or bm["bpp"] != 32:
            continue
        entries.append({"off": soff, "fam": fam, "state": state, "w": bm["w"], "h": bm["h"]})
    if not entries:
        return None

    cell = 64
    cols = 8
    rows = (len(entries) + cols - 1) // cols
    sheet_w, sheet_h = cols * cell, rows * cell

    node_script = r"""
const fs = require('fs');
global.window = {};
eval(fs.readFileSync(process.argv[1], 'utf8'));
const PA = global.window.PedalArt;
const mode = process.argv[2];
const entries = JSON.parse(process.argv[3]);
const cell = 64, cols = 8;
const rows = Math.ceil(entries.length / cols);
const algs = {
  PRE: 'PRE', WAH: 'WAH', DST: 'DST', AMP: 'AMP', NR: 'NR',
  CAB: '2x12 CAB', EQ: 'EQ', MOD: 'MOD', DLY: 'DLY', RVB: 'RVB', VOL: 'VOL', NAM: 'NAM'
};
function cropViewBox(fam, mode) {
  if (mode === 'realistic') {
    if (fam === 'AMP' || fam === 'NAM') return '4 12 112 110';
    if (fam === 'CAB') return '10 14 100 106';
    if (fam === 'WAH') return '22 6 76 126';
    if (fam === 'VOL') return '22 6 76 126';
    return '10 8 100 122';
  }
  if (mode === 'rack-19') return '4 20 112 100';
  if (mode === 'boutique-wood') return '11 10 98 120';
  if (mode === 'neon-wire') return '15 10 90 120';
  if (fam === 'AMP') return '6 14 108 106';
  if (fam === 'CAB') return '10 14 100 106';
  if (fam === 'WAH' || fam === 'VOL') return '14 10 92 120';
  return '12 10 96 118';
}
let out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${cols*cell}" height="${rows*cell}" viewBox="0 0 ${cols*cell} ${rows*cell}">`];
entries.forEach((e, idx) => {
  const cx = (idx % cols) * cell;
  const cy = Math.floor(idx / cols) * cell;
  const isOff = (e.state === 'off' || e.state === 'moff');
  const isSel = (e.state === 'sel');
  const ef = {
    module: idx, family: idx, ordinal: idx,
    familyName: e.fam, algorithmName: algs[e.fam] || e.fam,
    enabled: !isOff, parameters: [50,50,50,50,50], paramDefs: []
  };
  let svg = PA.render(ef, mode);
  const vb = cropViewBox(e.fam, mode);
  const pad = isSel ? 2 : 0;
  const iw = Math.max(8, e.w - pad * 2);
  const ih = Math.max(8, e.h - pad * 2);
  if (isSel) {
    out.push(`<rect x="${cx + 0.75}" y="${cy + 0.75}" width="${e.w - 1.5}" height="${e.h - 1.5}" rx="5" fill="none" stroke="#ffffff" stroke-width="1.6" opacity="0.95"/>`);
  }
  svg = svg.replace(
    /<svg\s+viewBox="[^"]*"[^>]*>/,
    `<svg x="${cx + pad}" y="${cy + pad}" width="${iw}" height="${ih}" viewBox="${vb}" preserveAspectRatio="none">`
  );
  if (isOff) {
    out.push(`<g opacity="0.52">${svg}</g>`);
  } else {
    out.push(svg);
  }
});
out.push('</svg>');
process.stdout.write(out.join(''));
"""
    try:
        svg_str = subprocess.check_output(
            ["node", "-e", node_script, PEDAL_ART_JS, mode, json.dumps(entries)],
            text=True,
            timeout=15,
        )
        png_bytes = subprocess.check_output(
            ["rsvg-convert", "-w", str(sheet_w), "-h", str(sheet_h)],
            input=svg_str.encode("utf-8"),
            timeout=15,
        )
        sw, sh, sheet = _decode_png_rgba(png_bytes)
        if sw != sheet_w or sh != sheet_h:
            return None
    except Exception:
        return None

    sprites: dict[int, bytearray] = {}
    for idx, e in enumerate(entries):
        cx = (idx % cols) * cell
        cy = (idx // cols) * cell
        ew, eh = e["w"], e["h"]
        spr = bytearray(ew * eh * 4)
        for y in range(eh):
            s_off = ((cy + y) * sw + cx) * 4
            d_off = y * ew * 4
            spr[d_off:d_off + ew * 4] = sheet[s_off:s_off + ew * 4]
        sprites[e["off"]] = spr

    _EDITOR_SPRITE_CACHE[key] = sprites
    return sprites


def _apply_theme_to_rgba(rgba: bytearray, theme: str, tint_rgb: tuple[int, int, int]) -> bytearray:
    if theme == "stock":
        return bytearray(rgba)
    out = bytearray(rgba)
    for i in range(0, len(out), 4):
        if out[i + 3] > 5:
            nr, ng, nb = _transform_rgb(out[i], out[i + 1], out[i + 2], theme, tint_rgb)
            out[i] = nr; out[i + 1] = ng; out[i + 2] = nb
    return out


def _encode_emwin_rle32(rgba: bytearray, w: int, h: int) -> bytes:
    """Exact SEGGER emWin RLE32 (GUICC_8888I: R, G, B, inverted_A) encoder verified against GP-200 hardware."""
    total = w * h
    pixels = []
    for i in range(0, total * 4, 4):
        pixels.append((rgba[i], rgba[i + 1], rgba[i + 2], 255 - rgba[i + 3]))

    out = bytearray()
    idx = 0
    while idx < total:
        run = 1
        p0 = pixels[idx]
        while idx + run < total and run < 254 and pixels[idx + run] == p0:
            run += 1
        if run >= 2:
            out.append(run)
            out.extend(p0)
            idx += run
        else:
            lit_start = idx
            lit = 1
            while idx + lit < total and lit < 255:
                if idx + lit + 2 < total and pixels[idx + lit] == pixels[idx + lit + 1] == pixels[idx + lit + 2]:
                    break
                lit += 1
            out.append(0)
            out.append(lit)
            for k in range(lit_start, lit_start + lit):
                out.extend(pixels[k])
            idx += lit
    return bytes(out)


def _quantize_scanline_rgba(rgba: bytearray, w: int, h: int, q_step: int, tol: int) -> bytearray:
    """Scanline-coherent quantization preserving edges while collapsing tiny gradient noise into RLE runs."""
    out = bytearray(len(rgba))
    half = q_step // 2
    for y in range(h):
        pr = pg = pb = pa = -999
        row_base = y * w * 4
        for x in range(w):
            i = row_base + x * 4
            a = rgba[i + 3]
            if a < 14:
                r = g = b = a = 0
            else:
                a = 255 if a > 238 else min(255, ((a + half) // q_step) * q_step)
                r = min(255, ((rgba[i]     + half) // q_step) * q_step)
                g = min(255, ((rgba[i + 1] + half) // q_step) * q_step)
                b = min(255, ((rgba[i + 2] + half) // q_step) * q_step)
            if abs(r - pr) + abs(g - pg) + abs(b - pb) + abs(a - pa) <= tol:
                r, g, b, a = pr, pg, pb, pa
            else:
                pr, pg, pb, pa = r, g, b, a
            out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a
    return out


def _fit_rgba_to_rle32_cap(rgba: bytearray, w: int, h: int, cap: int) -> tuple[bytes | None, bytearray]:
    """Encode RGBA to emWin RLE32, adapting scanline quantization smoothly if needed to fit <= cap."""
    rle = _encode_emwin_rle32(rgba, w, h)
    if len(rle) <= cap:
        return rle, rgba
    for q_step, tol in ((8, 18), (12, 28), (16, 40), (24, 58), (32, 82)):
        q_rgba = _quantize_scanline_rgba(rgba, w, h, q_step, tol)
        rle = _encode_emwin_rle32(q_rgba, w, h)
        if len(rle) <= cap:
            return rle, q_rgba
    return None, rgba


def _recolor_bitmap_inplace(buf: bytearray, bm: dict, theme: str, tint_rgb: tuple[int, int, int]):
    if theme == "stock":
        return
    pos, end, bpp = bm["start"], bm["end"], bm["bpp"]
    px_bytes = 2 if bpp == 16 else 4

    def patch_px(off: int):
        if bpp == 32:
            r, g, b, a = buf[off], buf[off + 1], buf[off + 2], buf[off + 3]
            if a < 250:
                nr, ng, nb = _transform_rgb(r, g, b, theme, tint_rgb)
                buf[off] = nr; buf[off + 1] = ng; buf[off + 2] = nb
        else:
            v = buf[off] | (buf[off + 1] << 8)
            r = ((v >> 11) & 31) * 255 // 31
            g = ((v >> 5) & 63) * 255 // 63
            b = (v & 31) * 255 // 31
            nr, ng, nb = _transform_rgb(r, g, b, theme, tint_rgb)
            nv = ((nr >> 3) << 11) | ((ng >> 2) << 5) | (nb >> 3)
            buf[off] = nv & 0xFF; buf[off + 1] = (nv >> 8) & 0xFF

    while pos < end:
        cmd = buf[pos]; pos += 1
        if cmd == 0:
            cnt = buf[pos]; pos += 1
            for _ in range(cnt):
                patch_px(pos); pos += px_bytes
        else:
            patch_px(pos); pos += px_bytes


def _stamp_crisp_label(rgba: bytearray, w: int, h: int, fam: str, state: str, block_style: str):
    """Overlay crisp 3x5 pixel label onto small hardware sprites so names stay readable from stage distance."""
    if block_style != "realistic" or fam in ("WAH", "VOL", "CAB"):
        return
    is_off = state in ("off", "moff")
    fg = (250, 250, 255, 255) if not is_off else (155, 162, 175, 255)
    if fam in ("AMP", "NAM"):
        y0 = max(6, int(h * 0.28))
        _fill_rect(rgba, w, h, max(5, w // 4), y0 - 1, w // 2, 7, (12, 14, 18, 255), 1)
        _draw_text(rgba, w, h, fam, w // 2, y0, (250, 190, 70, 255) if fam == "NAM" else fg, 1)
    else:
        y0 = int(h * 0.46)
        _fill_rect(rgba, w, h, 6, y0 - 1, w - 12, 7, (12, 14, 18, 255), 1)
        _draw_text(rgba, w, h, fam, w // 2, y0, fg, 1)


KNOB_BITMAP_OFF = 0x128E6D  # Real 46x46 GP-200 visual knob bitmap


def _render_themed_ui_knob(ctx: dict, bm: dict, theme: str, tint_rgb: tuple[int, int, int]) -> tuple[bytes | None, bytearray]:
    """Tint the real 46x46 GP-200 visual UI knob with a crisp theme-colored accent ring."""
    rgba = _decode_bitmap_rgba(ctx["base"], bm)
    if theme == "stock":
        return None, rgba
    ar, ag, ab = _transform_rgb(56, 164, 248, theme, tint_rgb)
    w, h = bm["w"], bm["h"]
    cx, cy = w / 2.0, h / 2.0
    for y in range(h):
        for x in range(w):
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            i = (y * w + x) * 4
            if rgba[i + 3] > 20 and 15.2 <= dist <= 18.8:
                # Crisp colored ring around knob bezel
                rgba[i] = (rgba[i] * 25 + ar * 75) // 100
                rgba[i + 1] = (rgba[i + 1] * 25 + ag * 75) // 100
                rgba[i + 2] = (rgba[i + 2] * 25 + ab * 75) // 100
            elif rgba[i + 3] > 20 and dist < 15.2:
                # Subtle theme tint on knob top face
                rgba[i] = min(255, (rgba[i] * 86 + ar * 14) // 100)
                rgba[i + 1] = min(255, (rgba[i + 1] * 86 + ag * 14) // 100)
                rgba[i + 2] = min(255, (rgba[i + 2] * 86 + ab * 14) // 100)
    return _fit_rgba_to_rle32_cap(rgba, w, h, bm["cap"])


def _get_custom_block_rgba_fitted(ctx: dict, bm: dict, block_style: str, theme: str, tint_rgb: tuple[int, int, int], tint_blocks: bool = False) -> tuple[bytes | None, bytearray]:
    meta = BLOCK_MAP.get(bm["struct_off"])
    if not meta or bm["bpp"] != 32:
        return None, bytearray(bm["w"] * bm["h"] * 4)
    fam, state, base_rgb = meta
    eff_theme = theme if tint_blocks else "stock"
    # Always upgrade NAM to the sleek Neural Amp Modeler VST block even on stock!
    if block_style == "stock":
        if fam != "NAM":
            return None, bytearray(bm["w"] * bm["h"] * 4)
        rgba = _render_custom_block_rgba(bm["w"], bm["h"], fam, state, base_rgb, "stock", eff_theme, tint_rgb)
        return _fit_rgba_to_rle32_cap(rgba, bm["w"], bm["h"], bm["cap"])
    sprites = _load_editor_sprites(ctx, block_style)
    if sprites and bm["struct_off"] in sprites:
        rgba = _apply_theme_to_rgba(sprites[bm["struct_off"]], eff_theme, tint_rgb)
        _stamp_crisp_label(rgba, bm["w"], bm["h"], fam, state, block_style)
        rle, fitted = _fit_rgba_to_rle32_cap(rgba, bm["w"], bm["h"], bm["cap"])
        if rle is not None:
            return rle, fitted
    # Clean crisp flat-vector fallback for ultra-compact slots (e.g. NAM 1376B cap)
    rgba = _render_custom_block_rgba(bm["w"], bm["h"], fam, state, base_rgb, block_style, eff_theme, tint_rgb)
    return _fit_rgba_to_rle32_cap(rgba, bm["w"], bm["h"], bm["cap"])


def _patch_custom_block_inplace(ctx: dict, buf: bytearray, bm: dict, block_style: str, theme: str, tint_rgb: tuple[int, int, int], tint_blocks: bool = False) -> bool:
    rle, _ = _get_custom_block_rgba_fitted(ctx, bm, block_style, theme, tint_rgb, tint_blocks=tint_blocks)
    cap = bm["cap"]
    if rle is None or len(rle) > cap:
        return False  # Safety first: never exceed original RLE slot capacity!
    buf[bm["start"]:bm["start"] + len(rle)] = rle
    if len(rle) < cap:
        buf[bm["start"] + len(rle):bm["start"] + cap] = b"\x00" * (cap - len(rle))
    return True


def _decode_bitmap_rgba(buf: bytes | bytearray, bm: dict) -> bytearray:
    w, h, bpp = bm["w"], bm["h"], bm["bpp"]
    out = bytearray(w * h * 4)
    pos, limit = bm["start"], bm["start"] + bm["cap"]
    px, total = 0, w * h
    while px < total and pos < limit:
        cmd = buf[pos]; pos += 1
        if cmd == 0:
            cnt = buf[pos]; pos += 1
            for _ in range(cnt):
                if px >= total: break
                if bpp == 32:
                    r, g, b, a = buf[pos], buf[pos + 1], buf[pos + 2], buf[pos + 3]
                    out[px * 4:px * 4 + 4] = bytes((r, g, b, 255 - a))
                    pos += 4
                else:
                    v = buf[pos] | (buf[pos + 1] << 8)
                    out[px * 4:px * 4 + 4] = bytes((((v >> 11) & 31) * 255 // 31, ((v >> 5) & 63) * 255 // 63, (v & 31) * 255 // 31, 255))
                    pos += 2
                px += 1
        else:
            if bpp == 32:
                r, g, b, a = buf[pos], buf[pos + 1], buf[pos + 2], buf[pos + 3]
                pix = bytes((r, g, b, 255 - a)); pos += 4
            else:
                v = buf[pos] | (buf[pos + 1] << 8)
                pix = bytes((((v >> 11) & 31) * 255 // 31, ((v >> 5) & 63) * 255 // 63, (v & 31) * 255 // 31, 255)); pos += 2
            for _ in range(cmd):
                if px >= total: break
                out[px * 4:px * 4 + 4] = pix
                px += 1
    return out


def _blit_rgba(canvas: bytearray, cw: int, ch: int, src: bytearray, sw: int, sh: int, dx: int, dy: int):
    for sy in range(sh):
        ty = dy + sy
        if ty < 0 or ty >= ch: continue
        for sx in range(sw):
            tx = dx + sx
            if tx < 0 or tx >= cw: continue
            si = (sy * sw + sx) * 4
            sa = src[si + 3]
            if sa == 0: continue
            di = (ty * cw + tx) * 4
            if sa == 255:
                canvas[di:di + 3] = src[si:si + 3]
            else:
                inv = 255 - sa
                canvas[di]     = (src[si]     * sa + canvas[di]     * inv) // 255
                canvas[di + 1] = (src[si + 1] * sa + canvas[di + 1] * inv) // 255
                canvas[di + 2] = (src[si + 2] * sa + canvas[di + 2] * inv) // 255


def _encode_png_rgba(w: int, h: int, rgba: bytearray) -> bytes:
    def chunk(tag: bytes, d: bytes) -> bytes:
        return struct.pack(">I", len(d)) + tag + d + struct.pack(">I", zlib.crc32(tag + d) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + bytes(rgba[y * w * 4:(y + 1) * w * 4]) for y in range(h))
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 6))
        + chunk(b"IEND", b"")
    )


def _draw_led_orb(canvas: bytearray, cw: int, ch: int, cx: int, cy: int, rgb: tuple[int, int, int], radius: int = 9):
    lr, lg, lb = rgb
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            dist = (dx * dx + dy * dy) ** 0.5
            if dist <= radius:
                tx, ty = cx + dx, cy + dy
                if 0 <= tx < cw and 0 <= ty < ch:
                    di = (ty * cw + tx) * 4
                    alpha = 255 if dist <= radius * 0.45 else int(max(0, (radius - dist) / (radius * 0.55)) * 165)
                    inv = 255 - alpha
                    canvas[di]     = (lr * alpha + canvas[di]     * inv) // 255
                    canvas[di + 1] = (lg * alpha + canvas[di + 1] * inv) // 255
                    canvas[di + 2] = (lb * alpha + canvas[di + 2] * inv) // 255


def get_status() -> dict:
    src = find_custom_html()
    if not src:
        return {
            "ready": False,
            "error": "Descargá Custom0.7.5.html en ~/Descargas o ~/Documentos/GP200/firmware/patchers/.",
            "themes": UI_THEMES, "blockStyles": BLOCK_STYLES, "screens": PREVIEW_SCREENS,
            "ledColors": LED_COLORS, "tntMods": [],
        }
    ctx = _load_base_context()
    mods = []
    for k in ctx["plans"].keys():
        if k == "_shared": continue
        meta = TNT_MOD_LABELS.get(k, {"name": k, "desc": ""})
        mods.append({"id": k, "name": meta["name"], "desc": meta["desc"]})
    return {
        "ready": True,
        "sourceHtml": os.path.basename(ctx["src_path"]),
        "baseVersion": "Custom 0.7.5 (Base v1.8.2)",
        "baseSize": len(ctx["base"]),
        "baseSha256": EXPECTED_BASE_SHA[:12],
        "bitmapCount": len(ctx["bitmaps"]),
        "blockIconCount": sum(1 for b in ctx["bitmaps"] if b["struct_off"] in BLOCK_MAP),
        "themes": UI_THEMES,
        "blockStyles": BLOCK_STYLES,
        "screens": PREVIEW_SCREENS,
        "ledColors": LED_COLORS,
        "tntMods": mods,
    }


def _get_styled_bitmap_rgba(ctx: dict, bm: dict, theme: str, tint_rgb: tuple[int, int, int], block_style: str, tint_blocks: bool = False) -> bytearray:
    soff = bm["struct_off"]
    # 1. Effect blocks keep their authentic colors unless tint_blocks is explicitly enabled
    if soff in BLOCK_MAP and bm["bpp"] == 32:
        rle, fitted_rgba = _get_custom_block_rgba_fitted(ctx, bm, block_style, theme, tint_rgb, tint_blocks=tint_blocks)
        if rle is not None:
            return fitted_rgba
        seg = bytearray(ctx["base"][bm["start"]:bm["start"] + bm["cap"]])
        local_bm = {**bm, "start": 0, "end": bm["end"] - bm["start"], "cap": len(seg)}
        if tint_blocks and theme != "stock":
            _recolor_bitmap_inplace(seg, local_bm, theme, tint_rgb)
        return _decode_bitmap_rgba(seg, local_bm)
    # 2. Real 46x46 GP-200 visual knob gets crisp theme-colored accent ring!
    if soff == KNOB_BITMAP_OFF and theme != "stock":
        rle, knob_rgba = _render_themed_ui_knob(ctx, bm, theme, tint_rgb)
        if rle is not None:
            return knob_rgba
    # 3. Non-block UI chrome bitmaps (knobs, icons, tuner, EQ, drum, cables) follow the UI theme
    seg = bytearray(ctx["base"][bm["start"]:bm["start"] + bm["cap"]])
    local_bm = {**bm, "start": 0, "end": bm["end"] - bm["start"], "cap": len(seg)}
    _recolor_bitmap_inplace(seg, local_bm, theme, tint_rgb)
    return _decode_bitmap_rgba(seg, local_bm)


def render_preview_png(
    theme: str = "glyph",
    tint_hex: str = "#d71921",
    save_color: int = 2,
    block_style: str = "stock",
    screen: str = "play",
    fs_colors: list[str] | None = None,
) -> bytes:
    """Render an authentic 480x272 GP-200 hardware LCD screen preview for all 5 main screens."""
    ctx = _load_base_context()
    by_off = {b["struct_off"]: b for b in ctx["bitmaps"]}
    tint_rgb = _parse_hex_rgb(tint_hex)
    led_entry = next((c for c in LED_COLORS if c["id"] == int(save_color or 2)), LED_COLORS[1])
    led_rgb = _parse_hex_rgb(led_entry["hex"])
    accent_rgb = _transform_rgb(56, 164, 248, theme, tint_rgb)

    cw, ch = 480, 272
    canvas = bytearray(cw * ch * 4)
    for i in range(0, len(canvas), 4):
        canvas[i] = 10; canvas[i + 1] = 12; canvas[i + 2] = 16; canvas[i + 3] = 255

    def blit_bm(soff: int, dx: int, dy: int):
        bm = by_off.get(soff)
        if not bm: return
        rgba = _get_styled_bitmap_rgba(ctx, bm, theme, tint_rgb, block_style, tint_blocks=False)
        _blit_rgba(canvas, cw, ch, rgba, bm["w"], bm["h"], dx, dy)

    # Top hardware status bar (shared across GP-200 screens)
    _fill_rect(canvas, cw, ch, 0, 0, cw, 34, (18, 21, 28, 255))
    _fill_rect(canvas, cw, ch, 0, 34, cw, 1, (40, 46, 58, 255))
    _draw_led_orb(canvas, cw, ch, 460, 17, led_rgb, 9)
    _draw_text(canvas, cw, ch, "SAVE", 432, 14, (165, 172, 185, 255), 1)

    custom_fs = [c for c in (fs_colors or []) if isinstance(c, str)]

    if screen == "play":
        _draw_text(canvas, cw, ch, "01-A", 36, 11, (accent_rgb[0], accent_rgb[1], accent_rgb[2], 255), 2)
        _draw_text(canvas, cw, ch, "CLEAN CHORUS", 168, 12, (242, 244, 248, 255), 2)
        _draw_text(canvas, cw, ch, "DSP 29%", 360, 14, (165, 172, 185, 255), 1)
        # Real S-curve chain cable
        blit_bm(0x104f09, 7, 74)
        # Top row (6 blocks): PRE, WAH, DST, AMP (selected!), NR (bypassed), CAB
        blit_bm(0x153971, 24,  58)   # PRE active
        blit_bm(0x155fc1, 98,  56)   # WAH active
        blit_bm(0x150191, 162, 58)   # DST active
        blit_bm(0x108441, 224, 60)   # AMP selected (54x39!)
        blit_bm(0x116551, 304, 58)   # NR bypassed
        blit_bm(0x14e8b1, 372, 58)   # CAB active
        # Bottom row (5 blocks): EQ, MOD, DLY, RVB, NAM, VOL
        blit_bm(0x150c29, 38,  144)  # EQ active
        blit_bm(0x151975, 116, 144)  # MOD active
        blit_bm(0x14f4b1, 194, 144)  # DLY active
        blit_bm(0x154749, 272, 144)  # RVB active
        blit_bm(0x17b721, 348, 144)  # NAM VST active
        blit_bm(0x155345, 418, 143)  # VOL active
        # Bottom 4 footswitch label strip
        _fill_rect(canvas, cw, ch, 0, 226, cw, 46, (16, 19, 25, 255))
        defaults = [("CTRL 1", (252,157,88)), ("CTRL 2", (88,62,241)), ("SCENE A", (34,197,94)), ("TAP", (63,164,248))]
        for idx, (lbl, col) in enumerate(defaults):
            bx = 10 + idx * 117
            if idx < len(custom_fs) and custom_fs[idx].startswith("#"):
                tc = _parse_hex_rgb(custom_fs[idx])
            else:
                tc = _transform_rgb(col[0], col[1], col[2], theme, tint_rgb)
            _fill_rect(canvas, cw, ch, bx, 234, 108, 28, (24, 28, 36, 255), 5)
            _stroke_rect(canvas, cw, ch, bx, 234, 108, 28, (tc[0], tc[1], tc[2], 255), 5, 1)
            _draw_text(canvas, cw, ch, lbl, bx + 54, 245, (238, 242, 248, 255), 1)

    elif screen == "tuner":
        _draw_text(canvas, cw, ch, "TUNER  440HZ  BYPASS", 145, 14, (220, 226, 236, 255), 1)
        blit_bm(0x13abe9, 13, 52)    # Real 454x100 tuner arc background
        green_bars = [b for b in ctx["bitmaps"] if b["w"] == 34 and b["h"] == 84]
        if len(green_bars) >= 13:
            blit_bm(green_bars[12]["struct_off"], 223, 56)
        elif len(green_bars) >= 3:
            blit_bm(green_bars[2]["struct_off"], 223, 56)
        _draw_text(canvas, cw, ch, "E2", 240, 178, (88, 233, 28, 255), 5)
        _draw_text(canvas, cw, ch, "0.0 CENTS  82.4 HZ", 240, 236, (185, 192, 204, 255), 2)

    elif screen == "eq":
        _draw_text(canvas, cw, ch, "EDIT  EQ  &  VISUAL KNOBS", 164, 14, (235, 240, 248, 255), 1)
        blit_bm(0x112d85, 14, 42)    # Real 42x52 EQ selected block (keeps authentic color!)
        # 3 real 46x46 GP-200 visual knobs tinted by the UI theme!
        for idx, (klbl, kval) in enumerate([("GAIN 64", 0.64), ("FREQ 42", 0.42), ("LEVEL 78", 0.78)]):
            kx = 104 + idx * 122
            ky = 40
            blit_bm(KNOB_BITMAP_OFF, kx, ky)
            # Crisp pointer dot showing knob angle + label
            import math
            ang = math.radians(-135 + kval * 270 - 90)
            px = int(kx + 23 + 11 * math.cos(ang))
            py = int(ky + 23 + 11 * math.sin(ang))
            _fill_circle(canvas, cw, ch, px, py, 2, (accent_rgb[0], accent_rgb[1], accent_rgb[2], 255))
            _draw_text(canvas, cw, ch, klbl, kx + 23, 89, (215, 222, 234, 255), 1)
        blit_bm(0x167091, 9, 102)    # Real 462x140 EQ grid!
        for x in range(44, 444):
            import math
            yy = int(172 - 26 * math.sin((x - 44) / 75.0) - 10 * math.cos((x - 44) / 38.0))
            _fill_rect(canvas, cw, ch, x, yy, 2, 3, (accent_rgb[0], accent_rgb[1], accent_rgb[2], 255))
        _draw_text(canvas, cw, ch, "100HZ +3   400HZ -2   1.6K +4   LEVEL 50", 240, 252, (190, 196, 208, 255), 1)

    elif screen == "global":
        _draw_text(canvas, cw, ch, "GLOBAL  FOOTSWITCH  LED", 150, 14, (235, 240, 248, 255), 1)
        blit_bm(0x266841, 18, 56)    # Real 270x173 GP-200 hardware diagram!
        g_icons = [b for b in ctx["bitmaps"] if b["w"] == 30 and b["h"] == 30][:8]
        for idx, bm in enumerate(g_icons):
            gx = 312 + (idx % 4) * 40
            gy = 64 + (idx // 4) * 44
            blit_bm(bm["struct_off"], gx, gy)
        # 8 RGB footswitch LED orbs along bottom right (uses custom fs_colors if provided!)
        for idx in range(8):
            ox = 312 + (idx % 4) * 40 + 14
            oy = 178 + (idx // 4) * 34
            if idx < len(custom_fs) and custom_fs[idx].startswith("#"):
                c_rgb = _parse_hex_rgb(custom_fs[idx])
            else:
                c_rgb = _parse_hex_rgb(LED_COLORS[idx % len(LED_COLORS)]["hex"])
            _draw_led_orb(canvas, cw, ch, ox, oy, c_rgb, 8)
            _draw_text(canvas, cw, ch, f"FS{idx+1}", ox, oy + 12, (175, 182, 194, 255), 1)

    elif screen == "drum":
        _draw_text(canvas, cw, ch, "DRUM  120 BPM  &  EXP CAL", 160, 14, (235, 240, 248, 255), 1)
        blit_bm(0x14c339, 34, 72)    # Real 96x59 blue Drum kit
        blit_bm(0x157a0d, 172, 62)   # Real 136x79 EXP foot heel
        blit_bm(0x15fb99, 324, 62)   # Real 136x79 EXP foot check
        blit_bm(0x161f89, 248, 162)  # Real 136x79 EXP foot toe
        _draw_text(canvas, cw, ch, "ROCK 01", 82, 152, (235, 240, 248, 255), 2)
        _draw_text(canvas, cw, ch, "120 BPM", 82, 180, (accent_rgb[0], accent_rgb[1], accent_rgb[2], 255), 2)

    return _encode_png_rgba(cw, ch, canvas)


def _apply_tnt_plan(buf: bytearray, plan_entries: list):
    for entry in plan_entries:
        at = int(entry["at"])
        before = bytes.fromhex(entry["before"])
        after = bytes.fromhex(entry["after"])
        if len(before) != len(after):
            raise ValueError(f"Parche TNT con largo desigual en offset {at}")
        if bytes(buf[at:at + len(before)]) != before:
            raise ValueError(f"Verificación fallida en parche TNT (offset {at}).")
        buf[at:at + len(after)] = after


def build_custom_firmware(
    name: str = "GP200_Custom",
    theme: str = "glyph",
    tint_hex: str = "#d71921",
    save_color: int = 2,
    tnt_mods: list[str] | None = None,
    block_style: str = "stock",
) -> dict:
    ctx = _load_base_context()
    fw_mod.ensure_dirs()
    save_color = int(save_color)
    if save_color < 1 or save_color > 7:
        raise ValueError("Color del LED SAVE inválido (debe ser 1..7).")

    out = bytearray(ctx["base"])
    tint_rgb = _parse_hex_rgb(tint_hex)

    # 1. Verified TNT optional mods
    applied_mods = []
    wanted = [m for m in (tnt_mods or []) if m in ctx["plans"] and m != "_shared"]
    for mod_id in wanted:
        _apply_tnt_plan(out, ctx["plans"][mod_id])
        applied_mods.append(mod_id)
    if applied_mods and "_shared" in ctx["plans"]:
        _apply_tnt_plan(out, ctx["plans"]["_shared"])

    # 2. Safe in-place block icons + UI theme ONLY on visual knobs & non-block UI chrome
    recolored = 0
    blocks_replaced = 0
    for bm in ctx["bitmaps"]:
        soff = bm["struct_off"]
        if soff in BLOCK_MAP and bm["bpp"] == 32:
            # Effect blocks keep their authentic colors (never overwritten by UI theme!)
            if _patch_custom_block_inplace(ctx, out, bm, block_style, theme, tint_rgb, tint_blocks=False):
                blocks_replaced += 1
            continue
        if theme != "stock":
            if soff == KNOB_BITMAP_OFF:
                rle, _ = _render_themed_ui_knob(ctx, bm, theme, tint_rgb)
                if rle is not None and len(rle) <= bm["cap"]:
                    out[bm["start"]:bm["start"] + len(rle)] = rle
                    if len(rle) < bm["cap"]:
                        out[bm["start"] + len(rle):bm["start"] + bm["cap"]] = b"\x00" * (bm["cap"] - len(rle))
                    recolored += 1
                    continue
            _recolor_bitmap_inplace(out, bm, theme, tint_rgb)
            recolored += 1

    # 3. Apply SAVE LED RGB bitmask (1..7)
    out[SAVE_COLOR_OFFSET] = save_color

    # 4. Recompute exact Valeton 8-bit firmware checksum at byte 14
    out[14] = calc_checksum(out)

    # 5. Triple safety verification before writing to disk
    if len(out) != EXPECTED_BASE_SIZE:
        raise RuntimeError("Error interno: tamaño final del .bin incorrecto.")
    if out[14] != calc_checksum(out):
        raise RuntimeError("Error interno: checksum inválido.")
    if out[:4] != b"FRMW" or out[16:22] != b"GP-200":
        raise RuntimeError("Error interno: cabecera FRMW/GP-200 corrupta.")

    clean_name = re.sub(r"[^A-Za-z0-9._-]", "_", (name or "GP200_Custom").strip())[:48] or "GP200_Custom"
    if not clean_name.lower().endswith(".bin"):
        clean_name += ".bin"
    dest = os.path.join(fw_mod.MOD_DIR, clean_name)
    tmp = dest + ".tmp"
    with open(tmp, "wb") as f:
        f.write(out)
    os.replace(tmp, dest)

    sha = hashlib.sha256(out).hexdigest()
    return {
        "ok": True,
        "filename": clean_name,
        "path": dest,
        "size": len(out),
        "sha256": sha,
        "checksum": out[14],
        "theme": theme,
        "blockStyle": block_style,
        "saveColor": save_color,
        "bitmapsRecolored": recolored,
        "blocksReplaced": blocks_replaced,
        "tntApplied": applied_mods,
    }
