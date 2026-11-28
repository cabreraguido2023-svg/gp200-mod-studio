"""Firmware manager for Goaltoday Custom Firmware <-> Stock Valeton GP-200."""
import hashlib
import json
import os
import re
import subprocess
import urllib.request

FW_ROOT = os.path.expanduser("~/Documentos/GP200/firmware")
STOCK_DIR = os.path.join(FW_ROOT, "stock")
MOD_DIR = os.path.join(FW_ROOT, "mod")
PATCHER_DIR = os.path.join(FW_ROOT, "patchers")

KNOWN_HASHES = {
    "533e11db06afd16950a57df710e85537626551fca84040c7db09d3c58e8514e8": {
        "kind": "stock",
        "label": "Valeton GP-200 Stock v1.8.2 (base oficial compatible con Goaltoday)",
    },
}

GOALTODAY_API = "https://api.github.com/repos/Goaltoday/GP-200-FIRMWARE-MODS/contents"
GOALTODAY_RAW = "https://raw.githubusercontent.com/Goaltoday/GP-200-FIRMWARE-MODS/main"


def ensure_dirs():
    for d in (STOCK_DIR, MOD_DIR, PATCHER_DIR):
        os.makedirs(d, exist_ok=True)


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def inspect_bin(path: str) -> dict:
    digest = sha256_file(path)
    size = os.path.getsize(path)
    known = KNOWN_HASHES.get(digest)
    # Heuristic detection for Goaltoday MX42/MX43 strings in .bin
    detected_mod = False
    if not known and size < 32 * 1024 * 1024:
        with open(path, "rb") as f:
            blob = f.read()
        if b"MXE1" in blob or b"NAM1" in blob or b"A2L1" in blob or b"MX42" in blob:
            detected_mod = True
    return {
        "name": os.path.basename(path),
        "path": path,
        "size": size,
        "sha256": digest,
        "detected": known["label"] if known else ("Firmware Mod Goaltoday (MX42/NAM detectado)" if detected_mod else "Imagen .bin (revisar origen/SHA-256)"),
        "isVerifiedStock": bool(known and known["kind"] == "stock"),
        "isDetectedMod": detected_mod,
    }


def list_local_firmware() -> dict:
    ensure_dirs()
    stock = []
    mod = []
    patchers = []
    for fname in sorted(os.listdir(STOCK_DIR)):
        p = os.path.join(STOCK_DIR, fname)
        if os.path.isfile(p) and fname.lower().endswith(".bin"):
            stock.append(inspect_bin(p))
    for fname in sorted(os.listdir(MOD_DIR)):
        p = os.path.join(MOD_DIR, fname)
        if os.path.isfile(p) and fname.lower().endswith((".bin", ".zip")):
            if fname.lower().endswith(".bin"):
                mod.append(inspect_bin(p))
            else:
                mod.append({"name": fname, "path": p, "size": os.path.getsize(p), "sha256": sha256_file(p), "detected": "Paquete ZIP de firmware mod"})
    for fname in sorted(os.listdir(PATCHER_DIR)):
        p = os.path.join(PATCHER_DIR, fname)
        if os.path.isfile(p) and fname.lower().endswith(".html"):
            patchers.append({"name": fname, "path": p, "size": os.path.getsize(p)})
    return {
        "rootDir": FW_ROOT,
        "stock": stock,
        "mod": mod,
        "patchers": patchers,
    }


def save_uploaded_bin(category: str, filename: str, content: bytes) -> dict:
    ensure_dirs()
    if category not in ("stock", "mod"):
        raise ValueError("Categoría inválida (usa 'stock' o 'mod').")
    clean = re.sub(r"[^A-Za-z0-9._-]", "_", os.path.basename(filename))
    if not clean.lower().endswith((".bin", ".zip")):
        raise ValueError("Solo se aceptan archivos .bin o .zip.")
    if len(content) < 1024 or len(content) > 32 * 1024 * 1024:
        raise ValueError("Tamaño de archivo de firmware fuera de rango.")
    dest_dir = STOCK_DIR if category == "stock" else MOD_DIR
    dest = os.path.join(dest_dir, clean)
    with open(dest, "wb") as f:
        f.write(content)
    return inspect_bin(dest) if clean.lower().endswith(".bin") else {"name": clean, "path": dest, "size": len(content), "sha256": sha256_file(dest)}


def _http_get_bytes(url: str, timeout: int = 20) -> bytes:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "GP200-Linux-Mod-Studio/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read()
    except Exception:
        out = subprocess.check_output(
            ["curl", "-4", "-fsSL", "--max-time", str(timeout), "-A", "GP200-Linux-Mod-Studio/1.0", url],
            stderr=subprocess.PIPE,
        )
        return out


def check_goaltoday_updates() -> dict:
    ensure_dirs()
    changelog = ""
    readme_txt = ""
    try:
        readme_txt = _http_get_bytes(f"{GOALTODAY_RAW}/README.md", timeout=15).decode("utf-8", errors="replace")
        m = re.search(r"## 1\. What's New.*?(?=## 2\.)", readme_txt, re.S)
        changelog = m.group(0).strip() if m else readme_txt[:2500]
    except Exception:
        pass

    html_files = []
    try:
        items = json.loads(_http_get_bytes(GOALTODAY_API, timeout=15).decode("utf-8"))
        if isinstance(items, list):
            html_files = [
                {"name": it["name"], "size": it["size"], "downloadUrl": it["download_url"]}
                for it in items
                if it.get("type") == "file" and it["name"].lower().endswith(".html")
            ]
    except Exception:
        # Fallback if api.github.com is rate-limited (403): extract Custom0.x.x.html & tools from README.md
        found = sorted(set(re.findall(r"\b(?:Custom[0-9.]+\.html|GP200_Load_NAM_[A-Z]+\.html)\b", readme_txt)), reverse=True)
        for name in found:
            html_files.append({"name": name, "size": 0, "downloadUrl": f"{GOALTODAY_RAW}/{name}"})

    custom_patchers = [f for f in html_files if f["name"].lower().startswith("custom")]
    custom_patchers.sort(key=lambda x: x["name"], reverse=True)
    local_names = set(os.listdir(PATCHER_DIR))
    for p in html_files:
        p["downloaded"] = p["name"] in local_names
    return {
        "latestPatcher": custom_patchers[0] if custom_patchers else None,
        "allHtmlTools": html_files,
        "changelog": changelog,
    }


def download_patcher(filename: str) -> dict:
    ensure_dirs()
    clean = os.path.basename(filename)
    if not re.match(r"^[A-Za-z0-9._-]+\.html$", clean):
        raise ValueError("Nombre de patcher inválido.")
    url = f"{GOALTODAY_RAW}/{clean}"
    dest = os.path.join(PATCHER_DIR, clean)
    data = _http_get_bytes(url, timeout=60)
    with open(dest, "wb") as f:
        f.write(data)
    return {"ok": True, "name": clean, "path": dest, "size": len(data)}
