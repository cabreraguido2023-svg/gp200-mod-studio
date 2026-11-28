"""GP-200 Global Settings, Global EQ, Footswitch Templates, SFU1 Scenes & Drum definitions."""
import struct

STANDARD_ACTIONS = [
    "None", "CTRL 1", "CTRL 2", "CTRL 3", "CTRL 4",
    "Looper", "Drum", "Tuner", "TAP",
    "Bank +", "Bank −", "Patch +", "Patch −",
    "Patch A", "Patch B", "Patch C", "Patch D", "Bank",
    "Drum Patch +", "Drum Patch −", "EXP1 A/B", "MIDI", "Bypass",
    "CTRL 5", "CTRL 6", "CTRL 7", "CTRL 8",
]

SCENE_ACTIONS = STANDARD_ACTIONS + [
    "Scene A", "Scene B", "Scene C", "Scene D", "Capture",
]

FOOTSWITCH_COMBOS = ["FS1 + FS5", "FS5 + FS6", "FS6 + FS7", "FS7 + FS8"]

MIDI_IN_CHANNELS = ["Omni"] + [str(i) for i in range(1, 17)]
MIDI_OUT_CHANNELS = ["OFF", "Omni"] + [str(i) for i in range(1, 17)]

# (selector, offset_in_0x1007, name, group, min, max, choices_or_none)
GLOBAL_DEFS = [
    (2, 8, "Modo de Entrada", "io", 0, 2, ["A.GT", "E.GT", "Line"]),
    (1, 6, "Nivel de Entrada (dB)", "io", -20, 20, None),
    (3, 10, "No CAB L", "io", 0, 1, ["OFF", "ON"]),
    (4, 12, "No CAB R", "io", 0, 1, ["OFF", "ON"]),
    (36, 70, "Auto CAB Match", "io", 0, 1, ["OFF", "ON"]),
    (40, 57, "Pantalla Principal", "io", 0, 2, ["Footswitch", "Patch", "Signal Chain"]),
    (5, 14, "USB Rec Level (dB)", "usb", -20, 20, None),
    (6, 16, "USB Rec Mode L", "usb", 0, 1, ["Dry", "Wet"]),
    (7, 18, "USB Rec Mode R", "usb", 0, 1, ["Dry", "Wet"]),
    (8, 20, "AUX to USB", "usb", 0, 1, ["OFF", "ON"]),
    (9, 22, "USB Monitor (dB)", "usb", -20, 20, None),
    (12, 45, "Puerto EXP2 / FS Externo", "ext", 0, 2, ["Pedal EXP2", "Footswitch Simple", "Footswitch Doble"]),
    (31, 60, "EXT FS1 (Tap)", "ext", 0, 26, STANDARD_ACTIONS),
    (33, 64, "EXT FS2 (Tap)", "ext", 0, 26, STANDARD_ACTIONS),
    (24, 48, "Plantilla Footswitch", "fs", 0, 2, ["Patch Mode", "Stomp Mode", "User Mode"]),
    (35, 68, "Modo Footswitch", "fs", 0, 1, ["Wait", "Initial"]),
    (30, 58, "Global EQ", "eq", 0, 1, ["OFF", "ON"]),
    (14, 28, "MIDI In Source", "midi", 0, 2, ["DIN Only", "USB Only", "Mixed"]),
    (15, 30, "Canal Entrada DIN", "midi", 0, 16, MIDI_IN_CHANNELS),
    (16, 32, "Canal Entrada USB", "midi", 0, 16, MIDI_IN_CHANNELS),
    (17, 34, "Canal Salida DIN", "midi", -1, 16, MIDI_OUT_CHANNELS),
    (18, 36, "Canal Salida USB", "midi", -1, 16, MIDI_OUT_CHANNELS),
    (19, 38, "Fuente de Clock MIDI", "midi", 0, 4, ["Internal", "DIN Only", "USB Only", "External", "Mixed"]),
    (20, 40, "Clock Out DIN", "midi", 0, 1, ["OFF", "ON"]),
    (21, 42, "Clock Out USB", "midi", 0, 1, ["OFF", "ON"]),
]

GLOBAL_BY_SELECTOR = {d[0]: d for d in GLOBAL_DEFS}

# (selector, name, min, max, default, unit)
EQ_DEFS = [
    (1, "Low Cut", 19.0, 20000.0, 19.0, "Hz"),
    (8, "Banda 1 · Freq", 20.0, 20000.0, 100.0, "Hz"),
    (10, "Banda 1 · Gain", -20.0, 20.0, 0.0, "dB"),
    (9, "Banda 1 · Q", 0.1, 10.0, 0.7, "Q"),
    (12, "Banda 2 · Freq", 20.0, 20000.0, 500.0, "Hz"),
    (14, "Banda 2 · Gain", -20.0, 20.0, 0.0, "dB"),
    (13, "Banda 2 · Q", 0.1, 10.0, 0.7, "Q"),
    (16, "Banda 3 · Freq", 20.0, 20000.0, 1000.0, "Hz"),
    (18, "Banda 3 · Gain", -20.0, 20.0, 0.0, "dB"),
    (17, "Banda 3 · Q", 0.1, 10.0, 0.7, "Q"),
    (20, "Banda 4 · Freq", 20.0, 20000.0, 5000.0, "Hz"),
    (22, "Banda 4 · Gain", -20.0, 20.0, 0.0, "dB"),
    (21, "Banda 4 · Q", 0.1, 10.0, 0.7, "Q"),
    (28, "High Cut", 20.0, 20001.0, 20001.0, "Hz"),
    (30, "Master Volume", 0.0, 100.0, 100.0, "%"),
]

EQ_BY_SELECTOR = {d[0]: d for d in EQ_DEFS}

DRUM_PATTERNS = [
    "Classic Rock 1","Classic Rock 2","Classic Rock 3","Classic Rock 4","Classic Rock 5","Classic Rock 6",
    "Hard Rock 1","Hard Rock 2","Hard Rock 3","Post Rock 1","Post Rock 2","Post Rock 3",
    "Garage Rock","Prog Rock","Surf Rock","Punk 1","Punk 2","Punk 3","Punk 4","Post Punk 1","Post Punk 2",
    "Heavy Metal 1","Heavy Metal 2","Nu-Metal 1","Nu-Metal 2","Hardcore","EMO","Grunge","New Wave","Rock 5/4",
    "Funk 1","Funk 2","Funk 3","Funk 4","Jazz Funk 1","Jazz Funk 2","Jazz Funk 3",
    "Blues 1","Blues 2","Blues 3","Blues 4","Swing","Shuffle","Shuffle 3/4","Bluegrass","Country","Country Folk",
    "Pop 1","Pop 2","Pop 3","Hip Hop 1","Hip Hop 2","Hip Hop 3","Hip Hop Rock","Pub",
    "Jazz 1","Jazz 2","Jazz 3","Jazz 4","Bossanova 1","Bossanova 2","Fusion",
    "Electro 1","Electro 2","Techno","TripHop","Electronic Pop","Break Beat","Drum&Bass",
    "Latin 1","Latin 2","Latin 3","Latin Pop 1","Latin Pop 2","Samba","Tango","Beguine",
    "Ska","Polka","Waltz","Reggae 1","Reggae 2","Mazuke","Musette","March 1","March 2","March 3",
    "New Age 1","New Age 2","World","1/4","2/4","3/4","4/4","5/4","6/4","7/4","6/8","7/8","9/8",
]


def parse_state_records(records: list[tuple[int, bytes]]) -> dict:
    g72 = next((v for t, v in records if t == 0x1007 and len(v) == 72), None)
    eq124 = next((v for t, v in records if t == 0x1004 and len(v) == 124), None)
    if g72 is None or eq124 is None:
        raise ValueError("Snapshot global/EQ incompleto.")

    globals_out = []
    globals_map = {}
    for sel, off, name, grp, mn, mx, choices in GLOBAL_DEFS:
        val = g72[off] if sel in (12, 40) else struct.unpack_from("<h", g72, off)[0]
        globals_map[sel] = val
        globals_out.append({
            "selector": sel,
            "name": name,
            "group": grp,
            "min": mn,
            "max": mx,
            "choices": choices,
            "value": val,
        })

    eq_out = []
    eq_map = {}
    for sel, name, mn, mx, default, unit in EQ_DEFS:
        val = round(float(struct.unpack_from("<f", eq124, sel * 4)[0]), 3)
        eq_map[sel] = val
        eq_out.append({
            "selector": sel,
            "name": name,
            "min": mn,
            "max": mx,
            "default": default,
            "unit": unit,
            "value": val,
        })

    # 3 footswitch templates (0x100E, 40 bytes each; actions at bytes 20..39)
    fs_recs = [v for t, v in records if t == 0x100E and len(v) >= 40]
    templates = []
    for idx in range(min(3, len(fs_recs))):
        templates.append(list(fs_recs[idx][20:40]))

    # Drum state (0x1002: 8B -> pattern@0, tempo@2, volume@4; 0x1000: playing@0)
    drum_rec = next((v for t, v in records if t == 0x1002 and len(v) >= 6), None)
    play_rec = next((v for t, v in records if t == 0x1000 and len(v) >= 2), None)
    drum = {
        "pattern": struct.unpack_from("<H", drum_rec, 0)[0] if drum_rec else 0,
        "tempo": struct.unpack_from("<H", drum_rec, 2)[0] if drum_rec else 120,
        "volume": struct.unpack_from("<H", drum_rec, 4)[0] if drum_rec else 50,
        "playing": (struct.unpack_from("<H", play_rec, 0)[0] != 0) if play_rec else False,
    }

    return {
        "globals": globals_out,
        "globalsMap": globals_map,
        "eq": eq_out,
        "eqMap": eq_map,
        "footswitchTemplates": templates,
        "drum": drum,
        "standardActions": STANDARD_ACTIONS,
        "sceneActions": SCENE_ACTIONS,
        "comboNames": FOOTSWITCH_COMBOS,
        "drumPatterns": DRUM_PATTERNS,
    }
