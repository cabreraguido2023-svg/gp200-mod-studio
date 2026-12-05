"""High-level GP-200 device controller with MX42/MX43 Goaltoday Custom Firmware support."""
import base64
import datetime
import json
import math
import os
import struct
import time
from urllib.parse import quote

from .catalog import FAMILIES, MODULES, NAM_RECORD_SIZE, Mx42Catalog
from . import ir as ir_mod
from .preset import PresetDocument, slot_label
from .protocol import (
    CAP_FLAGS,
    RawMidiTransport,
    build_read_request,
    crc32_bytes,
)
from .settings import (
    EQ_BY_SELECTOR,
    GLOBAL_BY_SELECTOR,
    parse_state_records,
)

BACKUP_ROOT = os.path.expanduser("~/Documentos/GP200/backups")
OFFLINE_PRESETS_DIR = os.path.expanduser("~/Documentos/GP200/offline-presets")
SCENES_DIR = os.path.expanduser("~/Documentos/GP200/scenes")
PRESET_NAMES_CACHE = os.path.expanduser("~/.config/gp200-mod-studio/preset-names.json")


class Gp200Device:
    def __init__(self, data_dir: str, artwork_root: str | None = None):
        self.catalog = Mx42Catalog(data_dir)
        self.artwork_root = artwork_root
        self._art_index: dict[str, dict[str, str]] | None = None
        self.midi = RawMidiTransport()
        self.connected = False
        self.dev_path: str | None = None
        self.format_code: int = 0
        self.capabilities: int = 0
        self.cap_list: list[str] = []
        self.max_chunk: int = 1024
        self.auto_cab_match: bool = False
        self.last_preset: PresetDocument | None = None
        self.last_chain: dict | None = None
        self.last_scene_info: dict | None = None
        self.last_scene_status: int | None = None
        self.last_scene_rev: int = 0
        self._last_scene_cmd_at: float = 0.0
        self.nam_slots_cache: list[dict] = []
        self.user_ir_cache: list[dict] = []
        self._last_admission_key: tuple[int, ...] | None = None
        self._last_admission_res: dict | None = None
        self.preset_names: dict[str, str] = self._load_preset_names_cache()
        self.offline_mode: bool = False
        self.offline_doc: PresetDocument | None = None
        self.offline_chain: dict = {
            "enabled": False,
            "start": 5,
            "split": 7,
            "end": 7,
            "blend": 50.0,
            "align": 0,
            "inverted": False,
            "revision": 0,
        }
        self.offline_filename: str | None = None
        self.ui_revision: int = 1
        self._last_state_cache: dict | None = None

    def _bump_revision(self, payload: dict | None = None) -> dict | None:
        self.ui_revision += 1
        if payload is not None:
            payload["uiRevision"] = self.ui_revision
            self._last_state_cache = payload
        return payload

    def get_sync_update(self, since: int = 0) -> dict:
        if since == self.ui_revision and self._last_state_cache is not None:
            return {"changed": False, "uiRevision": self.ui_revision}
        if self._last_state_cache is not None:
            return {"changed": True, "uiRevision": self.ui_revision, "state": self._last_state_cache}
        return {"changed": False, "uiRevision": self.ui_revision}

    @staticmethod
    def _load_preset_names_cache() -> dict[str, str]:
        if os.path.isfile(PRESET_NAMES_CACHE):
            try:
                with open(PRESET_NAMES_CACHE, "r", encoding="utf-8") as f:
                    d = json.load(f)
                    if isinstance(d, dict):
                        return {str(k): str(v) for k, v in d.items()}
            except Exception:
                pass
        return {}

    def _save_preset_names_cache(self):
        try:
            os.makedirs(os.path.dirname(PRESET_NAMES_CACHE), exist_ok=True)
            with open(PRESET_NAMES_CACHE, "w", encoding="utf-8") as f:
                json.dump(self.preset_names, f, indent=2, ensure_ascii=False)
        except Exception:
            pass

    def _remember_preset_name(self, slot: int, name: str, flush: bool = True):
        key = str(int(slot))
        if self.preset_names.get(key) != name:
            self.preset_names[key] = name
            if flush:
                self._save_preset_names_cache()

    def get_preset_names(self, refresh: bool = False, start: int | None = None, count: int | None = None) -> dict:
        if refresh and self.connected:
            s0 = 0 if start is None else max(0, min(255, int(start)))
            cnt = 256 if count is None else max(1, min(256 - s0, int(count)))
            with self.midi.lock:
                for s in range(s0, s0 + cnt):
                    doc = self._read_saved_doc(s)
                    self.preset_names[str(s)] = doc.name
            self._save_preset_names_cache()
        return {"names": dict(self.preset_names), "count": len(self.preset_names)}

    def _build_art_index(self) -> dict[str, dict[str, str]]:
        idx: dict[str, dict[str, str]] = {}
        if not self.artwork_root:
            return idx
        bg_root = os.path.join(self.artwork_root, "effects_bg")
        if not os.path.isdir(bg_root):
            return idx
        for fam in os.listdir(bg_root):
            fdir = os.path.join(bg_root, fam)
            if not os.path.isdir(fdir):
                continue
            fmap: dict[str, str] = {}
            for fn in os.listdir(fdir):
                if fn.lower().endswith(".png"):
                    stem = os.path.splitext(fn)[0]
                    fmap[stem.lower()] = f"effects_bg/{fam}/{fn}"
            idx[fam.upper()] = fmap
        return idx

    def resolve_artwork(self, family_name: str, resource_name: str, algo_name: str, is_none: bool) -> str | None:
        if is_none or not self.artwork_root:
            return None
        if self._art_index is None or not self._art_index:
            self._art_index = self._build_art_index()
        fam_map = self._art_index.get(family_name.upper(), {})
        if not fam_map:
            return None
        candidates = []
        if family_name.upper() == "NAM":
            if resource_name:
                candidates.append(f"nam_{resource_name}".lower())
            candidates.append("nam_snaptone")
            if fam_map:
                # Fallback to the single NAM artwork in effects_bg/NAM/
                rel = next(iter(fam_map.values()))
                return "/artwork/" + quote(rel, safe="/")
        if resource_name:
            candidates.append(resource_name.lower())
        if algo_name:
            candidates.append(algo_name.lower())
        for c in candidates:
            if c in fam_map:
                return "/artwork/" + quote(fam_map[c], safe="/")
        return None

    def supports(self, bit: int) -> bool:
        return (self.capabilities & bit) == bit

    def _wait_idle(self, timeout: float = 3.0):
        if not self.supports(16):  # SceneSnapshot
            time.sleep(0.08)
            return
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            st, _, _, _, _ = self.midi.mxe_request(2, 0)
            if st == 0:
                return
            if st not in (1, 3):
                raise IOError(f"MX42 readiness rechazado (status={st}).")
            time.sleep(0.01)
        raise TimeoutError("MX42 no quedó listo tras la operación.")

    def _read_state_records(self) -> list[tuple[int, bytes]]:
        frames = build_read_request("state")
        return self.midi.exchange_frames(
            frames,
            match_fn=lambda rs: any(t == 0x1007 and len(v) == 72 for t, v in rs)
            and any(t == 0x1004 and len(v) == 124 for t, v in rs),
            timeout=2.5,
        )

    def _read_global_state(self) -> tuple[int, int, bool]:
        recs = self._read_state_records()
        g72 = next(v for t, v in recs if t == 0x1007 and len(v) == 72)
        fmt = struct.unpack_from("<H", g72, 0)[0]
        cur_preset = struct.unpack_from("<H", g72, 4)[0]
        auto_cab = struct.unpack_from("<h", g72, 70)[0] != 0
        return fmt, cur_preset, auto_cab

    def _read_active_doc(self) -> PresetDocument:
        frames = build_read_request("active_preset")

        def match_active(rs):
            has_ctx = any(t == 0 and len(v) == 4 and struct.unpack_from("<H", v, 0)[0] == 0 for t, v in rs)
            has_gen = any(t == 2 and len(v) == 88 for t, v in rs)
            eff_cnt = sum(1 for t, v in rs if t == 20 and len(v) == 68)
            return has_ctx and has_gen and eff_cnt == 11

        recs = self.midi.exchange_frames(frames, match_fn=match_active, timeout=3.0)
        return PresetDocument.from_snapshot(recs, self.format_code)

    def _read_saved_doc(self, slot: int) -> PresetDocument:
        frames = build_read_request("saved_preset", slot)

        def match_saved(rs):
            has_ctx = any(t == 0 and len(v) == 4 and struct.unpack_from("<H", v, 0)[0] == 1 for t, v in rs)
            has_gen = any(t == 2 and len(v) == 88 and struct.unpack_from("<H", v, 0)[0] == slot for t, v in rs)
            eff_cnt = sum(1 for t, v in rs if t == 20 and len(v) == 68)
            return has_ctx and has_gen and eff_cnt == 11

        recs = self.midi.exchange_frames(frames, match_fn=match_saved, timeout=3.0)
        return PresetDocument.from_snapshot(recs, self.format_code)

    def _read_chain_usb(self) -> dict | None:
        if not self.supports(8):
            return None
        st, rev, _, _, p = self.midi.mxe_request(1, 0)
        if st != 0 or len(p) != 32:
            return None
        en, c_start, c_split, c_end, blend_u, align_u, inv, crc = struct.unpack("<7II", p)
        if crc != crc32_bytes(p[:28]):
            return None
        blend = struct.unpack("<f", struct.pack("<I", blend_u))[0]
        align = struct.unpack("<i", struct.pack("<I", align_u))[0]
        self.last_chain = {
            "enabled": bool(en),
            "start": c_start,
            "split": c_split,
            "end": c_end,
            "blend": round(float(blend), 2),
            "align": int(align),
            "inverted": bool(inv),
            "revision": rev,
        }
        return self.last_chain

    def _scene_cooldown(self, min_gap: float = 0.52):
        wait = (self._last_scene_cmd_at + min_gap) - time.monotonic()
        if wait > 0:
            time.sleep(wait)

    def _scene_mailbox(self, slot: int, vol_code: int, cmd: int) -> int:
        if cmd != 0:
            self._scene_cooldown()
        val = bytearray(12)
        val[0] = 10
        val[1] = 15
        struct.pack_into("<II", val, 4, vol_code & 0xFFFFFFFF, 0x53430000 | ((slot & 0xFF) << 8) | (cmd & 0xFF))

        def is_scene_reply(t: int, v: bytes) -> bool:
            return (
                t == 5
                and len(v) == 12
                and v[0] == 10
                and v[1] == 15
                and v[9] == (slot & 0xFF)
                and v[11] == 0x53
                and v[10] in (0x43, 0x52)
                and v[8] <= 5
            )

        recs = self.midi.write_records(
            [(0, bytes(4)), (5, bytes(val))],
            match_fn=lambda rs: any(is_scene_reply(t, v) for t, v in rs),
            timeout=3.0,
        )
        if cmd != 0:
            self._last_scene_cmd_at = time.monotonic()
        matched = [v for t, v in recs if is_scene_reply(t, v)]
        return matched[-1][8]

    def _scene_info_from_code(self, code: int) -> dict:
        info = {
            "supported": self.supports(16),
            "baseSupported": self.supports(64),
            "status": code,
            "enabled": code != 4,
            "activeScene": "BASE" if code == 5 else (code if 0 <= code <= 3 else None),
            "hasScenes": code != 4,
            "hasBase": code != 4,
            "revision": self.last_scene_rev,
        }
        self.last_scene_status = code
        self.last_scene_info = info
        return info

    def _read_scene_state(self, doc: PresetDocument) -> dict:
        if not self.supports(16):
            info = {
                "supported": False,
                "baseSupported": False,
                "status": None,
                "enabled": False,
                "activeScene": None,
                "hasScenes": False,
                "hasBase": False,
                "revision": 0,
            }
            self.last_scene_info = info
            return info
        vol_code = doc.get_effect(10)["code"]
        code = self._scene_mailbox(doc.index, vol_code, 0)
        return self._scene_info_from_code(code)

    def _refresh_user_ir_names(self):
        """Read all 20 User IR slot names from GP-200 via TLV 0x1009 (IrService.Catalog)."""
        slots = []
        for slot in range(20):
            q = bytearray(24)
            struct.pack_into("<H", q, 0, slot)
            q[2] = 1
            frames = self.midi.exchange_frames(
                # Command 0x11 read query for TLV 0x1009
                __import__("gp200.protocol", fromlist=["encode_frames"]).encode_frames(0x11, [(0x1009, bytes(q))]),
                match_fn=lambda rs, s=slot: any(
                    t == 0x1009 and len(v) == 24 and struct.unpack_from("<H", v, 0)[0] == s for t, v in rs
                ),
                timeout=1.5,
                frame_delay=0.001,
            )
            rec = next(v for t, v in frames if t == 0x1009 and len(v) == 24 and struct.unpack_from("<H", v, 0)[0] == slot)
            state_val = struct.unpack_from("<H", rec, 2)[0]
            checksum = struct.unpack_from("<I", rec, 4)[0]
            name = rec[8:24].split(b"\x00")[0].decode("latin-1", errors="replace").strip()
            slots.append({"index": slot, "state": state_val, "checksum": checksum, "name": name})
        self.user_ir_cache = slots
        self.catalog.set_user_ir_names(slots)

    def _refresh_nam_names(self):
        if not self.supports(128):
            return
        names = []
        slots = []
        for s in range(32):
            st, _, _, _, p = self.midi.mxe_request(3, 0, arg0=s)
            if st == 0 and len(p) == 48:
                _, used, _, _ = struct.unpack_from("<4I", p, 0)
                nm = p[16:48].split(b"\x00")[0].decode("ascii", errors="replace") if used else ""
                names.append(nm)
                slots.append({"index": s, "name": nm, "used": bool(used)})
            else:
                names.append("")
                slots.append({"index": s, "name": "", "used": False})
        self.catalog.set_nam_names(names)
        self.nam_slots_cache = slots

    def connect(self) -> dict:
        with self.midi.lock:
            self.dev_path = self.midi.open(force=True)
            # 1. Identity
            id_frames = build_read_request("identity")
            self.midi.exchange_frames(id_frames, match_fn=lambda rs: any(t == 0x2001 for t, _ in rs), timeout=2.0)
            # 2. Global state
            self.format_code, cur_slot, self.auto_cab_match = self._read_global_state()
            # 3. MXE1 Probe
            self.capabilities = 0
            self.cap_list = []
            try:
                st, _, _, _, p = self.midi.mxe_request(0, 0, timeout=1.0)
                if st == 0 and len(p) == 32:
                    ver, flags, nam_slots, fsw, scene_bytes, chunk, families, layout_id = struct.unpack("<8I", p)
                    if ver == 1 and layout_id == 0x3149584D:
                        self.capabilities = flags
                        self.max_chunk = chunk
                        self.cap_list = [name for bit, name in CAP_FLAGS.items() if flags & bit]
            except Exception:
                pass

            # 4. CAB map, User IR names & NAM names
            if self.supports(2048):
                try:
                    st, _, cnt, _, p = self.midi.mxe_request(3, 1)
                    if st == 0 and len(p) == cnt * 4:
                        ids = list(struct.unpack(f"<{cnt}I", p))
                        self.catalog.apply_cab_map(ids)
                except Exception:
                    pass
            try:
                self._refresh_user_ir_names()
            except Exception:
                pass
            if self.supports(128):
                self._refresh_nam_names()

            self.connected = True
            self.offline_mode = False
            self._last_admission_key = None
            self._last_admission_res = None
            return self.get_full_state()

    def _check_admission(self, doc: PresetDocument) -> dict:
        if not self.supports(256):  # PresetAdmission
            return {"supported": False, "admitted": True, "status": 0}
        codes = tuple(int(doc.get_effect(m)["code"]) for m in range(11))
        if codes == self._last_admission_key and self._last_admission_res is not None:
            return self._last_admission_res
        try:
            payload = struct.pack("<11I", *codes)
            st, _, _, _, _ = self.midi.mxe_request(4, 0, payload=payload, timeout=0.6)
            res = {"supported": True, "admitted": st == 0, "status": int(st)}
            self._last_admission_key = codes
            self._last_admission_res = res
            return res
        except Exception:
            return {"supported": True, "admitted": True, "status": -1}

    @staticmethod
    def _estimate_block_dsp(ef: dict) -> tuple[float, float, bool]:
        """Estimate per-block DSP % calibrated against Goaltoday MX42/MX43 firmware budgets.
        Returns (active_pct, bypassed_pct, heavy_even_bypassed)."""
        if ef.get("isNone"):
            return 0.0, 0.0, False
        fam = ef.get("familyName", "")
        name = (ef.get("algorithmName") or "").lower()

        if fam == "NAM":
            # Goaltoday README: NAM A2 Lite uses ~55% of DSP budget when active; keeps small base overhead when bypassed
            return 55.0, 4.0, True

        # Goaltoday README explicitly flags these as consuming DSP resources even when switched off
        if fam == "DST":
            if "snaptone" in name or "snap" in name:
                return 22.0, 12.0, True
            if any(k in name for k in ("empire", "revolt", "bass hammer", "flagman")):
                return 14.0, 8.0, True
            return 4.0, 0.5, False

        if fam == "DLY":
            if any(k in name for k in ("broken", "ice")):
                return 11.0, 6.5, True
            if any(k in name for k in ("shimmer", "reverse", "multi", "galaxy", "dual")):
                return 7.5, 0.5, False
            return 5.5, 0.5, False

        if fam == "RVB":
            if any(k in name for k in ("tube spring", "amp spring")):
                return 11.0, 6.5, True
            if any(k in name for k in ("shimmer", "nebula", "cloud", "lofi", "church", "mod")):
                return 8.0, 0.5, False
            return 6.0, 0.5, False

        if fam == "AMP":
            if any(k in name for k in ("rect", "5150", "ev", "slo", "dizzy", "engl", "fire", "dual", "bog")):
                return 11.0, 0.5, False
            if any(k in name for k in ("bass", "acoust", "pre")):
                return 8.5, 0.5, False
            return 9.5, 0.5, False

        if fam == "CAB":
            if "ir " in name or "user" in name:
                return 8.0, 0.5, False
            return 6.0, 0.5, False

        if fam == "PRE":
            if any(k in name for k in ("pitch", "poly", "oct", "synth", "harmon", "wham")):
                return 7.0, 0.5, False
            return 3.0, 0.3, False

        if fam == "WAH":
            if "hammy" in name or "pitch" in name:
                return 6.0, 0.5, False
            return 3.0, 0.3, False

        if fam == "MOD":
            if any(k in name for k in ("rotary", "vibe", "detune", "pitch")):
                return 5.5, 0.5, False
            return 4.0, 0.3, False

        if fam == "EQ":
            return 2.0, 0.2, False
        if fam == "NR":
            return 1.5, 0.2, False
        if fam == "VOL":
            return 1.0, 0.1, False
        return 3.5, 0.3, False

    def _compute_dsp_report(self, preset_dict: dict, chain: dict | None, admission: dict) -> dict:
        blocks = []
        total_live = 0.0
        total_peak = 0.0
        has_nam = False
        heavy_bypassed_names = []

        for ef in preset_dict.get("effects", []):
            on_pct, off_pct, heavy_byp = self._estimate_block_dsp(ef)
            enabled = bool(ef.get("enabled"))
            cur_pct = on_pct if enabled else off_pct
            if ef.get("familyName") == "NAM" and not ef.get("isNone"):
                has_nam = True
            if heavy_byp and ef.get("familyName") != "NAM":
                heavy_bypassed_names.append(f"{ef['familyName']}: {ef['algorithmName']}")
            total_live += cur_pct
            total_peak += on_pct
            blocks.append({
                "module": ef["module"],
                "familyName": ef["familyName"],
                "algorithmName": ef["algorithmName"],
                "enabled": enabled,
                "isNone": bool(ef.get("isNone")),
                "pct": round(cur_pct, 1),
                "peakPct": round(on_pct, 1),
                "heavyEvenBypassed": heavy_byp,
            })

        dual_overhead = 2.5 if (chain and chain.get("enabled")) else 0.0
        total_live += dual_overhead
        total_peak += dual_overhead

        warnings = []
        if admission.get("supported") and not admission.get("admitted"):
            warnings.append("La GP-200 rechazó esta combinación en PresetAdmission (límite de DSP/RAM excedido o slot NAM inválido).")
        if has_nam and heavy_bypassed_names:
            warnings.append(
                "Con NAM A2 Lite en el preset, evitá estos bloques porque consumen DSP incluso apagados: "
                + ", ".join(heavy_bypassed_names)
            )
        elif total_live >= 88:
            warnings.append("Carga de DSP en vivo muy alta: apagá o poné en NONE algún bloque para dejar margen.")

        blocks.sort(key=lambda b: (b["pct"], b["peakPct"]), reverse=True)
        live_int = int(round(total_live))
        peak_int = int(round(total_peak))
        return {
            "estimatedPct": live_int,
            "activePct": live_int,
            "peakPct": peak_int,
            "headroomPct": max(0, 100 - live_int),
            "dualOverheadPct": dual_overhead,
            "hasNam": has_nam,
            "admission": admission,
            "warnings": warnings,
            "blocks": blocks,
        }

    def _build_offline_payload(self) -> dict:
        if self.offline_doc is None:
            self.offline_doc = PresetDocument.create_blank(self.catalog, "New Offline", 0)
            self.offline_chain = self.offline_doc.extract_dual_chain_local()
        preset_dict = self.offline_doc.to_dict(self.catalog, artwork_resolver=self.resolve_artwork)
        admission = {"supported": False, "admitted": True, "status": 0}
        dsp = self._compute_dsp_report(preset_dict, self.offline_chain, admission)
        payload = {
            "connected": self.connected,
            "offlineMode": True,
            "offlineFilename": self.offline_filename,
            "devicePath": "OFFLINE STUDIO",
            "isCustomFirmware": True,
            "capabilities": self.cap_list or list(CAP_FLAGS.values()),
            "capabilitiesMask": self.capabilities or 0xFFF,
            "autoCabMatch": False,
            "preset": preset_dict,
            "dualChain": dict(self.offline_chain),
            "scenes": {"enabled": False, "activeScene": None, "status": 0, "revision": 0},
            "dsp": dsp,
            "namCount": sum(1 for s in self.nam_slots_cache if s.get("used")),
            "presetNames": dict(self.preset_names),
        }
        return self._bump_revision(payload)

    def _build_state_payload(self, doc: PresetDocument, chain: dict | None, scene: dict | None) -> dict:
        preset_dict = doc.to_dict(self.catalog, artwork_resolver=self.resolve_artwork)
        self._remember_preset_name(preset_dict["index"], preset_dict["name"])
        admission = self._check_admission(doc)
        dsp = self._compute_dsp_report(preset_dict, chain, admission)
        payload = {
            "connected": True,
            "offlineMode": False,
            "offlineFilename": None,
            "devicePath": self.dev_path,
            "isCustomFirmware": self.capabilities != 0,
            "capabilities": self.cap_list,
            "capabilitiesMask": self.capabilities,
            "autoCabMatch": self.auto_cab_match,
            "preset": preset_dict,
            "dualChain": chain,
            "scenes": scene,
            "dsp": dsp,
            "namCount": sum(1 for s in self.nam_slots_cache if s.get("used")),
            "presetNames": dict(self.preset_names),
        }
        return self._bump_revision(payload)

    def get_full_state(self) -> dict:
        if self.offline_mode:
            return self._build_offline_payload()
        with self.midi.lock:
            if not self.connected:
                return self.connect()
            doc = self._read_active_doc()
            self.last_preset = doc
            chain = self._read_chain_usb()
            scene = self._read_scene_state(doc)
            return self._build_state_payload(doc, chain, scene)

    def _get_fast_state(self) -> dict:
        """Fast readback of active preset only, reusing cached Dual Chain & Scene status."""
        doc = self._read_active_doc()
        self.last_preset = doc
        return self._build_state_payload(doc, self.last_chain, self.last_scene_info)

    def set_auto_cab_match(self, enabled: bool) -> dict:
        with self.midi.lock:
            val = struct.pack("<HH", 36, 1 if enabled else 0)
            self.midi.write_records([(0x1008, val)])
            time.sleep(0.05)
            _, _, self.auto_cab_match = self._read_global_state()
            return {"autoCabMatch": self.auto_cab_match}

    def select_preset(self, slot: int) -> dict:
        if self.offline_mode:
            raise RuntimeError("Estás en Modo Offline Studio. Salí del Modo Offline para cambiar presets en la GP-200.")
        if not (0 <= slot <= 255):
            raise ValueError("Preset fuera de rango (0..255).")
        with self.midi.lock:
            self.midi.write_records([(0x1008, struct.pack("<HH", 0, slot))])
            self._wait_idle()
            doc = self._read_active_doc()
            self.last_preset = doc
            # Only read Dual Chain if extended routing mode is active on this preset (saves ~80ms on normal presets)
            if self.supports(8) and doc.fx_loop_mode >= 0x80:
                chain = self._read_chain_usb()
            else:
                chain = {
                    "enabled": False,
                    "start": 5,
                    "split": 7,
                    "end": 7,
                    "blend": 50.0,
                    "align": 0,
                    "inverted": False,
                    "revision": self.last_chain["revision"] if self.last_chain else 0,
                }
                self.last_chain = chain
            scene = self._read_scene_state(doc)
            return self._build_state_payload(doc, chain, scene)

    def save_preset(self, slot: int, name: str) -> dict:
        if self.offline_mode:
            raise RuntimeError("Estás en Modo Offline: usá 'Guardar Offline' para guardar el archivo .prst.")
        if not (0 <= slot <= 255):
            raise ValueError("Slot fuera de rango (0..255).")
        clean = name.strip()
        if not (1 <= len(clean) <= 16) or any(ord(c) < 32 or ord(c) > 126 for c in clean):
            raise ValueError("El nombre debe tener 1–16 caracteres ASCII imprimibles.")
        with self.midi.lock:
            # Backup target slot before overwriting
            ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
            bdir = os.path.join(BACKUP_ROOT, "auto-save")
            os.makedirs(bdir, exist_ok=True)
            try:
                old_doc = self._read_saved_doc(slot)
                with open(os.path.join(bdir, f"{ts}_{slot_label(slot)}_before.prst"), "wb") as f:
                    f.write(old_doc.to_bytes())
            except Exception:
                pass
            # Send name update first if active slot matches
            name_val = bytearray(20)
            struct.pack_into("<H", name_val, 0, slot)
            name_b = clean.encode("ascii")
            name_val[4 : 4 + len(name_b)] = name_b
            self.midi.write_records([(0x2003, bytes(name_val))])
            self._wait_idle()
            self._last_admission_key = None
            self._remember_preset_name(slot, clean)
            return self.get_full_state()

    def set_general(self, name: str | None = None, volume: int | None = None, tempo: int | None = None) -> dict:
        if self.offline_mode and self.offline_doc is not None:
            if name is not None:
                clean = name.strip()
                if not (1 <= len(clean) <= 16) or any(ord(c) < 32 or ord(c) > 126 for c in clean):
                    raise ValueError("Nombre inválido (1–16 caracteres ASCII).")
                self.offline_doc.patch_general_local(name=clean)
            if volume is not None:
                self.offline_doc.patch_general_local(volume=max(0, min(100, int(volume))))
            if tempo is not None:
                self.offline_doc.patch_general_local(tempo=max(40, min(250, int(tempo))))
            return self._build_offline_payload()
        with self.midi.lock:
            doc = self.last_preset or self._read_active_doc()
            if name is not None:
                clean = name.strip()
                if not (1 <= len(clean) <= 16) or any(ord(c) < 32 or ord(c) > 126 for c in clean):
                    raise ValueError("Nombre inválido (1–16 caracteres ASCII).")
                v = bytearray(20)
                struct.pack_into("<H", v, 0, doc.index)
                nb = clean.encode("ascii")
                v[4 : 4 + len(nb)] = nb
                self.midi.write_records([(0, bytes(4)), (7, bytes(v))])
                doc.patch_general_local(name=clean)
            if volume is not None:
                vol = max(0, min(100, int(volume)))
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 0, vol))])
                doc.patch_general_local(volume=vol)
            if tempo is not None:
                tmp = max(40, min(250, int(tempo)))
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 1, tmp))])
                doc.patch_general_local(tempo=tmp)
            self.last_preset = doc
            return self._build_state_payload(doc, self.last_chain, self.last_scene_info)

    def set_bypass(self, module: int, enabled: bool) -> dict:
        if not (0 <= module <= 10):
            raise ValueError("Módulo fuera de rango (0..10).")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_bypass_local(module, enabled)
            return self._build_offline_payload()
        with self.midi.lock:
            doc = self.last_preset or self._read_active_doc()
            val = bytes([module, 1 if enabled else 0, 0, 0])
            self.midi.write_records([(0, bytes(4)), (0x15, val)])
            doc.patch_bypass_local(module, enabled)
            self.last_preset = doc
            return self._build_state_payload(doc, self.last_chain, self.last_scene_info)

    def set_param(self, module: int, param_slot: int, value: float) -> dict:
        if not (0 <= module <= 10 and 0 <= param_slot <= 14):
            raise ValueError("Módulo o parámetro fuera de rango.")
        if not math.isfinite(value):
            raise ValueError("Valor no finito.")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_param_local(module, param_slot, float(value))
            self._build_offline_payload()
            return {"ok": True, "module": module, "slot": param_slot, "value": float(value), "uiRevision": self.ui_revision}
        with self.midi.lock:
            doc = self.last_preset or self._read_active_doc()
            code = doc.get_effect(module)["code"]
            val = struct.pack("<BBHIf", module, param_slot, 0, code, float(value))
            self.midi.write_records([(0, bytes(4)), (5, val)])
            doc.patch_param_local(module, param_slot, float(value))
            self._build_state_payload(doc, self.last_chain, self.last_scene_info)
            return {"ok": True, "module": module, "slot": param_slot, "value": float(value), "uiRevision": self.ui_revision}

    def set_algorithm(self, module: int, family: int, ordinal: int) -> dict:
        if not (0 <= module <= 10 and 0 <= family <= 11):
            raise ValueError("Módulo o familia fuera de rango.")
        if self.offline_mode and self.offline_doc is not None:
            new_code = self.catalog.wire_code(module, family, ordinal)
            new_ident = self.catalog.identity(module, new_code)
            if new_ident["family"] == 11 and not new_ident["isNone"]:
                for m in range(11):
                    if m == module:
                        continue
                    old_id = self.catalog.identity(m, self.offline_doc.get_effect(m)["code"])
                    if old_id["family"] == 11 and not old_id["isNone"]:
                        self.offline_doc.patch_algorithm_local(m, self.catalog.wire_code(m, 11, 32), [])
            alg = self.catalog.find_algorithm(module, new_code)
            self.offline_doc.patch_algorithm_local(module, new_code, alg.get("parameters", []) if alg else [])
            return self._build_offline_payload()
        with self.midi.lock:
            if self.auto_cab_match:
                self.set_auto_cab_match(False)

            doc = self.last_preset or self._read_active_doc()
            new_code = self.catalog.wire_code(module, family, ordinal)
            new_ident = self.catalog.identity(module, new_code)

            # Enforce single-NAM limit: if activating a NAM in a different slot, release old NAM slot first
            if new_ident["family"] == 11 and not new_ident["isNone"]:
                for m in range(11):
                    if m == module:
                        continue
                    old_id = self.catalog.identity(m, doc.get_effect(m)["code"])
                    if old_id["family"] == 11 and not old_id["isNone"]:
                        none_nam = self.catalog.wire_code(m, 11, 32)
                        rel_val = struct.pack("<BBHI", m, 0, 0, none_nam)
                        self.midi.write_records([(0, bytes(4)), (0x16, rel_val)])
                        self._wait_idle()

            sel_val = struct.pack("<BBHI", module, 0, 0, new_code)
            self.midi.write_records([(0, bytes(4)), (0x16, sel_val)])
            self._wait_idle()
            return self._get_fast_state()

    def set_chain_order(self, order: list[int]) -> dict:
        if sorted(order) != list(range(11)):
            raise ValueError("La cadena debe contener exactamente los 11 bloques (0..10).")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_chain_local(order)
            return self._build_offline_payload()
        with self.midi.lock:
            doc = self.last_preset or self._read_active_doc()
            rec_val = bytearray(doc.get_chain_record_value())
            rec_val[4:15] = bytes(order)
            self.midi.write_records([(0, bytes(4)), (8, bytes(rec_val))])
            doc.patch_chain_local(order)
            self.last_preset = doc
            return self._build_state_payload(doc, self.last_chain, self.last_scene_info)

    def set_dual_chain(
        self,
        enabled: bool,
        start: int,
        split: int,
        end: int,
        blend: float,
        align: int,
        inverted: bool,
    ) -> dict:
        if not (0 <= start <= split <= end <= 11):
            raise ValueError("Los cortes Start <= Split <= End deben estar entre 0 y 11.")
        if not (0.0 <= blend <= 100.0):
            raise ValueError("Blend debe estar entre 0 y 100.")
        if not (-32 <= align <= 32):
            raise ValueError("Align debe estar entre -32 y +32 samples.")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_dual_chain_local(enabled, start, split, end, blend, align, inverted)
            self.offline_chain = {
                "enabled": enabled,
                "start": start,
                "split": split,
                "end": end,
                "blend": round(float(blend), 1),
                "align": int(align),
                "inverted": bool(inverted),
                "revision": 0,
            }
            return self._build_offline_payload()
        if not self.supports(8):
            raise RuntimeError("Este firmware no expone el servicio USB de Dual Chain.")
        with self.midi.lock:
            cur = self._read_chain_usb()
            if cur is None:
                raise IOError("No se pudo leer el estado actual de Dual Chain.")
            blend_u = struct.unpack("<I", struct.pack("<f", float(blend)))[0]
            align_u = struct.unpack("<I", struct.pack("<i", int(align)))[0]
            body = struct.pack(
                "<7I",
                1 if enabled else 0,
                start,
                split,
                end,
                blend_u,
                align_u,
                1 if inverted else 0,
            )
            payload = body + struct.pack("<I", crc32_bytes(body))
            st, _, _, _, reply_p = self.midi.mxe_request(1, 1, revision=cur["revision"], payload=payload)
            if st != 0:
                raise IOError(f"Dual Chain rechazado por la GP-200 (status={st}).")
            self._wait_idle()
            return self.get_full_state()

    def scene_action(self, action: str, scene_index: int | None = None) -> dict:
        if self.offline_mode:
            raise RuntimeError("Las Escenas solo están disponibles con la GP-200 conectada en vivo.")
        if not self.dev_path:
            self.connect()
        if not self.supports(16):
            raise RuntimeError("El firmware no soporta Escenas por USB.")
        with self.midi.lock:
            # Always read fresh active preset so slot & module-10 code match hardware even after footswitch changes
            doc = self._read_active_doc()
            self.last_preset = doc
            vol_code = doc.get_effect(10)["code"]

            def ensure_scenes_enabled() -> int:
                cur_code = self._scene_mailbox(doc.index, vol_code, 0)
                if cur_code == 4:
                    cur_code = self._scene_mailbox(doc.index, vol_code, 2)
                    self._wait_idle()
                    if cur_code == 4:
                        raise IOError("La GP-200 no confirmó activar el Modo Escenas.")
                return cur_code

            if action == "off":
                code = self._scene_mailbox(doc.index, vol_code, 1)
                self._wait_idle()
                if code != 4:
                    # Retry once after cooldown in case firmware was still settling from a previous scene command
                    self._scene_cooldown(0.55)
                    code = self._scene_mailbox(doc.index, vol_code, 1)
                    self._wait_idle()
                if code != 4:
                    raise IOError(f"La GP-200 no confirmó apagar Escenas (status={code}).")
                doc = self._read_active_doc()
                self.last_preset = doc
                scene_info = self._scene_info_from_code(code)
                return self._build_state_payload(doc, self.last_chain, scene_info)

            elif action == "on":
                code = self._scene_mailbox(doc.index, vol_code, 2)
                self._wait_idle()
                if code == 4:
                    raise IOError("La GP-200 no confirmó activar Escenas.")
                doc = self._read_active_doc()
                self.last_preset = doc
                scene_info = self._scene_info_from_code(code)
                return self._build_state_payload(doc, self.last_chain, scene_info)

            elif action == "capture":
                if scene_index not in (0, 1, 2, 3):
                    raise ValueError("Escena debe ser 0..3 (A..D).")
                ensure_scenes_enabled()
                code = self._scene_mailbox(doc.index, vol_code, 7 + scene_index)
                self._wait_idle()
                if code != scene_index:
                    raise IOError(f"La GP-200 no confirmó la captura en Escena {'ABCD'[scene_index]} (status={code}).")
                doc = self._read_active_doc()
                self.last_preset = doc
                scene_info = self._scene_info_from_code(code)
                return self._build_state_payload(doc, self.last_chain, scene_info)

            elif action == "recall":
                if scene_index not in (0, 1, 2, 3):
                    raise ValueError("Escena debe ser 0..3 (A..D).")
                ensure_scenes_enabled()
                code = self._scene_mailbox(doc.index, vol_code, 3 + scene_index)
                self._wait_idle()
                if code != scene_index:
                    raise IOError(f"La GP-200 no confirmó el cambio a Escena {'ABCD'[scene_index]} (status={code}).")
                doc = self._read_active_doc()
                self.last_preset = doc
                scene_info = self._scene_info_from_code(code)
                return self._build_state_payload(doc, self.last_chain, scene_info)

            elif action == "base":
                if not self.supports(64):
                    raise RuntimeError("Recall BASE no soportado por este firmware.")
                cur_code = ensure_scenes_enabled()
                if cur_code == 5:
                    # Already in BASE — avoid firmware status=6 rejection when BASE is already active
                    doc = self._read_active_doc()
                    self.last_preset = doc
                    return self._build_state_payload(doc, self.last_chain, self._scene_info_from_code(5))
                self._scene_cooldown()
                st, rev, _, _, _ = self.midi.mxe_request(2, 0)
                if st != 0:
                    raise IOError(f"No se pudo leer revisión de escena (status={st}).")
                st2, _, _, _, _ = self.midi.mxe_request(2, 5, revision=rev)
                if st2 == 6:
                    # Firmware returns status=6 when no BASE snapshot is stored yet for this preset topology;
                    # fall back gracefully by toggling off/on scenes so user returns cleanly to BASE!
                    self._scene_cooldown(0.52)
                    self._scene_mailbox(doc.index, vol_code, 1)
                    self._wait_idle()
                    self._scene_cooldown(0.52)
                    code = self._scene_mailbox(doc.index, vol_code, 2)
                    self._wait_idle()
                    doc = self._read_active_doc()
                    self.last_preset = doc
                    return self._build_state_payload(doc, self.last_chain, self._scene_info_from_code(code if code != 4 else 5))
                if st2 != 0:
                    raise IOError(f"Recall BASE rechazado (status={st2}).")
                self._last_scene_cmd_at = time.monotonic()
                self._wait_idle()
                code = self._scene_mailbox(doc.index, vol_code, 0)
                doc = self._read_active_doc()
                self.last_preset = doc
                scene_info = self._scene_info_from_code(code if code != 4 else 5)
                return self._build_state_payload(doc, self.last_chain, scene_info)

            else:
                raise ValueError(f"Acción de escena desconocida: {action}")

    def get_scene_footswitches(self) -> dict:
        with self.midi.lock:
            return self.midi.sfu_exchange(op=0)

    def set_scene_footswitch(self, slot: int, action: int) -> dict:
        if not (0 <= slot <= 15 and 0 <= action <= 31):
            raise ValueError("Slot (0..15) o acción (0..31) fuera de rango.")
        with self.midi.lock:
            cur = self.midi.sfu_exchange(op=0)
            if cur["status"] != 0:
                raise IOError("No se pudo leer tabla SFU1 antes de editar.")
            ack = self.midi.sfu_exchange(op=1, slot=slot, action=action, revision=cur["revision"])
            if ack["status"] != 0:
                raise IOError(f"Asignación de footswitch rechazada (status={ack['status']}).")
            return self.midi.sfu_exchange(op=0)

    # --- NAM A2 Lite 32 slots ---
    def list_nam_slots(self) -> list[dict]:
        if not self.dev_path:
            self.connect()
        if not self.supports(512):
            raise RuntimeError("Este firmware no soporta subida directa de NAM por USB.")
        with self.midi.lock:
            slots = []
            raw_names = []
            for s in range(32):
                st, rev, sz, flags, p = self.midi.mxe_request(5, 0, arg0=s)
                if st != 0 or sz != NAM_RECORD_SIZE:
                    raise IOError(f"Error leyendo info NAM slot {s+1} (status={st}).")
                nm = self.catalog.parse_nam_header(p, s)
                raw_names.append(nm)
                reason = (
                    "seleccionado en preset"
                    if (flags & 1)
                    else ("aún cargado" if (flags & 2) else ("GP-200 ocupada" if (flags & 4) else "disponible"))
                )
                slots.append(
                    {
                        "index": s,
                        "slotLabel": f"NAM {s+1:02d}",
                        "name": nm,
                        "used": bool(nm),
                        "revision": rev,
                        "flags": flags,
                        "canLoad": flags == 0,
                        "reason": reason,
                    }
                )
            self.catalog.set_nam_names(raw_names)
            self.nam_slots_cache = slots
            return slots

    def upload_nam(self, slot: int, name: str, nam_json_bytes: bytes) -> dict:
        if not self.supports(512) or not self.supports(1024):
            raise RuntimeError("El firmware no expone NamUpload + NamRecovery.")
        weights = self.catalog.parse_nam_a2_lite(nam_json_bytes)
        record = self.catalog.build_nam_record(slot, name, weights)
        rec_crc = crc32_bytes(record)

        with self.midi.lock:
            doc = self._read_active_doc()
            target_code = 0xEA0B0000 | slot
            if any(doc.get_effect(m)["code"] == target_code for m in range(11)):
                raise RuntimeError(
                    f"El slot NAM {slot+1:02d} está seleccionado en el preset activo (incluso si está en bypass). "
                    "Elegí otro modelo o slot antes de sobrescribirlo."
                )

            st, info_rev, sz, flags, _ = self.midi.mxe_request(5, 0, arg0=slot)
            if st != 0 or sz != NAM_RECORD_SIZE or flags != 0:
                raise RuntimeError(f"El slot NAM {slot+1:02d} no está libre para escritura (status={st}, flags={flags}).")

            # Backup previous slot contents to disk before touching flash
            prev = bytearray(NAM_RECORD_SIZE)
            for off in range(0, NAM_RECORD_SIZE, self.max_chunk):
                rst, rrev, ra0, ra1, rp = self.midi.mxe_request(5, 5, revision=info_rev, arg0=slot, arg1=off)
                if rst != 0 or rrev != info_rev or ra0 != slot or ra1 != off:
                    raise IOError("Falló el backup previo del slot NAM. No se inició la subida.")
                prev[off : off + len(rp)] = rp
            ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
            bdir = os.path.join(BACKUP_ROOT, "NAM")
            os.makedirs(bdir, exist_ok=True)
            backup_file = os.path.join(bdir, f"{ts}_NAM{slot+1:02d}_prev.bin")
            with open(backup_file, "wb") as f:
                f.write(prev)

            # BEGIN
            bst, brev, ba0, token, _ = self.midi.mxe_request(5, 1, revision=info_rev, arg0=slot, arg1=NAM_RECORD_SIZE)
            if bst != 0 or brev != info_rev or ba0 != NAM_RECORD_SIZE or token == 0:
                raise IOError(f"NAM BEGIN rechazado (status={bst}).")

            # CHUNKS
            for off in range(0, NAM_RECORD_SIZE, self.max_chunk):
                part = record[off : off + self.max_chunk]
                cst, crev, ca0, ca1, _ = self.midi.mxe_request(
                    5, 2, revision=info_rev, arg0=off, arg1=token, payload=part
                )
                if cst != 0 or crev != info_rev or ca0 != off + len(part) or ca1 != token:
                    raise IOError(f"NAM CHUNK rechazado en offset {off} (status={cst}).")

            # COMMIT (single shot, 15s timeout, NO automatic retry)
            mst, mrev, ma0, ma1, mp = self.midi.mxe_request(
                5, 3, revision=info_rev, arg0=slot, arg1=token, timeout=15.0
            )
            if mst != 0 or mrev != rec_crc or ma0 != NAM_RECORD_SIZE or ma1 != slot or mp != record[:64]:
                raise IOError(
                    f"NAM COMMIT no confirmó el registro exacto (status={mst}). No repitas la subida sin refrescar primero."
                )

            # READBACK VERIFICATION
            verify = bytearray(NAM_RECORD_SIZE)
            for off in range(0, NAM_RECORD_SIZE, self.max_chunk):
                vst, vrev, va0, va1, vp = self.midi.mxe_request(5, 5, revision=rec_crc, arg0=slot, arg1=off)
                if vst != 0 or vrev != rec_crc or va0 != slot or va1 != off:
                    raise IOError("Error en verificación readback del NAM.")
                verify[off : off + len(vp)] = vp
            if bytes(verify) != record:
                raise IOError("La lectura posterior (readback) del NAM difiere. Revisá el slot.")

            self._refresh_nam_names()
            return {
                "ok": True,
                "slot": slot,
                "name": name.strip(),
                "crc": f"0x{rec_crc:08X}",
                "backupFile": backup_file,
                "slots": self.list_nam_slots(),
            }

    # --- Library & Backups ---
    def read_library_range(self, start: int = 0, count: int = 32) -> list[dict]:
        start = max(0, min(255, start))
        end = min(256, start + max(1, min(256, count)))
        with self.midi.lock:
            out = []
            for s in range(start, end):
                doc = self._read_saved_doc(s)
                self._remember_preset_name(s, doc.name, flush=False)
                out.append(
                    {
                        "slot": s,
                        "position": slot_label(s),
                        "name": doc.name,
                        "tempo": doc.tempo,
                        "volume": doc.volume,
                    }
                )
            self._save_preset_names_cache()
            return out

    def backup_presets(self, start: int = 0, count: int = 256) -> dict:
        start = max(0, min(255, start))
        end = min(256, start + max(1, min(256, count)))
        ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        bdir = os.path.join(BACKUP_ROOT, f"full-backup-{ts}")
        os.makedirs(bdir, exist_ok=True)
        with self.midi.lock:
            saved = []
            for s in range(start, end):
                doc = self._read_saved_doc(s)
                safe_name = "".join(c if c.isalnum() or c in " _-" else "_" for c in doc.name).strip() or "Preset"
                fname = f"{slot_label(s)}_{safe_name}.prst"
                with open(os.path.join(bdir, fname), "wb") as f:
                    f.write(doc.to_bytes())
                saved.append({"slot": s, "position": slot_label(s), "name": doc.name, "file": fname})
            manifest = {
                "createdAt": ts,
                "count": len(saved),
                "capabilities": self.cap_list,
                "presets": saved,
            }
            with open(os.path.join(bdir, "manifest.json"), "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2, ensure_ascii=False)
            return {"ok": True, "directory": bdir, "count": len(saved)}

    def export_active_prst(self) -> tuple[str, bytes]:
        if self.offline_mode and self.offline_doc is not None:
            safe = "".join(c if c.isalnum() or c in " _-" else "_" for c in self.offline_doc.name).strip() or "Preset"
            return f"OFFLINE_{safe}.prst", self.offline_doc.to_bytes()
        with self.midi.lock:
            doc = self._read_active_doc()
            safe = "".join(c if c.isalnum() or c in " _-" else "_" for c in doc.name).strip() or "Preset"
            return f"{slot_label(doc.index)}_{safe}.prst", doc.to_bytes()

    # --- Global Settings, Global EQ, Footswitches (Templates + SFU1 Scenes), Drum, Preset CTRL/Loop ---
    def get_settings(self) -> dict:
        with self.midi.lock:
            if not self.connected:
                self.connect()
            recs = self._read_state_records()
            parsed = parse_state_records(recs)
            scene_fs = None
            scene_status = None
            if self.supports(16):
                try:
                    scene_fs = self.midi.sfu_exchange(op=0)
                except Exception:
                    scene_fs = None
                try:
                    doc = self._read_active_doc()
                    scene_status = self._scene_mailbox(doc.index, doc.get_effect(10)["code"], 0)
                except Exception:
                    scene_status = None
            stock_tpl = parsed["globalsMap"].get(24, 0)
            active_tpl = 3 if scene_status in (0, 1, 2, 3, 5) else stock_tpl
            parsed["activeFootswitchMode"] = active_tpl
            parsed["sceneFootswitches"] = scene_fs
            parsed["scenesSupported"] = self.supports(16)
            # Include MIDI CC reference list
            cc_path = os.path.join(self.catalog.data_dir, "midi-control-list.json")
            if os.path.isfile(cc_path):
                with open(cc_path, "r", encoding="utf-8") as f:
                    parsed["midiCcList"] = json.load(f)
            else:
                parsed["midiCcList"] = []
            return parsed

    def set_global_setting(self, selector: int, value: int) -> dict:
        if selector not in GLOBAL_BY_SELECTOR:
            raise ValueError(f"Selector global no soportado: {selector}")
        _, _, name, _, mn, mx, _ = GLOBAL_BY_SELECTOR[selector]
        if not (mn <= value <= mx):
            raise ValueError(f"{name} fuera de rango ({mn}..{mx}).")
        with self.midi.lock:
            payload = struct.pack("<Hh", selector, int(value))
            self.midi.write_records([(0x1008, payload)])
            time.sleep(0.06)
            res = self.get_settings()
            if selector == 36:
                self.auto_cab_match = bool(res["globalsMap"].get(36, 0))
            return res

    def set_eq_setting(self, selector: int, value: float) -> dict:
        if selector not in EQ_BY_SELECTOR:
            raise ValueError(f"Selector EQ no soportado: {selector}")
        _, name, mn, mx, _, _ = EQ_BY_SELECTOR[selector]
        if not math.isfinite(value) or not (mn <= value <= mx):
            raise ValueError(f"EQ {name} fuera de rango ({mn}..{mx}).")
        with self.midi.lock:
            payload = struct.pack("<HHf", selector, 0, float(value))
            self.midi.write_records([(0x1005, payload)])
            time.sleep(0.05)
            return self.get_settings()

    def set_footswitch_mode(self, mode: int) -> dict:
        """mode: 0=Patch, 1=Stomp, 2=User, 3=Scenes (Goaltoday MX42)."""
        if mode not in (0, 1, 2, 3):
            raise ValueError("Modo footswitch inválido (0..3).")
        with self.midi.lock:
            if self.supports(16):
                doc = self._read_active_doc()
                vol_code = doc.get_effect(10)["code"]
                self._scene_mailbox(doc.index, vol_code, 2 if mode == 3 else 1)
                self._wait_idle()
            if mode < 3:
                payload = struct.pack("<Hh", 24, mode)
                self.midi.write_records([(0x1008, payload)])
                time.sleep(0.08)
            return self.get_settings()

    def set_global_footswitch(self, template: int, slot: int, action: int) -> dict:
        if not (0 <= template <= 2 and 0 <= slot <= 19 and 0 <= action <= 26):
            raise ValueError("Parámetros de footswitch global fuera de rango.")
        with self.midi.lock:
            payload = struct.pack("<HBB", template, slot, action)
            self.midi.write_records([(0x100F, payload)])
            time.sleep(0.06)
            return self.get_settings()

    def reset_footswitch_template(self, template: int) -> dict:
        if template not in (0, 1, 2):
            raise ValueError("Solo se pueden resetear las plantillas 0, 1 o 2.")
        with self.midi.lock:
            # Backup current settings before reset
            ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
            bdir = os.path.join(BACKUP_ROOT, "footswitch-reset")
            os.makedirs(bdir, exist_ok=True)
            before = self.get_settings()
            with open(os.path.join(bdir, f"{ts}_tpl{template}_before.json"), "w", encoding="utf-8") as f:
                json.dump(before["footswitchTemplates"], f, indent=2)
            self.midi.write_records([(0x1008, struct.pack("<HBB", 39, template, 0))])
            time.sleep(0.12)
            return self.get_settings()

    def set_drum(
        self,
        pattern: int | None = None,
        volume: int | None = None,
        tempo: int | None = None,
        playing: bool | None = None,
    ) -> dict:
        with self.midi.lock:
            if pattern is not None:
                p = max(0, min(99, int(pattern)))
                self.midi.write_records([(0x1001, struct.pack("<HH", 0, p))])
            if volume is not None:
                v = max(0, min(100, int(volume)))
                self.midi.write_records([(0x1001, struct.pack("<HH", 1, v))])
            if tempo is not None:
                t = max(40, min(250, int(tempo)))
                self.midi.write_records([(0x1001, struct.pack("<HH", 2, t))])
            if playing is not None:
                self.midi.write_records([(0x1011, bytes([0, 0, 1 if playing else 0, 0]))])
            time.sleep(0.06)
            return self.get_settings()

    def set_preset_ctrl(self, slot: int, mask: int) -> dict:
        if not (0 <= slot <= 7 and 0 <= mask <= 0x7FF):
            raise ValueError("CTRL slot (0..7) o máscara (0..0x7FF) fuera de rango.")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_ctrl_local(slot, mask)
            return self._build_offline_payload()
        with self.midi.lock:
            val = struct.pack("<B3xI", slot, mask & 0x7FF)
            self.midi.write_records([(0, bytes(4)), (15, val)])
            self._wait_idle()
            return self.get_full_state()

    def set_preset_patch_options(
        self,
        pan: int | None = None,
        send_level: int | None = None,
        return_level: int | None = None,
        loop_mode: int | None = None,
    ) -> dict:
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_options_local(
                pan=pan, send_level=send_level, return_level=return_level, loop_mode=loop_mode
            )
            return self._build_offline_payload()
        with self.midi.lock:
            if pan is not None:
                p = max(-100, min(100, int(pan)))
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<Hh", 6, p))])
            if send_level is not None:
                s = max(0, min(100, int(send_level)))
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 3, s))])
            if return_level is not None:
                r = max(0, min(100, int(return_level)))
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 4, r))])
            if loop_mode is not None:
                lm = 1 if int(loop_mode) else 0
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 5, lm))])
            self._wait_idle()
            return self.get_full_state()

    # --- OFFLINE PRESET STUDIO (Create/Edit .prst without GP-200 + Push/Import later) ---
    def list_offline_presets(self) -> dict:
        os.makedirs(OFFLINE_PRESETS_DIR, exist_ok=True)
        items = []
        for fn in sorted(os.listdir(OFFLINE_PRESETS_DIR)):
            if not fn.lower().endswith(".prst"):
                continue
            full = os.path.join(OFFLINE_PRESETS_DIR, fn)
            if not os.path.isfile(full):
                continue
            try:
                with open(full, "rb") as f:
                    doc = PresetDocument(f.read())
                d = doc.to_dict(self.catalog)
                amp_ef = next((e for e in d["effects"] if e["familyName"] in ("NAM", "AMP") and not e["isNone"]), None)
                items.append({
                    "filename": fn,
                    "name": d["name"],
                    "tempo": d["tempo"],
                    "volume": d["volume"],
                    "amp": amp_ef["algorithmName"] if amp_ef else "—",
                    "activeFamilies": [
                        e["familyName"] for e in d["effects"] if e.get("enabled") and not e.get("isNone")
                    ],
                    "hasNam": any(e["familyName"] == "NAM" and not e["isNone"] for e in d["effects"]),
                    "dualChain": doc.fx_loop_mode >= 0x80,
                    "mtime": int(os.path.getmtime(full)),
                    "size": os.path.getsize(full),
                })
            except Exception as e:
                items.append({
                    "filename": fn,
                    "name": fn,
                    "tempo": 120,
                    "volume": 50,
                    "amp": f"Error: {str(e)[:40]}",
                    "hasNam": False,
                    "dualChain": False,
                    "mtime": int(os.path.getmtime(full)),
                    "size": os.path.getsize(full),
                })
        items.sort(key=lambda x: x["mtime"], reverse=True)
        return {"dir": OFFLINE_PRESETS_DIR, "presets": items}

    def enter_offline(self, mode: str = "new", filename: str | None = None, name: str | None = None) -> dict:
        os.makedirs(OFFLINE_PRESETS_DIR, exist_ok=True)
        if mode == "open" and filename:
            clean = os.path.basename(filename)
            full = os.path.join(OFFLINE_PRESETS_DIR, clean)
            if not os.path.isfile(full):
                raise FileNotFoundError(f"Preset offline no encontrado: {clean}")
            with open(full, "rb") as f:
                self.offline_doc = PresetDocument(f.read())
            self.offline_chain = self.offline_doc.extract_dual_chain_local()
            self.offline_filename = clean
        elif mode == "clone" and self.last_preset is not None:
            self.offline_doc = PresetDocument(self.last_preset.to_bytes())
            self.offline_chain = dict(self.last_chain) if self.last_chain else self.offline_doc.extract_dual_chain_local()
            self.offline_filename = None
        else:
            self.offline_doc = PresetDocument.create_blank(self.catalog, name or "New Offline", 0)
            self.offline_chain = self.offline_doc.extract_dual_chain_local()
            self.offline_filename = None
        self.offline_mode = True
        return self._build_offline_payload()

    def exit_offline(self) -> dict:
        self.offline_mode = False
        if self.connected:
            return self.get_full_state()
        return self.connect()

    def save_offline(self, filename: str | None = None, name: str | None = None) -> dict:
        os.makedirs(OFFLINE_PRESETS_DIR, exist_ok=True)
        doc = self.offline_doc if (self.offline_mode and self.offline_doc is not None) else self.last_preset
        if doc is None:
            raise RuntimeError("No hay ningún preset abierto para guardar.")
        if name is not None and name.strip():
            clean_name = name.strip()[:16]
            if any(ord(c) < 32 or ord(c) > 126 for c in clean_name):
                raise ValueError("El nombre debe tener 1–16 caracteres ASCII imprimibles.")
            doc.patch_general_local(name=clean_name)
        if filename:
            fname = os.path.basename(filename.strip())
        elif self.offline_filename:
            fname = self.offline_filename
        else:
            safe = "".join(c if c.isalnum() or c in " _-" else "_" for c in doc.name).strip() or "Offline_Preset"
            fname = f"{safe}.prst"
        if not fname.lower().endswith(".prst"):
            fname += ".prst"
        full = os.path.join(OFFLINE_PRESETS_DIR, fname)
        with open(full, "wb") as f:
            f.write(doc.to_bytes())
        if self.offline_mode:
            self.offline_filename = fname
        return {
            "ok": True,
            "filename": fname,
            "path": full,
            "name": doc.name,
            "list": self.list_offline_presets()["presets"],
        }

    def import_offline_prst(self, filename: str, raw_bytes: bytes, open_now: bool = True) -> dict:
        doc = PresetDocument(raw_bytes)  # validates TSRP/2-PG + checksum
        os.makedirs(OFFLINE_PRESETS_DIR, exist_ok=True)
        clean = os.path.basename(filename.strip()) or f"{doc.name}.prst"
        clean = "".join(c if c.isalnum() or c in "._- " else "_" for c in clean)
        if not clean.lower().endswith(".prst"):
            clean += ".prst"
        full = os.path.join(OFFLINE_PRESETS_DIR, clean)
        with open(full, "wb") as f:
            f.write(doc.to_bytes())
        state_payload = None
        if open_now:
            self.offline_doc = doc
            self.offline_chain = doc.extract_dual_chain_local()
            self.offline_filename = clean
            self.offline_mode = True
            state_payload = self._build_offline_payload()
        return {
            "ok": True,
            "filename": clean,
            "name": doc.name,
            "state": state_payload,
            "list": self.list_offline_presets()["presets"],
        }

    def read_offline_preset_dict(self, filename: str) -> dict:
        clean = os.path.basename((filename or "").strip())
        full = os.path.join(OFFLINE_PRESETS_DIR, clean)
        if not clean or not os.path.isfile(full):
            raise FileNotFoundError(f"Preset offline no encontrado: {clean}")
        with open(full, "rb") as f:
            doc = PresetDocument(f.read())
        return {"filename": clean, "preset": doc.to_dict(self.catalog)}

    def save_mobile_offline_presets(self, presets: list[dict]) -> dict:
        """Convert one or more mobile offline JSON presets into genuine binary GP-200 .prst files."""
        os.makedirs(OFFLINE_PRESETS_DIR, exist_ok=True)
        saved: list[dict] = []
        for item in presets:
            if not isinstance(item, dict):
                continue
            raw_name = str(item.get("name") or "Mobile Preset").strip()[:16]
            clean_name = "".join(c if 32 <= ord(c) <= 126 else "_" for c in raw_name).strip() or "Mobile Preset"
            doc = PresetDocument.create_blank(self.catalog, clean_name, 0)
            vol = max(0, min(100, int(round(float(item.get("volume", 50))))))
            tempo = max(40, min(250, int(round(float(item.get("tempo", 120))))))
            doc.patch_general_local(name=clean_name, volume=vol, tempo=tempo)

            chain = item.get("chain")
            if isinstance(chain, list) and len(chain) == 11 and sorted(int(x) for x in chain) == list(range(11)):
                doc.patch_chain_local([int(x) for x in chain])

            effects = item.get("effects")
            if isinstance(effects, list):
                for idx, ef in enumerate(effects):
                    if not isinstance(ef, dict):
                        continue
                    mod = int(ef.get("module", idx))
                    if not (0 <= mod < 11):
                        continue
                    fam = int(ef.get("family", mod))
                    ordinal = int(ef.get("ordinal", 0))
                    code = self.catalog.wire_code(mod, fam, ordinal)
                    alg = self.catalog.find_algorithm(mod, code)
                    doc.patch_algorithm_local(mod, code, alg.get("parameters") if alg else None)
                    doc.patch_bypass_local(mod, bool(ef.get("enabled", False)))
                    params = ef.get("parameters")
                    if isinstance(params, list):
                        for pslot, pval in enumerate(params[:15]):
                            if pval is not None:
                                doc.patch_param_local(mod, pslot, float(pval))

            req_fn = str(item.get("pcFilename") or item.get("filename") or "").strip()
            if req_fn:
                fname = os.path.basename(req_fn)
                fname = "".join(c if c.isalnum() or c in "._- " else "_" for c in fname).strip()
            else:
                safe = "".join(c if c.isalnum() or c in " _-" else "_" for c in clean_name).strip() or "Mobile_Preset"
                fname = f"{safe}.prst"
            if not fname.lower().endswith(".prst"):
                fname += ".prst"
            full = os.path.join(OFFLINE_PRESETS_DIR, fname)
            with open(full, "wb") as f:
                f.write(doc.to_bytes())
            saved.append({"id": item.get("id"), "filename": fname, "name": clean_name})

        return {
            "ok": True,
            "count": len(saved),
            "saved": saved,
            "list": self.list_offline_presets()["presets"],
        }

    def push_offline_to_device(self, filename: str | None = None, save_slot: int | None = None) -> dict:
        """Apply an offline .prst safely to the live GP-200 buffer using MX42/MX43 native live commands,
        and optionally commit it to save_slot (with automatic pre-backup)."""
        if filename:
            clean = os.path.basename(filename)
            full = os.path.join(OFFLINE_PRESETS_DIR, clean)
            if not os.path.isfile(full):
                raise FileNotFoundError(f"Preset offline no encontrado: {clean}")
            with open(full, "rb") as f:
                src = PresetDocument(f.read())
            src_chain = src.extract_dual_chain_local()
        elif self.offline_doc is not None:
            src = PresetDocument(self.offline_doc.to_bytes())
            src_chain = dict(self.offline_chain)
        else:
            raise RuntimeError("No hay ningún preset offline seleccionado.")

        # Exit offline mode and ensure fresh hardware connection (handles USB replug cleanly)
        self.offline_mode = False
        if not self.connected or self.midi.fd is None:
            self.connect()
        else:
            try:
                self._wait_idle(timeout=0.8)
            except Exception:
                self.connect()

        with self.midi.lock:
            # 1. Pre-check hardware DSP/RAM admission BEFORE modifying anything on the GP-200
            if self.supports(256):
                codes = tuple(int(src.get_effect(m)["code"]) for m in range(11))
                st, _, _, _, _ = self.midi.mxe_request(4, 0, payload=struct.pack("<11I", *codes), timeout=1.0)
                if st != 0:
                    raise RuntimeError(
                        f"La GP-200 rechazó este preset en PresetAdmission (status={st}): revisá límite DSP/RAM o si el slot NAM elegido está vacío en la pedalera."
                    )

            # 2. If saving to a specific slot, switch to it first so edits apply directly onto it
            if save_slot is not None:
                slot = int(save_slot)
                if not (0 <= slot <= 255):
                    raise ValueError("Slot destino fuera de rango (0..255).")
                self.midi.write_records([(0x1008, struct.pack("<HH", 0, slot))])
                self._wait_idle()

            if self.auto_cab_match:
                val = struct.pack("<HH", 36, 0)
                self.midi.write_records([(0x1008, val)])
                time.sleep(0.05)
                self.auto_cab_match = False

            cur_doc = self._read_active_doc()

            # 3. Release any currently active NAM slot first to respect single-NAM admission
            released_nam_slots = set()
            for m in range(11):
                cur_id = self.catalog.identity(m, cur_doc.get_effect(m)["code"])
                if cur_id["family"] == 11 and not cur_id["isNone"]:
                    none_nam = self.catalog.wire_code(m, 11, 32)
                    self.midi.write_records([(0, bytes(4)), (0x16, struct.pack("<BBHI", m, 0, 0, none_nam))])
                    self._wait_idle()
                    released_nam_slots.add(m)

            # 4. Set algorithms for changed blocks (non-NAM first, NAM after)
            for m in range(11):
                want_code = src.get_effect(m)["code"]
                cur_code = cur_doc.get_effect(m)["code"]
                if cur_code != want_code or m in released_nam_slots:
                    self.midi.write_records([(0, bytes(4)), (0x16, struct.pack("<BBHI", m, 0, 0, want_code))])
                    self._wait_idle()

            # 5. Send parameters and bypass for all 11 blocks
            for m in range(11):
                want_ef = src.get_effect(m)
                want_code = want_ef["code"]
                alg = self.catalog.find_algorithm(m, want_code)
                if alg:
                    for pd in alg.get("parameters", []):
                        pslot = pd["slot"]
                        val = want_ef["parameters"][pslot]
                        if val is not None and math.isfinite(val):
                            self.midi.write_records([
                                (0, bytes(4)),
                                (5, struct.pack("<BBHIf", m, pslot, 0, want_code, float(val))),
                            ])
                self.midi.write_records([(0, bytes(4)), (0x15, bytes([m, 1 if want_ef["enabled"] else 0, 0, 0]))])

            # 6. Chain order
            rec_val = bytearray(cur_doc.get_chain_record_value())
            rec_val[4:15] = bytes(src.chain)
            self.midi.write_records([(0, bytes(4)), (8, bytes(rec_val))])

            # 7. General (name, volume, tempo, pan, fx loop)
            target_idx = cur_doc.index
            v_name = bytearray(20)
            struct.pack_into("<H", v_name, 0, target_idx)
            clean_src_name = (src.name.strip() or "Preset")[:16]
            nb = clean_src_name.encode("ascii", errors="replace")[:16]
            v_name[4 : 4 + len(nb)] = nb
            self.midi.write_records([(0, bytes(4)), (7, bytes(v_name))])
            self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 0, max(0, min(100, src.volume))))])
            self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 1, max(40, min(250, src.tempo))))])
            self.midi.write_records([(0, bytes(4)), (6, struct.pack("<Hh", 6, max(-100, min(100, src.pan))))])
            self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 3, max(0, min(100, src.fx_send_level))))])
            self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 4, max(0, min(100, src.fx_return_level))))])
            if src.fx_loop_mode <= 1:
                self.midi.write_records([(0, bytes(4)), (6, struct.pack("<HH", 5, src.fx_loop_mode))])

            # 8. CTRL 1..8
            for c in src.controls:
                self.midi.write_records([(0, bytes(4)), (15, struct.pack("<B3xI", c["slot"], c["mask"] & 0x7FF))])

            self._wait_idle()

            # 9. Dual Chain if supported
            if self.supports(8):
                try:
                    cur_ch = self._read_chain_usb()
                    if cur_ch is not None:
                        blend_u = struct.unpack("<I", struct.pack("<f", float(src_chain["blend"])))[0]
                        align_u = struct.unpack("<I", struct.pack("<i", int(src_chain["align"])))[0]
                        body = struct.pack(
                            "<7I",
                            1 if src_chain["enabled"] else 0,
                            int(src_chain["start"]),
                            int(src_chain["split"]),
                            int(src_chain["end"]),
                            blend_u,
                            align_u,
                            1 if src_chain["inverted"] else 0,
                        )
                        payload = body + struct.pack("<I", crc32_bytes(body))
                        self.midi.mxe_request(1, 1, revision=cur_ch["revision"], payload=payload)
                        self._wait_idle()
                except Exception:
                    pass

            # 10. Optional permanent save to target slot (with automatic backup of previous slot!)
            if save_slot is not None:
                slot = int(save_slot)
                ts = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
                bdir = os.path.join(BACKUP_ROOT, "auto-save")
                os.makedirs(bdir, exist_ok=True)
                try:
                    old_doc = self._read_saved_doc(slot)
                    with open(os.path.join(bdir, f"{ts}_{slot_label(slot)}_before_import.prst"), "wb") as f:
                        f.write(old_doc.to_bytes())
                except Exception:
                    pass
                save_val = bytearray(20)
                struct.pack_into("<H", save_val, 0, slot)
                save_val[4 : 4 + len(nb)] = nb
                self.midi.write_records([(0x2003, bytes(save_val))])
                self._wait_idle()

            return self.get_full_state()

    # --- EXP 1/2, Quick Knobs, Block Paste, Auto-Sync Poll, User IRs, .gpscene Export/Restore ---
    def set_preset_expression(
        self,
        slot: int,
        module: int,
        parameter: int,
        min_val: float | None = None,
        max_val: float | None = None,
    ) -> dict:
        valid_slots = {0, 1, 2, 16, 17, 18, 32, 33, 34}
        if slot not in valid_slots:
            raise ValueError(f"Slot EXP inválido: {slot}")
        if module != 255 and not (0 <= module <= 10 and 0 <= parameter <= 14):
            raise ValueError("Módulo (0..10 o 255=OFF) o parámetro (0..14) fuera de rango.")
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_expression_local(slot, module, parameter, min_val, max_val)
            return self._build_offline_payload()
        with self.midi.lock:
            # TLV 13: destination [slot, module, param, 0]
            self.midi.write_records([(0, bytes(4)), (13, bytes([slot, module & 0xFF, parameter & 0xFF, 0]))])
            if module != 255:
                if max_val is not None and math.isfinite(max_val):
                    self.midi.write_records([(0, bytes(4)), (14, struct.pack("<BBHf", 1, slot, 0, float(max_val)))])
                if min_val is not None and math.isfinite(min_val):
                    self.midi.write_records([(0, bytes(4)), (14, struct.pack("<BBHf", 0, slot, 0, float(min_val)))])
            self._wait_idle()
            return self._get_fast_state()

    def set_preset_quick(self, slot: int, module: int, parameter: int) -> dict:
        if not (0 <= slot <= 2):
            raise ValueError("Quick Knob slot fuera de rango (0..2).")
        if module not in (255, 11, 12) and not (0 <= module <= 10 and 0 <= parameter <= 14):
            raise ValueError("Destino Quick Knob inválido.")
        param_u16 = 255 if module in (11, 12) else (0 if module == 255 else parameter)
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_quick_local(slot, module, param_u16)
            return self._build_offline_payload()
        with self.midi.lock:
            self.midi.write_records([(0, bytes(4)), (16, struct.pack("<BBH", slot, module & 0xFF, param_u16))])
            self._wait_idle()
            return self._get_fast_state()

    def apply_block_snapshot(
        self,
        module: int,
        family: int,
        ordinal: int,
        enabled: bool,
        parameters: list[float | None],
    ) -> dict:
        """Apply a complete block (family + ordinal + bypass + all parameters) — used by Paste Block."""
        if not (0 <= module <= 10 and 0 <= family <= 11):
            raise ValueError("Módulo o familia fuera de rango.")
        new_code = self.catalog.wire_code(module, family, ordinal)
        alg = self.catalog.find_algorithm(module, new_code)
        if self.offline_mode and self.offline_doc is not None:
            self.offline_doc.patch_algorithm_local(module, new_code, alg.get("parameters", []) if alg else [])
            for pd in (alg.get("parameters", []) if alg else []):
                ps = pd["slot"]
                if ps < len(parameters) and parameters[ps] is not None and math.isfinite(float(parameters[ps])):
                    self.offline_doc.patch_param_local(module, ps, float(parameters[ps]))
            self.offline_doc.patch_bypass_local(module, bool(enabled))
            return self._build_offline_payload()

        with self.midi.lock:
            doc = self.last_preset or self._read_active_doc()
            new_ident = self.catalog.identity(module, new_code)
            if new_ident["family"] == 11 and not new_ident["isNone"]:
                for m in range(11):
                    if m == module:
                        continue
                    old_id = self.catalog.identity(m, doc.get_effect(m)["code"])
                    if old_id["family"] == 11 and not old_id["isNone"]:
                        none_nam = self.catalog.wire_code(m, 11, 32)
                        self.midi.write_records([(0, bytes(4)), (0x16, struct.pack("<BBHI", m, 0, 0, none_nam))])
                        self._wait_idle()
            self.midi.write_records([(0, bytes(4)), (0x16, struct.pack("<BBHI", module, 0, 0, new_code))])
            self._wait_idle()
            for pd in (alg.get("parameters", []) if alg else []):
                ps = pd["slot"]
                if ps < len(parameters) and parameters[ps] is not None and math.isfinite(float(parameters[ps])):
                    val = struct.pack("<BBHIf", module, ps, 0, new_code, float(parameters[ps]))
                    self.midi.write_records([(0, bytes(4)), (5, val)])
            self.midi.write_records([(0, bytes(4)), (0x15, bytes([module, 1 if enabled else 0, 0, 0]))])
            self._wait_idle()
            return self._get_fast_state()

    def poll_live_state(self) -> dict:
        """Lightweight readback for Auto-Sync with physical GP-200 footswitches & knobs."""
        if self.offline_mode or not self.connected or self.midi.fd is None:
            return {"changed": False, "offlineMode": self.offline_mode, "connected": self.connected}
        if not self.midi.lock.acquire(blocking=False):
            return {"changed": False, "busy": True}
        try:
            doc = self._read_active_doc()
            self.last_preset = doc
            if self.supports(8) and doc.fx_loop_mode >= 0x80:
                chain = self._read_chain_usb()
            else:
                chain = {
                    "enabled": False,
                    "start": 5,
                    "split": 7,
                    "end": 7,
                    "blend": 50.0,
                    "align": 0,
                    "inverted": False,
                    "revision": self.last_chain["revision"] if self.last_chain else 0,
                }
                self.last_chain = chain
            scene = self._read_scene_state(doc)
            payload = self._build_state_payload(doc, chain, scene)
            # Compact fingerprint of preset bytes + active scene
            fp = f"{crc32_bytes(doc.to_bytes()):08x}:{scene.get('status') if scene else -1}:{int(bool(chain and chain.get('enabled')))}"
            return {"changed": True, "fingerprint": fp, "state": payload}
        except Exception as e:
            return {"changed": False, "error": str(e)}
        finally:
            self.midi.lock.release()

    # --- User IRs (20 slots) ---
    def list_user_irs(self) -> dict:
        slots = []
        if self.connected and not self.offline_mode:
            with self.midi.lock:
                self._refresh_user_ir_names()
                slots = list(self.user_ir_cache)
        else:
            slots = list(self.user_ir_cache)
        if not slots:
            slots = [{"index": i, "state": 1, "name": ""} for i in range(20)]
        return {
            "slots": [
                {
                    "slot": s.get("index", s.get("slot", 0)),
                    "label": f"IR {s.get('index', s.get('slot', 0)) + 1:02d}",
                    "name": s["name"],
                    "used": s["state"] == 0 and bool(s["name"]),
                    "state": s["state"],
                }
                for s in slots
            ],
            "libraryDir": ir_mod.IR_LIB_DIR,
            "localFiles": ir_mod.list_local_irs(),
        }

    def preview_user_ir(self, wav_bytes: bytes, name: str = "User_IR") -> dict:
        parsed = ir_mod.parse_wav_for_gp200(wav_bytes, 0, name)
        return {
            "name": parsed["name"],
            "sourceRate": parsed["sourceRate"],
            "sourceBits": parsed["sourceBits"],
            "sourceChannels": parsed["sourceChannels"],
            "sourceFrames": parsed["sourceFrames"],
            "retainedFrames": parsed["retainedFrames"],
            "curve": parsed["curve"],
        }

    def upload_user_ir(self, slot: int, name: str, wav_bytes: bytes, filename: str = "ir.wav") -> dict:
        if not self.connected:
            raise RuntimeError("Conectá la GP-200 por USB para subir un User IR.")
        parsed = ir_mod.parse_wav_for_gp200(wav_bytes, slot, name)
        saved_wav = ir_mod.save_ir_backup_wav(filename or f"{parsed['name']}.wav", wav_bytes)
        with self.midi.lock:
            self.midi.write_records([(0x100A, parsed["payload"])])
            deadline = time.monotonic() + 3.0
            confirmed = False
            while time.monotonic() < deadline:
                time.sleep(0.18)
                self._refresh_user_ir_names()
                match = next((s for s in self.user_ir_cache if s.get("index", s.get("slot")) == slot), None)
                if match and match["state"] == 0 and match["name"].rstrip(" ") == parsed["name"].rstrip(" "):
                    confirmed = True
                    break
            return {
                "ok": True,
                "confirmed": confirmed,
                "slot": slot,
                "name": parsed["name"],
                "savedWav": saved_wav,
                "sourceRate": parsed["sourceRate"],
                "sourceBits": parsed["sourceBits"],
                "curve": parsed["curve"],
                "irs": self.list_user_irs()["slots"],
            }

    def rename_user_ir(self, slot: int, name: str) -> dict:
        if not (0 <= slot < 20):
            raise ValueError("Slot User IR fuera de rango (0..19).")
        clean = ir_mod.sanitize_ir_name(name)
        val = bytearray(20)
        struct.pack_into("<H", val, 0, slot)
        nb = clean.encode("ascii")[:16]
        val[4 : 4 + len(nb)] = nb
        with self.midi.lock:
            self.midi.write_records([(0x100C, bytes(val))])
            time.sleep(0.15)
            self._refresh_user_ir_names()
            return {"ok": True, "slot": slot, "name": clean, "irs": self.list_user_irs()["slots"]}

    def clear_user_ir(self, slot: int) -> dict:
        if not (0 <= slot < 20):
            raise ValueError("Slot User IR fuera de rango (0..19).")
        with self.midi.lock:
            self.midi.write_records([(0x1008, struct.pack("<HH", 23, slot))])
            time.sleep(0.2)
            self._refresh_user_ir_names()
            return {"ok": True, "slot": slot, "irs": self.list_user_irs()["slots"]}

    # --- Scenes .gpscene Snapshot Export & Restore (MXE1 Service 2) ---
    @staticmethod
    def _scene_snapshot_crc(buf: bytes) -> int:
        tmp = bytearray(buf)
        tmp[36:40] = b"\x00\x00\x00\x00"
        return crc32_bytes(bytes(tmp))

    def _read_full_scene_snapshot_bytes(self) -> tuple[bytes, int]:
        if not self.supports(16):
            raise RuntimeError("Este firmware no soporta snapshot completo de Escenas (Service 2).")
        st, rev, size, token, _ = self.midi.mxe_request(2, 0)
        if st != 0 or size != 4144 or token == 0:
            raise IOError(f"No se pudo iniciar lectura de snapshot de Escenas (status={st}, size={size}).")
        buf = bytearray(size)
        for off in range(0, size, self.max_chunk):
            cst, crev, ca0, _, part = self.midi.mxe_request(2, 1, revision=rev, arg0=off, arg1=token)
            if cst != 0 or crev != rev or ca0 != off or len(part) != min(self.max_chunk, size - off):
                raise IOError(f"Error leyendo bloque de Escenas en offset {off} (status={cst}).")
            buf[off : off + len(part)] = part
        calc_crc = self._scene_snapshot_crc(bytes(buf))
        if calc_crc != rev:
            raise IOError(f"CRC del snapshot de Escenas no coincide (calc={calc_crc:#x} != rev={rev:#x}).")
        return bytes(buf), rev

    def export_scene_bundle(self) -> tuple[str, bytes]:
        if not self.connected or self.offline_mode:
            raise RuntimeError("Conectá la GP-200 en vivo para exportar el paquete de Escenas (.gpscene).")
        with self.midi.lock:
            doc = self._read_active_doc()
            snap_bytes, rev = self._read_full_scene_snapshot_bytes()
            bundle = {
                "schema": "gp200-mod-studio-scene/v1",
                "exportedAt": datetime.datetime.now().isoformat(timespec="seconds"),
                "slot": doc.index,
                "position": slot_label(doc.index),
                "name": doc.name,
                "revision": rev,
                "prstBase64": base64.b64encode(doc.to_bytes()).decode("ascii"),
                "sceneSnapshotBase64": base64.b64encode(snap_bytes).decode("ascii"),
            }
            safe = "".join(c if c.isalnum() or c in " _-" else "_" for c in doc.name).strip() or "Preset"
            fname = f"{slot_label(doc.index)}_{safe}.gpscene"
            raw = json.dumps(bundle, indent=2, ensure_ascii=False).encode("utf-8")
            os.makedirs(SCENES_DIR, exist_ok=True)
            with open(os.path.join(SCENES_DIR, fname), "wb") as f:
                f.write(raw)
            return fname, raw

    def import_scene_bundle(self, raw_bytes: bytes) -> dict:
        if not self.connected or self.offline_mode:
            raise RuntimeError("Conectá la GP-200 en vivo para restaurar un paquete .gpscene.")
        if not self.supports(32):
            raise RuntimeError("Este firmware no soporta restauración de Escenas (SceneRestore).")
        bundle = json.loads(raw_bytes.decode("utf-8"))
        snap_b64 = bundle.get("sceneSnapshotBase64")
        if not snap_b64:
            raise ValueError("Archivo .gpscene inválido (falta sceneSnapshotBase64).")
        snap = base64.b64decode(snap_b64)
        if len(snap) != 4144:
            raise ValueError(f"Tamaño de snapshot .gpscene inválido ({len(snap)} bytes, se esperaban 4144).")
        stored_rev = struct.unpack_from("<I", snap, 36)[0]
        if self._scene_snapshot_crc(snap) != stored_rev:
            raise ValueError("CRC interno del snapshot .gpscene corrupto.")

        with self.midi.lock:
            # First get live revision & slot from device
            cur_snap, live_rev = self._read_full_scene_snapshot_bytes()
            live_slot = struct.unpack_from("<I", cur_snap, 16)[0]
            # Adapt slot header in snapshot to active slot & recompute CRC if needed
            patched = bytearray(snap)
            struct.pack_into("<I", patched, 16, live_slot)
            struct.pack_into("<H", patched, 64, live_slot & 0xFFFF)
            new_crc = self._scene_snapshot_crc(bytes(patched))
            struct.pack_into("<I", patched, 36, new_crc)
            final_snap = bytes(patched)

            # Begin restore (Service 2, Op 2)
            st, _, _, token, _ = self.midi.mxe_request(2, 2, revision=live_rev, arg0=len(final_snap))
            if st != 0 or token == 0:
                raise IOError(
                    f"La GP-200 rechazó iniciar la restauración de Escenas (status={st}). Asegurate de tener el mismo preset/bloques cargados."
                )
            for off in range(0, len(final_snap), self.max_chunk):
                part = final_snap[off : off + self.max_chunk]
                cst, _, _, _, _ = self.midi.mxe_request(2, 3, revision=live_rev, arg0=off, arg1=token, payload=part)
                if cst != 0:
                    raise IOError(f"Chunk de Escenas rechazado en offset {off} (status={cst}).")
            mst, _, _, _, _ = self.midi.mxe_request(2, 4, revision=live_rev, arg0=0, arg1=token)
            if mst != 0:
                raise IOError(f"Commit de Escenas rechazado por la GP-200 (status={mst}).")
            self._wait_idle()
            return self.get_full_state()
