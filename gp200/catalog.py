"""MX42/MX43 Catalog & NAM A2 Lite codec matching Goaltoday's GP200_Custom_Editor."""
import json
import math
import os
import re
import struct

from .protocol import crc32_bytes

MODULES = ["PRE", "WAH", "DST", "AMP", "NR", "CAB", "EQ", "MOD", "DLY", "RVB", "VOL"]
FAMILIES = MODULES + ["NAM"]

NAM_MAGIC = 0x314D414E  # "NAM1"
NAM_ARCH = 0x41324C31   # "A2L1"
NAM_RECORD_SIZE = 7552
NAM_HEADER_SIZE = 64
NAM_WEIGHT_COUNT = 1871
NAM_WEIGHT_BYTES = 7484
NAM_NAME_RE = re.compile(r"^[A-Za-z0-9 _-]{1,16}$")


class Mx42Catalog:
    def __init__(self, data_dir: str):
        self.data_dir = data_dir
        cat_path = os.path.join(data_dir, "mx42-catalog.json")
        nam_cfg_path = os.path.join(data_dir, "nam-a2-lite-config.json")
        with open(cat_path, "r", encoding="utf-8") as f:
            raw = json.load(f)
        with open(nam_cfg_path, "r", encoding="utf-8") as f:
            self.nam_canonical = json.load(f)

        self.counts: list[int] = list(raw["counts"])
        self.algorithms: dict[tuple[int, int], dict] = {}
        self.cab_templates: dict[int, dict] = {}
        self.cab_baseline: list[int] = []
        self.has_device_cab_map = False
        self.nam_labels: list[str] = [f"NAM {i+1:02d} · vacío" for i in range(32)]
        self.nam_names_raw: list[str] = ["" for _ in range(32)]

        for a in raw["algorithms"]:
            fam = int(a["family"])
            ord_idx = int(a["ordinal"])
            entry = {
                "family": fam,
                "familyName": FAMILIES[fam],
                "ordinal": ord_idx,
                "nativeCode": int(a["nativeCode"]),
                "name": a["name"],
                "resourceName": a.get("resourceName", ""),
                "parameters": [
                    {
                        "slot": int(p["index"]),
                        "name": p["name"],
                        "min": float(p["min"]),
                        "max": float(p["max"]),
                        "step": float(p.get("step", 1.0) or 1.0),
                        "default": float(p["default"]),
                        "kind": p.get("kind", "Knob"),
                        "unit": p.get("unit", ""),
                        "menus": [
                            {"name": m["Name"], "value": float(m["Value"])}
                            for m in p.get("menus", [])
                        ],
                    }
                    for p in a.get("parameters", [])
                ],
            }
            self.algorithms[(fam, ord_idx)] = entry

        self.cab_baseline = [self.algorithms[(5, i)]["nativeCode"] for i in range(self.counts[5])]
        for idx, cid in enumerate(self.cab_baseline):
            self.cab_templates[cid] = self.algorithms[(5, idx)]

    def apply_cab_map(self, ids: list[int]):
        if not ids or len(ids) > 256 or len(set(ids)) != len(ids):
            return
        if any(cid not in self.cab_templates for cid in ids):
            return
        for k in [k for k in self.algorithms if k[0] == 5]:
            del self.algorithms[k]
        for i, cid in enumerate(ids):
            entry = dict(self.cab_templates[cid])
            entry["ordinal"] = i
            self.algorithms[(5, i)] = entry
        self.counts[5] = len(ids)
        self.has_device_cab_map = True

    def set_nam_names(self, raw_names: list[str]):
        if len(raw_names) != 32:
            return
        self.nam_names_raw = list(raw_names)
        self.nam_labels = [
            f"NAM {i+1:02d} · {nm}" if nm else f"NAM {i+1:02d} · vacío"
            for i, nm in enumerate(raw_names)
        ]

    def set_user_ir_names(self, ir_slots: list[dict]):
        """Apply real User IR names read from GP-200 (0x1009) to CAB codes 0x0A100000..0x0A100013."""
        by_code = {}
        for info in ir_slots:
            idx = int(info["index"])
            if 0 <= idx < 20:
                code = 0x0A100000 + idx
                nm = (info.get("name") or "").strip()
                loaded = info.get("state", 1) == 0 and bool(nm)
                label = f"IR {idx+1:02d} · {nm}" if loaded else f"IR {idx+1:02d} · vacío"
                by_code[code] = label
        if not by_code:
            return
        for code, label in by_code.items():
            if code in self.cab_templates:
                self.cab_templates[code]["name"] = label
        for (fam, ord_idx), alg in self.algorithms.items():
            if fam == 5 and alg["nativeCode"] in by_code:
                alg["name"] = by_code[alg["nativeCode"]]

    def identity(self, physical_slot: int, code: int) -> dict:
        prefix = (code >> 24) & 0xFF
        if prefix == 0xEA:
            ordinal = code & 0xFFFF
            ok = (code & 0xFFFF0000) == 0xEA0B0000 and ordinal <= 32
            return {
                "slot": physical_slot,
                "family": 11,
                "familyName": "NAM",
                "ordinal": ordinal,
                "code": code,
                "isNone": ok and ordinal == 32,
                "known": ok,
            }
        if 0xE5 <= prefix <= 0xE9:
            fam = (code >> 16) & 0x0F
            ordinal = code & 0xFFFF
            ok = (code & 0x00F00000) == 0 and fam < 12 and ordinal <= self.counts[fam]
            return {
                "slot": physical_slot,
                "family": fam,
                "familyName": FAMILIES[fam] if fam < 12 else "UNKNOWN",
                "ordinal": ordinal,
                "code": code,
                "isNone": ok and ordinal == self.counts[fam],
                "known": ok,
            }
        for (fam, ord_idx), alg in self.algorithms.items():
            if fam == physical_slot and alg["nativeCode"] == code:
                return {
                    "slot": physical_slot,
                    "family": fam,
                    "familyName": FAMILIES[fam],
                    "ordinal": ord_idx,
                    "code": code,
                    "isNone": False,
                    "known": True,
                }
        return {
            "slot": physical_slot,
            "family": physical_slot,
            "familyName": FAMILIES[physical_slot],
            "ordinal": -1,
            "code": code,
            "isNone": False,
            "known": False,
        }

    def wire_code(self, physical_slot: int, family: int, ordinal: int) -> int:
        if not (0 <= physical_slot <= 10 and 0 <= family <= 11):
            raise ValueError("Slot o familia fuera de rango")
        if not (0 <= ordinal <= self.counts[family]):
            raise ValueError("Ordinal fuera de rango")
        if family == 11:
            return 0xEA0B0000 | ordinal
        if family == physical_slot and ordinal < self.counts[family]:
            return self.algorithms[(family, ordinal)]["nativeCode"]
        return 0xE9000000 | (family << 16) | ordinal

    def find_algorithm(self, physical_slot: int, code: int) -> dict | None:
        ident = self.identity(physical_slot, code)
        if not ident["known"]:
            return None
        fam = ident["family"]
        ord_idx = ident["ordinal"]
        if ident["isNone"]:
            return {
                "family": fam,
                "familyName": FAMILIES[fam],
                "ordinal": ord_idx,
                "code": code,
                "name": "NONE",
                "isNone": True,
                "parameters": [],
            }
        base = dict(self.algorithms[(fam, ord_idx)])
        base["code"] = code
        base["isNone"] = False
        if fam == 11:
            base["name"] = self.nam_labels[ord_idx]
        return base

    def family_algorithms(self, physical_slot: int, family: int) -> list[dict]:
        out = []
        for i in range(self.counts[family] + 1):
            wc = self.wire_code(physical_slot, family, i)
            alg = self.find_algorithm(physical_slot, wc)
            if alg:
                out.append(alg)
        return out

    def export_families_summary(self) -> dict:
        """Compact catalog for frontend: families -> list of algorithms (name, ordinal, parameters)."""
        fams = []
        for f_idx, f_name in enumerate(FAMILIES):
            items = []
            for i in range(self.counts[f_idx]):
                a = self.algorithms[(f_idx, i)]
                nm = self.nam_labels[i] if f_idx == 11 else a["name"]
                items.append(
                    {
                        "ordinal": i,
                        "name": nm,
                        "nativeCode": a["nativeCode"],
                        "parameters": a["parameters"],
                    }
                )
            items.append(
                {
                    "ordinal": self.counts[f_idx],
                    "name": "NONE",
                    "nativeCode": 0,
                    "isNone": True,
                    "parameters": [],
                }
            )
            fams.append({"id": f_idx, "name": f_name, "algorithms": items})
        return {"families": fams, "modules": MODULES}

    # --- NAM A2 Lite validation & binary encoding (exact port of A2LiteModel.cs + Mx42NamCodec.cs) ---
    def parse_nam_a2_lite(self, raw_json: bytes | str) -> bytes:
        if isinstance(raw_json, bytes):
            if not (1 <= len(raw_json) <= 8 * 1024 * 1024):
                raise ValueError("El archivo .nam debe pesar entre 1 byte y 8 MiB.")
            doc = json.loads(raw_json.decode("utf-8"))
        else:
            doc = json.loads(raw_json)

        def try_model(model: dict):
            if not isinstance(model, dict):
                return None
            if model.get("architecture") != "WaveNet":
                return None
            sr = model.get("sample_rate")
            if not isinstance(sr, (int, float)) or float(sr) != 48000.0:
                return None
            cfg = model.get("config")
            if not isinstance(cfg, dict) or "head_scale" not in cfg:
                return None
            if len(cfg) != len(self.nam_canonical) + 1:
                return None
            for k, expected_v in self.nam_canonical.items():
                if k not in cfg or cfg[k] != expected_v:
                    return None
            hs = cfg["head_scale"]
            if not isinstance(hs, (int, float)) or not math.isfinite(hs) or hs <= 0:
                return None
            weights = model.get("weights")
            if not isinstance(weights, list) or len(weights) != NAM_WEIGHT_COUNT:
                return None
            arr = []
            for w in weights:
                if not isinstance(w, (int, float)) or not math.isfinite(w):
                    return None
                arr.append(float(w))
            if arr[-1] <= 0 or abs(float(hs) - arr[-1]) > 1e-6 * max(abs(float(hs)), abs(arr[-1])):
                return None
            return arr

        candidates = []
        if doc.get("architecture") == "SlimmableContainer":
            subs = doc.get("config", {}).get("submodels", [])
            if isinstance(subs, list):
                for child in subs:
                    if isinstance(child, dict) and "model" in child:
                        cand = try_model(child["model"])
                        if cand is not None:
                            candidates.append(cand)
        else:
            cand = try_model(doc)
            if cand is not None:
                candidates.append(cand)

        if len(candidates) != 1:
            raise ValueError(
                "El archivo .nam debe ser un modelo WaveNet A2 Lite a 48 kHz (1871 pesos). "
                "Los modelos Standard/Feather/Nano grandes no entran nativamente en el bloque NAM A2 Lite."
            )

        w = candidates[0]
        ordered: list[float] = list(w[:3])
        at = 3
        for layer in range(23):
            k = 15 if layer in (14, 15) else 6
            for t in range(k):
                for i in range(3):
                    for o in range(3):
                        ordered.append(w[at + (o * 3 + i) * k + t])
            at += 9 * k
            ordered.extend(w[at : at + 6])
            for i in range(3):
                for o in range(3):
                    ordered.append(w[at + 6 + o * 3 + i])
            ordered.extend(w[at + 15 : at + 18])
            at += 18
        for t in range(16):
            for i in range(3):
                ordered.append(w[at + i * 16 + t])
        ordered.extend(w[at + 48 :])
        if len(ordered) != NAM_WEIGHT_COUNT:
            raise ValueError("Error interno de layout de pesos NAM.")
        return struct.pack(f"<{NAM_WEIGHT_COUNT}f", *ordered)

    @staticmethod
    def build_nam_record(slot: int, name: str, weights_bytes: bytes) -> bytes:
        if not (0 <= slot <= 31):
            raise ValueError("Slot NAM fuera de rango (0..31).")
        clean_name = name.strip()
        if not NAM_NAME_RE.match(clean_name):
            raise ValueError("El nombre NAM debe tener 1–16 caracteres ASCII (letras, números, espacios, _ o -).")
        if len(weights_bytes) != NAM_WEIGHT_BYTES:
            raise ValueError("Longitud de pesos NAM inválida.")
        rec = bytearray(NAM_RECORD_SIZE)
        struct.pack_into("<IIII", rec, 0, NAM_MAGIC, slot, crc32_bytes(weights_bytes), NAM_ARCH)
        name_b = clean_name.encode("ascii")
        rec[16 : 16 + len(name_b)] = name_b
        rec[NAM_HEADER_SIZE : NAM_HEADER_SIZE + NAM_WEIGHT_BYTES] = weights_bytes
        return bytes(rec)

    @staticmethod
    def parse_nam_header(header: bytes, slot: int) -> str:
        if len(header) != NAM_HEADER_SIZE:
            raise ValueError("Cabecera NAM de longitud inválida.")
        if all(b == 0 for b in header):
            return ""
        magic, sl, _, arch = struct.unpack_from("<IIII", header, 0)
        if magic != NAM_MAGIC or sl != slot or arch != NAM_ARCH:
            raise ValueError("Cabecera NAM incompatible.")
        raw = header[16:48]
        end = raw.find(0)
        if end < 1 or end > 16:
            return raw.split(b"\x00")[0].decode("ascii", errors="replace")
        return raw[:end].decode("ascii", errors="replace")
