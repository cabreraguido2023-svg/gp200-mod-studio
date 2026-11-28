"""Lossless GP-200 PresetDocument (.prst and MIDI snapshot) model."""
import math
import struct

from .catalog import MODULES


def slot_label(slot: int) -> str:
    return f"{slot // 4 + 1:02d}-{chr(ord('A') + (slot % 4))}"


class PresetDocument:
    """Lossless wrapper around GP-200 .prst binary layout."""

    def __init__(self, source: bytes):
        self.data = bytearray(source)
        if len(self.data) < 44 or self.data[0:4] != b"TSRP" or self.data[16:20] != b"2-PG":
            raise ValueError("Archivo PRST GP-200 no reconocido.")
        checksum = sum(self.data[:-4]) & 0xFFFFFFFF
        stored = struct.unpack_from(">I", self.data, len(self.data) - 4)[0]
        if checksum != stored:
            raise ValueError("Checksum PRST incorrecto.")
        sec_count = struct.unpack_from("<H", self.data, 22)[0]
        self.records: list[tuple[int, int, int]] = []  # (type, offset, total_len_incl_4B_hdr)
        for n in range(sec_count):
            start = struct.unpack_from("<I", self.data, 32 + 8 * n)[0]
            size = struct.unpack_from("<I", self.data, start + 4)[0]
            end = start + 8 + size
            if self.data[start : start + 4] != b"MRAP":
                continue
            pos = start + 8
            body_end = end - 4
            while pos < body_end:
                rtype, rlen = struct.unpack_from("<HH", self.data, pos)
                total_len = 4 + rlen
                self.records.append((rtype, pos, total_len))
                pos += total_len

    @classmethod
    def from_snapshot(cls, wire_records: list[tuple[int, bytes]], format_code: int = 0) -> "PresetDocument":
        body_records = [(t, v) for t, v in wire_records if t != 0]
        body = bytearray()
        for rtype, val in body_records:
            body += struct.pack("<HH", rtype, len(val))
            body += val
        file_buf = bytearray(len(body) + 56)
        file_buf[0:4] = b"TSRP"
        struct.pack_into("<H", file_buf, 10, format_code & 0xFFFF)
        file_buf[16:20] = b"2-PG"
        struct.pack_into("<HH", file_buf, 20, 0x100, 1)
        struct.pack_into("<II", file_buf, 32, 40, len(body) + 4)
        file_buf[40:44] = b"MRAP"
        struct.pack_into("<I", file_buf, 44, len(body) + 4)
        file_buf[48 : 48 + len(body)] = body
        struct.pack_into("<I", file_buf, len(file_buf) - 8, len(file_buf) - 8)
        checksum = sum(file_buf[:-4]) & 0xFFFFFFFF
        struct.pack_into(">I", file_buf, len(file_buf) - 4, checksum)
        return cls(bytes(file_buf))

    @classmethod
    def create_blank(cls, catalog, name: str = "New Offline", slot: int = 0, format_code: int = 0x0108) -> "PresetDocument":
        """Create a brand-new valid GP-200 .prst document completely offline."""
        clean = (name.strip() or "New Offline")[:16]
        clean = "".join(c if 32 <= ord(c) <= 126 else "_" for c in clean)

        # Record 2 (88 bytes): General metadata
        rec2 = bytearray(88)
        struct.pack_into("<HHH", rec2, 0, slot & 0xFF, 120, 50)  # index, tempo=120, volume=50
        rec2[6] = 0  # exp bank B
        struct.pack_into("<b", rec2, 7, 0)  # pan=0
        struct.pack_into("<HHH", rec2, 8, 0, 50, 50)  # style=0, send=50, return=50
        rec2[14] = 0  # fx_loop_mode=Parallel
        nb = clean.encode("ascii")[:16]
        rec2[16 : 16 + len(nb)] = nb

        # Record 8 (16 bytes): Chain order & FX Loop send/return positions
        rec8 = bytearray(16)
        rec8[2] = 5  # send pos
        rec8[3] = 7  # return pos
        rec8[4:15] = bytes(range(11))

        wire: list[tuple[int, bytes]] = [(2, bytes(rec2)), (8, bytes(rec8))]

        # Records 20 (11 x 68 bytes): Effect blocks (default clean starting rig: AMP + CAB + DLY + RVB ON)
        default_on = {3, 5, 8, 9}
        for m in range(11):
            rec20 = bytearray(68)
            rec20[0] = m
            rec20[1] = 1 if m in default_on else 0
            algs = catalog.family_algorithms(m, m)
            alg = algs[0] if algs else None
            code = catalog.wire_code(m, m, 0) if alg else (0xE9000000 | (m << 16))
            struct.pack_into("<I", rec20, 4, code)
            if alg:
                for pd in alg.get("parameters", []):
                    pslot = pd["slot"]
                    if 0 <= pslot < 15:
                        struct.pack_into("<f", rec20, 8 + pslot * 4, float(pd.get("default", 0.0)))
            wire.append((20, bytes(rec20)))

        # Records 12 (9 x 12 bytes): Expression assignments (unassigned)
        for s in range(9):
            rec12 = bytearray(12)
            rec12[0] = s
            rec12[1] = 255
            wire.append((12, bytes(rec12)))

        # Records 16 (3 x 4 bytes): Quick knobs (unassigned)
        for s in range(3):
            wire.append((16, bytes([s, 255, 0, 0])))

        # Records 15 (8 x 8 bytes): CTRL 1..8
        for s in range(8):
            rec15 = bytearray(8)
            rec15[0] = s
            wire.append((15, bytes(rec15)))

        return cls.from_snapshot(wire, format_code=format_code)

    def _find(self, rtype: int, min_len: int, pred=None) -> tuple[int, int, int]:
        matches = [
            r for r in self.records if r[0] == rtype and r[2] >= min_len and (pred is None or pred(r))
        ]
        if len(matches) != 1:
            raise ValueError(f"Registro {rtype} ausente o ambiguo ({len(matches)}).")
        return matches[0]

    def to_bytes(self) -> bytes:
        checksum = sum(self.data[:-4]) & 0xFFFFFFFF
        struct.pack_into(">I", self.data, len(self.data) - 4, checksum)
        return bytes(self.data)

    @property
    def index(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<H", self.data, off + 4)[0]

    @property
    def tempo(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<H", self.data, off + 6)[0]

    @property
    def volume(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<H", self.data, off + 8)[0]

    @property
    def pan(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<b", self.data, off + 11)[0]

    @property
    def fx_send_level(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<H", self.data, off + 14)[0]

    @property
    def fx_return_level(self) -> int:
        off = self._find(2, 92)[1]
        return struct.unpack_from("<H", self.data, off + 16)[0]

    @property
    def fx_loop_mode(self) -> int:
        off = self._find(2, 92)[1]
        return self.data[off + 18]

    @property
    def controls(self) -> list[dict]:
        out = []
        for rtype, off, length in self.records:
            if rtype == 15 and length >= 12:
                slot = self.data[off + 4]
                mask = struct.unpack_from("<I", self.data, off + 8)[0] & 0x7FF
                out.append({"slot": slot, "mask": mask})
        out.sort(key=lambda x: x["slot"])
        return out

    @property
    def quick_knobs(self) -> list[dict]:
        out = []
        for rtype, off, length in self.records:
            if rtype == 16 and length >= 8:
                out.append({
                    "slot": self.data[off + 4],
                    "module": self.data[off + 5],
                    "parameter": struct.unpack_from("<H", self.data, off + 6)[0],
                })
        out.sort(key=lambda x: x["slot"])
        return out

    @property
    def expressions(self) -> list[dict]:
        out = []
        for rtype, off, length in self.records:
            if rtype == 12 and length >= 16:
                end1 = struct.unpack_from("<f", self.data, off + 8)[0]
                end0 = struct.unpack_from("<f", self.data, off + 12)[0]
                out.append({
                    "slot": self.data[off + 4],
                    "module": self.data[off + 5],
                    "parameter": struct.unpack_from("<H", self.data, off + 6)[0],
                    "max": round(end1, 2) if math.isfinite(end1) else 0.0,
                    "min": round(end0, 2) if math.isfinite(end0) else 0.0,
                })
        out.sort(key=lambda x: x["slot"])
        return out

    @property
    def name(self) -> str:
        off = self._find(2, 92)[1]
        return bytes(self.data[off + 20 : off + 36]).split(b"\x00")[0].decode("latin-1", errors="replace")

    @property
    def author(self) -> str:
        off = self._find(2, 92)[1]
        return bytes(self.data[off + 36 : off + 52]).split(b"\x00")[0].decode("latin-1", errors="replace")

    @property
    def notes(self) -> str:
        off = self._find(2, 92)[1]
        return bytes(self.data[off + 52 : off + 92]).split(b"\x00")[0].decode("latin-1", errors="replace")

    @property
    def chain(self) -> list[int]:
        off = self._find(8, 20)[1]
        return list(self.data[off + 8 : off + 19])

    @property
    def routing_raw(self) -> tuple[int, int]:
        off = self._find(8, 20)[1]
        return self.data[off + 6], self.data[off + 7]

    def get_chain_record_value(self) -> bytes:
        _, off, length = self._find(8, 20)
        return bytes(self.data[off + 4 : off + length])

    def patch_bypass_local(self, module: int, enabled: bool):
        _, off, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == module)
        self.data[off + 5] = 1 if enabled else 0

    def patch_param_local(self, module: int, param_slot: int, value: float):
        _, off, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == module)
        struct.pack_into("<f", self.data, off + 12 + param_slot * 4, float(value))

    def patch_chain_local(self, order: list[int]):
        off = self._find(8, 20)[1]
        self.data[off + 8 : off + 19] = bytes(order)

    def patch_general_local(self, name: str | None = None, volume: int | None = None, tempo: int | None = None):
        off = self._find(2, 92)[1]
        if name is not None:
            nb = name.encode("ascii")[:16]
            self.data[off + 20 : off + 36] = nb.ljust(16, b"\x00")
        if tempo is not None:
            struct.pack_into("<H", self.data, off + 6, int(tempo))
        if volume is not None:
            struct.pack_into("<H", self.data, off + 8, int(volume))

    def patch_slot_local(self, slot: int):
        off = self._find(2, 92)[1]
        struct.pack_into("<H", self.data, off + 4, int(slot) & 0xFF)

    def patch_algorithm_local(self, module: int, code: int, param_defs: list[dict] | None = None):
        _, off, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == module)
        struct.pack_into("<I", self.data, off + 8, int(code) & 0xFFFFFFFF)
        # Preserve MX42 chain control words on module 10 (slots 13 & 14)
        max_slot = 13 if module == 10 else 15
        for i in range(max_slot):
            struct.pack_into("<f", self.data, off + 12 + i * 4, 0.0)
        if param_defs:
            for pd in param_defs:
                s = pd["slot"]
                if 0 <= s < max_slot:
                    struct.pack_into("<f", self.data, off + 12 + s * 4, float(pd.get("default", 0.0)))

    def patch_ctrl_local(self, ctrl_slot: int, mask: int):
        for rtype, off, length in self.records:
            if rtype == 15 and length >= 12 and self.data[off + 4] == ctrl_slot:
                struct.pack_into("<I", self.data, off + 8, int(mask) & 0x7FF)
                return

    def patch_expression_local(
        self,
        slot: int,
        module: int,
        parameter: int,
        min_val: float | None = None,
        max_val: float | None = None,
    ):
        for rtype, off, length in self.records:
            if rtype == 12 and length >= 16 and self.data[off + 4] == slot:
                self.data[off + 5] = int(module) & 0xFF
                struct.pack_into("<H", self.data, off + 6, int(parameter) & 0xFFFF)
                if module == 255:
                    struct.pack_into("<ff", self.data, off + 8, 0.0, 0.0)
                else:
                    if max_val is not None:
                        struct.pack_into("<f", self.data, off + 8, float(max_val))
                    if min_val is not None:
                        struct.pack_into("<f", self.data, off + 12, float(min_val))
                return

    def patch_quick_local(self, slot: int, module: int, parameter: int):
        for rtype, off, length in self.records:
            if rtype == 16 and length >= 8 and self.data[off + 4] == slot:
                self.data[off + 5] = int(module) & 0xFF
                struct.pack_into("<H", self.data, off + 6, int(parameter) & 0xFFFF)
                return

    def patch_options_local(
        self,
        pan: int | None = None,
        send_level: int | None = None,
        return_level: int | None = None,
        loop_mode: int | None = None,
    ):
        off = self._find(2, 92)[1]
        if pan is not None:
            struct.pack_into("<b", self.data, off + 11, max(-100, min(100, int(pan))))
        if send_level is not None:
            struct.pack_into("<H", self.data, off + 14, max(0, min(100, int(send_level))))
        if return_level is not None:
            struct.pack_into("<H", self.data, off + 16, max(0, min(100, int(return_level))))
        if loop_mode is not None:
            self.data[off + 18] = int(loop_mode) & 0xFF

    def patch_dual_chain_local(
        self,
        enabled: bool,
        start: int,
        split: int,
        end: int,
        blend: float,
        align: int,
        inverted: bool,
    ):
        off2 = self._find(2, 92)[1]
        off8 = self._find(8, 20)[1]
        if enabled:
            self.data[off2 + 18] = 0x80 | (split & 0x0F)
            self.data[off8 + 6] = start & 0x0F
            self.data[off8 + 7] = end & 0x0F
            packed = (
                0x43400000
                | ((end & 0x0F) << 16)
                | ((split & 0x0F) << 12)
                | ((start & 0x0F) << 8)
                | (0x80 if inverted else 0)
                | ((align + 32) & 0x7F)
            )
            _, off10, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == 10)
            struct.pack_into("<I", self.data, off10 + 12 + 13 * 4, packed)
            struct.pack_into("<f", self.data, off10 + 12 + 14 * 4, float(blend))
        else:
            if self.data[off2 + 18] >= 0x80:
                self.data[off2 + 18] = 0

    def extract_dual_chain_local(self) -> dict:
        enabled = self.fx_loop_mode >= 0x80
        start, end = self.routing_raw
        split = self.fx_loop_mode & 0x0F if enabled else 7
        blend = 50.0
        align = 0
        inverted = False
        try:
            _, off10, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == 10)
            word = struct.unpack_from("<I", self.data, off10 + 12 + 13 * 4)[0]
            bval = struct.unpack_from("<f", self.data, off10 + 12 + 14 * 4)[0]
            if (word & 0xFFF00000) == 0x43400000:
                start = (word >> 8) & 0x0F
                split = (word >> 12) & 0x0F
                end = (word >> 16) & 0x0F
                align = (word & 0x7F) - 32
                inverted = bool(word & 0x80)
                if math.isfinite(bval) and 0.0 <= bval <= 100.0:
                    blend = round(bval, 1)
        except Exception:
            pass
        if not (0 <= start <= split <= end <= 11):
            start, split, end = 5, 7, 7
        return {
            "enabled": enabled,
            "start": start,
            "split": split,
            "end": end,
            "blend": blend,
            "align": align,
            "inverted": inverted,
            "revision": 0,
        }

    def get_effect(self, module: int) -> dict:
        _, off, _ = self._find(20, 72, lambda r: self.data[r[1] + 4] == module)
        enabled = self.data[off + 5] != 0
        code = struct.unpack_from("<I", self.data, off + 8)[0]
        params = []
        for i in range(15):
            v = struct.unpack_from("<f", self.data, off + 12 + i * 4)[0]
            params.append(v if math.isfinite(v) else None)
        return {
            "module": module,
            "physicalName": MODULES[module],
            "enabled": enabled,
            "code": code,
            "parameters": params,
        }

    def to_dict(self, catalog, artwork_resolver=None) -> dict:
        effects = []
        for m in range(11):
            ef = self.get_effect(m)
            ident = catalog.identity(m, ef["code"])
            alg = catalog.find_algorithm(m, ef["code"])
            ef["family"] = ident["family"]
            ef["familyName"] = ident["familyName"]
            ef["ordinal"] = ident["ordinal"]
            ef["isNone"] = ident["isNone"]
            ef["algorithmName"] = alg["name"] if alg else f"0x{ef['code']:08X}"
            ef["resourceName"] = alg.get("resourceName", "") if alg else ""
            ef["paramDefs"] = alg["parameters"] if alg else []
            if artwork_resolver is not None:
                ef["artworkUrl"] = artwork_resolver(
                    ef["familyName"], ef["resourceName"], ef["algorithmName"], ef["isNone"]
                )
            else:
                ef["artworkUrl"] = None
            effects.append(ef)
        return {
            "index": self.index,
            "position": slot_label(self.index),
            "name": self.name,
            "tempo": self.tempo,
            "volume": self.volume,
            "pan": self.pan,
            "fxSendLevel": self.fx_send_level,
            "fxReturnLevel": self.fx_return_level,
            "fxLoopMode": self.fx_loop_mode,
            "author": self.author,
            "notes": self.notes,
            "chain": self.chain,
            "routingRaw": list(self.routing_raw),
            "controls": self.controls,
            "quickKnobs": self.quick_knobs,
            "expressions": self.expressions,
            "effects": effects,
        }
