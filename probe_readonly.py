#!/usr/bin/env python3
"""Read-only probe for Valeton GP-200 (stock + Goaltoday MX42/MX43 custom firmware)."""
import glob
import os
import secrets
import select
import struct
import sys
import time
import zlib

MAGIC = bytes([0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32])
MXE_RECORD_TYPE = 0x1009
MXE_MARKER = 0x584D
MXE_MAGIC = 0x3145584D
MXE_VERSION = 1

CAP_NAMES = [
    (1, "CoherentActive"),
    (2, "UniversalSlotSix"),
    (4, "SlotElevenParameter12"),
    (8, "Chain"),
    (16, "SceneSnapshot"),
    (32, "SceneRestore"),
    (64, "SceneBase"),
    (128, "NamNames"),
    (256, "PresetAdmission"),
    (512, "NamUpload"),
    (1024, "NamRecovery"),
    (2048, "CabMap"),
]


def find_gp200_midi():
    # Find ALSA card named GP200 / GP-200
    for card_path in sorted(glob.glob("/sys/class/sound/card*")):
        id_file = os.path.join(card_path, "id")
        if os.path.exists(id_file):
            cid = open(id_file).read().strip()
            if "GP200" in cid.upper() or "GP-200" in cid.upper():
                num = os.path.basename(card_path).replace("card", "")
                dev = f"/dev/snd/midiC{num}D0"
                if os.path.exists(dev):
                    return dev
    devs = sorted(glob.glob("/dev/snd/midiC*D0"))
    if devs:
        return devs[0]
    raise RuntimeError("No se encontró ningún dispositivo raw MIDI en /dev/snd/midi*")


def encode_frames(cmd: int, records: list[tuple[int, bytes]]) -> list[bytes]:
    payload = bytearray()
    for rtype, val in records:
        payload += struct.pack("<HH", rtype, len(val))
        payload += val
    total = len(payload)
    frames = []
    for offset in range(0, total, 183):
        chunk = payload[offset : offset + 183]
        f = bytearray([0xF0])
        f += MAGIC
        f += bytes([cmd, total & 0x7F, total >> 7, offset & 0x7F, offset >> 7])
        for b in chunk:
            f.append(b >> 4)
            f.append(b & 0x0F)
        f.append(0xF7)
        frames.append(bytes(f))
    return frames


def decode_frame(frame: bytes):
    if len(frame) < 14 or frame[0] != 0xF0 or frame[-1] != 0xF7 or frame[1:8] != MAGIC:
        return None
    if any(b >= 128 for b in frame[8:13]):
        return None
    nibble_len = len(frame) - 14
    if nibble_len % 2 != 0:
        return None
    payload = bytearray(nibble_len // 2)
    for i in range(len(payload)):
        hi = frame[13 + 2 * i]
        lo = frame[14 + 2 * i]
        if hi > 15 or lo > 15:
            return None
        payload[i] = (hi << 4) | lo
    cmd = frame[8]
    total = frame[9] + 128 * frame[10]
    offset = frame[11] + 128 * frame[12]
    return cmd, total, offset, bytes(payload)


def parse_records(payload: bytes) -> list[tuple[int, bytes]]:
    recs = []
    at = 0
    while at < len(payload):
        if len(payload) - at < 4:
            break
        rtype, size = struct.unpack_from("<HH", payload, at)
        at += 4
        if at + size > len(payload):
            break
        recs.append((rtype, payload[at : at + size]))
        at += size
    return recs


class RawMidiSession:
    def __init__(self, dev_path: str):
        self.dev_path = dev_path
        self.fd = os.open(dev_path, os.O_RDWR | os.O_NONBLOCK)
        self._drain()

    def close(self):
        os.close(self.fd)

    def _drain(self):
        while True:
            r, _, _ = select.select([self.fd], [], [], 0.02)
            if not r:
                break
            try:
                os.read(self.fd, 4096)
            except BlockingIOError:
                break

    def exchange_raw(self, frames: list[bytes], match_fn, timeout=2.0) -> list[tuple[int, bytes]]:
        self._drain()
        for f in frames:
            os.write(self.fd, f)
            time.sleep(0.005)
        buf = bytearray()
        in_sysex = False
        cur_frame = bytearray()
        asm_cmd = None
        asm_total = 0
        asm_buf = bytearray()
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            rem = max(0.01, deadline - time.monotonic())
            r, _, _ = select.select([self.fd], [], [], min(rem, 0.1))
            if not r:
                continue
            try:
                data = os.read(self.fd, 4096)
            except BlockingIOError:
                continue
            for b in data:
                if b >= 0xF8:
                    continue  # MIDI realtime clock/active sensing
                if b == 0xF0:
                    in_sysex = True
                    cur_frame = bytearray([0xF0])
                elif in_sysex:
                    cur_frame.append(b)
                    if b == 0xF7:
                        in_sysex = False
                        dec = decode_frame(bytes(cur_frame))
                        if dec is not None:
                            cmd, total, offset, payload = dec
                            if offset == 0:
                                asm_cmd = cmd
                                asm_total = total
                                asm_buf = bytearray(payload)
                            elif asm_cmd == cmd and asm_total == total and offset == len(asm_buf):
                                asm_buf += payload
                            if len(asm_buf) == asm_total and asm_total > 0:
                                recs = parse_records(bytes(asm_buf))
                                if match_fn(recs):
                                    return recs
                                asm_buf = bytearray()
                                asm_total = 0
                    elif b >= 0x80:
                        in_sysex = False
        raise TimeoutError("Timeout esperando respuesta SysEx de la GP-200")

    def mxe_request(self, service: int, op: int, revision=0, arg0=0, arg1=0, payload=b"", timeout=2.0):
        nonce = 0
        while nonce == 0:
            nonce = secrets.randbits(32)
        hdr = struct.pack(
            "<HBBIIHHIIII",
            MXE_MARKER,
            service,
            op,
            MXE_MAGIC,
            nonce,
            MXE_VERSION,
            0,
            revision,
            arg0,
            arg1,
            len(payload),
        )
        val = hdr + payload
        frames = encode_frames(0x11, [(MXE_RECORD_TYPE, val)])

        def matches(recs):
            for rtype, rv in recs:
                if rtype == MXE_RECORD_TYPE and len(rv) >= 32:
                    mk, sv, op2, mg, nc = struct.unpack_from("<HBBII", rv, 0)
                    if mk == MXE_MARKER and sv == service and op2 == op and mg == MXE_MAGIC and nc == nonce:
                        return True
            return False

        recs = self.exchange_raw(frames, matches, timeout=timeout)
        for rtype, rv in recs:
            if rtype == MXE_RECORD_TYPE and len(rv) >= 32:
                mk, sv, op2, mg, nc, ver, status, rev, a0, a1, plen = struct.unpack_from("<HBBIIHHIIII", rv, 0)
                if mk == MXE_MARKER and sv == service and op2 == op and mg == MXE_MAGIC and nc == nonce:
                    return status, rev, a0, a1, rv[32 : 32 + plen]
        raise RuntimeError("Respuesta MXE1 no encontrada")


def main():
    dev = find_gp200_midi()
    print(f"Dispositivo MIDI detectado: {dev}")
    sess = RawMidiSession(dev)
    try:
        # 1. Identity (0x2001)
        id_frame = encode_frames(0x11, [(0x2001, b"")])
        recs = sess.exchange_raw(id_frame, lambda rs: len(rs) > 0, timeout=2.0)
        print("\n=== IDENTITY (0x2001) ===")
        for rtype, rv in recs:
            ascii_str = "".join(chr(c) if 32 <= c < 127 else "." for c in rv)
            print(f"  TLV 0x{rtype:04X} ({len(rv)}B): {rv.hex()} | {ascii_str}")

        # 2. Global State (0x1006 -> replies with 0x1007 + 0x1004)
        st_frame = encode_frames(0x11, [(0x1006, b"")])
        recs = sess.exchange_raw(st_frame, lambda rs: any(t == 0x1007 for t, _ in rs), timeout=2.0)
        print("\n=== GLOBAL STATE (0x1006 -> 0x1007) ===")
        for rtype, rv in recs:
            if rtype == 0x1007 and len(rv) == 72:
                cur_preset = struct.unpack_from("<H", rv, 4)[0]
                bank = cur_preset // 4 + 1
                letter = chr(ord("A") + (cur_preset % 4))
                print(f"  Preset activo: #{cur_preset} ({bank:02d}-{letter})")
            else:
                print(f"  TLV 0x{rtype:04X} ({len(rv)}B)")

        # 3. Active Preset (read query)
        ap_payload = struct.pack("<HHHHHHHH", 0, 4, 0, 0, 1, 4, 0xFFFF, 0)
        f = bytearray([0xF0]) + MAGIC + bytes([0x11, len(ap_payload), 0, 0, 0])
        for b in ap_payload:
            f.append(b >> 4)
            f.append(b & 0x0F)
        f.append(0xF7)
        recs = sess.exchange_raw([bytes(f)], lambda rs: any(t == 2 for t, _ in rs), timeout=3.0)
        print("\n=== ACTIVE PRESET ===")
        for rtype, rv in recs:
            if rtype == 2 and len(rv) >= 20:
                name = rv[4:20].split(b"\x00")[0].decode("ascii", errors="replace")
                print(f"  Nombre del preset activo: '{name}' (TLV 2 len={len(rv)})")
        print(f"  TLVs recibidos: {[(hex(t), len(v)) for t, v in recs]}")

        # 4. MXE1 Probe (Goaltoday Custom Firmware!)
        print("\n=== MX42 / GOALTODAY PROBE (service=0, op=0) ===")
        try:
            status, rev, a0, a1, p = sess.mxe_request(0, 0, timeout=1.5)
            print(f"  status={status} len={len(p)}")
            if status == 0 and len(p) == 32:
                ver, flags, nam_slots, fsw, scene_bytes, chunk, families, layout_id = struct.unpack("<8I", p)
                caps = [name for bit, name in CAP_NAMES if flags & bit]
                print(f"  Version={ver}, Flags=0x{flags:08X}")
                print(f"  Capabilities: {', '.join(caps)}")
                print(f"  NamSlots={nam_slots}, Footswitches={fsw}, SceneBytes={scene_bytes}, MaxChunk={chunk}, Families={families}, LayoutId=0x{layout_id:08X}")

                # 5. Read Chain state if supported
                if flags & 8:
                    st, crev, _, _, cp = sess.mxe_request(1, 0)
                    if st == 0 and len(cp) == 32:
                        en, c_start, c_split, c_end, blend_u, align_u, inv, crc = struct.unpack("<7II", cp)
                        blend = struct.unpack("<f", struct.pack("<I", blend_u))[0]
                        align = struct.unpack("<i", struct.pack("<I", align_u))[0]
                        print(f"\n=== DUAL CHAIN (service=1, op=0) ===")
                        print(f"  Enabled={bool(en)} Start={c_start} Split={c_split} End={c_end} Blend={blend:.2f} Align={align} InvertB={bool(inv)}")

                # 6. Read Scene Snapshot header if supported
                if flags & 16:
                    st, srev, s_size, s_tok, _ = sess.mxe_request(2, 0)
                    print(f"\n=== SCENES (service=2, op=0) ===")
                    print(f"  Begin: status={st} rev=0x{srev:08X} size={s_size} token={s_tok}")

                # 7. Read 32 NAM slots if supported
                if flags & 128:
                    print(f"\n=== NAM SLOTS (32) ===")
                    loaded = []
                    for slot in range(32):
                        st, _, _, _, np = sess.mxe_request(3, 0, arg0=slot)
                        if st == 0 and len(np) == 48:
                            s_idx, used, _, arch = struct.unpack_from("<4I", np, 0)
                            nname = np[16:48].split(b"\x00")[0].decode("ascii", errors="replace")
                            if used:
                                loaded.append((slot + 1, nname))
                    print(f"  NAMs cargados ({len(loaded)}/32):")
                    for idx, nname in loaded:
                        print(f"    Slot {idx:02d}: {nname}")
                    if not loaded:
                        print("    (ningún NAM cargado todavía)")
            else:
                print(f"  Payload raw: {p.hex()}")
        except TimeoutError:
            print("  Sin respuesta a MXE1 Probe (¿estará en una versión anterior del mod de Goaltoday, <0.7, o sin MX42 USB?)")
    finally:
        sess.close()


if __name__ == "__main__":
    main()
