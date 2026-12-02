"""Low-level GP-200 SysEx framing, TLV codec, MXE1/SFU1 and ALSA/WinMM raw MIDI transport."""
import glob
import os
import queue
import secrets
import select
import struct
import sys
import threading
import time
import zlib

IS_WINDOWS = sys.platform == "win32"

MAGIC = bytes([0x21, 0x25, 0x7E, 0x47, 0x50, 0x2D, 0x32])
MXE_RECORD_TYPE = 0x1009
MXE_MARKER = 0x584D
MXE_MAGIC = 0x3145584D
MXE_VERSION = 1

SFU_MARKER = 0x5346
SFU_MAGIC = 0x31554653

CAP_FLAGS = {
    1: "CoherentActive",
    2: "UniversalSlotSix",
    4: "SlotElevenParameter12",
    8: "Chain",
    16: "SceneSnapshot",
    32: "SceneRestore",
    64: "SceneBase",
    128: "NamNames",
    256: "PresetAdmission",
    512: "NamUpload",
    1024: "NamRecovery",
    2048: "CabMap",
}


def crc32_bytes(data: bytes) -> int:
    return zlib.crc32(data) & 0xFFFFFFFF


def _winmm_find_ports() -> tuple[int, int, str]:
    import ctypes
    from ctypes import wintypes

    winmm = ctypes.windll.winmm

    class MIDIINCAPSW(ctypes.Structure):
        _fields_ = [
            ("wMid", wintypes.WORD),
            ("wPid", wintypes.WORD),
            ("vDriverVersion", wintypes.UINT),
            ("szPname", wintypes.WCHAR * 32),
            ("dwSupport", wintypes.DWORD),
        ]

    class MIDIOUTCAPSW(ctypes.Structure):
        _fields_ = [
            ("wMid", wintypes.WORD),
            ("wPid", wintypes.WORD),
            ("vDriverVersion", wintypes.UINT),
            ("szPname", wintypes.WCHAR * 32),
            ("wTechnology", wintypes.WORD),
            ("wVoices", wintypes.WORD),
            ("wNotes", wintypes.WORD),
            ("wChannelMask", wintypes.WORD),
            ("dwSupport", wintypes.DWORD),
        ]

    def is_gp(name: str) -> bool:
        u = (name or "").upper()
        return "GP200" in u or "GP-200" in u or "VALETON" in u

    in_idx, out_idx, dev_name = -1, -1, ""
    for i in range(winmm.midiInGetNumDevs()):
        caps = MIDIINCAPSW()
        if winmm.midiInGetDevCapsW(i, ctypes.byref(caps), ctypes.sizeof(caps)) == 0:
            if is_gp(caps.szPname):
                in_idx = i
                dev_name = caps.szPname
                break
    for i in range(winmm.midiOutGetNumDevs()):
        caps = MIDIOUTCAPSW()
        if winmm.midiOutGetDevCapsW(i, ctypes.byref(caps), ctypes.sizeof(caps)) == 0:
            if is_gp(caps.szPname):
                out_idx = i
                if not dev_name:
                    dev_name = caps.szPname
                break
    if in_idx < 0 or out_idx < 0:
        raise FileNotFoundError("No se detectó la Valeton GP-200 por USB-MIDI en Windows (WinMM).")
    return in_idx, out_idx, f"WinMM:{dev_name}"


def find_gp200_midi() -> str:
    if IS_WINDOWS:
        _, _, label = _winmm_find_ports()
        return label
    for card_path in sorted(glob.glob("/sys/class/sound/card*")):
        id_file = os.path.join(card_path, "id")
        if os.path.exists(id_file):
            with open(id_file, "r", encoding="utf-8", errors="ignore") as f:
                cid = f.read().strip()
            if "GP200" in cid.upper() or "GP-200" in cid.upper():
                num = os.path.basename(card_path).replace("card", "")
                dev = f"/dev/snd/midiC{num}D0"
                if os.path.exists(dev):
                    return dev
    raise FileNotFoundError("No se detectó la Valeton GP-200 por USB-MIDI (/dev/snd/midiC*D0).")


def encode_frames(cmd: int, records: list[tuple[int, bytes]]) -> list[bytes]:
    payload = bytearray()
    for rtype, val in records:
        if len(val) > 0xFFFF:
            raise ValueError(f"Registro TLV 0x{rtype:04X} demasiado largo ({len(val)}B)")
        payload += struct.pack("<HH", rtype, len(val))
        payload += val
    total = len(payload)
    if total < 1 or total > 16383:
        raise ValueError(f"Longitud de payload SysEx inválida: {total}")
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


def build_read_request(kind: str, slot: int = 0) -> list[bytes]:
    if not (0 <= slot <= 255):
        raise ValueError("Slot fuera de rango (0..255)")
    if kind == "identity":
        payload = struct.pack("<HH", 0x2001, 0)
    elif kind == "state":
        payload = struct.pack("<HH", 0x1006, 0)
    elif kind == "active_preset":
        payload = struct.pack("<HHHHHHHH", 0, 4, 0, slot, 1, 4, 0xFFFF, slot)
    elif kind == "saved_preset":
        payload = struct.pack("<HHHHHHHH", 0, 4, 1, slot, 1, 4, slot, slot)
    else:
        raise ValueError(f"Tipo de consulta desconocido: {kind}")
    f = bytearray([0xF0]) + MAGIC + bytes([0x11, len(payload), 0, 0, 0])
    for b in payload:
        f.append(b >> 4)
        f.append(b & 0x0F)
    f.append(0xF7)
    return [bytes(f)]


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
    if offset + len(payload) > total:
        return None
    return cmd, total, offset, bytes(payload)


def parse_records(payload: bytes) -> list[tuple[int, bytes]]:
    recs = []
    at = 0
    while at < len(payload):
        if len(payload) - at < 4:
            raise ValueError("Cabecera TLV truncada")
        rtype, size = struct.unpack_from("<HH", payload, at)
        at += 4
        if at + size > len(payload):
            raise ValueError("Registro TLV truncado")
        recs.append((rtype, payload[at : at + size]))
        at += size
    return recs


def validate_write_record(rtype: int, val: bytes):
    """Safety guard matching Goaltoday's DeviceMidi.ValidateWrite: blocks dangerous/system writes."""
    allowed_lens = {
        0: (4,),
        1: (4,),
        2: (88,),
        5: (12,),
        6: (4,),
        7: (20,),
        8: (16,),
        9: (20,),
        10: (20,),
        11: (44,),
        12: (12,),
        13: (4,),
        14: (8,),
        15: (8,),
        16: (4,),
        19: (4,),
        20: (68,),
        21: (4,),
        22: (8,),
        0x1001: (4,),
        0x1005: (8,),
        0x1008: (4,),
        0x100A: (4120,),
        0x100C: (20,),
        0x100F: (4,),
        0x1011: (4,),
        0x1013: (0x2018,),
        0x1015: (20,),
        0x2003: (20,),
        0x2009: (4,),
    }
    if rtype not in allowed_lens or len(val) not in allowed_lens[rtype]:
        raise ValueError(f"Escritura TLV bloqueada por seguridad: 0x{rtype:04X} ({len(val)}B)")
    if rtype == 0x1008:
        sel = struct.unpack_from("<H", val, 0)[0]
        if sel in (37, 38):
            raise ValueError("Operación de sistema / factory reset bloqueada por seguridad.")


class _WinMmMidiBackend:
    """Zero-dependency Windows WinMM SysEx transport using ctypes."""

    def __init__(self):
        import ctypes
        from ctypes import wintypes

        self.ctypes = ctypes
        self.winmm = ctypes.windll.winmm
        self.h_in = ctypes.c_void_p()
        self.h_out = ctypes.c_void_p()
        self.rx_queue: queue.Queue[bytes] = queue.Queue()
        self._closed = False
        self._in_hdrs = []
        self._in_bufs = []

        class MIDIHDR(ctypes.Structure):
            pass

        MIDIHDR._fields_ = [
            ("lpData", ctypes.c_char_p),
            ("dwBufferLength", wintypes.DWORD),
            ("dwBytesRecorded", wintypes.DWORD),
            ("dwUser", ctypes.c_size_t),
            ("dwFlags", wintypes.DWORD),
            ("lpNext", ctypes.POINTER(MIDIHDR)),
            ("reserved", ctypes.c_size_t),
            ("dwOffset", wintypes.DWORD),
            ("dwReserved", ctypes.c_size_t * 8),
        ]
        self.MIDIHDR = MIDIHDR
        self.CALLBACK_TYPE = ctypes.WINFUNCTYPE(
            None, ctypes.c_void_p, wintypes.UINT, ctypes.c_size_t, ctypes.c_size_t, ctypes.c_size_t
        )
        self._cb_ref = self.CALLBACK_TYPE(self._on_midi_in)

    def _on_midi_in(self, hmidi, wmsg, dwinst, dwparam1, dwparam2):
        # MIM_LONGDATA = 0x3C4
        if self._closed or wmsg != 0x3C4 or not dwparam1:
            return
        try:
            hdr = self.ctypes.cast(dwparam1, self.ctypes.POINTER(self.MIDIHDR)).contents
            n = int(hdr.dwBytesRecorded)
            if n > 0 and hdr.lpData:
                raw = self.ctypes.string_at(hdr.lpData, n)
                self.rx_queue.put(raw)
            if not self._closed and self.h_in.value:
                hdr.dwBytesRecorded = 0
                self.winmm.midiInAddBuffer(self.h_in, dwparam1, self.ctypes.sizeof(self.MIDIHDR))
        except Exception:
            pass

    def open(self) -> str:
        in_idx, out_idx, label = _winmm_find_ports()
        self._closed = False
        CALLBACK_FUNCTION = 0x00030000
        rc_in = self.winmm.midiInOpen(
            self.ctypes.byref(self.h_in), in_idx, self._cb_ref, 0, CALLBACK_FUNCTION
        )
        if rc_in != 0:
            raise IOError(f"WinMM midiInOpen falló (código {rc_in})")
        rc_out = self.winmm.midiOutOpen(self.ctypes.byref(self.h_out), out_idx, 0, 0, 0)
        if rc_out != 0:
            self.winmm.midiInClose(self.h_in)
            self.h_in = self.ctypes.c_void_p()
            raise IOError(f"WinMM midiOutOpen falló (código {rc_out})")

        # Queue 8 x 4KB SysEx receive buffers
        for _ in range(8):
            buf = self.ctypes.create_string_buffer(4096)
            hdr = self.MIDIHDR()
            hdr.lpData = self.ctypes.cast(buf, self.ctypes.c_char_p)
            hdr.dwBufferLength = 4096
            self.winmm.midiInPrepareHeader(self.h_in, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
            self.winmm.midiInAddBuffer(self.h_in, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
            self._in_bufs.append(buf)
            self._in_hdrs.append(hdr)
        self.winmm.midiInStart(self.h_in)
        return label

    def drain(self):
        while True:
            try:
                self.rx_queue.get_nowait()
            except queue.Empty:
                break

    def write(self, data: bytes):
        if not self.h_out.value:
            raise IOError("Puerto MIDI Windows cerrado")
        buf = self.ctypes.create_string_buffer(data, len(data))
        hdr = self.MIDIHDR()
        hdr.lpData = self.ctypes.cast(buf, self.ctypes.c_char_p)
        hdr.dwBufferLength = len(data)
        self.winmm.midiOutPrepareHeader(self.h_out, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
        rc = self.winmm.midiOutLongMsg(self.h_out, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
        # Wait briefly for MHDR_DONE (0x01)
        t0 = time.monotonic()
        while (hdr.dwFlags & 0x01) == 0 and (time.monotonic() - t0) < 0.5:
            time.sleep(0.001)
        self.winmm.midiOutUnprepareHeader(self.h_out, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
        if rc != 0:
            raise IOError(f"WinMM midiOutLongMsg falló (código {rc})")

    def read(self, timeout: float = 0.1) -> bytes:
        try:
            return self.rx_queue.get(timeout=timeout)
        except queue.Empty:
            return b""

    def close(self):
        self._closed = True
        if self.h_in.value:
            try:
                self.winmm.midiInStop(self.h_in)
                self.winmm.midiInReset(self.h_in)
                for hdr in self._in_hdrs:
                    self.winmm.midiInUnprepareHeader(self.h_in, self.ctypes.byref(hdr), self.ctypes.sizeof(hdr))
                self.winmm.midiInClose(self.h_in)
            except Exception:
                pass
            self.h_in = self.ctypes.c_void_p()
        if self.h_out.value:
            try:
                self.winmm.midiOutReset(self.h_out)
                self.winmm.midiOutClose(self.h_out)
            except Exception:
                pass
            self.h_out = self.ctypes.c_void_p()
        self._in_hdrs.clear()
        self._in_bufs.clear()


class RawMidiTransport:
    def __init__(self):
        self.lock = threading.RLock()
        self.fd: int | None = None
        self.winmm: _WinMmMidiBackend | None = None
        self.dev_path: str | None = None

    def open(self, force: bool = False) -> str:
        with self.lock:
            if IS_WINDOWS:
                if not force and self.winmm is not None and self.dev_path:
                    return self.dev_path
                self.close()
                be = _WinMmMidiBackend()
                dev = be.open()
                self.winmm = be
                self.dev_path = dev
                be.drain()
                return dev
            dev = find_gp200_midi()
            if not force and self.fd is not None and self.dev_path == dev:
                return dev
            self.close()
            self.fd = os.open(dev, os.O_RDWR | os.O_NONBLOCK)
            self.dev_path = dev
            self._drain()
            return dev

    def close(self):
        with self.lock:
            if self.winmm is not None:
                try:
                    self.winmm.close()
                except Exception:
                    pass
                self.winmm = None
            if self.fd is not None:
                try:
                    os.close(self.fd)
                except OSError:
                    pass
            self.fd = None
            self.dev_path = None

    def _drain(self):
        if IS_WINDOWS:
            if self.winmm is not None:
                self.winmm.drain()
            return
        if self.fd is None:
            return
        while True:
            try:
                chunk = os.read(self.fd, 8192)
                if not chunk:
                    break
            except (BlockingIOError, OSError):
                break

    def _write_all(self, data: bytes):
        if IS_WINDOWS:
            if self.winmm is None:
                raise IOError("Puerto MIDI Windows cerrado")
            self.winmm.write(data)
            return
        if self.fd is None:
            raise IOError("Puerto MIDI cerrado")
        view = memoryview(data)
        sent = 0
        while sent < len(data):
            _, w, _ = select.select([], [self.fd], [], 1.0)
            if not w:
                self.close()
                raise TimeoutError("Timeout escribiendo en puerto MIDI")
            try:
                n = os.write(self.fd, view[sent:])
            except OSError as e:
                self.close()
                raise IOError(f"Se desconectó el puerto MIDI: {e}") from e
            sent += n

    def exchange_frames(
        self,
        frames: list[bytes],
        match_fn=None,
        timeout: float = 3.0,
        frame_delay: float = 0.004,
    ) -> list[tuple[int, bytes]]:
        with self.lock:
            if (IS_WINDOWS and self.winmm is None) or (not IS_WINDOWS and self.fd is None):
                self.open()
            self._drain()
            for idx, f in enumerate(frames):
                self._write_all(f)
                if frame_delay > 0 and (idx + 1 < len(frames) or match_fn is None):
                    time.sleep(frame_delay)
            if match_fn is None:
                return []

            in_sysex = False
            cur_frame = bytearray()
            asm_cmd = None
            asm_total = 0
            asm_buf = bytearray()
            deadline = time.monotonic() + timeout
            while time.monotonic() < deadline:
                rem = max(0.01, deadline - time.monotonic())
                if IS_WINDOWS:
                    data = self.winmm.read(min(rem, 0.1)) if self.winmm else b""
                    if not data:
                        continue
                else:
                    r, _, _ = select.select([self.fd], [], [], min(rem, 0.1))
                    if not r:
                        continue
                    try:
                        data = os.read(self.fd, 8192)
                    except BlockingIOError:
                        continue
                    except OSError as e:
                        self.close()
                        raise IOError(f"Se desconectó el puerto MIDI: {e}") from e

                for b in data:
                    if b >= 0xF8:
                        continue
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
                                else:
                                    asm_buf = bytearray()
                                    asm_total = 0
                                    continue
                                if len(asm_buf) == asm_total and asm_total > 0:
                                    try:
                                        recs = parse_records(bytes(asm_buf))
                                    except ValueError:
                                        asm_buf = bytearray()
                                        asm_total = 0
                                        continue
                                    asm_buf = bytearray()
                                    asm_total = 0
                                    if match_fn(recs):
                                        return recs
                        elif b >= 0x80:
                            in_sysex = False
            raise TimeoutError("Timeout esperando respuesta SysEx de la GP-200.")

    def write_records(self, records: list[tuple[int, bytes]], match_fn=None, timeout: float = 3.0):
        for rtype, val in records:
            validate_write_record(rtype, val)
        frames = encode_frames(0x12, records)
        delay = 0.004 if len(frames) > 1 else 0.001
        return self.exchange_frames(frames, match_fn=match_fn, timeout=timeout, frame_delay=delay)

    def mxe_request(
        self,
        service: int,
        op: int,
        revision: int = 0,
        arg0: int = 0,
        arg1: int = 0,
        payload: bytes = b"",
        timeout: float | None = None,
    ) -> tuple[int, int, int, int, bytes]:
        if timeout is None:
            timeout = 15.0 if (service == 5 and op == 3) else (0.8 if service == 0 else 3.0)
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
            revision & 0xFFFFFFFF,
            arg0 & 0xFFFFFFFF,
            arg1 & 0xFFFFFFFF,
            len(payload),
        )
        frames = encode_frames(0x11, [(MXE_RECORD_TYPE, hdr + payload)])

        def matches(recs):
            for rtype, rv in recs:
                if rtype == MXE_RECORD_TYPE and len(rv) >= 32:
                    mk, sv, op2, mg, nc = struct.unpack_from("<HBBII", rv, 0)
                    if mk == MXE_MARKER and sv == service and op2 == op and mg == MXE_MAGIC and nc == nonce:
                        return True
            return False

        recs = self.exchange_frames(frames, match_fn=matches, timeout=timeout, frame_delay=0.005)
        for rtype, rv in recs:
            if rtype == MXE_RECORD_TYPE and len(rv) >= 32:
                mk, sv, op2, mg, nc, ver, status, rev, a0, a1, plen = struct.unpack_from("<HBBIIHHIIII", rv, 0)
                if mk == MXE_MARKER and sv == service and op2 == op and mg == MXE_MAGIC and nc == nonce:
                    if ver != MXE_VERSION or len(rv) != 32 + plen:
                        raise ValueError("Respuesta MXE1 con versión o longitud inválida.")
                    return status, rev, a0, a1, rv[32 : 32 + plen]
        raise IOError("Respuesta MXE1 no encontrada.")

    def sfu_exchange(self, op: int = 0, slot: int = 0, action: int = 0, revision: int = 0) -> dict:
        nonce = secrets.randbelow(0x7FFFFFFE) + 1
        req = bytearray(32)
        struct.pack_into("<HHII", req, 0, SFU_MARKER, op, SFU_MAGIC, nonce)
        req[12] = 1
        req[13] = slot
        req[14] = action
        struct.pack_into("<I", req, 16, revision & 0xFFFFFFFF)
        frames = encode_frames(0x11, [(MXE_RECORD_TYPE, bytes(req))])

        def decode_sfu(rtype, b):
            if rtype != MXE_RECORD_TYPE or len(b) != 40:
                return None
            mk, rop, mg, rnc = struct.unpack_from("<HHII", b, 0)
            if mk != SFU_MARKER or mg != SFU_MAGIC or rnc != nonce or rop != op:
                return None
            if b[12] != 1 or b[13] > 3 or b[14] != 16 or b[15] != 31:
                raise ValueError("Cabecera SFU1 inválida.")
            if any(b[36:39]):
                raise ValueError("Bytes reservados SFU1 distintos de cero.")
            if ((0x09 + 0x10 + 40 + sum(b)) & 0xFF) != 0:
                raise ValueError("Checksum SFU1 inválido.")
            actions = list(b[20:36])
            rev = struct.unpack_from("<I", b, 16)[0]
            if b[13] != 1 and crc32_bytes(bytes(actions)) != rev:
                raise ValueError("CRC de tabla SFU1 no coincide.")
            return {"actions": actions, "revision": rev, "status": b[13]}

        def matches(recs):
            return any(decode_sfu(t, v) is not None for t, v in recs)

        recs = self.exchange_frames(frames, match_fn=matches, timeout=2.0)
        for t, v in recs:
            res = decode_sfu(t, v)
            if res is not None:
                return res
        raise IOError("No se recibió respuesta SFU1.")
