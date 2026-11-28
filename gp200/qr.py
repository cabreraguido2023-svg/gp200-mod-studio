"""Minimal pure-Python QR Code generator (Byte mode, Versions 1–6, ECC Level L) -> crisp inline SVG."""
# GF(256) with primitive polynomial 0x11D
_EXP = [0] * 512
_LOG = [0] * 256
_x = 1
for _i in range(255):
    _EXP[_i] = _x
    _LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _EXP[_i] = _EXP[_i - 255]


def _gf_mul(a: int, b: int) -> int:
    if a == 0 or b == 0:
        return 0
    return _EXP[_LOG[a] + _LOG[b]]


def _rs_gen_poly(degree: int) -> list[int]:
    poly = [1]
    for i in range(degree):
        nxt = [0] * (len(poly) + 1)
        g = _EXP[i]
        for j, c in enumerate(poly):
            nxt[j] ^= c
            nxt[j + 1] ^= _gf_mul(c, g)
        poly = nxt
    return poly


def _rs_encode(data: list[int], ec_len: int) -> list[int]:
    gen = _rs_gen_poly(ec_len)
    rem = list(data) + [0] * ec_len
    for i in range(len(data)):
        coef = rem[i]
        if coef != 0:
            for j in range(1, len(gen)):
                rem[i + j] ^= _gf_mul(gen[j], coef)
    return rem[len(data):]


# Version specs for Level L (1 block for V1-V5, 2 blocks for V6)
# (version, size, data_codewords, ec_per_block, blocks, align_centers)
_VERSIONS_L = [
    (1, 21, 19, 7, 1, []),
    (2, 25, 34, 10, 1, [6, 18]),
    (3, 29, 55, 15, 1, [6, 22]),
    (4, 33, 80, 20, 1, [6, 26]),
    (5, 37, 108, 26, 1, [6, 30]),
    (6, 41, 136, 18, 2, [6, 34]),
]


def _format_bits(ec_bits: int, mask: int) -> int:
    data = (ec_bits << 3) | mask
    rem = data << 10
    for i in range(4, -1, -1):
        if rem & (1 << (i + 10)):
            rem ^= 0x537 << i
    return ((data << 10) | rem) ^ 0x5412


def make_qr_matrix(text: str) -> list[list[int]]:
    raw = text.encode("utf-8")
    chosen = None
    for spec in _VERSIONS_L:
        # 4-bit mode + 8-bit length + payload + 4-bit terminator
        if len(raw) + 2 <= spec[2]:
            chosen = spec
            break
    if chosen is None:
        raise ValueError("Texto demasiado largo para QR v1–v6.")

    ver, size, data_cw, ec_len, blocks, aligns = chosen

    # Build bit stream (Mode 0100 = Byte)
    bits: list[int] = [0, 1, 0, 0]
    for b in range(7, -1, -1):
        bits.append((len(raw) >> b) & 1)
    for byte in raw:
        for b in range(7, -1, -1):
            bits.append((byte >> b) & 1)
    # Terminator & byte alignment
    for _ in range(min(4, data_cw * 8 - len(bits))):
        bits.append(0)
    while len(bits) % 8 != 0:
        bits.append(0)

    cw = []
    for i in range(0, len(bits), 8):
        v = 0
        for b in bits[i : i + 8]:
            v = (v << 1) | b
        cw.append(v)
    pad = [0xEC, 0x11]
    pi = 0
    while len(cw) < data_cw:
        cw.append(pad[pi & 1])
        pi += 1

    # Split into blocks and interleave
    blk_sz = data_cw // blocks
    d_blocks = [cw[i * blk_sz : (i + 1) * blk_sz] for i in range(blocks)]
    e_blocks = [_rs_encode(db, ec_len) for db in d_blocks]
    final_bytes = []
    for i in range(blk_sz):
        for db in d_blocks:
            final_bytes.append(db[i])
    for i in range(ec_len):
        for eb in e_blocks:
            final_bytes.append(eb[i])

    # Create matrix (-1 = empty, 0 = white, 1 = black) and function mask
    mat = [[-1] * size for _ in range(size)]
    func = [[False] * size for _ in range(size)]

    def set_fn(r: int, c: int, val: int):
        if 0 <= r < size and 0 <= c < size:
            mat[r][c] = val
            func[r][c] = True

    def place_finder(r0: int, c0: int):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                r, c = r0 + dr, c0 + dc
                if 0 <= r < size and 0 <= c < size:
                    in_outer = 0 <= dr <= 6 and 0 <= dc <= 6
                    on_border = dr in (0, 6) or dc in (0, 6)
                    in_center = 2 <= dr <= 4 and 2 <= dc <= 4
                    set_fn(r, c, 1 if (in_outer and (on_border or in_center)) else 0)

    place_finder(0, 0)
    place_finder(0, size - 7)
    place_finder(size - 7, 0)

    # Timing patterns
    for i in range(8, size - 8):
        set_fn(6, i, 1 - (i % 2))
        set_fn(i, 6, 1 - (i % 2))

    # Alignment patterns
    for ar in aligns:
        for ac in aligns:
            if (ar < 9 and ac < 9) or (ar < 9 and ac > size - 9) or (ar > size - 9 and ac < 9):
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    val = 1 if (max(abs(dr), abs(dc)) in (0, 2)) else 0
                    set_fn(ar + dr, ac + dc, val)

    # Dark module & reserve format info areas
    set_fn(size - 8, 8, 1)
    for i in range(9):
        if i != 6:
            func[8][i] = True
            func[i][8] = True
    for i in range(8):
        func[8][size - 1 - i] = True
        func[size - 1 - i][8] = True

    # Place data bits
    data_bits = []
    for byte in final_bytes:
        for b in range(7, -1, -1):
            data_bits.append((byte >> b) & 1)

    bi = 0
    col = size - 1
    up = True
    while col > 0:
        if col == 6:
            col -= 1
        rows = range(size - 1, -1, -1) if up else range(size)
        for r in rows:
            for c in (col, col - 1):
                if not func[r][c]:
                    bit = data_bits[bi] if bi < len(data_bits) else 0
                    bi += 1
                    # Mask 0: (r + c) % 2 == 0
                    mat[r][c] = bit ^ (1 if ((r + c) % 2 == 0) else 0)
        up = not up
        col -= 2

    # Write format info (ECC L = 01, Mask 0 = 000)
    fmt = _format_bits(0b01, 0)
    for i in range(6):
        mat[8][i] = (fmt >> (14 - i)) & 1
    mat[8][7] = (fmt >> 8) & 1
    mat[8][8] = (fmt >> 7) & 1
    mat[7][8] = (fmt >> 6) & 1
    for i in range(6):
        mat[5 - i][8] = (fmt >> (5 - i)) & 1

    for i in range(8):
        mat[8][size - 1 - i] = (fmt >> i) & 1
    for i in range(7):
        mat[size - 1 - i][8] = (fmt >> (14 - i)) & 1

    return mat


def make_qr_svg(text: str, size_px: int = 210) -> str:
    mat = make_qr_matrix(text)
    n = len(mat)
    quiet = 4
    dim = n + 2 * quiet
    rects = []
    for r in range(n):
        for c in range(n):
            if mat[r][c] == 1:
                rects.append(f'<rect x="{c + quiet}" y="{r + quiet}" width="1" height="1"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {dim} {dim}" '
        f'width="{size_px}" height="{size_px}" shape-rendering="crispEdges">'
        f'<rect width="{dim}" height="{dim}" fill="#ffffff" rx="2"/>'
        f'<g fill="#0b0b0b">{"".join(rects)}</g></svg>'
    )
