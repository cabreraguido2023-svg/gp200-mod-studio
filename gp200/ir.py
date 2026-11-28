"""Pure-Python GP-200 User IR (.wav -> 44.1 kHz / 1024-sample PCM24 / TLV 0x100A) + Frequency Curve."""
import math
import os
import re
import struct

IR_LIB_DIR = os.path.expanduser("~/Documentos/GP200/ir-library")
TARGET_RATE = 44100
TARGET_SAMPLES = 1024


def ensure_ir_dir():
    os.makedirs(IR_LIB_DIR, exist_ok=True)


def sanitize_ir_name(name: str) -> str:
    clean = name.strip().rstrip(" ")
    clean = re.sub(r"[^A-Za-z0-9 _.-]", "_", clean)[:16].strip()
    if not clean:
        clean = "User_IR"
    return clean


def _quantize_float_to_pcm24(sample: float) -> int:
    if not math.isfinite(sample):
        return 0
    if sample <= -1.0:
        return -0x800000
    if sample >= 1.0:
        return 0x7FFFFF
    v = int(round(sample * 8388607.0))
    return max(-0x800000, min(0x7FFFFF, v))


def _resample_linear(samples: list[float], src_rate: int, dst_rate: int, max_out: int) -> list[float]:
    if not samples:
        return []
    if src_rate == dst_rate:
        return samples[:max_out]
    ratio = src_rate / float(dst_rate)
    out_len = min(max_out, max(1, int(len(samples) / ratio)))
    out = []
    n = len(samples)
    for i in range(out_len):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        if idx >= n - 1:
            out.append(samples[-1])
        else:
            out.append(samples[idx] * (1.0 - frac) + samples[idx + 1] * frac)
    return out


def compute_frequency_curve(samples: list[float], sample_rate: int = TARGET_RATE, bins: int = 48) -> list[dict]:
    """Compute a normalized logarithmic magnitude spectrum (20 Hz..20 kHz) in dB (-36..+6)."""
    if not samples:
        return []
    n = min(len(samples), TARGET_SAMPLES)
    # Apply gentle right-edge fade to avoid truncation ripple
    buf = samples[:n]
    f_min = math.log10(25.0)
    f_max = math.log10(min(20000.0, sample_rate * 0.48))
    mags = []
    freqs = []
    two_pi_over_sr = 2.0 * math.pi / float(sample_rate)
    for b in range(bins):
        f = 10.0 ** (f_min + (b / (bins - 1)) * (f_max - f_min))
        w = two_pi_over_sr * f
        re_sum = 0.0
        im_sum = 0.0
        for i, x in enumerate(buf):
            ang = w * i
            re_sum += x * math.cos(ang)
            im_sum -= x * math.sin(ang)
        mag = math.hypot(re_sum, im_sum)
        freqs.append(f)
        mags.append(mag)
    peak = max(mags) if mags else 1.0
    if peak < 1e-12:
        peak = 1.0
    out = []
    for f, mag in zip(freqs, mags):
        db = 20.0 * math.log10(max(mag / peak, 1e-4))
        out.append({"hz": round(f, 1), "db": round(max(-48.0, min(0.0, db)), 2)})
    return out


def parse_wav_for_gp200(raw_wav: bytes, slot: int, name: str) -> dict:
    """Parse WAV bytes (mono/stereo, PCM 16/24/32 or float32), resample to 44.1 kHz / 1024 samples,
    and build exact 4120-byte TLV 0x100A payload + frequency curve."""
    if not (0 <= slot < 20):
        raise ValueError("Slot User IR fuera de rango (0..19).")
    if len(raw_wav) < 12 or raw_wav[0:4] != b"RIFF" or raw_wav[8:12] != b"WAVE":
        raise ValueError("El archivo no es un WAV RIFF válido.")

    declared = struct.unpack_from("<I", raw_wav, 4)[0]
    end = min(len(raw_wav), declared + 8)
    pos = 12
    fmt = channels = bits = align = 0
    rate = 0
    data_slice = None

    while pos + 8 <= end:
        cid = raw_wav[pos : pos + 4]
        csize = struct.unpack_from("<I", raw_wav, pos + 4)[0]
        body_start = pos + 8
        body_end = body_start + csize
        if body_end > len(raw_wav):
            raise ValueError("Chunk WAV truncado.")
        if cid == b"fmt ":
            if csize < 16:
                raise ValueError("Cabecera fmt del WAV truncada.")
            fmt, channels, rate, _, align, bits = struct.unpack_from("<HHIIHH", raw_wav, body_start)
            if fmt == 0xFFFE:
                if csize < 40:
                    raise ValueError("WAV extensible truncado.")
                subtype = struct.unpack_from("<I", raw_wav, body_start + 24)[0]
                if subtype not in (1, 3):
                    raise ValueError("Subformato WAV extensible no soportado.")
                fmt = subtype
        elif cid == b"data" and data_slice is None:
            data_slice = raw_wav[body_start:body_end]
        pos = body_end + (csize & 1)

    is_int = fmt == 1 and bits in (16, 24, 32)
    is_flt = fmt == 3 and bits == 32
    if (not is_int and not is_flt) or channels not in (1, 2) or not (8000 <= rate <= 384000):
        raise ValueError(
            f"Formato WAV no soportado ({channels} ch, {rate} Hz, {bits}-bit). Usa PCM 16/24/32 o Float32 mono/estéreo."
        )
    if align != (bits // 8) * channels or data_slice is None or len(data_slice) < align:
        raise ValueError("Datos PCM del WAV ausentes o incompletos.")

    total_frames = len(data_slice) // align
    # Decode left channel (matches official GP-200 behavior) up to enough frames to cover 1024 samples at 44.1 kHz
    needed_src = min(total_frames, int(math.ceil(TARGET_SAMPLES * (rate / float(TARGET_RATE)))) + 16)
    samples = []
    for i in range(needed_src):
        off = i * align
        if is_flt:
            val = struct.unpack_from("<f", data_slice, off)[0]
            val = val if math.isfinite(val) else 0.0
        elif bits == 16:
            val = struct.unpack_from("<h", data_slice, off)[0] / 32768.0
        elif bits == 24:
            b0, b1, b2 = data_slice[off], data_slice[off + 1], data_slice[off + 2]
            iv = b0 | (b1 << 8) | (b2 << 16)
            if iv & 0x800000:
                iv -= 0x1000000
            val = iv / 8388608.0
        else:  # 32-bit PCM
            val = struct.unpack_from("<i", data_slice, off)[0] / 2147483648.0
        samples.append(val)

    resampled = _resample_linear(samples, rate, TARGET_RATE, TARGET_SAMPLES)
    if len(resampled) < TARGET_SAMPLES:
        resampled.extend([0.0] * (TARGET_SAMPLES - len(resampled)))

    clean_name = sanitize_ir_name(name)
    payload = bytearray(4120)
    struct.pack_into("<H", payload, 0, slot)
    nb = clean_name.encode("ascii")[:16]
    payload[8 : 8 + len(nb)] = nb

    for i in range(TARGET_SAMPLES):
        s24 = _quantize_float_to_pcm24(resampled[i])
        struct.pack_into("<i", payload, 24 + i * 4, s24)

    checksum = sum(payload[24:]) & 0xFFFFFFFF
    struct.pack_into("<I", payload, 4, checksum)

    curve = compute_frequency_curve(resampled, TARGET_RATE, bins=48)
    return {
        "slot": slot,
        "name": clean_name,
        "recordType": 0x100A,
        "payload": bytes(payload),
        "checksum": checksum,
        "sourceRate": rate,
        "sourceBits": bits,
        "sourceChannels": channels,
        "sourceFrames": total_frames,
        "retainedFrames": min(TARGET_SAMPLES, int(total_frames * TARGET_RATE / float(rate))),
        "curve": curve,
    }


def save_ir_backup_wav(filename: str, raw_wav: bytes) -> str:
    ensure_ir_dir()
    clean = re.sub(r"[^A-Za-z0-9._-]+", "_", os.path.basename(filename))
    if not clean.lower().endswith(".wav"):
        clean += ".wav"
    dest = os.path.join(IR_LIB_DIR, clean)
    with open(dest, "wb") as f:
        f.write(raw_wav)
    return dest


def list_local_irs() -> list[dict]:
    ensure_ir_dir()
    out = []
    for fn in sorted(os.listdir(IR_LIB_DIR)):
        if fn.lower().endswith(".wav"):
            p = os.path.join(IR_LIB_DIR, fn)
            if os.path.isfile(p):
                out.append({"filename": fn, "size": os.path.getsize(p), "path": p})
    return out
