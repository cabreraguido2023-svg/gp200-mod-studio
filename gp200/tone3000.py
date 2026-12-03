"""Official TONE3000 API v1 (OAuth 2.0 PKCE) + Local NAM A2 Lite Library manager."""
import base64
import hashlib
import json
import os
import re
import secrets
import subprocess
import time
import urllib.parse
import urllib.request

CONFIG_DIR = os.path.expanduser("~/.config/gp200-mod-studio")
CONFIG_PATH = os.path.join(CONFIG_DIR, "tone3000.json")
NAM_LIB_DIR = os.path.expanduser("~/Documentos/GP200/nam-library")
T3K_BASE = "https://www.tone3000.com"
CALLBACK_URI = "http://127.0.0.1:18420/api/tone3000/callback"


def ensure_dirs():
    os.makedirs(CONFIG_DIR, exist_ok=True)
    os.makedirs(NAM_LIB_DIR, exist_ok=True)


def _http_request(method: str, url: str, headers: dict | None = None, body: bytes | None = None, timeout: int = 25) -> tuple[int, bytes]:
    hdrs = {"User-Agent": "GP200-Linux-Mod-Studio/2.0"}
    if headers:
        hdrs.update(headers)
    try:
        req = urllib.request.Request(url, data=body, headers=hdrs, method=method)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except Exception:
        # Fallback to curl -4 if Python DNS/IPv6 fails
        cmd = ["curl", "-4", "-sS", "-w", "\n%{http_code}", "--max-time", str(timeout), "-X", method]
        for k, v in hdrs.items():
            cmd += ["-H", f"{k}: {v}"]
        if body is not None:
            cmd += ["--data-binary", "@-"]
        cmd.append(url)
        p = subprocess.run(cmd, input=body, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        raw = p.stdout
        if b"\n" in raw:
            content, code_b = raw.rsplit(b"\n", 1)
            try:
                return int(code_b.strip()), content
            except ValueError:
                return 500, raw
        return 500, p.stderr


class Tone3000Manager:
    def __init__(self, catalog):
        ensure_dirs()
        self.catalog = catalog
        self.pending_pkce: dict[str, dict] = {}
        self.last_selected_tone_id: str | None = None
        self.cfg = self._load_cfg()

    def _load_cfg(self) -> dict:
        if os.path.isfile(CONFIG_PATH):
            try:
                with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {}

    def _save_cfg(self):
        ensure_dirs()
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(self.cfg, f, indent=2)
        try:
            os.chmod(CONFIG_PATH, 0o600)
        except OSError:
            pass

    def status(self) -> dict:
        pub = self.cfg.get("publishable_key", "")
        has_token = bool(self.cfg.get("access_token"))
        exp = self.cfg.get("expires_at", 0)
        return {
            "hasKey": bool(pub),
            "keyPrefix": (pub[:14] + "…") if len(pub) > 14 else pub,
            "connected": has_token,
            "expiresAt": exp,
            "lastSelectedToneId": self.last_selected_tone_id,
            "libraryDir": NAM_LIB_DIR,
            "callbackUri": CALLBACK_URI,
        }

    def set_publishable_key(self, key: str) -> dict:
        clean = key.strip()
        if clean and not clean.startswith("t3k_pub_"):
            raise ValueError("La Publishable Key de TONE3000 empieza con 't3k_pub_'. No pegues una clave secreta.")
        self.cfg["publishable_key"] = clean
        if not clean:
            self.cfg.pop("access_token", None)
            self.cfg.pop("refresh_token", None)
            self.cfg.pop("expires_at", None)
        self._save_cfg()
        return self.status()

    def disconnect(self) -> dict:
        self.cfg.pop("access_token", None)
        self.cfg.pop("refresh_token", None)
        self.cfg.pop("expires_at", None)
        self._save_cfg()
        return self.status()

    def start_oauth(self, prompt: str | None = None, gear: str | None = None) -> dict:
        pub = self.cfg.get("publishable_key", "").strip()
        if not pub:
            raise ValueError(
                "Primero pegá tu Publishable Key gratuita (t3k_pub_...) de tone3000.com/settings (sección API Keys)."
            )
        verifier = base64.urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b"=").decode("ascii")
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest()).rstrip(b"=").decode("ascii")
        state_tok = secrets.token_urlsafe(18)
        self.pending_pkce[state_tok] = {"verifier": verifier, "created": time.time()}
        # Prune old pending states
        cutoff = time.time() - 900
        self.pending_pkce = {k: v for k, v in self.pending_pkce.items() if v["created"] > cutoff}

        params = {
            "client_id": pub,
            "response_type": "code",
            "redirect_uri": CALLBACK_URI,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
            "state": state_tok,
            "format": "nam",
            "architecture": "2",
        }
        if prompt:
            params["prompt"] = prompt
        if gear and gear != "all":
            params["gears"] = gear
        url = f"{T3K_BASE}/api/v1/oauth/authorize?{urllib.parse.urlencode(params)}"
        return {"authorizeUrl": url, "state": state_tok}

    def handle_callback(self, qs: dict) -> tuple[bool, str]:
        err = (qs.get("error") or [""])[0]
        code = (qs.get("code") or [""])[0]
        state_tok = (qs.get("state") or [""])[0]
        tone_id = (qs.get("tone_id") or [""])[0]
        if tone_id:
            self.last_selected_tone_id = tone_id
        if err and not code:
            return False, f"Autorización cancelada o con error: {err}"
        entry = self.pending_pkce.pop(state_tok, None)
        if not entry:
            return False, "Estado OAuth (state) inválido o vencido. Volvé a intentarlo desde la app."
        if not code:
            return True, "Operación cancelada."

        pub = self.cfg.get("publishable_key", "")
        payload = json.dumps({
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": CALLBACK_URI,
            "client_id": pub,
            "code_verifier": entry["verifier"],
        }).encode("utf-8")
        st, body = _http_request(
            "POST",
            f"{T3K_BASE}/api/v1/oauth/token",
            headers={"Content-Type": "application/json"},
            body=payload,
        )
        if st >= 400:
            return False, f"Error obteniendo token OAuth ({st}): {body.decode('utf-8', errors='replace')[:220]}"
        tok = json.loads(body.decode("utf-8"))
        self.cfg["access_token"] = tok.get("access_token", "")
        if tok.get("refresh_token"):
            self.cfg["refresh_token"] = tok["refresh_token"]
        self.cfg["expires_at"] = int(time.time()) + int(tok.get("expires_in", 3600))
        self._save_cfg()
        if tone_id:
            return True, f"¡Conectado y tono #{tone_id} seleccionado! Ya podés cerrar esta pestaña y volver a GP-200 Mod Studio."
        return True, "¡Conectado a TONE3000! Ya podés cerrar esta pestaña y volver a GP-200 Mod Studio."

    def _ensure_token(self) -> str:
        tok = self.cfg.get("access_token", "")
        if not tok:
            raise RuntimeError("No estás conectado a TONE3000. Conectá tu cuenta primero.")
        exp = self.cfg.get("expires_at", 0)
        if exp and time.time() > exp - 60 and self.cfg.get("refresh_token"):
            self._refresh_token()
            tok = self.cfg.get("access_token", "")
        return tok

    def _refresh_token(self):
        payload = json.dumps({
            "grant_type": "refresh_token",
            "refresh_token": self.cfg.get("refresh_token", ""),
            "client_id": self.cfg.get("publishable_key", ""),
        }).encode("utf-8")
        st, body = _http_request(
            "POST",
            f"{T3K_BASE}/api/v1/oauth/token",
            headers={"Content-Type": "application/json"},
            body=payload,
        )
        if st >= 400:
            self.disconnect()
            raise RuntimeError("La sesión de TONE3000 venció. Volvé a conectar.")
        tok = json.loads(body.decode("utf-8"))
        self.cfg["access_token"] = tok.get("access_token", "")
        if tok.get("refresh_token"):
            self.cfg["refresh_token"] = tok["refresh_token"]
        self.cfg["expires_at"] = int(time.time()) + int(tok.get("expires_in", 3600))
        self._save_cfg()

    def _api_get(self, path_and_query: str) -> dict:
        tok = self._ensure_token()
        url = f"{T3K_BASE}{path_and_query}"
        st, body = _http_request("GET", url, headers={"Authorization": f"Bearer {tok}", "Accept": "application/json"})
        if st == 401 and self.cfg.get("refresh_token"):
            self._refresh_token()
            tok = self.cfg.get("access_token", "")
            st, body = _http_request("GET", url, headers={"Authorization": f"Bearer {tok}", "Accept": "application/json"})
        if st >= 400:
            msg = body.decode("utf-8", errors="replace")[:260]
            raise RuntimeError(f"TONE3000 API ({st}): {msg}")
        return json.loads(body.decode("utf-8"))

    def browse_tones(self, mode: str = "trending", query: str = "", gear: str = "all", page: int = 1, only_lite: bool = False) -> dict:
        params = {}
        if only_lite:
            params["format"] = "nam"
            params["architecture"] = "2"
            params["sizes"] = "lite"
        if gear and gear != "all":
            params["gear"] = gear
            params["gears"] = gear
        if mode == "search" and query.strip():
            params["query"] = query.strip()
            params["page"] = str(max(1, page))
            params["page_size"] = "24"
            ep = f"/api/v1/tones/search?{urllib.parse.urlencode(params)}"
        elif mode == "latest":
            ep = f"/api/v1/tones/latest?{urllib.parse.urlencode(params)}" if params else "/api/v1/tones/latest"
        elif mode == "favorited":
            ep = f"/api/v1/tones/favorited?{urllib.parse.urlencode(params)}" if params else "/api/v1/tones/favorited"
        elif mode == "downloaded":
            ep = f"/api/v1/tones/downloaded?{urllib.parse.urlencode(params)}" if params else "/api/v1/tones/downloaded"
        else:
            ep = f"/api/v1/tones/trending?{urllib.parse.urlencode(params)}" if params else "/api/v1/tones/trending"
        raw = self._api_get(ep)
        items = raw.get("data", raw if isinstance(raw, list) else [])
        tones = []
        for t in items:
            tones.append({
                "id": t.get("id"),
                "title": t.get("title") or t.get("name") or f"Tone #{t.get('id')}",
                "description": (t.get("description") or "")[:180],
                "gear": t.get("gear") or "",
                "make": t.get("make") or "",
                "creator": (t.get("user") or {}).get("username") or t.get("username") or "",
                "modelsCount": t.get("models_count") or 0,
                "url": t.get("url") or f"{T3K_BASE}/tones/{t.get('id')}",
            })
        return {"tones": tones, "mode": mode}

    def get_tone_models(self, tone_id: str | int, only_a2_lite: bool = False) -> dict:
        tone = self._api_get(f"/api/v1/tones/{tone_id}")
        tone_obj = tone.get("data", tone)
        q = f"/api/v1/models?tone_id={tone_id}" + ("&architecture=2" if only_a2_lite else "")
        m_resp = self._api_get(q)
        models_raw = m_resp.get("data", m_resp if isinstance(m_resp, list) else [])
        tone_gear = str(tone_obj.get("gear") or "").lower()
        models = []
        for m in models_raw:
            size_str = str(m.get("size") or "").lower()
            arch_str = str(m.get("architecture") or "").lower()
            name_str = str(m.get("name") or "")
            url_str = str(m.get("model_url") or "")
            is_ir = url_str.lower().endswith((".wav", ".ir")) or tone_gear in ("ir", "cab", "cabinet") or "ir" in size_str
            is_a2_lite = (not is_ir) and (("lite" in size_str or "lite" in name_str.lower()) and ("2" in arch_str or "a2" in size_str or "a2" in name_str.lower()))
            models.append({
                "id": m.get("id"),
                "name": name_str or f"Model {m.get('id')}",
                "size": m.get("size") or ("IR" if is_ir else ""),
                "architecture": m.get("architecture") or "",
                "modelUrl": url_str,
                "gear": tone_gear,
                "isIr": is_ir,
                "likelyA2Lite": is_a2_lite,
            })
        if only_a2_lite:
            models = [m for m in models if m["likelyA2Lite"]]
        return {
            "tone": {
                "id": tone_obj.get("id", tone_id),
                "title": tone_obj.get("title") or tone_obj.get("name") or f"Tone #{tone_id}",
                "gear": tone_obj.get("gear") or "",
                "creator": (tone_obj.get("user") or {}).get("username") or "",
                "description": tone_obj.get("description") or "",
                "url": tone_obj.get("url") or f"{T3K_BASE}/tones/{tone_id}",
            },
            "models": models,
        }

    def download_model_to_library(self, model_url: str, filename_hint: str, tone_title: str = "") -> dict:
        if not model_url:
            raise ValueError("URL de modelo vacía.")
        tok = self._ensure_token()
        st, raw = _http_request("GET", model_url, headers={"Authorization": f"Bearer {tok}"}, timeout=40)
        if st >= 400:
            raise RuntimeError(f"No se pudo descargar el modelo ({st}).")
        # Validate whether it is a genuine GP-200 A2 Lite 48kHz NAM
        compatible = False
        compat_msg = ""
        try:
            self.catalog.parse_nam_a2_lite(raw)
            compatible = True
            compat_msg = "WaveNet A2 Lite 48 kHz (1871 pesos) · 100% compatible con GP-200"
        except Exception as e:
            compat_msg = str(e)

        ensure_dirs()
        stem = re.sub(r"[^A-Za-z0-9._-]+", "_", f"{tone_title}_{filename_hint}".strip("_"))[:60] or f"tone_{int(time.time())}"
        if not stem.lower().endswith(".nam"):
            stem += ".nam"
        dest = os.path.join(NAM_LIB_DIR, stem)
        with open(dest, "wb") as f:
            f.write(raw)
        return {
            "ok": True,
            "filename": stem,
            "path": dest,
            "size": len(raw),
            "compatible": compatible,
            "message": compat_msg,
        }

    # --- Local NAM Library (100% Offline) ---
    def save_local_nam(self, filename: str, raw: bytes) -> dict:
        ensure_dirs()
        clean = re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(filename))
        if not clean.lower().endswith(".nam"):
            clean += ".nam"
        dest = os.path.join(NAM_LIB_DIR, clean)
        with open(dest, "wb") as f:
            f.write(raw)
        return self._inspect_local_file(dest)

    def _inspect_local_file(self, path: str) -> dict:
        fname = os.path.basename(path)
        size = os.path.getsize(path)
        compatible = False
        detail = ""
        arch = ""
        sr = None
        try:
            with open(path, "rb") as f:
                raw = f.read()
            doc = json.loads(raw.decode("utf-8"))
            arch = str(doc.get("architecture") or "")
            sr = doc.get("sample_rate")
            self.catalog.parse_nam_a2_lite(raw)
            compatible = True
            detail = "A2 Lite · 48 kHz · compatible"
        except Exception as e:
            detail = str(e)[:110]
        suggested = re.sub(r"\.nam$", "", fname, flags=re.I)
        suggested = re.sub(r"[^A-Za-z0-9 _-]", "_", suggested)[:16].strip() or "NAM_MODEL"
        return {
            "filename": fname,
            "path": path,
            "size": size,
            "architecture": arch,
            "sampleRate": sr,
            "compatible": compatible,
            "detail": detail,
            "suggestedName": suggested,
        }

    def list_local_library(self, only_compatible: bool = False) -> list[dict]:
        ensure_dirs()
        out = []
        for fn in sorted(os.listdir(NAM_LIB_DIR)):
            if fn.lower().endswith(".nam"):
                p = os.path.join(NAM_LIB_DIR, fn)
                if os.path.isfile(p):
                    info = self._inspect_local_file(p)
                    if not only_compatible or info["compatible"]:
                        out.append(info)
        return out

    def read_local_nam_bytes(self, filename: str) -> bytes:
        clean = os.path.basename(filename)
        p = os.path.join(NAM_LIB_DIR, clean)
        if not os.path.isfile(p):
            raise FileNotFoundError(f"Archivo NAM no encontrado: {clean}")
        with open(p, "rb") as f:
            return f.read()
