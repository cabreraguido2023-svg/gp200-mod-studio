/* Multi-Theme Minimalist Geometric Pedal / Amp / Cab / NAM SVG Engine
 * Modes:
 *   - "mono-dark"  : Glyph Dark (pure black/white + Nothing Red #D71921)
 *   - "mono-light" : Glyph Light (Theme.qml glyphLight: #FFF/#F1F1F1/#0B0B0B + #D71921)
 *   - "color-dark" : Glyph Color & GP-200 Hardware (distinct iconic pedal colors)
 */

window.PedalArt = (() => {
  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  function normParam(ef, idx, fallback = 0.5) {
    const pd = ef.paramDefs?.[idx];
    const v = ef.parameters?.[pd ? pd.slot : idx];
    if (pd && typeof v === "number" && pd.max > pd.min) {
      return Math.max(0, Math.min(1, (v - pd.min) / (pd.max - pd.min)));
    }
    return fallback;
  }

  function themePalette(mode) {
    if (mode === "mono-light") {
      return {
        bg: "#E9E9E9", s1: "#FFFFFF", s2: "#F1F1F1", s3: "#D9D9D9",
        mute: "#B8B8B8", grey: "#6E6E6E", fg: "#0B0B0B", inv: "#FFFFFF",
        red: "#D71921", colored: false, light: true,
      };
    }
    return {
      bg: "#000000", s1: "#0E0E0E", s2: "#1A1A1A", s3: "#2A2A2A",
      mute: "#4A4A4A", grey: "#8C8C8C", fg: "#F2F2F2", inv: "#000000",
      red: "#D71921", colored: mode === "color-dark", light: false,
    };
  }

  function miniKnob(cx, cy, r, norm, P, accent = null, darkBody = true) {
    const deg = -135 + norm * 270;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x2 = cx + (r - 2.1) * Math.cos(rad);
    const y2 = cy + (r - 2.1) * Math.sin(rad);
    const body = P.light ? (darkBody ? "#0B0B0B" : "#F1F1F1") : (darkBody ? "#0E0E0E" : "#1A1A1A");
    const ring = P.light ? (darkBody ? "#0B0B0B" : "#B8B8B8") : "rgba(255,255,255,0.24)";
    const ptr = accent || (P.light ? (darkBody ? "#FFFFFF" : "#0B0B0B") : "#F2F2F2");
    return `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${body}" stroke="${ring}" stroke-width="1.3"/>
      <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ptr}" stroke-width="1.75" stroke-linecap="round"/>
    `;
  }

  function led(cx, cy, enabled, P, color = null) {
    const c = color || P.red;
    if (!enabled) {
      return `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${P.s2}" stroke="${P.s3}" stroke-width="1"/>`;
    }
    return `
      <circle cx="${cx}" cy="${cy}" r="6.8" fill="${c}" opacity="0.28"/>
      <circle cx="${cx}" cy="${cy}" r="3.2" fill="${c}"/>
    `;
  }

  function stompButton(cx, cy, P, r = 9) {
    return `
      <circle cx="${cx}" cy="${cy}" r="${r + 2.5}" fill="${P.light ? "#E9E9E9" : "#000000"}" stroke="${P.s3}" stroke-width="1.2"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${P.s2}" stroke="${P.grey}" stroke-width="1.2"/>
      <circle cx="${cx}" cy="${cy}" r="3.2" fill="${P.fg}"/>
    `;
  }

  /* ==================== IDENTITIES ==================== */
  function resolveDst(name, P) {
    const n = name.toLowerCase();
    let base = { layout: "tri", badge: "DRV", inv: false, bg: "#7c2d12", face: "#9a3412", accent: "#fb923c", text: "#ffedd5" };
    if (/scream|green|ts|808|9\b|tube/.test(n))
      base = { layout: "tri", badge: "TS", inv: false, bg: "#14532d", face: "#166534", accent: "#4ade80", text: "#dcfce7" };
    else if (/klon|cent|gold|horse|myth|taur/.test(n))
      base = { layout: "tri", badge: "KLN", inv: true, bg: "#5c4418", face: "#856220", accent: "#fde047", text: "#fef9c3" };
    else if (/blue|bd|blues/.test(n))
      base = { layout: "boss", badge: "BD", inv: false, bg: "#1e3a8a", face: "#1d4ed8", accent: "#93c5fd", text: "#dbeafe" };
    else if (/rat|mouse|rodent|darktale/.test(n))
      base = { layout: "row3", badge: "RAT", inv: false, bg: "#18181b", face: "#27272a", accent: "#f4f4f5", text: "#fafafa" };
    else if (/muff|fuzz|pi\b|face|bender|velvet/.test(n))
      base = { layout: "muff", badge: "FUZ", inv: false, bg: "#27272a", face: "#3f3f46", accent: "#f87171", text: "#ffffff" };
    else if (/ocd|obsess|force|white|clean|tim|bb/.test(n))
      base = { layout: "tri", badge: "OCD", inv: true, bg: "#475569", face: "#e2e8f0", accent: "#0f172a", text: "#0f172a", lightFace: true };
    else if (/ds|dist|orange|crunch|satch|shred/.test(n))
      base = { layout: "boss", badge: "DST", inv: false, bg: "#9a3412", face: "#c2410c", accent: "#fdba74", text: "#ffedd5" };
    else if (/metal|chug|zone|hell|core|modern|evil|revv|diezel/.test(n))
      base = { layout: "quad", badge: "MTL", inv: false, bg: "#11131a", face: "#1e1b29", accent: "#ef4444", text: "#fecaca" };
    else if (/yellow|sd|super|od/.test(n))
      base = { layout: "boss", badge: "OD", inv: false, bg: "#854d0e", face: "#ca8a04", accent: "#fef08a", text: "#fefce8" };

    if (!P.colored) {
      base.face = base.inv ? P.fg : P.s1;
      base.bg = P.s1;
      base.accent = base.inv ? P.inv : P.fg;
      base.text = base.inv ? P.inv : P.fg;
    }
    return base;
  }

  function resolveAmp(name, P) {
    const n = name.toLowerCase();
    let id = { style: "dots", tag: "AMP", whitePanel: false, cab: "#181c26", grill: "#11141c", panel: "#334155", accent: "#f87171" };
    if (/match|dc30|ch30|club/.test(n))
      id = { style: "diamond", tag: "CLASS A", whitePanel: true, cab: "#1f1d24", grill: "#2a2326", panel: "#d6c7a9", accent: "#f59e0b" };
    else if (/vox|ac\s?15|ac\s?30|ac pre|top boost|class/.test(n))
      id = { style: "diamond", tag: "AC", whitePanel: false, cab: "#24171a", grill: "#3a2228", panel: "#7f1d1d", accent: "#fca5a5" };
    else if (/tweed|bellman|bassman|59|champ|deluxe/.test(n))
      id = { style: "tweed", tag: "TWEED", whitePanel: true, cab: "#785a2b", grill: "#9e7738", panel: "#d4d4d8", accent: "#fde047" };
    else if (/twin|black|super|princ|vibr|us |fend|clean/.test(n))
      id = { style: "dots", tag: "CLEAN", whitePanel: false, cab: "#161a24", grill: "#202738", panel: "#cbd5e1", accent: "#38bdf8" };
    else if (/uk|jcm|plexi|800|900|brit|lead|mar|jtm|jubilee|dsl/.test(n))
      id = { style: "dots", tag: "BRIT", whitePanel: true, cab: "#14161c", grill: "#1d2029", panel: "#d4a744", accent: "#facc15" };
    else if (/orange|orng|rocker|tiny|dark terror/.test(n))
      id = { style: "dots", tag: "ORNG", whitePanel: true, cab: "#c2410c", grill: "#9a3412", panel: "#f8fafc", accent: "#fb923c" };
    else if (/rect|dual|mesa|mark|solo|cali|boog|lonestar|jp/.test(n))
      id = { style: "tread", tag: "RECT", whitePanel: false, cab: "#12151d", grill: "#1b1f2b", panel: "#94a3b8", accent: "#ef4444" };
    else if (/5150|6505|ev|peav|van|brown/.test(n))
      id = { style: "stripe", tag: "5150", whitePanel: false, cab: "#13161f", grill: "#1c202e", panel: "#1e293b", accent: "#f8fafc" };
    else if (/bass|ampeg|svt|flip|gk|aguilar/.test(n))
      id = { style: "dots", tag: "BASS", whitePanel: false, cab: "#151924", grill: "#20273b", panel: "#2563eb", accent: "#93c5fd" };

    if (!P.colored) {
      id.cab = P.s1;
      id.grill = P.light ? "#F1F1F1" : "#000000";
      id.panel = id.whitePanel ? P.fg : P.s2;
      id.accent = P.fg;
    }
    return id;
  }

  function resolveCab(name, P) {
    const n = name.toLowerCase();
    let cfg = "2x12";
    if (/4x12|412|4\*12/.test(n)) cfg = "4x12";
    else if (/4x10|410|8x10/.test(n)) cfg = "4x10";
    else if (/2x12|212|2x10|210/.test(n)) cfg = "2x12";
    else if (/1x12|112|1x10|110|1x15|115|1x8|twd|champ|deluxe|princ/.test(n)) cfg = "1x12";
    const isUserIr = /^ir\s*\d+|user\s*ir/i.test(name);

    let cab = P.s1, cloth = P.light ? "#F1F1F1" : "#000000", accent = isUserIr ? P.red : P.fg;
    if (P.colored) {
      cab = "#181d2b"; cloth = "#10141f"; accent = "#f59e0b";
      if (isUserIr) { cab = "#102438"; cloth = "#0c1b2b"; accent = "#38bdf8"; }
      else if (/twd|tweed|bassman|59/.test(n)) { cab = "#7c5d2c"; cloth = "#5c441e"; accent = "#fde68a"; }
      else if (/orng|orange|ppc/.test(n)) { cab = "#c2410c"; cloth = "#7c2d12"; accent = "#fdba74"; }
      else if (/vox|ac30|match|matt|dc30/.test(n)) { cab = "#2c1e24"; cloth = "#1f1519"; accent = "#fbbf24"; }
    }
    return { cfg, isUserIr, cab, cloth, accent };
  }

  /* ==================== RENDERERS ==================== */
  function renderAmp(ef, P) {
    const id = resolveAmp(ef.algorithmName, P);
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5), k2 = normParam(ef, 2, 0.5),
          k3 = normParam(ef, 3, 0.5), k4 = normParam(ef, 4, 0.5);
    const strokeGrill = P.colored ? id.accent : P.mute;

    let grill = "";
    if (id.style === "diamond") {
      grill = `<path d="M18 46 L34 30 L50 46 L34 62 Z M50 46 L66 30 L82 46 L66 62 Z M82 46 L98 30 L106 38" fill="none" stroke="${strokeGrill}" stroke-opacity="0.4" stroke-width="1.2"/>`;
    } else if (id.style === "tweed") {
      grill = `<line x1="18" y1="36" x2="102" y2="36" stroke="${strokeGrill}" stroke-dasharray="4 3" stroke-width="1.4" stroke-opacity="0.5"/>
               <line x1="18" y1="46" x2="102" y2="46" stroke="${strokeGrill}" stroke-dasharray="4 3" stroke-width="1.4" stroke-opacity="0.5"/>
               <line x1="18" y1="56" x2="102" y2="56" stroke="${strokeGrill}" stroke-dasharray="4 3" stroke-width="1.4" stroke-opacity="0.5"/>`;
    } else if (id.style === "stripe") {
      grill = `<line x1="16" y1="38" x2="104" y2="38" stroke="${P.fg}" stroke-width="2"/>
               <line x1="16" y1="54" x2="104" y2="54" stroke="${P.red}" stroke-width="1.8"/>`;
    } else if (id.style === "tread") {
      grill = `<path d="M22 40 L28 34 M38 40 L44 34 M54 40 L60 34 M70 40 L76 34 M86 40 L92 34 M28 54 L34 48 M44 54 L50 48 M60 54 L66 48 M76 54 L82 48 M92 54 L98 48" stroke="${P.mute}" stroke-width="1.8" stroke-linecap="round"/>`;
    } else {
      const dots = [];
      for (let x = 22; x <= 98; x += 8) for (let y = 34; y <= 58; y += 8) dots.push(`<circle cx="${x}" cy="${y}" r="1.1" fill="${P.s3}"/>`);
      grill = dots.join("");
    }

    const knobAcc = P.colored ? id.accent : (id.whitePanel ? P.inv : P.fg);
    const plateName = esc(ef.algorithmName.slice(0, 11).toUpperCase());
    const shortTitle = esc(ef.algorithmName.slice(0, 14));
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <path d="M44 22 C44 15, 76 15, 76 22" fill="none" stroke="${P.mute}" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="8" y="22" width="104" height="92" rx="14" fill="${id.cab}" stroke="${P.s3}" stroke-width="1.4"/>
        <rect x="14" y="28" width="92" height="39" rx="8" fill="${id.grill}" stroke="${P.s2}"/>
        ${grill}
        <rect x="24" y="40" width="72" height="15" rx="7.5" fill="${P.s1}" stroke="${P.colored ? id.accent : P.s3}" stroke-width="1"/>
        <text x="60" y="50.3" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="${P.colored ? id.accent : P.fg}" letter-spacing="0.4">${plateName}</text>
        <rect x="14" y="72" width="92" height="35" rx="8" fill="${id.panel}" stroke="${P.s3}" stroke-width="1"/>
        ${led(24, 90, ef.enabled, P, P.colored ? id.accent : P.red)}
        ${miniKnob(39, 90, 6.2, k0, P, knobAcc, true)}
        ${miniKnob(54, 90, 6.2, k1, P, knobAcc, true)}
        ${miniKnob(69, 90, 6.2, k2, P, knobAcc, true)}
        ${miniKnob(84, 90, 6.2, k3, P, knobAcc, true)}
        ${miniKnob(98, 90, 5.5, k4, P, knobAcc, true)}
        <rect x="20" y="114" width="12" height="4" rx="2" fill="${P.s3}"/>
        <rect x="88" y="114" width="12" height="4" rx="2" fill="${P.s3}"/>
        <text x="60" y="132" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.5" fill="${P.grey}">${shortTitle}</text>
      </svg>
    `;
  }

  function renderCab(ef, P) {
    const id = resolveCab(ef.algorithmName, P);
    const spk = (cx, cy, r) => `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${id.cloth}" stroke="${P.mute}" stroke-width="1.3"/>
      <circle cx="${cx}" cy="${cy}" r="${(r * 0.66).toFixed(1)}" fill="none" stroke="${P.s3}" stroke-dasharray="2 2" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="${(r * 0.3).toFixed(1)}" fill="${P.s2}" stroke="${id.accent}" stroke-width="1.3"/>
    `;
    let speakers = "";
    if (id.cfg === "4x12" || id.cfg === "4x10") {
      const r = id.cfg === "4x10" ? 15 : 17;
      speakers = spk(40, 48, r) + spk(80, 48, r) + spk(40, 88, r) + spk(80, 88, r);
    } else if (id.cfg === "2x12") {
      speakers = spk(38, 68, 19) + spk(82, 68, 19);
    } else {
      speakers = spk(60, 68, 27);
    }
    const label = id.isUserIr
      ? esc(ef.algorithmName.replace(/^IR\s*\d+\s*·\s*/i, "").slice(0, 14) || "USER IR")
      : `${id.cfg.toUpperCase()} CAB`;
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="12" y="16" width="96" height="102" rx="16" fill="${id.cab}" stroke="${P.s3}" stroke-width="1.4"/>
        <rect x="18" y="22" width="84" height="90" rx="11" fill="${id.cloth}" stroke="${P.s2}"/>
        ${speakers}
        ${led(94, 30, ef.enabled, P, P.colored ? id.accent : P.red)}
        <text x="60" y="133" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.5" font-weight="700" fill="${P.colored ? id.accent : (id.isUserIr ? P.fg : P.grey)}" letter-spacing="0.8">${label}</text>
      </svg>
    `;
  }

  function namArcKnob(cx, cy, r, norm, accent, bg = "#0d0f16") {
    const deg = -135 + norm * 270;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x2 = cx + (r - 2.2) * Math.cos(rad);
    const y2 = cy + (r - 2.2) * Math.sin(rad);
    const arcR = r + 2.3;
    const circ = 2 * Math.PI * arcR;
    const maxArc = circ * 0.75;
    const fillArc = Math.max(2, maxArc * norm);
    return `
      <circle cx="${cx}" cy="${cy}" r="${arcR.toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.8"
              stroke-dasharray="${maxArc.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(135 ${cx} ${cy})" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="${arcR.toFixed(1)}" fill="none" stroke="${accent}" stroke-width="1.9"
              stroke-dasharray="${fillArc.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(135 ${cx} ${cy})" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${bg}" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
      <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>
    `;
  }

  function renderNam(ef, P) {
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5), k2 = normParam(ef, 2, 0.5);
    const rawLabel = (ef.algorithmName || "NAM").replace(/^NAM\s*\d+\s*·\s*/i, "").slice(0, 12).toUpperCase();
    const acc = P.colored ? "#7c5cff" : (P.light ? "#0B0B0B" : "#F2F2F2");
    const acc2 = P.colored ? "#a78bfa" : P.red;
    const body = P.light ? "#F1F1F1" : "#111218";
    const screen = P.light ? "#FFFFFF" : "#08090d";
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="12" y="12" width="96" height="114" rx="14" fill="${body}" stroke="${ef.enabled ? acc : P.s3}" stroke-width="1.6"/>
        <!-- NAM VST top header bar + iconic sine wave logo -->
        <rect x="18" y="18" width="84" height="22" rx="6" fill="${P.colored ? "#1b1630" : P.s2}" stroke="${P.colored ? "rgba(124,92,255,0.45)" : P.s3}" stroke-width="1"/>
        <path d="M24 29 Q29 21 34 29 T44 29" fill="none" stroke="${acc2}" stroke-width="1.8" stroke-linecap="round"/>
        <text x="68" y="32.5" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="11.5" font-weight="900" fill="${P.fg}" letter-spacing="1.4">NAM</text>
        ${led(94, 29, ef.enabled, P, acc2)}
        <!-- NAM VST Model Loader Slot -->
        <rect x="18" y="45" width="84" height="18" rx="5" fill="${screen}" stroke="${P.s3}" stroke-width="1"/>
        <text x="60" y="56.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="${ef.enabled ? acc2 : P.grey}">${esc(rawLabel || "MODEL")}</text>
        <!-- Signature NAM VST Ring-Arc Knobs -->
        <g opacity="${ef.enabled ? 1 : 0.38}">
          ${namArcKnob(32, 86, 8.2, k0, acc, P.light ? "#222" : "#0c0e14")}
          ${namArcKnob(60, 86, 8.2, k1, acc2, P.light ? "#222" : "#0c0e14")}
          ${namArcKnob(88, 86, 8.2, k2, acc, P.light ? "#222" : "#0c0e14")}
        </g>
        <text x="32" y="106" text-anchor="middle" font-family="Space Mono, monospace" font-size="5" fill="${P.grey}">IN</text>
        <text x="60" y="106" text-anchor="middle" font-family="Space Mono, monospace" font-size="5" fill="${P.grey}">EQ</text>
        <text x="88" y="106" text-anchor="middle" font-family="Space Mono, monospace" font-size="5" fill="${P.grey}">OUT</text>
        <rect x="24" y="113" width="72" height="4.5" rx="2.2" fill="${P.s2}"/>
        <rect x="24" y="113" width="${ef.enabled ? 48 : 14}" height="4.5" rx="2.2" fill="${acc}"/>
      </svg>
    `;
  }

  function renderDst(ef, P) {
    const id = resolveDst(ef.algorithmName, P);
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5), k2 = normParam(ef, 2, 0.5), k3 = normParam(ef, 3, 0.5);
    const kAcc = P.colored ? id.accent : (id.inv ? P.inv : P.fg);
    let knobs = "";
    if (id.layout === "tri") {
      knobs = miniKnob(37, 34, 7.6, k0, P, kAcc) + miniKnob(83, 34, 7.6, k1, P, kAcc) + miniKnob(60, 52, 7.2, k2, P, kAcc);
    } else if (id.layout === "quad") {
      knobs = miniKnob(38, 32, 6.8, k0, P, kAcc) + miniKnob(82, 32, 6.8, k1, P, kAcc) +
              miniKnob(38, 52, 6.8, k2, P, kAcc) + miniKnob(82, 52, 6.8, k3, P, kAcc);
    } else {
      knobs = miniKnob(35, 36, 7, k0, P, kAcc) + miniKnob(60, 36, 7, k1, P, kAcc) + miniKnob(85, 36, 7, k2, P, kAcc);
    }

    const footswitch = id.layout === "boss"
      ? `<rect x="28" y="85" width="64" height="28" rx="8" fill="${P.light ? "#E9E9E9" : "#000000"}" stroke="${P.s3}" stroke-width="1.2"/>
         <line x1="38" y1="96" x2="82" y2="96" stroke="${P.mute}" stroke-width="1.6" stroke-linecap="round"/>
         <line x1="38" y1="102" x2="82" y2="102" stroke="${P.mute}" stroke-width="1.6" stroke-linecap="round"/>`
      : stompButton(60, 100, P, 9);

    const pillFill = id.layout === "muff" ? P.red : (P.colored ? "rgba(0,0,0,0.34)" : (id.inv ? P.inv : P.s2));
    const pillTxt = id.layout === "muff" ? "#FFFFFF" : (P.colored ? id.text : P.fg);
    const dstPlate = esc(ef.algorithmName.slice(0, 10).toUpperCase());

    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="13" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="102" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${id.face}" stroke="${P.colored ? "rgba(255,255,255,0.2)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored && !id.lightFace ? id.accent : P.red)}
        ${knobs}
        <rect x="24" y="65" width="72" height="14" rx="7" fill="${pillFill}"/>
        <text x="60" y="74.6" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="${pillTxt}" letter-spacing="0.4">${dstPlate}</text>
        ${footswitch}
      </svg>
    `;
  }

  function renderDelay(ef, P) {
    const n = ef.algorithmName.toLowerCase();
    const isTape = /tape|echo|space|reel|binson/.test(n);
    const isAnalog = /analog|bbd|dm|bucket|warm/.test(n);
    const face = P.colored ? (isTape ? "#1c4038" : (isAnalog ? "#611d36" : "#222b63")) : P.s1;
    const acc = P.colored ? (isTape ? "#5eead4" : (isAnalog ? "#fda4af" : "#818cf8")) : P.fg;
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.4), k2 = normParam(ef, 2, 0.5);
    const graphic = isTape
      ? `<circle cx="44" cy="70" r="10" fill="${P.bg}" stroke="${acc}" stroke-width="1.3"/>
         <circle cx="44" cy="70" r="2.6" fill="${P.red}"/>
         <circle cx="76" cy="70" r="10" fill="${P.bg}" stroke="${acc}" stroke-width="1.3"/>
         <circle cx="76" cy="70" r="2.6" fill="${acc}"/>
         <line x1="44" y1="80" x2="76" y2="80" stroke="${P.grey}" stroke-width="1.2"/>`
      : `<circle cx="36" cy="70" r="4.5" fill="${acc}"/>
         <circle cx="52" cy="70" r="3.8" fill="${acc}" opacity="0.72"/>
         <circle cx="67" cy="70" r="3.1" fill="${acc}" opacity="0.48"/>
         <circle cx="80" cy="70" r="2.4" fill="${acc}" opacity="0.28"/>`;
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="13" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="102" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored ? acc : P.red)}
        ${miniKnob(35, 38, 7, k0, P, acc)}
        ${miniKnob(60, 38, 7, k1, P, acc)}
        ${miniKnob(85, 38, 7, k2, P, acc)}
        ${graphic}
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderReverb(ef, P) {
    const isSpring = /spring|tank/i.test(ef.algorithmName);
    const face = P.colored ? (isSpring ? "#223840" : "#124242") : P.s1;
    const acc = P.colored ? (isSpring ? "#fbbf24" : "#2dd4bf") : P.fg;
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5), k2 = normParam(ef, 2, 0.5);
    const graphic = isSpring
      ? `<path d="M30 70 L37 62 L44 78 L51 62 L58 78 L65 62 L72 78 L79 62 L86 70" fill="none" stroke="${acc}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<circle cx="60" cy="70" r="3.5" fill="${acc}"/>
         <circle cx="60" cy="70" r="9.5" fill="none" stroke="${acc}" stroke-dasharray="2 2.5" stroke-width="1.4" opacity="0.8"/>
         <circle cx="60" cy="70" r="16" fill="none" stroke="${P.colored ? acc : P.mute}" stroke-dasharray="2 3" stroke-width="1.3" opacity="0.45"/>`;
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="13" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="102" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored ? acc : P.red)}
        ${miniKnob(35, 38, 7, k0, P, acc)}
        ${miniKnob(60, 38, 7, k1, P, acc)}
        ${miniKnob(85, 38, 7, k2, P, acc)}
        ${graphic}
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderMod(ef, P) {
    const n = ef.algorithmName.toLowerCase();
    const isPhaser = /phas|90/.test(n);
    const isFlanger = /flang|jet/.test(n);
    const face = P.colored ? (isPhaser ? "#b5420e" : (isFlanger ? "#511fa6" : "#075985")) : P.s1;
    const acc = P.colored ? (isPhaser ? "#fed7aa" : (isFlanger ? "#ddd6fe" : "#7dd3fc")) : P.fg;
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5);
    const knobs = isPhaser
      ? miniKnob(60, 44, 11.5, k0, P, acc)
      : miniKnob(42, 38, 7.6, k0, P, acc) + miniKnob(78, 38, 7.6, k1, P, acc);
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="13" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="102" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored ? acc : P.red)}
        ${knobs}
        <path d="M30 70 Q45 56, 60 70 T90 70" fill="none" stroke="${acc}" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M30 74 Q45 60, 60 74 T90 74" fill="none" stroke="${P.colored ? acc : P.mute}" opacity="0.45" stroke-width="1.3" stroke-linecap="round"/>
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderEq(ef, P) {
    const face = P.colored ? "#143322" : P.s1;
    const acc = P.colored ? "#4ade80" : P.fg;
    const sliders = [0, 1, 2, 3, 4, 5].map((i) => {
      const x = 32 + i * 11.2;
      const v = normParam(ef, i, 0.5);
      const y = 76 - v * 36;
      return `
        <line x1="${x.toFixed(1)}" y1="36" x2="${x.toFixed(1)}" y2="78" stroke="${P.s3}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${acc}"/>
      `;
    }).join("");
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 23, ef.enabled, P, P.colored ? acc : P.red)}
        <line x1="28" y1="57" x2="92" y2="57" stroke="${P.s3}" stroke-dasharray="2 2"/>
        ${sliders}
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderRocker(ef, isWah, P) {
    const face = P.colored ? (isWah ? "#3b1764" : "#263244") : P.s1;
    const baseFill = P.colored ? (isWah ? "#1d0b33" : "#111827") : (P.light ? "#D9D9D9" : "#07080C");
    const padFill = P.light ? "#262626" : "#090B10";
    const acc = P.colored ? (isWah ? "#c084fc" : "#cbd5e1") : P.fg;
    const pos = normParam(ef, 0, 0.5);
    const barY = (94 - pos * 58).toFixed(1);
    const ribs = [34, 41, 48, 55, 62, 69, 76, 83, 90]
      .map((y) => `<line x1="40" y1="${y}" x2="80" y2="${y}" stroke="${P.colored ? acc : (P.light ? "#6E6E6E" : P.s3)}" stroke-opacity="${P.colored ? 0.42 : 0.9}" stroke-width="2.2" stroke-linecap="round"/>`)
      .join("");
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <!-- Side jacks on lower base -->
        <rect x="14" y="48" width="6" height="14" rx="2" fill="${P.s3}"/>
        <rect x="100" y="48" width="6" height="14" rx="2" fill="${P.s3}"/>
        <!-- Cast metal base -->
        <path d="M22 24 Q22 14 32 14 L88 14 Q98 14 98 24 L100 116 Q100 128 88 128 L32 128 Q20 128 20 116 Z" fill="${baseFill}" stroke="${P.s3}" stroke-width="1.4"/>
        <!-- Lateral rocker hinge pins -->
        <rect x="16" y="92" width="7" height="12" rx="2.5" fill="${P.mute}" stroke="${P.s3}" stroke-width="1"/>
        <rect x="97" y="92" width="7" height="12" rx="2.5" fill="${P.mute}" stroke="${P.s3}" stroke-width="1"/>
        <!-- Tapered rocker treadle plate -->
        <path d="M31 12 L89 12 Q94 12 94 18 L91 114 Q91 122 83 122 L37 122 Q29 122 29 114 L26 18 Q26 12 31 12 Z" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.22)" : P.mute}" stroke-width="1.4"/>
        <!-- Rubber grip tread pad -->
        <path d="M36 27 L84 27 L82 98 Q82 102 78 102 L42 102 Q38 102 38 98 Z" fill="${padFill}" stroke="${P.s3}" stroke-width="1.1"/>
        ${ribs}
        <!-- Live pedal position gauge on right rim -->
        <line x1="87.5" y1="36" x2="87.5" y2="94" stroke="${P.s3}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="87.5" cy="${barY}" r="2.6" fill="${acc}"/>
        ${led(60, 19, ef.enabled, P, P.colored ? acc : P.red)}
        <text x="60" y="115" text-anchor="middle" font-family="Space Mono, monospace" font-size="8" font-weight="700" fill="${acc}" letter-spacing="1.6">${isWah ? "WAH" : "VOL"}</text>
      </svg>
    `;
  }

  function renderPre(ef, P) {
    const n = ef.algorithmName.toLowerCase();
    const isPitch = /pitch|oct|harmon|wham|detune|poly/.test(n);
    const isBoost = /boost|clean|ep|micro/.test(n);
    const face = P.colored ? (isPitch ? "#312e81" : (isBoost ? "#273347" : "#1e3a8a")) : P.s1;
    const acc = P.colored ? (isPitch ? "#a5b4fc" : (isBoost ? "#f8fafc" : "#60a5fa")) : P.fg;
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5);
    const graphic = isPitch
      ? `<path d="M40 76 L54 62 L66 74 L80 58" fill="none" stroke="${acc}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : (isBoost
        ? `<text x="60" y="75" text-anchor="middle" font-family="Space Mono, monospace" font-size="10" font-weight="700" fill="${acc}" letter-spacing="1">+DB</text>`
        : `<path d="M32 78 L54 66 L88 60" fill="none" stroke="${acc}" stroke-width="1.8" stroke-linecap="round"/><circle cx="54" cy="66" r="2.6" fill="${P.red}"/>`);
    const knobs = isBoost ? miniKnob(60, 44, 11.5, k0, P, acc) : miniKnob(42, 38, 7.6, k0, P, acc) + miniKnob(78, 38, 7.6, k1, P, acc);
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="13" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="102" y="54" width="5" height="14" rx="2" fill="${P.s3}"/>
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored ? acc : P.red)}
        ${knobs}
        ${graphic}
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderNr(ef, P) {
    const face = P.colored ? "#1e293b" : P.s1;
    const acc = P.colored ? "#38bdf8" : P.fg;
    const k0 = normParam(ef, 0, 0.4), k1 = normParam(ef, 1, 0.5);
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="18" y="12" width="84" height="114" rx="18" fill="${face}" stroke="${P.colored ? "rgba(255,255,255,0.18)" : P.s3}" stroke-width="1.5"/>
        ${led(60, 22, ef.enabled, P, P.colored ? acc : P.red)}
        ${miniKnob(44, 42, 8, k0, P, acc)}
        ${miniKnob(76, 42, 8, k1, P, acc)}
        <line x1="32" y1="72" x2="88" y2="72" stroke="${P.colored ? acc : P.red}" stroke-dasharray="2.5 2.5" stroke-width="1.2"/>
        <path d="M32 76 L50 76 L58 60 L68 76 L88 76" fill="none" stroke="${P.fg}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        ${stompButton(60, 102, P, 8.8)}
      </svg>
    `;
  }

  function renderNone(P) {
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="22" y="24" width="76" height="92" rx="16" fill="none" stroke="${P.s3}" stroke-dasharray="3 4" stroke-width="1.4"/>
        <text x="60" y="74" text-anchor="middle" font-family="Space Mono, monospace" font-size="9.5" fill="${P.mute}" letter-spacing="1.8">EMPTY</text>
      </svg>
    `;
  }

  const FAMILY_HEX = {
    PRE: "#3b82f6", WAH: "#a855f7", DST: "#f97316", AMP: "#ef4444",
    NR: "#0ea5e9", CAB: "#f59e0b", EQ: "#22c55e", MOD: "#06b6d4",
    DLY: "#6366f1", RVB: "#14b8a6", VOL: "#94a3b8", NAM: "#ec4899",
  };

  function familyGlyphSymbol(fam, col, bg) {
    switch (fam) {
      case "AMP":
        return `<rect x="26" y="34" width="68" height="44" rx="7" fill="none" stroke="${col}" stroke-width="2.4"/>
                <line x1="26" y1="58" x2="94" y2="58" stroke="${col}" stroke-width="1.6"/>
                <circle cx="38" cy="68" r="3" fill="${col}"/><circle cx="52" cy="68" r="3" fill="${col}"/>
                <circle cx="66" cy="68" r="3" fill="${col}"/><circle cx="80" cy="68" r="3" fill="${col}"/>
                <path d="M46 34 C46 27, 74 27, 74 34" fill="none" stroke="${col}" stroke-width="2.2"/>`;
      case "CAB":
        return `<rect x="28" y="30" width="64" height="52" rx="8" fill="none" stroke="${col}" stroke-width="2.2"/>
                <circle cx="46" cy="56" r="11" fill="none" stroke="${col}" stroke-width="2"/>
                <circle cx="46" cy="56" r="3.2" fill="${col}"/>
                <circle cx="74" cy="56" r="11" fill="none" stroke="${col}" stroke-width="2"/>
                <circle cx="74" cy="56" r="3.2" fill="${col}"/>`;
      case "NAM":
        return `<line x1="36" y1="42" x2="60" y2="34" stroke="${col}" stroke-width="1.8"/>
                <line x1="36" y1="42" x2="60" y2="56" stroke="${col}" stroke-width="1.8"/>
                <line x1="36" y1="68" x2="60" y2="56" stroke="${col}" stroke-width="1.8"/>
                <line x1="60" y1="34" x2="84" y2="50" stroke="${col}" stroke-width="1.8"/>
                <line x1="60" y1="56" x2="84" y2="50" stroke="${col}" stroke-width="1.8"/>
                <line x1="60" y1="56" x2="84" y2="68" stroke="${col}" stroke-width="1.8"/>
                <circle cx="36" cy="42" r="4" fill="${col}"/><circle cx="36" cy="68" r="4" fill="${col}"/>
                <circle cx="60" cy="34" r="4.5" fill="${col}"/><circle cx="60" cy="56" r="4.5" fill="${col}"/>
                <circle cx="84" cy="50" r="4" fill="${col}"/><circle cx="84" cy="68" r="4" fill="${col}"/>`;
      case "DST":
        return `<path d="M64 28 L42 58 L58 58 L54 84 L78 52 L62 52 Z" fill="${col}" stroke="${bg}" stroke-width="1.2" stroke-linejoin="round"/>`;
      case "DLY":
        return `<circle cx="36" cy="56" r="8" fill="${col}"/>
                <circle cx="56" cy="56" r="6.5" fill="${col}" opacity="0.72"/>
                <circle cx="73" cy="56" r="5" fill="${col}" opacity="0.48"/>
                <circle cx="87" cy="56" r="3.6" fill="${col}" opacity="0.28"/>`;
      case "RVB":
        return `<circle cx="60" cy="56" r="5" fill="${col}"/>
                <circle cx="60" cy="56" r="14" fill="none" stroke="${col}" stroke-width="2" opacity="0.8"/>
                <circle cx="60" cy="56" r="24" fill="none" stroke="${col}" stroke-dasharray="4 3" stroke-width="1.8" opacity="0.5"/>`;
      case "MOD":
        return `<path d="M26 56 Q43 32, 60 56 T94 56" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>
                <path d="M26 64 Q43 40, 60 64 T94 64" fill="none" stroke="${col}" stroke-width="1.8" opacity="0.45" stroke-linecap="round"/>`;
      case "EQ":
        return `<line x1="36" y1="34" x2="36" y2="78" stroke="${col}" stroke-width="2.2" opacity="0.45"/>
                <line x1="52" y1="34" x2="52" y2="78" stroke="${col}" stroke-width="2.2" opacity="0.45"/>
                <line x1="68" y1="34" x2="68" y2="78" stroke="${col}" stroke-width="2.2" opacity="0.45"/>
                <line x1="84" y1="34" x2="84" y2="78" stroke="${col}" stroke-width="2.2" opacity="0.45"/>
                <rect x="31" y="46" width="10" height="7" rx="2" fill="${col}"/>
                <rect x="47" y="60" width="10" height="7" rx="2" fill="${col}"/>
                <rect x="63" y="40" width="10" height="7" rx="2" fill="${col}"/>
                <rect x="79" y="54" width="10" height="7" rx="2" fill="${col}"/>`;
      case "WAH":
      case "VOL":
        return `<path d="M28 76 L92 76" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>
                <path d="M30 68 L88 44 L90 52 L32 74 Z" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>
                <circle cx="34" cy="73" r="4" fill="${bg}" stroke="${col}" stroke-width="2"/>
                <line x1="48" y1="60" x2="78" y2="48" stroke="${col}" stroke-dasharray="3 3" stroke-width="1.6" opacity="0.7"/>
                <text x="60" y="34" text-anchor="middle" font-family="Space Mono, monospace" font-size="10" font-weight="700" fill="${col}">${fam}</text>`;
      case "NR":
        return `<line x1="26" y1="64" x2="94" y2="64" stroke="${col}" stroke-dasharray="3 3" stroke-width="1.6" opacity="0.6"/>
                <path d="M26 68 L48 68 L58 36 L68 68 L94 68" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      default: // PRE
        return `<path d="M30 74 L56 54 L90 44" fill="none" stroke="${col}" stroke-width="2.8" stroke-linecap="round"/>
                <circle cx="56" cy="54" r="4.5" fill="${col}"/>`;
    }
  }

  function renderHelixFlat(ef) {
    const col = FAMILY_HEX[ef.familyName] || "#f97316";
    const plate = esc(ef.algorithmName.slice(0, 11).toUpperCase());
    const bg = "#14161c";
    const stroke = ef.enabled ? col : "#333947";
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="10" y="10" width="100" height="118" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="2"/>
        <rect x="10" y="10" width="100" height="10" rx="5" fill="${ef.enabled ? col : "#2a303d"}"/>
        <rect x="10" y="15" width="100" height="5" fill="${ef.enabled ? col : "#2a303d"}"/>
        ${familyGlyphSymbol(ef.familyName, ef.enabled ? col : "#6b7280", bg)}
        <rect x="18" y="96" width="84" height="22" rx="6" fill="#0c0e13" stroke="#262c38" stroke-width="1"/>
        <text x="60" y="110.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.2" font-weight="700" fill="${ef.enabled ? "#f8fafc" : "#64748b"}" letter-spacing="0.4">${plate}</text>
      </svg>
    `;
  }

  function renderBlueprint(ef) {
    const col = FAMILY_HEX[ef.familyName] || "#38bdf8";
    const plate = esc(ef.algorithmName.slice(0, 11).toUpperCase());
    const ink = ef.enabled ? col : "#64748b";
    let dots = "";
    for (let x = 22; x <= 98; x += 19) {
      for (let y = 24; y <= 104; y += 20) {
        dots += `<circle cx="${x}" cy="${y}" r="0.9" fill="${ink}" opacity="0.22"/>`;
      }
    }
    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <rect x="12" y="10" width="96" height="118" rx="8" fill="none" stroke="${ink}" stroke-dasharray="4 3" stroke-width="1.5"/>
        <path d="M12 22 L24 22 M12 116 L24 116 M96 22 L108 22 M96 116 L108 116" stroke="${ink}" stroke-width="1.2" opacity="0.55"/>
        ${dots}
        ${familyGlyphSymbol(ef.familyName, ink, "none")}
        <line x1="20" y1="94" x2="100" y2="94" stroke="${ink}" stroke-width="1" opacity="0.45"/>
        <text x="60" y="108" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.2" font-weight="700" fill="${ink}" letter-spacing="0.6">${plate}</text>
        <text x="60" y="121" text-anchor="middle" font-family="Space Mono, monospace" font-size="6" fill="${ink}" opacity="0.65">${ef.enabled ? "ACTIVE" : "BYPASS"}</text>
      </svg>
    `;
  }

  function renderRealistic(ef) {
    const P = themePalette("color-dark");
    const uid = `r_${ef.familyName || "X"}_${ef.module ?? 0}_${ef.family ?? 0}_${ef.ordinal ?? 0}`;
    const k0 = normParam(ef, 0, 0.5), k1 = normParam(ef, 1, 0.5), k2 = normParam(ef, 2, 0.5);
    const col = FAMILY_HEX[ef.familyName] || "#f97316";
    const plate = esc(ef.algorithmName.slice(0, 11).toUpperCase());

    const stripPrefix = (s) => String(s || "").replace(/^(?:IR|NAM|SnapTone)\s*\d+\s*[·:\-_]?\s*/i, "").trim();
    const isEmptySlot = (s) => !s || /^(vac[ií]o|empty|none|---|\d+)$/i.test(s);

    const matchAmpByName = (raw) => {
      const n = String(raw || "").toLowerCase();
      if (!n) return null;
      const base = {
        badge: _shortPlate(stripPrefix(raw) || raw, 9), tolexTop: "#2b2f3a", tolexBot: "#0c0e14",
        grille: "#11141c", panelTop: "#334155", panelBot: "#1a1d24",
        accent: "#f87171", jewel: "#ef4444", knobCol: "#111318", ptrCol: "#ffffff",
        pattern: "mesh", eq5: false, leds4: false, glow: "#f59e0b",
      };
      if (/tweedy|tweed|bellman|bassman|champ|5e3|59/.test(n))
        return { ...base, badge: /bell|bassman/.test(n) ? "BASSMAN" : "TWEED", tolexTop: "#c8964b", tolexBot: "#7c5620", grille: "#6b4722", panelTop: "#e2e8f0", panelBot: "#94a3b8", accent: "#fde047", knobCol: "#18181b", pattern: "tweed", glow: "#c8964b" };
      if (/silver\s?twin|silverface/.test(n))
        return { ...base, badge: "SILVER", tolexTop: "#252932", tolexBot: "#0e1015", grille: "#334155", panelTop: "#e2e8f0", panelBot: "#cbd5e1", accent: "#38bdf8", jewel: "#38bdf8", pattern: "silver", glow: "#38bdf8" };
      if (/dark\s?twin|dark\s?dlx|dark\s?vib|fender|twin\s?rev|deluxe|princeton|blackface|vibro/.test(n))
        return { ...base, badge: /dlx|deluxe/.test(n) ? "DELUXE" : (/princ/.test(n) ? "PRINCETN" : (/vib/.test(n) ? "VIBRO" : "TWIN")), tolexTop: "#22252e", tolexBot: "#0b0d12", grille: "#2c3340", panelTop: "#18181b", panelBot: "#09090b", accent: "#38bdf8", pattern: "silver", glow: "#38bdf8" };
      if (/supdual|supro/.test(n))
        return { ...base, badge: "SUPRO", tolexTop: "#1e3a5f", tolexBot: "#0f1e36", grille: "#d6ccb8", panelTop: "#1e293b", panelBot: "#0f172a", accent: "#fbbf24", pattern: "tweed", glow: "#fbbf24" };
      if (/foxy|vox|ac\s?30|ac\s?15|top\s?boost/.test(n))
        return { ...base, badge: /15/.test(n) ? "AC15" : (/bass/.test(n) ? "VOX B" : "AC30"), tolexTop: "#3b2328", tolexBot: "#180d10", grille: "#4a232a", panelTop: "#7f1d1d", panelBot: "#450a0a", accent: "#fca5a5", knobCol: "#fef3c7", ptrCol: "#18181b", pattern: "diamond", glow: "#b91c1c" };
      if (/j-?120|jc-?120|roland|jazz\s?chorus/.test(n))
        return { ...base, badge: "JC-120", tolexTop: "#1f242d", tolexBot: "#0b0d12", grille: "#141820", panelTop: "#cbd5e1", panelBot: "#64748b", accent: "#38bdf8", jewel: "#38bdf8", pattern: "silver", glow: "#38bdf8" };
      if (/match|dc\s?30|ch\s?30|clubman/.test(n))
        return { ...base, badge: "DC-30", tolexTop: "#2e2b33", tolexBot: "#121016", grille: "#38322c", panelTop: "#d6c7a9", panelBot: "#9e8d6d", accent: "#f59e0b", jewel: "#f59e0b", knobCol: "#18181b", pattern: "diamond", glow: "#f59e0b" };
      if (/l-?star|lone\s?star/.test(n))
        return { ...base, badge: "L-STAR", tolexTop: "#1d3557", tolexBot: "#0d1b2a", grille: "#bfa67a", panelTop: "#e2e8f0", panelBot: "#94a3b8", accent: "#60a5fa", jewel: "#3b82f6", pattern: "tweed", glow: "#38bdf8" };
      if (/bogsv|shiva/.test(n))
        return { ...base, badge: "SHIVA", tolexTop: "#262421", tolexBot: "#0f0e0d", grille: "#c2b296", panelTop: "#1f1d1b", panelBot: "#0c0b0a", accent: "#fbbf24", knobCol: "#f8fafc", ptrCol: "#111", pattern: "tweed", glow: "#fbbf24" };
      if (/bog\s?blue|ecstasy\s?blue|xtc\s?bl/.test(n))
        return { ...base, badge: "XTC BL", tolexTop: "#232733", tolexBot: "#0c0e14", grille: "#181c26", panelTop: "#1e3a8a", panelBot: "#0f172a", accent: "#60a5fa", jewel: "#3b82f6", knobCol: "#f8fafc", ptrCol: "#111", pattern: "mesh", glow: "#38bdf8" };
      if (/bog\s?red|ecstasy|xtc|bogner|uberschall/.test(n))
        return { ...base, badge: "BOGNER", tolexTop: "#2d1b20", tolexBot: "#0f090b", grille: "#1f1215", panelTop: "#7f1d1d", panelBot: "#3b0a0a", accent: "#f87171", jewel: "#ef4444", knobCol: "#f8fafc", ptrCol: "#111", pattern: "mesh", glow: "#ef4444" };
      if (/z38|dr\.?\s?z|maz/.test(n))
        return { ...base, badge: "MAZ 38", tolexTop: "#6b1d2f", tolexBot: "#300a13", grille: "#a8987e", panelTop: "#18181b", panelBot: "#09090b", accent: "#fda4af", knobCol: "#f8fafc", ptrCol: "#111", pattern: "tweed", glow: "#ef4444" };
      if (/knights|hiwatt|morgan|dr103/.test(n))
        return { ...base, badge: "HIWATT", tolexTop: "#1e222b", tolexBot: "#090b0f", grille: "#202530", panelTop: "#1e3a5f", panelBot: "#0f1e36", accent: "#93c5fd", pattern: "mesh", glow: "#60a5fa" };
      if (/bad-?kt|bad\s?cat|hot\s?cat/.test(n))
        return { ...base, badge: "BADCAT", tolexTop: "#1c1c21", tolexBot: "#09090b", grille: "#15151a", panelTop: "#18181b", panelBot: "#09090b", accent: "#facc15", jewel: "#facc15", pattern: "mesh", glow: "#facc15" };
      if (/solo\s?100|soldano|slo/.test(n))
        return { ...base, badge: "SLO100", tolexTop: "#581c87", tolexBot: "#2e1065", grille: "#1a1026", panelTop: "#cbd5e1", panelBot: "#64748b", accent: "#d8b4fe", jewel: "#a855f7", knobCol: "#ffffff", ptrCol: "#111", pattern: "mesh", glow: "#a855f7" };
      if (/^uk |marshall|jcm|plexi|jtm|jubilee|dsl|jvm|1959|1987/.test(n))
        return { ...base, badge: /800/.test(n) ? "JCM800" : (/900/.test(n) ? "JCM900" : (/plexi|slp|1959/.test(n) ? "PLEXI" : (/jtm|45/.test(n) ? "JTM45" : "MARSH"))), tolexTop: "#1f2229", tolexBot: "#0a0c10", grille: "#14161c", panelTop: "#e6be53", panelBot: "#9e7a22", accent: "#facc15", knobCol: "#18181b", ptrCol: "#facc15", pattern: "mesh", glow: "#facc15" };
      if (/flagman|friedman|be-?100|be-?50|dirty\s?shirley/.test(n))
        return { ...base, badge: "BE-100", tolexTop: "#1a1c22", tolexBot: "#090a0d", grille: "#121318", panelTop: "#27272a", panelBot: "#18181b", accent: "#f59e0b", knobCol: "#f8fafc", ptrCol: "#111", pattern: "mesh", glow: "#f59e0b" };
      if (/mess2c|mess4|mark\s?(ii|iv|v|2|4|5)|jp2c/.test(n))
        return { ...base, badge: /2c|ii/.test(n) ? "MK IIC+" : "MARK IV", tolexTop: "#1c1e24", tolexBot: "#090a0d", grille: "#14161b", panelTop: "#27272a", panelBot: "#09090b", accent: "#38bdf8", eq5: true, pattern: "mesh", glow: "#38bdf8" };
      if (/mess\s?dual|mess\s?bass|mesa|recto|rectifier|boogie/.test(n))
        return { ...base, badge: /bass/.test(n) ? "M-BASS" : "RECTO", tolexTop: "#22242b", tolexBot: "#0b0c10", grille: "#3f4450", panelTop: "#71717a", panelBot: "#27272a", accent: "#ef4444", knobCol: "#d4d4d8", ptrCol: "#111", pattern: "treadplate", glow: "#ef4444" };
      if (/juice|orange|rockerverb|ad30|terror|or120/.test(n))
        return { ...base, badge: "ORANGE", tolexTop: "#f97316", tolexBot: "#9a3412", grille: "#7c4d21", panelTop: "#f8fafc", panelBot: "#cbd5e1", accent: "#fb923c", knobCol: "#18181b", pattern: "tweed", glow: "#f97316" };
      if (/ev\s?51|evh|5150|6505|peavey/.test(n))
        return { ...base, badge: /6505/.test(n) ? "6505" : "5150", tolexTop: "#f1f5f9", tolexBot: "#94a3b8", grille: "#0f172a", panelTop: "#18181b", panelBot: "#09090b", accent: "#38bdf8", jewel: "#38bdf8", knobCol: "#ffffff", ptrCol: "#111", pattern: "stripes", glow: "#38bdf8" };
      if (/eagle|power\s?ld|engl|savage|powerball|fireball/.test(n))
        return { ...base, badge: /power/.test(n) ? "PWRBL" : "ENGL", tolexTop: "#181a20", tolexBot: "#07080b", grille: "#2a0d10", panelTop: "#27272a", panelBot: "#09090b", accent: "#ef4444", jewel: "#ef4444", pattern: "bars", glow: "#ef4444" };
      if (/dizz|diezel|vh4|herbert/.test(n))
        return { ...base, badge: "VH4", tolexTop: "#181a20", tolexBot: "#07080b", grille: "#14161c", panelTop: "#cbd5e1", panelBot: "#64748b", accent: "#38bdf8", jewel: "#38bdf8", leds4: true, pattern: "mesh", glow: "#38bdf8" };
      if (/dumble|ods|two-?rock/.test(n))
        return { ...base, badge: "DUMBLE", tolexTop: "#9a7b56", tolexBot: "#57422a", grille: "#3d2f20", panelTop: "#18181b", panelBot: "#09090b", accent: "#fde68a", knobCol: "#f8fafc", ptrCol: "#111", pattern: "tweed", glow: "#d9a05b" };
      if (/classic\s?bass|ampeg|svt/.test(n))
        return { ...base, badge: "SVT", tolexTop: "#1c2029", tolexBot: "#090b10", grille: "#2b3648", panelTop: "#1e293b", panelBot: "#0f172a", accent: "#60a5fa", jewel: "#38bdf8", pattern: "diamond", glow: "#38bdf8" };
      if (/mini\s?bass|markbass/.test(n))
        return { ...base, badge: "MK-BASS", tolexTop: "#18181b", tolexBot: "#09090b", grille: "#111", panelTop: "#eab308", panelBot: "#a16207", accent: "#facc15", jewel: "#facc15", pattern: "mesh", glow: "#facc15" };
      if (/bass\s?pre|darkglass|b7k/.test(n))
        return { ...base, badge: "B7K", tolexTop: "#27272a", tolexBot: "#09090b", grille: "#18181b", panelTop: "#3f3f46", panelBot: "#18181b", accent: "#38bdf8", jewel: "#38bdf8", pattern: "mesh", glow: "#38bdf8" };
      if (/ac\s?pre|acoustic|fishman|baggs/.test(n))
        return { ...base, badge: "AC-PRE", tolexTop: "#7c4a21", tolexBot: "#3b1f0b", grille: "#4a2c14", panelTop: "#d4af37", panelBot: "#856218", accent: "#fde047", pattern: "tweed", glow: "#d9a05b" };
      return null;
    };

    const renderRealisticAmpHead = (a, cornerTag = "") => {
      const patSvg = a.pattern === "diamond"
        ? `<path d="M16 32 L104 68 M16 52 L74 70 M46 26 L104 52 M104 32 L16 68 M74 26 L16 52 M104 52 L46 70" stroke="rgba(255,255,255,0.13)" stroke-width="1"/>`
        : a.pattern === "treadplate"
        ? `<path d="M18 32 L28 42 M38 32 L48 42 M58 32 L68 42 M78 32 L88 42 M28 52 L38 62 M48 52 L58 62 M68 52 L78 62 M88 52 L98 62" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" stroke-linecap="round"/>`
        : a.pattern === "stripes"
        ? `<path d="M14 34 H106 M14 44 H106 M14 54 H106 M14 64 H106" stroke="#f8fafc" stroke-opacity="0.32" stroke-width="2.4"/>`
        : a.pattern === "bars"
        ? `<path d="M14 33 H106 M14 43 H106 M14 53 H106 M14 63 H106" stroke="#94a3b8" stroke-width="2.8"/><rect x="16" y="28" width="88" height="40" fill="#ef4444" opacity="${ef.enabled ? 0.18 : 0.03}"/>`
        : `<path d="M16 34 H104 M16 42 H104 M16 50 H104 M16 58 H104 M16 66 H104" stroke="#ffffff" stroke-opacity="0.09" stroke-width="1.4"/>`;

      const k3 = normParam(ef, 3, 0.5);
      const drawAmpKnob = (cx, cy, norm) => {
        const deg = -135 + norm * 270;
        const rad = ((deg - 90) * Math.PI) / 180;
        const x2 = cx + 4.8 * Math.cos(rad), y2 = cy + 4.8 * Math.sin(rad);
        return `<circle cx="${cx}" cy="${cy}" r="6.4" fill="${a.knobCol}" stroke="rgba(255,255,255,0.35)" stroke-width="1.1"/><line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${a.ptrCol}" stroke-width="1.7" stroke-linecap="round"/>`;
      };
      const extraPanel = a.eq5
        ? [82, 87, 92, 97, 102].map((x, i) => `<line x1="${x}" y1="81" x2="${x}" y2="103" stroke="#52525b" stroke-width="1.4"/><rect x="${x - 1.6}" y="${86 + (i % 2) * 7}" width="3.2" height="3.5" fill="${a.accent}"/>`).join("")
        : a.leds4
        ? [36, 52, 68, 84].map((x, i) => `<circle cx="${x}" cy="80" r="2.2" fill="${i === 2 && ef.enabled ? "#38bdf8" : "#1e293b"}"/>`).join("")
        : "";
      const tagBadge = cornerTag
        ? `<rect x="78" y="23" width="28" height="11" rx="3" fill="#5b3df5" stroke="#c4b5fd" stroke-width="0.8"/><text x="92" y="30.6" text-anchor="middle" font-family="Space Mono, monospace" font-size="6" font-weight="900" fill="#ffffff">${cornerTag}</text>`
        : "";

      return `
        <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${a.tolexTop}"/><stop offset="100%" stop-color="${a.tolexBot}"/></linearGradient>
            <linearGradient id="${uid}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${a.panelTop}"/><stop offset="100%" stop-color="${a.panelBot}"/></linearGradient>
          </defs>
          <path d="M40 20 C40 12, 80 12, 80 20" fill="none" stroke="#525a6b" stroke-width="4" stroke-linecap="round"/>
          <rect x="6" y="20" width="108" height="96" rx="10" fill="url(#${uid}c)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
          <rect x="12" y="26" width="96" height="44" rx="5" fill="${a.grille}" stroke="#000" stroke-width="1.5"/>
          ${patSvg}
          <rect x="24" y="40" width="72" height="17" rx="3" fill="#0d0f14" stroke="${a.accent}" stroke-width="1.2"/>
          <text x="60" y="51.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="7.2" font-weight="800" fill="${a.accent}">${a.badge}</text>
          ${tagBadge}
          <rect x="12" y="75" width="96" height="34" rx="4" fill="url(#${uid}p)" stroke="#000" stroke-width="1.2"/>
          <circle cx="21" cy="92" r="4.5" fill="${ef.enabled ? a.jewel : "#3a1a1a"}" stroke="#cbd5e1" stroke-width="1.1"/>
          ${ef.enabled ? `<circle cx="21" cy="92" r="8" fill="${a.jewel}" opacity="0.32"/>` : ""}
          ${drawAmpKnob(38, 92, k0)}
          ${drawAmpKnob(55, 92, k1)}
          ${drawAmpKnob(72, 92, k2)}
          ${a.eq5 ? extraPanel : `${drawAmpKnob(89, 92, k3)}${extraPanel}`}
          <rect x="18" y="116" width="14" height="5" rx="2" fill="#0f1218"/>
          <rect x="88" y="116" width="14" height="5" rx="2" fill="#0f1218"/>
        </svg>
      `;
    };

    if (ef.familyName === "NAM") {
      const cleanNam = stripPrefix(ef.algorithmName || "");
      if (!isEmptySlot(cleanNam)) {
        const matchedAmp = matchAmpByName(cleanNam);
        if (matchedAmp) return renderRealisticAmpHead(matchedAmp, "NAM");
        const matchedPedal = resolveCatalogStompSpec({ ...ef, familyName: "DST", algorithmName: cleanNam }, true);
        if (matchedPedal) return renderRealisticStompSvg(ef, uid, { ...matchedPedal, cornerTag: "NAM" });
      }
      const k3 = normParam(ef, 3, 0.5);
      const rawNam = esc((cleanNam || "NAM").slice(0, 12).toUpperCase());
      return `
        <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}nb" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#272638"/><stop offset="22%" stop-color="#14131f"/><stop offset="100%" stop-color="#09090f"/>
            </linearGradient>
            <linearGradient id="${uid}nh" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#5b3df5"/><stop offset="100%" stop-color="#8b5cf6"/>
            </linearGradient>
          </defs>
          <rect x="8" y="14" width="104" height="110" rx="12" fill="url(#${uid}nb)" stroke="${ef.enabled ? "#7c5cff" : "#3f3f4e"}" stroke-width="1.7"/>
          <rect x="12" y="18" width="96" height="102" rx="9" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
          <rect x="15" y="21" width="90" height="23" rx="6" fill="url(#${uid}nh)" opacity="${ef.enabled ? 0.94 : 0.35}"/>
          <path d="M21 32.5 Q25 24 29 32.5 T37 32.5" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
          <text x="64" y="36" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="900" fill="#ffffff" letter-spacing="1.6">NAM</text>
          <circle cx="96" cy="32.5" r="3.4" fill="${ef.enabled ? "#4ade80" : "#334155"}" stroke="#0f172a" stroke-width="1"/>
          <rect x="15" y="49" width="90" height="19" rx="5" fill="#07080d" stroke="#312e4f" stroke-width="1.2"/>
          <text x="60" y="61" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.6" font-weight="700" fill="${ef.enabled ? "#c4b5fd" : "#64748b"}">${rawNam}</text>
          <g opacity="${ef.enabled ? 1 : 0.4}">
            ${namArcKnob(27, 90, 7.2, k0, "#7c5cff")}
            ${namArcKnob(49, 90, 7.2, k1, "#a78bfa")}
            ${namArcKnob(71, 90, 7.2, k2, "#7c5cff")}
            ${namArcKnob(93, 90, 7.2, k3, "#a78bfa")}
          </g>
          <text x="27" y="109" text-anchor="middle" font-family="Space Mono, monospace" font-size="4.8" fill="#94a3b8">IN</text>
          <text x="49" y="109" text-anchor="middle" font-family="Space Mono, monospace" font-size="4.8" fill="#94a3b8">GATE</text>
          <text x="71" y="109" text-anchor="middle" font-family="Space Mono, monospace" font-size="4.8" fill="#94a3b8">EQ</text>
          <text x="93" y="109" text-anchor="middle" font-family="Space Mono, monospace" font-size="4.8" fill="#94a3b8">OUT</text>
          <rect x="20" y="114" width="80" height="4" rx="2" fill="#181926"/>
          <rect x="20" y="114" width="${ef.enabled ? 52 : 12}" height="4" rx="2" fill="#8b5cf6"/>
        </svg>
      `;
    }

    if (ef.familyName === "AMP") {
      const a = matchAmpByName(ef.algorithmName) || {
        badge: plate.slice(0, 9), tolexTop: "#2b2f3a", tolexBot: "#0c0e14",
        grille: "#11141c", panelTop: "#334155", panelBot: "#1a1d24",
        accent: "#f87171", jewel: "#ef4444", knobCol: "#111318", ptrCol: "#ffffff",
        pattern: "mesh", eq5: false, leds4: false,
      };
      return renderRealisticAmpHead(a);
    }

    if (ef.familyName === "CAB") {
      const rawName = String(ef.algorithmName || "");
      const isIrSlot = /^ir\s*\d+/i.test(rawName);
      const cleanName = isIrSlot ? stripPrefix(rawName) : rawName;
      const n = cleanName.toLowerCase();
      const shortLbl = _shortPlate(cleanName || rawName, 9);

      // Recognize Acoustic guitar IRs / cabs
      if (!isEmptySlot(cleanName) && /^(ac$|ac dream|om$|jumbo|bird|ga$|classic ac|mandolin)|acoustic|taylor|martin|gibson\s?ac|dreadnought/.test(n)) {
        return `
          <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
            <defs>
              <linearGradient id="${uid}wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d9a05b"/><stop offset="100%" stop-color="#8c5319"/></linearGradient>
            </defs>
            <rect x="12" y="14" width="96" height="112" rx="14" fill="url(#${uid}wd)" stroke="#fde68a" stroke-opacity="0.4" stroke-width="1.6"/>
            <circle cx="60" cy="64" r="28" fill="#1c1108" stroke="#fef3c7" stroke-width="2.2"/>
            <circle cx="60" cy="64" r="32" fill="none" stroke="#78350f" stroke-width="1.8" stroke-dasharray="3 2"/>
            ${[48, 53, 58, 63, 68, 73].map((x) => `<line x1="${x}" y1="16" x2="${x}" y2="124" stroke="#fef3c7" stroke-opacity="0.45" stroke-width="0.8"/>`).join("")}
            ${isIrSlot ? `<rect x="82" y="19" width="21" height="11" rx="3" fill="#0284c7" stroke="#bae6fd" stroke-width="0.8"/><text x="92.5" y="26.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6" font-weight="900" fill="#fff">IR</text>` : ""}
            <rect x="28" y="102" width="64" height="14" rx="4" fill="#1c1108" stroke="#f59e0b" stroke-width="1"/>
            <text x="60" y="111.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.8" font-weight="800" fill="#fef3c7">${shortLbl}</text>
          </svg>
        `;
      }

      // Match real cab/amp brand even inside custom IR filenames (e.g. "IR 02 · Match DC 30", "IR 04 · Vox AC30")
      let c = null;
      const explicitCones = /4x12|4x10|8x10/.test(n) ? 4 : (/2x12|2x10/.test(n) ? 2 : (/1x12|1x10|1x8/.test(n) ? 1 : 0));
      if (!isEmptySlot(cleanName)) {
        if (/juice|orange|ppc/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#f97316", tolexBot: "#9a3412", cloth: "#8c5b2b", piping: "#18181b", badgeCol: "#18181b", badgeTxt: "ORANGE", pattern: "tweed" };
        else if (/twd|tweed|bellman|bassman|matt twd|champ|5e3/.test(n))
          c = { cones: explicitCones || (/bell|bassman/.test(n) ? 4 : (/sup/.test(n) ? 2 : 1)), tolexTop: "#c59548", tolexBot: "#7c5823", cloth: "#6b4722", piping: "#fde68a", badgeCol: "#fef3c7", badgeTxt: /bell|bassman/.test(n) ? "4×10" : "TWEED", pattern: "tweed" };
        else if (/foxy|vox|ac\s?30|ac\s?15|alnico|blue/.test(n))
          c = { cones: explicitCones || (/2|30/.test(n) ? 2 : 1), tolexTop: "#3b2328", tolexBot: "#180d10", cloth: "#4a232a", piping: "#d4af37", badgeCol: "#d4af37", badgeTxt: "VOX", pattern: "diamond" };
        else if (/j-?120|jc-?120|roland/.test(n))
          c = { cones: explicitCones || 2, tolexTop: "#22262f", tolexBot: "#0c0e13", cloth: "#181c24", piping: "#cbd5e1", badgeCol: "#38bdf8", badgeTxt: "JC-120", pattern: "mesh", silverCap: true };
        else if (/^ev$|ev |evh|5150|6505|peavey/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#f1f5f9", tolexBot: "#94a3b8", cloth: "#111318", piping: "#0f172a", badgeCol: "#38bdf8", badgeTxt: "5150", pattern: "stripes" };
        else if (/eagle|engl/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#1a1c22", tolexBot: "#07080b", cloth: "#1e0c0f", piping: "#94a3b8", badgeCol: "#ef4444", badgeTxt: "ENGL", pattern: "bars" };
        else if (/solo|soldano|slo/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#581c87", tolexBot: "#2e1065", cloth: "#14101c", piping: "#d8b4fe", badgeCol: "#e9d5ff", badgeTxt: "SOLDANO", pattern: "mesh" };
        else if (/dizz|diezel|vh4/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#1a1d24", tolexBot: "#08090c", cloth: "#14171f", piping: "#cbd5e1", badgeCol: "#38bdf8", badgeTxt: "DIEZEL", pattern: "mesh" };
        else if (/freed|friedman|be-?100/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#1d1f26", tolexBot: "#0a0b0f", cloth: "#17181d", piping: "#eab308", badgeCol: "#facc15", badgeTxt: "FRIEDMN", pattern: "mesh" };
        else if (/bog|bogner|uberkab|shiva/.test(n))
          c = { cones: explicitCones || (/sv|shiva/.test(n) ? 2 : 4), tolexTop: "#272420", tolexBot: "#0e0d0b", cloth: "#8a7a60", piping: "#f8fafc", badgeCol: "#fbbf24", badgeTxt: "BOGNER", pattern: "tweed" };
        else if (/match|matt|dc\s?30/.test(n))
          c = { cones: explicitCones || 2, tolexTop: "#33313b", tolexBot: "#15141a", cloth: "#2c2824", piping: "#f59e0b", badgeCol: "#f59e0b", badgeTxt: "MATCH", pattern: "diamond" };
        else if (/bad-?kt|bad\s?cat/.test(n))
          c = { cones: explicitCones || 2, tolexTop: "#1c1c21", tolexBot: "#09090b", cloth: "#16161b", piping: "#facc15", badgeCol: "#facc15", badgeTxt: "BADCAT", pattern: "mesh" };
        else if (/mess|mesa|recto|boogie|v30|d star|lone\s?star/.test(n))
          c = { cones: explicitCones || (/star/.test(n) ? 2 : 4), tolexTop: /star/.test(n) ? "#1d3557" : "#1c1e24", tolexBot: "#090a0d", cloth: /star/.test(n) ? "#8c7654" : "#111318", piping: "#94a3b8", badgeCol: "#e2e8f0", badgeTxt: /star/.test(n) ? "L-STAR" : "MESA", pattern: "mesh" };
        else if (/dark |fender|twin|deluxe|princeton|jensen/.test(n))
          c = { cones: explicitCones || (/lux|deluxe|princ/.test(n) ? 1 : (/cs/.test(n) ? 4 : 2)), tolexTop: "#22262e", tolexBot: "#0b0d12", cloth: "#374151", piping: "#e2e8f0", badgeCol: "#e2e8f0", badgeTxt: "FENDER", pattern: "silver" };
        else if (/ampg|ampeg|svt|us bass|workman|f-top/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#1c2029", tolexBot: "#090b10", cloth: "#283347", piping: "#60a5fa", badgeCol: "#60a5fa", badgeTxt: "AMPEG", pattern: "diamond" };
        else if (/dumb|dumble|two-?rock/.test(n))
          c = { cones: explicitCones || 2, tolexTop: "#9a7b56", tolexBot: "#57422a", cloth: "#3d2f20", piping: "#fde68a", badgeCol: "#fef3c7", badgeTxt: "DUMBLE", pattern: "tweed" };
        else if (/h-way|hiwatt/.test(n))
          c = { cones: explicitCones || 4, tolexTop: "#1f232c", tolexBot: "#0a0c10", cloth: "#1d2433", piping: "#f8fafc", badgeCol: "#93c5fd", badgeTxt: "HIWATT", pattern: "mesh" };
        else if (/sup|supro/.test(n))
          c = { cones: explicitCones || 1, tolexTop: "#1e3a5f", tolexBot: "#0f1e36", cloth: "#bfb5a2", piping: "#fbbf24", badgeCol: "#fbbf24", badgeTxt: "SUPRO", pattern: "tweed" };
        else if (/^uk |marshall|1960|greenback|g12|celestion|jcm|plexi/.test(n))
          c = { cones: explicitCones || (/g12|td/.test(n) ? 2 : 4), tolexTop: "#22252e", tolexBot: "#0c0e13", cloth: "#16181f", piping: "#f8fafc", badgeCol: "#facc15", badgeTxt: "MARSH", pattern: "mesh" };
      }

      // If custom IR slot is empty or didn't match any known amp/cab brand, draw the Custom IR Waveform Monitor
      if (isIrSlot && !c) {
        return `
          <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
            <rect x="12" y="16" width="96" height="108" rx="11" fill="#0d131f" stroke="${ef.enabled ? "#38bdf8" : "#334155"}" stroke-width="1.8"/>
            <rect x="20" y="26" width="80" height="54" rx="6" fill="#050810" stroke="#1e3a5f" stroke-width="1.2"/>
            <path d="M24 53 L34 53 L39 34 L45 70 L51 42 L57 62 L63 48 L70 57 L78 53 L96 53" fill="none" stroke="${ef.enabled ? "#38bdf8" : "#475569"}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <text x="60" y="96" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="11" font-weight="900" fill="#38bdf8" letter-spacing="1">CUSTOM IR</text>
            <text x="60" y="111" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="#cbd5e1">${shortLbl}</text>
          </svg>
        `;
      }
      if (!c) {
        c = { cones: explicitCones || 4, tolexTop: "#2b2f3a", tolexBot: "#111319", cloth: "#16181f", piping: "#f8fafc", badgeCol: "#facc15", badgeTxt: shortLbl.slice(0, 7), pattern: "mesh", silverCap: false };
      }

      const drawCone = (cx, cy, r) => `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#090a0e" opacity="0.72"/>
        <circle cx="${cx}" cy="${cy}" r="${(r * 0.88).toFixed(1)}" fill="url(#${uid}cone)" stroke="rgba(255,255,255,0.12)" stroke-width="0.9"/>
        <circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="0.8"/>
        <circle cx="${cx}" cy="${cy}" r="${(r * 0.36).toFixed(1)}" fill="${c.silverCap ? "#e2e8f0" : `url(#${uid}cap)`}" stroke="rgba(0,0,0,0.65)" stroke-width="0.9"/>
      `;
      const conesSvg = c.cones === 4
        ? [[42, 50], [78, 50], [42, 86], [78, 86]].map(([cx, cy]) => drawCone(cx, cy, 15.5)).join("")
        : c.cones === 2
        ? [[41, 68], [79, 68]].map(([cx, cy]) => drawCone(cx, cy, 17.5)).join("")
        : drawCone(60, 68, 26.5);

      const weaveSvg = c.pattern === "diamond"
        ? `<path d="M22 36 L98 100 M22 56 L78 104 M42 32 L98 80 M98 36 L22 100 M78 32 L22 80 M98 56 L42 104" stroke="rgba(212,175,55,0.18)" stroke-width="1"/>`
        : c.pattern === "bars"
        ? `<path d="M21 44 H99 M21 56 H99 M21 68 H99 M21 80 H99 M21 92 H99" stroke="#94a3b8" stroke-opacity="0.35" stroke-width="2.2"/>`
        : `<path d="M22 44 H98 M22 56 H98 M22 68 H98 M22 80 H98 M22 92 H98 M36 32 V104 M52 32 V104 M68 32 V104 M84 32 V104" stroke="rgba(255,255,255,0.07)" stroke-width="0.8"/>`;

      return `
        <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}cab" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${c.tolexTop}"/><stop offset="100%" stop-color="${c.tolexBot}"/>
            </linearGradient>
            <radialGradient id="${uid}cone" cx="45%" cy="40%" r="60%">
              <stop offset="0%" stop-color="#2c313d"/><stop offset="70%" stop-color="#14171f"/><stop offset="100%" stop-color="#07080c"/>
            </radialGradient>
            <radialGradient id="${uid}cap" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stop-color="#4b5563"/><stop offset="100%" stop-color="#0b0d12"/>
            </radialGradient>
          </defs>
          <path d="M44 17 Q44 10 52 10 L68 10 Q76 10 76 17" fill="none" stroke="#18181b" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M44 17 Q44 10 52 10 L68 10 Q76 10 76 17" fill="none" stroke="#94a3b8" stroke-width="1.3" stroke-linecap="round" opacity="0.65"/>
          <rect x="11" y="18" width="98" height="106" rx="10" fill="url(#${uid}cab)" stroke="rgba(255,255,255,0.16)" stroke-width="1.4"/>
          <path d="M11 28 V21 Q11 18 14 18 H21 M109 28 V21 Q109 18 106 18 H99 M11 114 V121 Q11 124 14 124 H21 M109 114 V121 Q109 124 106 124 H99" fill="none" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
          <rect x="19" y="26" width="82" height="84" rx="5" fill="${c.cloth}" stroke="${c.piping}" stroke-width="1.4" stroke-opacity="0.72"/>
          ${weaveSvg}
          ${conesSvg}
          <rect x="35" y="29" width="50" height="11" rx="2.5" fill="#0b0d12" stroke="${c.badgeCol}" stroke-width="0.9"/>
          <text x="60" y="36.8" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="6.4" font-weight="900" fill="${c.badgeCol}" letter-spacing="1">${c.badgeTxt}</text>
          ${isIrSlot ? `<rect x="85" y="20" width="20" height="10" rx="3" fill="#0284c7" stroke="#bae6fd" stroke-width="0.8"/><text x="95" y="27.2" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.8" font-weight="900" fill="#ffffff">IR</text>` : ""}
          <text x="60" y="119.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="800" fill="#cbd5e1" opacity="0.9">${c.cones}×12 · ${shortLbl.slice(0, 7)}</text>
          <rect x="20" y="124" width="12" height="4" rx="1.5" fill="#090a0d"/>
          <rect x="88" y="124" width="12" height="4" rx="1.5" fill="#090a0d"/>
        </svg>
      `;
    }

    if (ef.familyName === "WAH" || ef.familyName === "VOL") {
      const isWah = ef.familyName === "WAH";
      const pos = normParam(ef, 0, 0.5);
      // Slight subtle perspective shift of rocker shadow based on expression position
      const toeLift = (2.5 + pos * 3.5).toFixed(1);

      if (isWah) {
        // Iconic CryBaby-inspired cast-iron rocker with sculpted waist, beveled metallic rim & ribbed rubber tread
        const grooves = [36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102]
          .map((y) => `
            <line x1="42" y1="${y}" x2="78" y2="${y}" stroke="#050608" stroke-width="2.4" stroke-linecap="round"/>
            <line x1="42.5" y1="${y - 1.1}" x2="77.5" y2="${y - 1.1}" stroke="rgba(255,255,255,0.13)" stroke-width="0.9" stroke-linecap="round"/>
          `).join("");
        return `
          <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
            <defs>
              <linearGradient id="${uid}wb" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#302b3d"/>
                <stop offset="50%" stop-color="#171520"/>
                <stop offset="100%" stop-color="#09080d"/>
              </linearGradient>
              <linearGradient id="${uid}wt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#4c4266"/>
                <stop offset="18%" stop-color="#251f33"/>
                <stop offset="78%" stop-color="#14111c"/>
                <stop offset="100%" stop-color="#0b0910"/>
              </linearGradient>
              <linearGradient id="${uid}wr" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#1c1e24"/>
                <stop offset="50%" stop-color="#2d303a"/>
                <stop offset="100%" stop-color="#16181e"/>
              </linearGradient>
              <linearGradient id="${uid}wrim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#d8b4fe" stop-opacity="0.85"/>
                <stop offset="45%" stop-color="#7c3aed" stop-opacity="0.55"/>
                <stop offset="100%" stop-color="#1e1b2e" stop-opacity="0.9"/>
              </linearGradient>
            </defs>
            <!-- Lower heavy cast base (visible slightly wider at toe/heel + depth) -->
            <path d="M31 20 Q31 11 42 11 L78 11 Q89 11 89 20 L93 116 Q93 130 78 130 L42 130 Q27 130 27 116 Z"
                  fill="url(#${uid}wb)" stroke="#4c1d95" stroke-opacity="0.55" stroke-width="1.3"/>
            <!-- Subtle dark shadow under raised rocker plate -->
            <ellipse cx="60" cy="${(119 + Number(toeLift) * 0.4).toFixed(1)}" rx="28" ry="6" fill="#000" opacity="0.55"/>
            <!-- Recessed side audio jacks flush with base -->
            <rect x="24.5" y="52" width="5.5" height="13" rx="1.8" fill="#64748b" stroke="#0f172a" stroke-width="0.9"/>
            <rect x="90" y="52" width="5.5" height="13" rx="1.8" fill="#64748b" stroke="#0f172a" stroke-width="0.9"/>
            <!-- Sculpted CryBaby rocker treadle (slightly tapered waist + elevated toe bevel) -->
            <path d="M37 8 L83 8 Q90 8 89 16 L86 58 L88 111 Q88 121 77 121 L43 121 Q32 121 32 111 L34 58 L31 16 Q30 8 37 8 Z"
                  fill="url(#${uid}wt)" stroke="url(#${uid}wrim)" stroke-width="1.6"/>
            <!-- Front toe elevation lip (gives 3D wedge/ramp depth) -->
            <path d="M35 12 Q60 15 85 12" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.4" stroke-linecap="round"/>
            <!-- Rubber non-slip tread pad -->
            <path d="M39 29 L81 29 L79 60 L81 106 Q81 111 75 111 L45 111 Q39 111 39 106 L41 60 Z"
                  fill="url(#${uid}wr)" stroke="#090a0f" stroke-width="1.2"/>
            ${grooves}
            <!-- Classic toe emblem badge -->
            <rect x="42" y="15" width="36" height="10" rx="5" fill="#0d0b14" stroke="#a855f7" stroke-opacity="0.7" stroke-width="1"/>
            <text x="60" y="22.4" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="#e9d5ff" letter-spacing="0.8">WAH</text>
            <!-- Heel model text -->
            <text x="60" y="118.2" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.5" font-weight="700" fill="#a855f7" opacity="0.88" letter-spacing="0.5">${plate.slice(0, 9)}</text>
            <!-- Status LED tucked cleanly on upper shoulder -->
            <circle cx="83" cy="20" r="2.9" fill="${ef.enabled ? "#c084fc" : "#1f1b2b"}" stroke="#e2e8f0" stroke-width="0.9"/>
            ${ef.enabled ? `<circle cx="83" cy="20" r="6" fill="#a855f7" opacity="0.38"/>` : ""}
          </svg>
        `;
      }

      // VOL: Brushed-aluminum Ernie Ball VP Jr / Dunlop DVP expression pedal with black grip tape & 3D wedge bevel
      const grips = [30, 36, 42, 48, 54, 60, 66, 72, 78, 84]
        .map((y) => `
          <line x1="41" y1="${y}" x2="79" y2="${y}" stroke="#06070a" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
          <line x1="42" y1="${y - 1}" x2="78" y2="${y - 1}" stroke="rgba(255,255,255,0.11)" stroke-width="0.8" stroke-linecap="round"/>
        `).join("");
      const fillH = Math.max(4, Math.round(pos * 54));
      return `
        <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
          <defs>
            <linearGradient id="${uid}vb" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#475569"/>
              <stop offset="55%" stop-color="#1e293b"/>
              <stop offset="100%" stop-color="#090d14"/>
            </linearGradient>
            <linearGradient id="${uid}val" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#e2e8f0"/>
              <stop offset="28%" stop-color="#94a3b8"/>
              <stop offset="62%" stop-color="#cbd5e1"/>
              <stop offset="100%" stop-color="#475569"/>
            </linearGradient>
            <linearGradient id="${uid}vpad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#1e222b"/>
              <stop offset="100%" stop-color="#0b0d12"/>
            </linearGradient>
          </defs>
          <!-- Lower brushed dark-steel chassis base -->
          <path d="M28 19 Q28 11 36 11 L84 11 Q92 11 92 19 L94 119 Q94 129 84 129 L36 129 Q26 129 26 119 Z"
                fill="url(#${uid}vb)" stroke="#64748b" stroke-width="1.3"/>
          <!-- Recessed side jacks flush with base -->
          <rect x="23" y="42" width="5.5" height="12" rx="1.6" fill="#94a3b8" stroke="#0f172a" stroke-width="0.9"/>
          <rect x="91.5" y="42" width="5.5" height="12" rx="1.6" fill="#94a3b8" stroke="#0f172a" stroke-width="0.9"/>
          <!-- Drop shadow under tilted aluminum treadle -->
          <rect x="33" y="18" width="54" height="106" rx="7" fill="#000" opacity="0.45"/>
          <!-- Brushed aluminum rocker treadle (Ernie Ball style clean bevel) -->
          <path d="M35 8 L85 8 Q90 8 90 14 L88 115 Q88 122 81 122 L39 122 Q32 122 32 115 L30 14 Q30 8 35 8 Z"
                fill="url(#${uid}val)" stroke="#f8fafc" stroke-opacity="0.7" stroke-width="1.3"/>
          <!-- Beveled top edge highlight (wedge ramp cue) -->
          <line x1="34" y1="12" x2="86" y2="12" stroke="#ffffff" stroke-opacity="0.75" stroke-width="1.4" stroke-linecap="round"/>
          <!-- Subtle heel divider groove -->
          <line x1="37" y1="97" x2="83" y2="97" stroke="#0f172a" stroke-opacity="0.2" stroke-width="1"/>
          <!-- Black grip-tape traction pad -->
          <rect x="37" y="21" width="46" height="71" rx="5" fill="url(#${uid}vpad)" stroke="#334155" stroke-width="1.1"/>
          ${grips}
          <!-- Subtle vertical level bar on left edge of grip pad -->
          <rect x="39" y="29" width="2.4" height="54" rx="1.2" fill="#0f172a"/>
          <rect x="39" y="${83 - fillH}" width="2.4" height="${fillH}" rx="1.2" fill="${ef.enabled ? "#22c55e" : "#475569"}"/>
          <!-- Engraved heel plate -->
          <text x="60" y="109" text-anchor="middle" font-family="Space Mono, monospace" font-size="8.2" font-weight="700" fill="#0f172a" letter-spacing="1.4">VOL</text>
          <text x="60" y="117.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.2" font-weight="700" fill="#334155" letter-spacing="0.4">EXPRESSION</text>
          <!-- Discreet status LED on upper chassis -->
          <circle cx="84" cy="16" r="3" fill="${ef.enabled ? "#22c55e" : "#334155"}" stroke="#0f172a" stroke-width="0.9"/>
          ${ef.enabled ? `<circle cx="84" cy="16" r="6" fill="#22c55e" opacity="0.32"/>` : ""}
        </svg>
      `;
    }

    // Model-unique 3D Realistic Stompbox / EQ / Mod / Delay / Reverb / Pre / NR
    const sp = resolveCatalogStompSpec(ef, false);
    return renderRealisticStompSvg(ef, uid, sp);
  }

  function renderRealisticStompSvg(ef, uid, sp) {
    const on = !!ef.enabled;
    const draw3dKnob = (k) => {
      const val = normParam(ef, k.p, 0.5);
      const deg = -135 + val * 270;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x2 = k.x + (k.r - 1.5) * Math.cos(rad);
      const y2 = k.y + (k.r - 1.5) * Math.sin(rad);
      const kf = sp.knobCol || "#14161d";
      const ptr = sp.ptrCol || "#f8fafc";
      return `
        <circle cx="${k.x}" cy="${k.y + 1.2}" r="${k.r + 1.1}" fill="rgba(0,0,0,0.48)"/>
        <circle cx="${k.x}" cy="${k.y}" r="${k.r}" fill="${kf}" stroke="rgba(255,255,255,0.34)" stroke-width="1.15"/>
        <line x1="${k.x}" y1="${k.y}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ptr}" stroke-width="1.7" stroke-linecap="round"/>
      `;
    };
    const draw3dToggle = (t) => `
      <circle cx="${t.x}" cy="${t.y}" r="3.4" fill="#94a3b8" stroke="#1e293b" stroke-width="1"/>
      <line x1="${t.x}" y1="${t.y}" x2="${t.x}" y2="${on ? t.y - 4.4 : t.y + 4.4}" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
    `;
    const draw3dFoot = () => {
      if (sp.foot === "boss") {
        return `
          <rect x="23" y="88" width="74" height="34" rx="6" fill="#12141a" stroke="rgba(255,255,255,0.22)" stroke-width="1.3"/>
          <line x1="29" y1="95" x2="91" y2="95" stroke="#334155" stroke-width="1.4"/>
          <line x1="29" y1="101" x2="91" y2="101" stroke="#334155" stroke-width="1.2"/>
          <circle cx="60" cy="116" r="3" fill="#cbd5e1" stroke="#475569" stroke-width="1"/>
        `;
      }
      if (sp.foot === "ts") {
        return `
          <rect x="33" y="92" width="54" height="28" rx="4" fill="#101318" stroke="rgba(255,255,255,0.24)" stroke-width="1.2"/>
          <line x1="39" y1="101" x2="81" y2="101" stroke="#334155" stroke-width="1.4"/>
          <line x1="39" y1="109" x2="81" y2="109" stroke="#334155" stroke-width="1.4"/>
        `;
      }
      if (sp.foot === "dual") {
        return `
          <circle cx="38" cy="106" r="9.5" fill="#475569" stroke="#cbd5e1" stroke-width="1.2"/><circle cx="38" cy="106" r="6" fill="url(#${uid}sw)"/><circle cx="38" cy="106" r="2.6" fill="#fff"/>
          <circle cx="82" cy="106" r="9.5" fill="#475569" stroke="#cbd5e1" stroke-width="1.2"/><circle cx="82" cy="106" r="6" fill="url(#${uid}sw)"/><circle cx="82" cy="106" r="2.6" fill="#fff"/>
        `;
      }
      return `
        <circle cx="60" cy="104" r="12" fill="#475569" stroke="#cbd5e1" stroke-width="1.4"/>
        <circle cx="60" cy="104" r="8.6" fill="url(#${uid}sw)"/>
        <circle cx="60" cy="104" r="4" fill="#e2e8f0"/>
      `;
    };
    const fadersSvg = sp.faders
      ? `<rect x="23" y="29" width="74" height="50" rx="5" fill="#0b0d12" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>` +
        Array.from({ length: sp.faders }, (_, i) => {
          const x = 30 + i * (60 / (sp.faders - 1));
          const v = normParam(ef, i, 0.5);
          const y = 72 - v * 34;
          return `<line x1="${x.toFixed(1)}" y1="35" x2="${x.toFixed(1)}" y2="73" stroke="#334155" stroke-width="2" stroke-linecap="round"/><rect x="${(x - 3.2).toFixed(1)}" y="${(y - 2.6).toFixed(1)}" width="6.4" height="5.2" rx="1.4" fill="${on ? sp.accent : "#64748b"}" stroke="#000" stroke-width="0.7"/>`;
        }).join("")
      : "";
    const cornerBadge = sp.cornerTag
      ? `<rect x="74" y="13" width="26" height="11" rx="3" fill="#5b3df5" stroke="#c4b5fd" stroke-width="0.8"/><text x="87" y="20.6" text-anchor="middle" font-family="Space Mono, monospace" font-size="6" font-weight="900" fill="#ffffff">${sp.cornerTag}</text>`
      : "";

    return `
      <svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}b" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${sp.top}"/>
            <stop offset="100%" stop-color="${sp.bot}"/>
          </linearGradient>
          <radialGradient id="${uid}sw" cx="40%" cy="35%" r="60%">
            <stop offset="0%" stop-color="#f8fafc"/><stop offset="60%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#334155"/>
          </radialGradient>
        </defs>
        <rect x="11" y="48" width="7" height="18" rx="2" fill="#64748b"/>
        <rect x="102" y="48" width="7" height="18" rx="2" fill="#64748b"/>
        <rect x="17" y="10" width="86" height="118" rx="14" fill="url(#${uid}b)" stroke="rgba(255,255,255,0.28)" stroke-width="1.6"/>
        <rect x="21" y="14" width="78" height="110" rx="11" fill="none" stroke="rgba(0,0,0,0.42)" stroke-width="1.2"/>
        <circle cx="26" cy="20" r="1.9" fill="#cbd5e1" opacity="0.65"/><circle cx="94" cy="20" r="1.9" fill="#cbd5e1" opacity="0.65"/>
        <circle cx="26" cy="118" r="1.9" fill="#cbd5e1" opacity="0.65"/><circle cx="94" cy="118" r="1.9" fill="#cbd5e1" opacity="0.65"/>
        ${sp.oled
          ? `<rect x="33" y="16" width="54" height="13" rx="3" fill="#06080d" stroke="${sp.accent}" stroke-width="1"/><text x="60" y="25" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="800" fill="${on ? sp.accent : "#64748b"}">${sp.badge}</text>`
          : `<circle cx="60" cy="20" r="3.8" fill="${on ? (sp.ledCol || "#ef4444") : "#1f2937"}" stroke="#e2e8f0" stroke-width="1.1"/>${on ? `<circle cx="60" cy="20" r="7.5" fill="${sp.ledCol || "#ef4444"}" opacity="0.34"/>` : ""}`}
        ${cornerBadge}
        ${fadersSvg}
        ${(sp.knobs || []).map(draw3dKnob).join("")}
        ${(sp.toggles || []).map(draw3dToggle).join("")}
        ${sp.faders ? "" : `<rect x="24" y="69" width="72" height="15" rx="4" fill="rgba(0,0,0,0.52)" stroke="rgba(255,255,255,0.22)"/><text x="60" y="79" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="800" fill="#ffffff" letter-spacing="0.4">${sp.badge}</text>`}
        ${draw3dFoot()}
      </svg>
    `;
  }

  function resolveCatalogStompSpec(ef, strictOnly = false) {
    const fam = ef.familyName || "DST";
    const n = `${ef.algorithmName || ""}`.toLowerCase();
    const plate = _shortPlate(ef.algorithmName || fam, 9);
    const k1 = [{ x: 60, y: 45, r: 10.5, p: 0 }];
    const k2 = [{ x: 40, y: 44, r: 8.2, p: 0 }, { x: 80, y: 44, r: 8.2, p: 1 }];
    const k3 = [{ x: 35, y: 43, r: 7.4, p: 0 }, { x: 60, y: 43, r: 7.4, p: 1 }, { x: 85, y: 43, r: 7.4, p: 2 }];
    const kTri = [{ x: 36, y: 39, r: 7.4, p: 0 }, { x: 84, y: 39, r: 7.4, p: 1 }, { x: 60, y: 54, r: 7.4, p: 2 }];
    const k4 = [{ x: 37, y: 37, r: 6.4, p: 0 }, { x: 83, y: 37, r: 6.4, p: 1 }, { x: 37, y: 55, r: 6.4, p: 2 }, { x: 83, y: 55, r: 6.4, p: 3 }];
    const k5 = [{ x: 32, y: 40, r: 5.5, p: 0 }, { x: 60, y: 40, r: 5.5, p: 1 }, { x: 88, y: 40, r: 5.5, p: 2 }, { x: 43, y: 57, r: 5.5, p: 3 }, { x: 77, y: 57, r: 5.5, p: 4 }];

    if (fam === "EQ") {
      if (/eq 2|mess|mxr/.test(n)) return { top: "#27272a", bot: "#09090b", accent: "#ef4444", badge: plate, faders: 6, foot: "stomp" };
      if (/hyper|para/.test(n)) return { top: "#b59449", bot: "#5c4418", accent: "#fde047", badge: "PARA EQ", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "stomp" };
      return strictOnly ? null : { top: "#e2e8f0", bot: "#94a3b8", accent: "#38bdf8", badge: plate, faders: 6, foot: "boss" };
    }
    if (fam === "NR") {
      if (/gate 2|decim/.test(n)) return { top: "#94a3b8", bot: "#334155", accent: "#38bdf8", badge: "DECIMAT", knobs: k1, toggles: [{ x: 82, y: 34 }], foot: "stomp" };
      if (/gate 3|ns-?2/.test(n)) return { top: "#cbd5e1", bot: "#475569", accent: "#22c55e", badge: "NS-2", knobs: k3, foot: "boss" };
      if (/swell/.test(n)) return { top: "#0f766e", bot: "#134e4a", accent: "#5eead4", badge: "SWELL", knobs: k2, foot: "stomp" };
      return strictOnly ? null : { top: "#1e3a5f", bot: "#0c192c", accent: "#38bdf8", badge: "GATE 1", knobs: k2, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
    }
    if (fam === "DST" || fam === "PRE") {
      if (/green\s?od|od\s?9|scream|ts-?9|ts-?808|tube\s?scream|maxon/.test(n)) return { top: "#22c55e", bot: "#14532d", accent: "#4ade80", badge: /9/.test(n) ? "TS-9" : "TS-808", knobs: kTri, foot: "ts" };
      if (/penesas|klon|centaur|archer|tumnus/.test(n)) return { top: "#d4af37", bot: "#7c5c1f", accent: "#fde047", knobCol: "#5c1620", badge: "KLON", knobs: k3, foot: "stomp" };
      if (/yellow|super\s?od|sd-?1|od-?1|bass\s?od|odb/.test(n)) return { top: "#facc15", bot: "#a16207", accent: "#fef08a", badge: /bass|odb/.test(n) ? "ODB-3" : "SD-1", knobs: kTri, foot: "boss" };
      if (/blues\s?od|blues\s?driver|bd-?2|morning\s?glory|bluesbreaker/.test(n)) return { top: "#2563eb", bot: "#1e3a8a", accent: "#93c5fd", badge: /glory|break/.test(n) ? "BB DRV" : "BD-2", knobs: kTri, foot: "boss" };
      if (/force|ocd|obsess|fulltone/.test(n)) return { top: "#f1f5f9", bot: "#94a3b8", accent: "#0f172a", badge: "OCD", knobs: kTri, toggles: [{ x: 60, y: 34 }], foot: "stomp" };
      if (/taichi|zen\s?drive|dumble/.test(n)) return { top: "#1f2937", bot: "#090a0f", accent: "#fde68a", knobCol: "#f8fafc", ptrCol: "#111", badge: "ZEN DRV", knobs: k4, foot: "stomp" };
      if (/timmy/.test(n)) return { top: "#0284c7", bot: "#0c4a6e", accent: "#7dd3fc", badge: "TIMMY", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "stomp" };
      if (/precise|precision|horizon/.test(n)) return { top: "#18181b", bot: "#09090b", accent: "#38bdf8", badge: "PRECISE", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "stomp" };
      if (/lazaro|muff|big\s?muff/.test(n)) return { top: "#71717a", bot: "#27272a", accent: "#ef4444", badge: "BIG MUFF", knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/red\s?haze|fuzz\s?face/.test(n)) return { top: "#dc2626", bot: "#7f1d1d", accent: "#fca5a5", badge: "FUZZ FC", knobs: k2, foot: "stomp" };
      if (/sora|bender|fuzz/.test(n)) return { top: "#a16207", bot: "#422006", accent: "#fde047", badge: "BENDER", knobs: k2, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/plustortion|dist\+|mxr\s?dist/.test(n)) return { top: "#eab308", bot: "#854d0e", accent: "#fef08a", badge: "DIST+", knobs: k2, foot: "stomp" };
      if (/sm\s?dist|ds-?1|flex\s?od|bb\s?pre/.test(n)) return { top: "#f97316", bot: "#9a3412", accent: "#fdba74", badge: /flex|bb/.test(n) ? "BB PRE" : "DS-1", knobs: kTri, foot: /flex|bb/.test(n) ? "stomp" : "boss" };
      if (/darktale|\brat\b|proco/.test(n)) return { top: "#27272a", bot: "#09090b", accent: "#f8fafc", badge: "RAT", knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/revolt|revv/.test(n)) return { top: "#7e22ce", bot: "#3b0764", accent: "#d8b4fe", badge: "REVV G3", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "stomp" };
      if (/flagman|be-?od|friedman/.test(n)) return { top: "#1c1917", bot: "#09090b", accent: "#facc15", knobCol: "#d4af37", ptrCol: "#111", badge: "BE-OD", knobs: k4, foot: "stomp" };
      if (/la\s?charger|crunch\s?box|angry\s?charlie/.test(n)) return { top: "#b91c1c", bot: "#450a0a", accent: "#fca5a5", badge: "CRUNCH", knobs: k3, foot: "stomp" };
      if (/black\s?bass|bass\s?hammer|sansamp|darkglass|b7k/.test(n)) return { top: "#1f2937", bot: "#09090b", accent: "#eab308", badge: /hammer|sansamp/.test(n) ? "SANSAMP" : "DARKGLS", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "stomp" };
      if (/metal\s?zone|mt-?2|hm-?2|chief/.test(n)) return { top: "#18181b", bot: "#09090b", accent: "#f97316", badge: /hm|chief/.test(n) ? "HM-2" : "MT-2", knobs: k4, foot: "boss" };
      if (/boost|fat\s?bb|ep\s?boost|micro\s?amp/.test(n)) return { top: "#e2e8f0", bot: "#64748b", accent: "#f59e0b", badge: plate, knobs: k1, toggles: [{ x: 82, y: 34 }], foot: "stomp" };
      if (/comp4|keeley/.test(n)) return { top: "#94a3b8", bot: "#334155", accent: "#38bdf8", badge: "KEELEY", knobs: k4, foot: "stomp" };
      if (/comp|dyna\s?comp|ross/.test(n)) return { top: "#dc2626", bot: "#7f1d1d", accent: "#fca5a5", badge: "DYNA CMP", knobs: k2, foot: "stomp" };
      if (/octa|pitch|p-bend|hammy|whammy|pog|harmony/.test(n)) return { top: "#be123c", bot: "#4c0519", accent: "#fda4af", badge: plate, knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/ac\s?sim|ac\s?ref/.test(n)) return { top: "#b45309", bot: "#451a03", accent: "#fde68a", badge: "AC SIM", knobs: k3, foot: "boss" };
      if (/wah|step/.test(n)) return { top: "#7c3aed", bot: "#3b0764", accent: "#d8b4fe", badge: plate, knobs: k3, foot: "stomp" };
      if (strictOnly) return null;
      return fam === "PRE"
        ? { top: "#2563eb", bot: "#172554", accent: "#93c5fd", badge: plate, knobs: k2, foot: "stomp" }
        : { top: "#c2410c", bot: "#431407", accent: "#fb923c", badge: plate, knobs: kTri, foot: "stomp" };
    }
    if (fam === "MOD") {
      if (/phase/.test(n)) return { top: "#ea580c", bot: "#7c2d12", accent: "#fed7aa", badge: "PHASE90", knobs: k1, toggles: [{ x: 84, y: 34 }], foot: "stomp" };
      if (/chorus/.test(n)) return { top: "#0284c7", bot: "#0c4a6e", accent: "#7dd3fc", badge: plate, knobs: k2, toggles: [{ x: 60, y: 56 }], foot: "boss" };
      if (/jet/.test(n)) return { top: "#7e22ce", bot: "#3b0764", accent: "#e9d5ff", badge: "FLANGER", knobs: k4, foot: "stomp" };
      if (/roto/.test(n)) return { top: "#0f766e", bot: "#134e4a", accent: "#5eead4", badge: "ROTARY", knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "dual" };
      if (/vibe/.test(n)) return { top: "#1e1b4b", bot: "#09081a", accent: "#818cf8", badge: "UNIVIBE", knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/trem/.test(n)) return { top: "#059669", bot: "#064e3b", accent: "#6ee7b7", badge: "TREMOLO", knobs: k3, foot: "boss" };
      if (/bit|ring/.test(n)) return { top: "#db2777", bot: "#500724", accent: "#f9a8d4", badge: "BITCRSH", knobs: k3, foot: "stomp" };
      return { top: "#0891b2", bot: "#164e63", accent: "#67e8f9", badge: plate, knobs: k3, foot: "stomp" };
    }
    if (fam === "DLY") {
      if (/tape|m-echo/.test(n)) return { top: "#15803d", bot: "#052e16", accent: "#86efac", badge: "RE-201", knobs: k4, toggles: [{ x: 60, y: 46 }], foot: "dual" };
      if (/analog|bbd|sweet/.test(n)) return { top: "#164e63", bot: "#083344", accent: "#67e8f9", badge: "CARBON", knobs: k3, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/digital|dual|ping|ice|ambience|999/.test(n)) return { top: "#1e3a8a", bot: "#0f172a", accent: "#60a5fa", badge: plate, knobs: k5, oled: true, foot: "dual" };
      if (/vintage|lofi|broken|rev/.test(n)) return { top: "#4c1d95", bot: "#1e1b4b", accent: "#c4b5fd", badge: plate, knobs: k4, oled: true, foot: "dual" };
      return { top: "#e2e8f0", bot: "#64748b", accent: "#38bdf8", badge: "DD-3", knobs: k4, foot: "boss" };
    }
    if (fam === "RVB") {
      if (/shimmer|n-star|deepsea|sweet space|church|arena/.test(n)) return { top: "#1d4ed8", bot: "#172554", accent: "#93c5fd", badge: plate, knobs: k5, oled: true, foot: "dual" };
      if (/spring/.test(n)) return { top: "#cbd5e1", bot: "#64748b", accent: "#2563eb", badge: "SPRING", knobs: k2, toggles: [{ x: 60, y: 58 }], foot: "stomp" };
      if (/plate|studio/.test(n)) return { top: "#475569", bot: "#1e293b", accent: "#38bdf8", badge: plate, knobs: k4, foot: "stomp" };
      return { top: "#0f766e", bot: "#134e4a", accent: "#5eead4", badge: plate, knobs: k4, foot: "boss" };
    }
    return { top: col, bot: "#0c0e14", accent: "#f8fafc", badge: plate, knobs: k3, foot: "stomp" };
  }

  /* ---- NEW STYLE 1: VALETON GP-200 HARDWARE LCD BLOCKS (100% Authentic Stock Colors & Shapes) ---- */
  function renderGp200Hardware(ef) {
    const fam = ef.familyName || "DST";
    const on = !!ef.enabled;
    const uid = `gp2_${fam}_${ef.module ?? 0}_${ef.family ?? 0}_${ef.ordinal ?? 0}`;
    const dim = on ? 1 : 0.42;

    if (fam === "AMP") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3c4048"/><stop offset="100%" stop-color="#111317"/></linearGradient>
          <linearGradient id="${uid}ap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${on ? "#c4a775" : "#5e564a"}"/><stop offset="100%" stop-color="${on ? "#8a6d3f" : "#3a352e"}"/></linearGradient>
        </defs>
        <g opacity="${dim}">
          <!-- Top carry handle -->
          <path d="M36 33 Q60 22 84 33" fill="none" stroke="#454a54" stroke-width="4" stroke-linecap="round"/>
          <!-- Black rounded amp head cabinet -->
          <rect x="6" y="33" width="108" height="76" rx="11" fill="url(#${uid}ab)" stroke="#23262d" stroke-width="2"/>
          <!-- Dark woven front grille -->
          <rect x="13" y="40" width="94" height="36" rx="5" fill="#181a1f" stroke="#525866" stroke-width="1.4"/>
          <text x="60" y="66" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="25" font-weight="900" fill="#ffffff" letter-spacing="1.2">AMP</text>
          <!-- Warm gold/brass bottom control panel -->
          <rect x="13" y="79" width="94" height="23" rx="4" fill="url(#${uid}ap)" stroke="#3e3322" stroke-width="1.2"/>
          <!-- Glowing RED vertical toggle power switch -->
          <rect x="20" y="83" width="10" height="15" rx="3" fill="#181113" stroke="#3a2a2a" stroke-width="1"/>
          <rect x="22.5" y="85.5" width="5" height="10" rx="1.5" fill="${on ? "#ff2438" : "#5a2228"}"/>
          <!-- 3 classic gold-cream amp knobs -->
          <circle cx="48" cy="90.5" r="5.5" fill="#d6c5a3" stroke="#4f412c" stroke-width="1.4"/>
          <circle cx="70" cy="90.5" r="5.5" fill="#d6c5a3" stroke="#4f412c" stroke-width="1.4"/>
          <circle cx="92" cy="90.5" r="5.5" fill="#d6c5a3" stroke="#4f412c" stroke-width="1.4"/>
          <line x1="48" y1="90.5" x2="48" y2="86" stroke="#3b3020" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="70" y1="90.5" x2="73" y2="87" stroke="#3b3020" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="92" y1="90.5" x2="90" y2="86" stroke="#3b3020" stroke-width="1.5" stroke-linecap="round"/>
        </g>
      </svg>`;
    }

    if (fam === "CAB") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <g opacity="${dim}">
          <!-- Top carry handle -->
          <path d="M36 22 Q60 12 84 22" fill="none" stroke="#454a54" stroke-width="4" stroke-linecap="round"/>
          <!-- Square black cabinet body -->
          <rect x="11" y="22" width="98" height="96" rx="8" fill="#17191e" stroke="#353942" stroke-width="2"/>
          <!-- 4 chunky iconic white/chrome corner protectors -->
          <path d="M11 38 V22 H27 L21 29 H18 V32 Z" fill="#f1f5f9"/>
          <path d="M109 38 V22 H93 L99 29 H102 V32 Z" fill="#f1f5f9"/>
          <path d="M11 102 V118 H27 L21 111 H18 V108 Z" fill="#f1f5f9"/>
          <path d="M109 102 V118 H93 L99 111 H102 V108 Z" fill="#f1f5f9"/>
          <!-- Silver inner piping & dark woven speaker cloth -->
          <rect x="20" y="31" width="80" height="78" rx="6" fill="#23252a" stroke="#9ca3af" stroke-width="2.2"/>
          <rect x="24" y="35" width="72" height="70" rx="4" fill="#1d1f24"/>
          <text x="60" y="79" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="25" font-weight="900" fill="#f8fafc" letter-spacing="1">CAB</text>
        </g>
      </svg>`;
    }

    if (fam === "WAH" || fam === "VOL") {
      const isWah = fam === "WAH";
      const letters = isWah ? ["W", "A", "H"] : ["V", "O", "L"];
      const topC = on ? (isWah ? "#ffcf38" : "#5e3bff") : (isWah ? "#6b5418" : "#271b66");
      const botC = on ? (isWah ? "#c97d06" : "#2b12b8") : (isWah ? "#3d2c09" : "#150b47");
      const rimC = on ? (isWah ? "#ffe680" : "#8b72ff") : "#475569";
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}rk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${topC}"/><stop offset="100%" stop-color="${botC}"/></linearGradient>
        </defs>
        <g opacity="${dim}">
          <!-- Chrome side jacks -->
          <rect x="24" y="62" width="7" height="16" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1"/>
          <rect x="89" y="62" width="7" height="16" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1"/>
          <!-- Authentic GP-200 tapered trapezoid rocker silhouette -->
          <path d="M27 12 Q27 8 33 8 H87 Q93 8 93 12 L84 126 Q83 132 77 132 H43 Q37 132 36 126 Z" fill="url(#${uid}rk)" stroke="${rimC}" stroke-width="2"/>
          <!-- Dark ribbed rubber treadle pad -->
          <path d="M35 17 H85 L78 121 H42 Z" fill="#12141a" stroke="rgba(0,0,0,0.5)" stroke-width="1.4"/>
          <line x1="40" y1="26" x2="80" y2="26" stroke="#2c313d" stroke-width="2"/>
          <line x1="41" y1="36" x2="79" y2="36" stroke="#2c313d" stroke-width="2"/>
          <line x1="42" y1="46" x2="78" y2="46" stroke="#2c313d" stroke-width="2"/>
          <line x1="42" y1="56" x2="78" y2="56" stroke="#2c313d" stroke-width="2"/>
          <line x1="43" y1="66" x2="77" y2="66" stroke="#2c313d" stroke-width="2"/>
          <line x1="43" y1="76" x2="77" y2="76" stroke="#2c313d" stroke-width="2"/>
          <line x1="44" y1="86" x2="76" y2="86" stroke="#2c313d" stroke-width="2"/>
          <line x1="44" y1="96" x2="76" y2="96" stroke="#2c313d" stroke-width="2"/>
          <line x1="45" y1="106" x2="75" y2="106" stroke="#2c313d" stroke-width="2"/>
          <line x1="45" y1="115" x2="75" y2="115" stroke="#2c313d" stroke-width="2"/>
          <text x="60" y="48" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="25" font-weight="900" fill="#ffffff">${letters[0]}</text>
          <text x="60" y="79" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="25" font-weight="900" fill="#ffffff">${letters[1]}</text>
          <text x="60" y="110" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="25" font-weight="900" fill="#ffffff">${letters[2]}</text>
        </g>
      </svg>`;
    }

    if (fam === "NAM") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}nh" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${on ? "#5b3df5" : "#2f2454"}"/><stop offset="100%" stop-color="${on ? "#9354ff" : "#44306e"}"/></linearGradient>
        </defs>
        <g opacity="${dim}">
          <!-- Chrome side jacks matching GP-200 hardware chain -->
          <rect x="11" y="60" width="7" height="18" rx="2" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>
          <rect x="102" y="60" width="7" height="18" rx="2" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>
          <!-- NAM VST inspired GP-200 dark obsidian block with iconic purple header -->
          <rect x="17" y="12" width="86" height="116" rx="13" fill="#13141d" stroke="${on ? "#8b5cf6" : "#475569"}" stroke-width="2.2"/>
          <!-- Violet NAM VST header + wave crest -->
          <rect x="21" y="16" width="78" height="30" rx="9" fill="url(#${uid}nh)"/>
          <path d="M27 31 Q32 21 37 31 T47 31" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
          <text x="72" y="36.5" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="17" font-weight="900" fill="#ffffff" letter-spacing="0.8">NAM</text>
          <!-- Model loader slot -->
          <rect x="23" y="52" width="74" height="16" rx="4" fill="#08090e" stroke="#3b2f6e" stroke-width="1.2"/>
          <rect x="28" y="58.5" width="42" height="3" rx="1.5" fill="${on ? "#a78bfa" : "#475569"}"/>
          <circle cx="88" cy="60" r="3" fill="${on ? "#4ade80" : "#334155"}"/>
          <!-- 3 Iconic NAM VST circular ring-arc knobs -->
          ${namArcKnob(35, 95, 7.6, 0.62, on ? "#7c5cff" : "#475569")}
          ${namArcKnob(60, 95, 7.6, 0.50, on ? "#a78bfa" : "#475569")}
          ${namArcKnob(85, 95, 7.6, 0.74, on ? "#7c5cff" : "#475569")}
          <!-- Subtle neural label footer -->
          <text x="60" y="120" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.8" font-weight="700" fill="${on ? "#c4b5fd" : "#64748b"}" letter-spacing="1">NEURAL AMP</text>
        </g>
      </svg>`;
    }

    // Authentic GP-200 Boss-style stomp tiles with exact firmware RGB colors & emblems
    const PAL = {
      PRE: { top: "#3b98ff", bot: "#186ce8", pad: "#2680fa", rim: "#7cc0ff", fg: "#ffffff", sym: "#9cd0ff" },
      DST: { top: "#ff3856", bot: "#c9122e", pad: "#ed2442", rim: "#ff788d", fg: "#ffffff", sym: "#8f0c20" },
      NR:  { top: "#eceff4", bot: "#b4bac6", pad: "#d6dbe3", rim: "#ffffff", fg: "#333842", sym: "#6b7280" },
      EQ:  { top: "#3cf5b5", bot: "#0ec282", pad: "#1fe09c", rim: "#8effd8", fg: "#ffffff", sym: "#0a4f36" },
      MOD: { top: "#3cd6ff", bot: "#0e9fd9", pad: "#1ebdf2", rim: "#8ce8ff", fg: "#ffffff", sym: "#0b5e85" },
      DLY: { top: "#ff3d96", bot: "#bf1261", pad: "#e6247c", rim: "#ff85bd", fg: "#ffffff", sym: "#850a42" },
      RVB: { top: "#ffac36", bot: "#de6d06", pad: "#f78d19", rim: "#ffd080", fg: "#ffffff", sym: "#b85506" },
    };
    const c = PAL[fam] || PAL.DST;
    const topC = on ? c.top : "#3d424d";
    const botC = on ? c.bot : "#1e2128";
    const padC = on ? c.pad : "#2a2e37";
    const fgC  = on ? c.fg  : "#9ca3af";
    const symC = on ? c.sym : "#6b7280";

    let glyph = "";
    if (fam === "PRE") {
      glyph = `<circle cx="60" cy="44" r="18" fill="${symC}" opacity="0.88"/>
               <rect x="57" y="28" width="6" height="17" rx="3" fill="#ffffff"/>`;
    } else if (fam === "DST") {
      glyph = `<path d="M27 46 L32 30 L37 54 L42 29 L46 53 L51 35 L55 49 L60 28 L65 55 L70 33 L75 51 L80 31 L85 52 L92 43" fill="none" stroke="${symC}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (fam === "NR") {
      glyph = `<path d="M26 44 L31 35 L35 53 L39 28 L43 56 L47 34 L51 50 L55 41 L60 44 H93" fill="none" stroke="${symC}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (fam === "EQ") {
      glyph = `<rect x="37" y="27" width="4.5" height="34" rx="2.2" fill="#18221e"/>
               <rect x="34" y="34" width="10.5" height="9" rx="2.5" fill="#ffffff" stroke="#18221e" stroke-width="1"/>
               <rect x="57.75" y="27" width="4.5" height="34" rx="2.2" fill="#18221e"/>
               <rect x="54.75" y="45" width="10.5" height="9" rx="2.5" fill="#ffffff" stroke="#18221e" stroke-width="1"/>
               <rect x="78.5" y="27" width="4.5" height="34" rx="2.2" fill="#18221e"/>
               <rect x="75.5" y="36" width="10.5" height="9" rx="2.5" fill="#ffffff" stroke="#18221e" stroke-width="1"/>`;
    } else if (fam === "MOD") {
      glyph = `<path d="M27 44 Q33 25 39 44 T51 44 T63 44 T75 44 T87 44 T93 44" fill="none" stroke="${symC}" stroke-width="2.8" stroke-linecap="round"/>`;
    } else if (fam === "DLY") {
      glyph = `<line x1="34" y1="53" x2="34" y2="39" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>
               <line x1="44" y1="53" x2="44" y2="37" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>
               <line x1="54" y1="53" x2="54" y2="35" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>
               <line x1="64" y1="53" x2="64" y2="32" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>
               <line x1="74" y1="53" x2="74" y2="29" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>
               <line x1="84" y1="53" x2="84" y2="27" stroke="${symC}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (fam === "RVB") {
      glyph = `<circle cx="60" cy="43" r="5" fill="none" stroke="${symC}" stroke-width="2.4"/>
               <path d="M49 35 A14 14 0 0 0 49 51 M71 35 A14 14 0 0 1 71 51 M41 30 A22 22 0 0 0 41 56 M79 30 A22 22 0 0 1 79 56 M33 26 A30 30 0 0 0 33 60 M87 26 A30 30 0 0 1 87 60" fill="none" stroke="${symC}" stroke-width="2.2" stroke-linecap="round"/>`;
    }

    return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${topC}"/><stop offset="100%" stop-color="${botC}"/></linearGradient>
      </defs>
      <g opacity="${dim}">
        <!-- Authentic GP-200 chrome side jacks -->
        <rect x="12" y="60" width="7" height="18" rx="2" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>
        <rect x="101" y="60" width="7" height="18" rx="2" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>
        <!-- Glossy Boss-style stomp chassis -->
        <rect x="18" y="12" width="84" height="116" rx="14" fill="url(#${uid}b)" stroke="${on ? c.rim : "#475569"}" stroke-width="1.8"/>
        <!-- Upper graphic section -->
        ${glyph}
        <!-- Raised Boss-style lower footswitch pad with specular top edge -->
        <rect x="21" y="69" width="78" height="53" rx="10" fill="${padC}" stroke="rgba(255,255,255,0.34)" stroke-width="1.3"/>
        <line x1="29" y1="71" x2="91" y2="71" stroke="rgba(255,255,255,0.52)" stroke-width="1.4" stroke-linecap="round"/>
        <text x="60" y="106" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="${fam.length === 2 ? 29 : 25}" font-weight="900" fill="${fgC}" letter-spacing="0.4">${fam}</text>
      </g>
    </svg>`;
  }

  const _shortPlate = (s, n = 9) => String(s || "").replace(/[&<>]/g, "").trim().slice(0, n).toUpperCase();

  /* ---- NEW STYLE 2: RACK 19" STUDIO ---- */
  function renderRack19(ef) {
    const isNam = ef.familyName === "NAM";
    const col = isNam ? "#8b5cf6" : (FAMILY_HEX[ef.familyName] || "#38bdf8");
    const on = !!ef.enabled;
    const plate = _shortPlate(ef.algorithmName || ef.familyName, 10);
    const uid = `rk_${ef.familyName || "X"}_${ef.module ?? 0}_${ef.family ?? 0}`;
    return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${isNam ? "#1d1a2e" : "#272b35"}"/><stop offset="100%" stop-color="#101219"/>
        </linearGradient>
      </defs>
      <rect x="6" y="22" width="108" height="96" rx="8" fill="url(#${uid}bg)" stroke="${on ? col : "#3f4654"}" stroke-width="2"/>
      <!-- Rack mount ears & screws -->
      <rect x="10" y="26" width="8" height="88" rx="2" fill="#0b0d12"/>
      <rect x="102" y="26" width="8" height="88" rx="2" fill="#0b0d12"/>
      <circle cx="14" cy="36" r="2.2" fill="#94a3b8"/><circle cx="14" cy="104" r="2.2" fill="#94a3b8"/>
      <circle cx="106" cy="36" r="2.2" fill="#94a3b8"/><circle cx="106" cy="104" r="2.2" fill="#94a3b8"/>
      <!-- Backlit LED VU / NAM Model display -->
      <rect x="23" y="32" width="74" height="26" rx="4" fill="#07090e" stroke="${isNam ? "#4c368a" : "#2d3340"}" stroke-width="1"/>
      ${isNam ? `<path d="M27 42 Q31 35 35 42 T43 42" fill="none" stroke="${on ? "#a78bfa" : "#64748b"}" stroke-width="1.6" stroke-linecap="round"/>` : ""}
      <text x="${isNam ? 68 : 60}" y="44" text-anchor="middle" font-family="Space Mono, monospace" font-size="8.5" font-weight="800" fill="${on ? col : "#64748b"}">${ef.familyName}</text>
      <rect x="28" y="49" width="64" height="4" rx="2" fill="#1e2430"/>
      <rect x="28" y="49" width="${on ? 46 : 10}" height="4" rx="2" fill="${on ? col : "#475569"}"/>
      <!-- 3 recessed rack knobs (NAM uses VST ring-arc knobs) -->
      ${isNam
        ? `${namArcKnob(35, 80, 7.4, 0.58, on ? "#8b5cf6" : "#475569")}${namArcKnob(60, 80, 7.4, 0.50, on ? "#a78bfa" : "#475569")}${namArcKnob(85, 80, 7.4, 0.72, on ? "#8b5cf6" : "#475569")}`
        : `<circle cx="34" cy="79" r="9" fill="#0c0e14" stroke="#64748b" stroke-width="1.5"/><line x1="34" y1="79" x2="30" y2="72" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
           <circle cx="60" cy="79" r="9" fill="#0c0e14" stroke="#64748b" stroke-width="1.5"/><line x1="60" y1="79" x2="60" y2="71" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
           <circle cx="86" cy="79" r="9" fill="#0c0e14" stroke="#64748b" stroke-width="1.5"/><line x1="86" y1="79" x2="91" y2="73" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>`}
      <text x="60" y="106" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.8" font-weight="700" fill="#cbd5e1">${plate}</text>
    </svg>`;
  }

  /* ---- NEW STYLE 3: NEÓN WIREFRAME ---- */
  function renderNeonWire(ef) {
    const isNam = ef.familyName === "NAM";
    const col = isNam ? "#8b5cf6" : (FAMILY_HEX[ef.familyName] || "#06b6d4");
    const on = !!ef.enabled;
    const stroke = on ? col : "#475569";
    const plate = _shortPlate(ef.algorithmName || ef.familyName, 9);
    return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
      <rect x="18" y="12" width="84" height="116" rx="15" fill="#05070b" stroke="${stroke}" stroke-width="${on ? "2.6" : "1.6"}"/>
      ${on ? `<rect x="22" y="16" width="76" height="108" rx="12" fill="none" stroke="${stroke}" stroke-opacity="0.32" stroke-width="3.5"/>` : ""}
      ${isNam
        ? `<path d="M34 32 Q42 20 50 32 T66 32 T86 32" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
           <rect x="26" y="42" width="68" height="14" rx="4" fill="none" stroke="${stroke}" stroke-width="1.4" opacity="0.8"/>
           <text x="60" y="51.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.2" font-weight="700" fill="${stroke}">${plate}</text>
           <text x="60" y="79" text-anchor="middle" font-family="Space Mono, monospace" font-size="16" font-weight="900" fill="${stroke}" letter-spacing="1.4">NAM</text>
           ${namArcKnob(36, 102, 6.2, 0.6, stroke, "#05070b")}${namArcKnob(60, 102, 6.2, 0.5, stroke, "#05070b")}${namArcKnob(84, 102, 6.2, 0.75, stroke, "#05070b")}`
        : `<circle cx="60" cy="27" r="4" fill="${on ? col : "none"}" stroke="${stroke}" stroke-width="1.6"/>
           <circle cx="40" cy="52" r="8" fill="none" stroke="${stroke}" stroke-width="1.8"/><line x1="40" y1="52" x2="36" y2="46" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>
           <circle cx="80" cy="52" r="8" fill="none" stroke="${stroke}" stroke-width="1.8"/><line x1="80" y1="52" x2="85" y2="47" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>
           <text x="60" y="83" text-anchor="middle" font-family="Space Mono, monospace" font-size="16" font-weight="900" fill="${stroke}" letter-spacing="1.2">${ef.familyName}</text>
           <text x="60" y="96" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.2" font-weight="700" fill="${stroke}" opacity="0.75">${plate}</text>
           <circle cx="60" cy="112" r="7.5" fill="none" stroke="${stroke}" stroke-width="2"/>
           <circle cx="60" cy="112" r="2.6" fill="${on ? col : "none"}"/>`}
    </svg>`;
  }

  /* ---- NEW STYLE 4: BOUTIQUE MADERA ---- */
  function renderBoutiqueWood(ef) {
    const isNam = ef.familyName === "NAM";
    const col = isNam ? "#7c5cff" : (FAMILY_HEX[ef.familyName] || "#d97706");
    const on = !!ef.enabled;
    const plate = _shortPlate(ef.algorithmName || ef.familyName, 9);
    return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
      <!-- Warm walnut wood side cheeks -->
      <rect x="13" y="14" width="11" height="112" rx="4" fill="#6b3e1f" stroke="#3b1f0e" stroke-width="1.4"/>
      <rect x="96" y="14" width="11" height="112" rx="4" fill="#6b3e1f" stroke="#3b1f0e" stroke-width="1.4"/>
      <!-- Vintage cream faceplate -->
      <rect x="22" y="12" width="76" height="116" rx="9" fill="#efe4cf" stroke="#a68a64" stroke-width="1.8"/>
      <rect x="27" y="18" width="66" height="44" rx="6" fill="${isNam ? "#1c182c" : "#2c241d"}"/>
      ${isNam
        ? `<path d="M34 31 Q40 22 46 31 T58 31" fill="none" stroke="#a78bfa" stroke-width="1.8" stroke-linecap="round"/>
           <circle cx="83" cy="29" r="3.4" fill="${on ? "#4ade80" : "#475569"}" stroke="#e7d7bc" stroke-width="1"/>
           ${namArcKnob(42, 48, 6.2, 0.58, "#8b5cf6", "#151221")}${namArcKnob(60, 48, 6.2, 0.50, "#a78bfa", "#151221")}${namArcKnob(78, 48, 6.2, 0.72, "#8b5cf6", "#151221")}`
        : `<circle cx="60" cy="28" r="4" fill="${on ? "#ef4444" : "#57483d"}" stroke="#e7d7bc" stroke-width="1.2"/>
           <circle cx="43" cy="46" r="8" fill="#d4af37" stroke="#4a3812" stroke-width="1.4"/><line x1="43" y1="46" x2="39" y2="40" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>
           <circle cx="77" cy="46" r="8" fill="#d4af37" stroke="#4a3812" stroke-width="1.4"/><line x1="77" y1="46" x2="82" y2="41" stroke="#1c1917" stroke-width="1.8" stroke-linecap="round"/>`}
      <text x="60" y="80" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="15" font-weight="900" fill="#2c241d" letter-spacing="0.8">${ef.familyName}</text>
      <rect x="31" y="85" width="58" height="3.2" rx="1.6" fill="${on ? col : "#9ca3af"}"/>
      <text x="60" y="99" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="#57483d">${plate}</text>
      <circle cx="60" cy="113" r="8.5" fill="#94a3b8" stroke="#475569" stroke-width="1.4"/>
      <circle cx="60" cy="113" r="4.5" fill="#f8fafc"/>
    </svg>`;
  }

  /* ==================== REAL-WORLD HARDWARE SKIN ENGINE (ALL BLOCK STYLES) ==================== */
  function resolveRealHardwareSpec(ef) {
    const fam = ef.familyName || "DST";
    const n = `${ef.algorithmName || ""} ${ef.realModel || ""} ${ef.basedOn || ""}`.toLowerCase();
    const plate = _shortPlate(ef.algorithmName || fam, 10);

    // Helper for knob layouts
    const kRow2 = (y = 42) => [{ x: 40, y, r: 8.5, p: 0 }, { x: 80, y, r: 8.5, p: 1 }];
    const kRow3 = (y = 40) => [{ x: 34, y, r: 7.2, p: 0 }, { x: 60, y, r: 7.2, p: 1 }, { x: 86, y, r: 7.2, p: 2 }];
    const kTri  = (y1 = 38, y2 = 58) => [{ x: 36, y: y1, r: 7.6, p: 0 }, { x: 84, y: y1, r: 7.6, p: 1 }, { x: 60, y: y2, r: 7.6, p: 2 }];
    const kQuad = (y1 = 36, y2 = 57) => [{ x: 37, y: y1, r: 6.8, p: 0 }, { x: 83, y: y1, r: 6.8, p: 1 }, { x: 37, y: y2, r: 6.8, p: 2 }, { x: 83, y: y2, r: 6.8, p: 3 }];
    const kFive = () => [
      { x: 31, y: 40, r: 5.8, p: 0 }, { x: 60, y: 40, r: 5.8, p: 1 }, { x: 89, y: 40, r: 5.8, p: 2 },
      { x: 42, y: 61, r: 5.8, p: 3 }, { x: 78, y: 61, r: 5.8, p: 4 },
    ];
    const kAmp6 = (y = 92) => [
      { x: 22, y, r: 4.5, p: 0 }, { x: 37, y, r: 4.5, p: 1 }, { x: 52, y, r: 4.5, p: 2 },
      { x: 67, y, r: 4.5, p: 3 }, { x: 82, y, r: 4.5, p: 4 }, { x: 97, y, r: 4.5, p: 5 },
    ];

    if (fam === "NAM") {
      return {
        kind: "nam", badge: "NAM", plate: _shortPlate((ef.algorithmName || "NAM").replace(/^NAM\s*\d+\s*·\s*/i, ""), 11),
        body: "#151422", face: "#5b3df5", accent: "#a78bfa", text: "#ffffff",
        knobs: [{ x: 28, y: 88, r: 6.5, p: 0 }, { x: 49, y: 88, r: 6.5, p: 1 }, { x: 71, y: 88, r: 6.5, p: 2 }, { x: 92, y: 88, r: 6.5, p: 3 }],
        toggles: [{ x: 94, y: 31 }], footswitch: "none", oled: true,
      };
    }

    if (fam === "WAH" || fam === "VOL") {
      const isWah = fam === "WAH";
      return {
        kind: "rocker", isWah, badge: isWah ? "WAH" : "VOL", plate,
        body: isWah ? "#18181b" : "#cbd5e1", face: isWah ? "#27272a" : "#94a3b8",
        accent: isWah ? "#eab308" : "#38bdf8", text: isWah ? "#fef08a" : "#0f172a",
        knobs: isWah ? [{ x: 95, y: 42, r: 5.2, p: 0 }] : [{ x: 95, y: 42, r: 5.2, p: 0 }],
        toggles: isWah ? [{ x: 60, y: 24 }] : [], footswitch: "rocker",
      };
    }

    if (fam === "EQ") {
      return {
        kind: "eq", badge: "EQ", plate,
        body: /mxr|10/.test(n) ? "#18181b" : "#e2e8f0", face: "#0f172a",
        accent: "#38bdf8", text: /mxr|10/.test(n) ? "#f8fafc" : "#0f172a",
        faders: 6, knobs: [], toggles: [], footswitch: /mxr|10/.test(n) ? "stomp" : "boss",
      };
    }

    if (fam === "CAB") {
      const cones = /4x12|4x10|1960|mesa|rect|green|v30/.test(n) ? 4 : (/2x12|2x10|twin|ac30|jc/.test(n) ? 2 : 1);
      const isTweed = /tweed|bassman|champ|deluxe/.test(n);
      const isOrange = /orange|orng|ppc/.test(n);
      const isVox = /vox|ac|match/.test(n);
      return {
        kind: "cab", cones, badge: `${cones}x12`, plate,
        body: isOrange ? "#c2410c" : (isTweed ? "#926c35" : (isVox ? "#291a1d" : "#181a20")),
        face: isTweed ? "#b58b4c" : (isVox ? "#3a2228" : "#111318"),
        accent: isOrange ? "#fdba74" : (isTweed ? "#fde047" : "#f59e0b"),
        text: "#f8fafc", knobs: [{ x: 96, y: 112, r: 4.8, p: 0 }], toggles: [], footswitch: "none",
      };
    }

    if (fam === "AMP") {
      if (/match|dc30|ch30|club/.test(n))
        return { kind: "amp", grille: "diamond", badge: "DC30", plate, body: "#1f1d24", face: "#d6c7a9", accent: "#f59e0b", text: "#18181b", knobStyle: "chicken", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
      if (/vox|ac\s?15|ac\s?30|top boost/.test(n))
        return { kind: "amp", grille: "diamond", badge: "AC30", plate, body: "#24171a", face: "#7f1d1d", accent: "#fca5a5", text: "#fef2f2", knobStyle: "chicken", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
      if (/tweed|bassman|champ|deluxe|59/.test(n))
        return { kind: "amp", grille: "tweed", badge: "TWEED", plate, body: "#8c652c", face: "#d4d4d8", accent: "#fde047", text: "#18181b", knobStyle: "chicken", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }], footswitch: "none" };
      if (/twin|black|princ|vibr|us |fend|clean|super/.test(n))
        return { kind: "amp", grille: "silver", badge: "TWIN", plate, body: "#141821", face: "#cbd5e1", accent: "#38bdf8", text: "#0f172a", knobStyle: "skirted", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
      if (/uk|jcm|plexi|800|900|brit|lead|mar|jtm|jubilee|dsl/.test(n))
        return { kind: "amp", grille: "mesh", badge: "BRIT", plate, body: "#14161c", face: "#d4a744", accent: "#facc15", text: "#14161c", knobStyle: "gold", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
      if (/orange|orng|rocker|terror/.test(n))
        return { kind: "amp", grille: "mesh", badge: "ORNG", plate, body: "#c2410c", face: "#f8fafc", accent: "#fb923c", text: "#18181b", knobStyle: "skirted", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
      if (/rect|dual|mesa|mark|solo|cali|boog/.test(n))
        return { kind: "amp", grille: "treadplate", badge: "RECTO", plate, body: "#18181b", face: "#52525b", accent: "#ef4444", text: "#fafafa", knobStyle: "chrome", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }, { x: 48, y: 110 }], footswitch: "none" };
      return { kind: "amp", grille: "mesh", badge: "AMP", plate, body: "#161a24", face: "#334155", accent: "#f87171", text: "#f8fafc", knobStyle: "skirted", knobs: kAmp6(92), toggles: [{ x: 24, y: 110 }, { x: 36, y: 110 }], footswitch: "none" };
    }

    if (fam === "DST") {
      if (/scream|green|ts|808|9\b|tube/.test(n))
        return { kind: "stomp", badge: "TS-9", plate, body: "#166534", face: "#14532d", accent: "#4ade80", text: "#dcfce7", knobs: kTri(36, 55), toggles: [], footswitch: "ts-pad" };
      if (/klon|cent|gold|horse|myth|taur/.test(n))
        return { kind: "stomp", badge: "KLON", plate, body: "#a17d35", face: "#7c5c1f", accent: "#fde047", text: "#fef9c3", knobStyle: "oxblood", knobs: kRow3(39), toggles: [], footswitch: "stomp" };
      if (/blue|bd|blues/.test(n))
        return { kind: "stomp", badge: "BD-2", plate, body: "#1d4ed8", face: "#1e3a8a", accent: "#93c5fd", text: "#dbeafe", knobs: kTri(35, 53), toggles: [], footswitch: "boss" };
      if (/rat|mouse|rodent|darktale/.test(n))
        return { kind: "stomp", badge: "RAT", plate, body: "#18181b", face: "#27272a", accent: "#f4f4f5", text: "#fafafa", knobs: kRow3(38), toggles: [{ x: 60, y: 60 }], footswitch: "stomp" };
      if (/muff|fuzz|pi\b|face|bender|velvet/.test(n))
        return { kind: "stomp", badge: "MUFF", plate, body: "#3f3f46", face: "#18181b", accent: "#ef4444", text: "#ffffff", knobs: kRow3(38), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      if (/ocd|obsess|force|white|clean|tim|bb/.test(n))
        return { kind: "stomp", badge: "OCD", plate, body: "#e2e8f0", face: "#cbd5e1", accent: "#0f172a", text: "#0f172a", knobs: kTri(35, 55), toggles: [{ x: 60, y: 37 }], footswitch: "stomp" };
      if (/ds|dist|orange|crunch|satch|shred/.test(n))
        return { kind: "stomp", badge: "DS-1", plate, body: "#ea580c", face: "#9a3412", accent: "#fdba74", text: "#fff7ed", knobs: kTri(35, 53), toggles: [], footswitch: "boss" };
      if (/metal|chug|zone|hell|core|modern|evil|revv|diezel/.test(n))
        return { kind: "stomp", badge: "MTL", plate, body: "#11131a", face: "#1e1b29", accent: "#ef4444", text: "#fecaca", knobs: kQuad(35, 56), toggles: [{ x: 60, y: 46 }], footswitch: "stomp" };
      if (/yellow|sd|super|od/.test(n))
        return { kind: "stomp", badge: "SD-1", plate, body: "#ca8a04", face: "#854d0e", accent: "#fef08a", text: "#fefce8", knobs: kTri(35, 53), toggles: [], footswitch: "boss" };
      return { kind: "stomp", badge: "DRV", plate, body: "#b45309", face: "#78350f", accent: "#fbbf24", text: "#fef3c7", knobs: kTri(36, 55), toggles: [{ x: 60, y: 36 }], footswitch: "stomp" };
    }

    if (fam === "DLY") {
      if (/time|stry|dual|multi|ping|slap|dig/.test(n))
        return { kind: "stomp", badge: "DLY", plate, body: "#1e293b", face: "#0f172a", accent: "#38bdf8", text: "#e0f2fe", knobs: kFive(), toggles: [{ x: 60, y: 23 }], footswitch: "dual", oled: true };
      if (/tape|echo|space|re-/.test(n))
        return { kind: "stomp", badge: "TAPE", plate, body: "#14532d", face: "#052e16", accent: "#86efac", text: "#dcfce7", knobs: kQuad(36, 57), toggles: [{ x: 60, y: 46 }], footswitch: "dual" };
      if (/carbon|analog|dm/.test(n))
        return { kind: "stomp", badge: "ANLG", plate, body: "#164e63", face: "#083344", accent: "#67e8f9", text: "#ecfeff", knobs: kRow3(39), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      return { kind: "stomp", badge: "DD", plate, body: "#e2e8f0", face: "#cbd5e1", accent: "#0284c7", text: "#0f172a", knobs: kQuad(34, 53), toggles: [], footswitch: "boss" };
    }

    if (fam === "RVB") {
      if (/sky|cloud|shim|bloom|church|amb/.test(n))
        return { kind: "stomp", badge: "SKY", plate, body: "#1d4ed8", face: "#1e3a8a", accent: "#93c5fd", text: "#eff6ff", knobs: kFive(), toggles: [{ x: 60, y: 23 }], footswitch: "dual", oled: true };
      if (/spring|holy|grail/.test(n))
        return { kind: "stomp", badge: "SPRG", plate, body: "#cbd5e1", face: "#94a3b8", accent: "#2563eb", text: "#0f172a", knobs: kRow2(41), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      return { kind: "stomp", badge: "RV-6", plate, body: "#0f766e", face: "#134e4a", accent: "#5eead4", text: "#f0fdfa", knobs: kQuad(34, 53), toggles: [], footswitch: "boss" };
    }

    if (fam === "MOD") {
      if (/phase|90|script/.test(n))
        return { kind: "stomp", badge: "PH90", plate, body: "#ea580c", face: "#c2410c", accent: "#fed7aa", text: "#fff7ed", knobs: [{ x: 60, y: 44, r: 12, p: 0 }], toggles: [{ x: 85, y: 30 }], footswitch: "stomp" };
      if (/chorus|ce-|clone|dim/.test(n))
        return { kind: "stomp", badge: "CE-2", plate, body: "#0284c7", face: "#0369a1", accent: "#bae6fd", text: "#f0f9ff", knobs: kRow2(40), toggles: [{ x: 60, y: 55 }], footswitch: "boss" };
      if (/flang|mistress|jet/.test(n))
        return { kind: "stomp", badge: "FLNG", plate, body: "#6d28d9", face: "#4c1d95", accent: "#ddd6fe", text: "#f5f3ff", knobs: kRow3(39), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      if (/trem|vibe|rotary|uni/.test(n))
        return { kind: "stomp", badge: "TREM", plate, body: "#047857", face: "#064e3b", accent: "#6ee7b7", text: "#ecfdf5", knobs: kRow3(39), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      return { kind: "stomp", badge: "MOD", plate, body: "#7c3aed", face: "#5b21b6", accent: "#c4b5fd", text: "#f5f3ff", knobs: kTri(36, 55), toggles: [{ x: 60, y: 36 }], footswitch: "stomp" };
    }

    if (fam === "PRE") {
      if (/comp|dyna|ross|opt|sust/.test(n))
        return { kind: "stomp", badge: "COMP", plate, body: "#dc2626", face: "#991b1b", accent: "#fca5a5", text: "#fef2f2", knobs: kRow2(41), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      if (/pitch|oct|pog|wham|harm/.test(n))
        return { kind: "stomp", badge: "OCT", plate, body: "#be123c", face: "#881337", accent: "#fda4af", text: "#fff1f2", knobs: kRow3(39), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
      return { kind: "stomp", badge: "PRE", plate, body: "#b45309", face: "#78350f", accent: "#fde68a", text: "#fffbeb", knobs: kRow2(41), toggles: [{ x: 60, y: 58 }], footswitch: "stomp" };
    }

    // NR / Gate
    return {
      kind: "stomp", badge: "GATE", plate, body: "#334155", face: "#1e293b", accent: "#38bdf8", text: "#f1f5f9",
      knobs: kRow2(41), toggles: [{ x: 60, y: 58 }], footswitch: "stomp",
    };
  }

  function renderRealHardwarePedal(ef, mode = "realistic") {
    const spec = resolveRealHardwareSpec(ef);
    const on = !!ef.enabled;
    const uid = `rh_${mode}_${ef.module ?? 0}_${ef.family ?? 0}_${ef.ordinal ?? 0}`;

    // Theme adaptation per block style while preserving 100% of real hardware knobs, toggles, faders & footswitches
    const isWire = mode === "neon-wire" || mode === "blueprint";
    const isWood = mode === "boutique-wood";
    const isRack = mode === "rack-19";
    const isMonoLight = mode === "mono-light";
    const isMonoDark = mode === "mono-dark";
    const isFlat = mode === "helix-flat";

    const accent = on ? spec.accent : "#64748b";
    let bodyFill = spec.body;
    let faceFill = spec.face;
    let strokeCol = on ? accent : "#3f4654";
    let textCol = spec.text;
    if (isWire) {
      bodyFill = mode === "blueprint" ? "#081221" : "#05070b";
      faceFill = "none";
      textCol = on ? accent : "#64748b";
    } else if (isWood) {
      bodyFill = "#efe4cf";
      faceFill = spec.body;
      strokeCol = "#a68a64";
      textCol = "#2c241d";
    } else if (isRack) {
      bodyFill = "#181c24";
      faceFill = "#0f1218";
      textCol = "#e2e8f0";
    } else if (isMonoDark) {
      bodyFill = "#0e0e0e";
      faceFill = "#181818";
      strokeCol = on ? "#f2f2f2" : "#333333";
      textCol = "#f2f2f2";
    } else if (isMonoLight) {
      bodyFill = "#ffffff";
      faceFill = "#f1f1f1";
      strokeCol = on ? "#0b0b0b" : "#b8b8b8";
      textCol = "#0b0b0b";
    } else if (isFlat) {
      bodyFill = "#14161c";
      faceFill = "#1c202a";
      textCol = "#f8fafc";
    }

    const drawKnob = (k) => {
      const val = normParam(ef, k.p, 0.5);
      const deg = -135 + val * 270;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x2 = k.x + (k.r - 1.6) * Math.cos(rad);
      const y2 = k.y + (k.r - 1.6) * Math.sin(rad);
      const kFill = isWire ? "none" : (spec.knobStyle === "oxblood" ? "#5c1620" : (spec.knobStyle === "gold" ? "#d4af37" : (spec.knobStyle === "chrome" ? "#cbd5e1" : (isWood ? "#d4af37" : "#111318"))));
      const kStroke = isWire ? strokeCol : "rgba(255,255,255,0.45)";
      const ptrCol = isWire ? strokeCol : (spec.knobStyle === "gold" || spec.knobStyle === "chrome" || isWood ? "#111318" : "#ffffff");
      return `
        <circle cx="${k.x}" cy="${k.y}" r="${k.r + 1.2}" fill="rgba(0,0,0,0.35)"/>
        <circle cx="${k.x}" cy="${k.y}" r="${k.r}" fill="${kFill}" stroke="${kStroke}" stroke-width="1.2"/>
        <line x1="${k.x}" y1="${k.y}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ptrCol}" stroke-width="1.7" stroke-linecap="round"/>
      `;
    };

    const drawToggle = (t) => `
      <circle cx="${t.x}" cy="${t.y}" r="3.4" fill="${isWire ? "none" : "#94a3b8"}" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1"/>
      <line x1="${t.x}" y1="${t.y}" x2="${t.x}" y2="${on ? t.y - 4.2 : t.y + 4.2}" stroke="${isWire ? strokeCol : "#f8fafc"}" stroke-width="2" stroke-linecap="round"/>
    `;

    const drawFootswitch = () => {
      if (spec.footswitch === "boss") {
        return `
          <rect x="24" y="88" width="72" height="34" rx="6" fill="${isWire ? "none" : "#111318"}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.2)"}" stroke-width="1.4"/>
          <line x1="30" y1="95" x2="90" y2="95" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1.2"/>
          <circle cx="60" cy="117" r="3" fill="${isWire ? "none" : "#cbd5e1"}" stroke="${isWire ? strokeCol : "#475569"}" stroke-width="1"/>
        `;
      }
      if (spec.footswitch === "ts-pad") {
        return `
          <rect x="34" y="92" width="52" height="28" rx="4" fill="${isWire ? "none" : "#111318"}" stroke="${isWire ? strokeCol : "#4ade80"}" stroke-width="1.2"/>
          <line x1="40" y1="101" x2="80" y2="101" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1.4"/>
          <line x1="40" y1="109" x2="80" y2="109" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1.4"/>
        `;
      }
      if (spec.footswitch === "dual") {
        return `
          <circle cx="38" cy="109" r="8" fill="${isWire ? "none" : "#94a3b8"}" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1.4"/><circle cx="38" cy="109" r="3.6" fill="${isWire ? (on ? accent : "none") : "#f8fafc"}"/>
          <circle cx="82" cy="109" r="8" fill="${isWire ? "none" : "#94a3b8"}" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="1.4"/><circle cx="82" cy="109" r="3.6" fill="${isWire ? "none" : "#f8fafc"}"/>
        `;
      }
      if (spec.footswitch === "stomp") {
        return `
          <circle cx="60" cy="108" r="10.5" fill="${isWire ? "none" : "#475569"}" stroke="${isWire ? strokeCol : "#cbd5e1"}" stroke-width="1.4"/>
          <circle cx="60" cy="108" r="6" fill="${isWire ? "none" : "#e2e8f0"}" stroke="${isWire ? strokeCol : "#64748b"}" stroke-width="1"/>
          <circle cx="60" cy="108" r="2.6" fill="${isWire ? (on ? accent : "none") : "#ffffff"}"/>
        `;
      }
      return "";
    };

    const woodCheeks = isWood ? `
      <rect x="9" y="14" width="9" height="112" rx="3" fill="#6b3e1f" stroke="#3b1f0e" stroke-width="1.2"/>
      <rect x="102" y="14" width="9" height="112" rx="3" fill="#6b3e1f" stroke="#3b1f0e" stroke-width="1.2"/>
    ` : "";
    const rackEars = isRack ? `
      <rect x="7" y="18" width="8" height="104" rx="2" fill="#0b0d12" stroke="#334155" stroke-width="1"/>
      <rect x="105" y="18" width="8" height="104" rx="2" fill="#0b0d12" stroke="#334155" stroke-width="1"/>
      <circle cx="11" cy="28" r="2" fill="#94a3b8"/><circle cx="11" cy="112" r="2" fill="#94a3b8"/>
      <circle cx="109" cy="28" r="2" fill="#94a3b8"/><circle cx="109" cy="112" r="2" fill="#94a3b8"/>
    ` : "";

    // Special enclosures: Rocker (WAH / VOL), CAB, AMP, EQ, NAM
    if (spec.kind === "rocker") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        ${woodCheeks}${rackEars}
        <rect x="28" y="10" width="64" height="120" rx="14" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="2"/>
        <rect x="35" y="18" width="50" height="104" rx="9" fill="${faceFill}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.18)"}" stroke-width="1.2"/>
        ${[30, 42, 54, 66, 78, 90, 102].map((y) => `<line x1="41" y1="${y}" x2="79" y2="${y}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.22)"}" stroke-width="2.2" stroke-linecap="round"/>`).join("")}
        <circle cx="60" cy="22" r="3.4" fill="${on ? "#ef4444" : "#334155"}"/>
        ${spec.knobs.map(drawKnob).join("")}
        <text x="60" y="116" text-anchor="middle" font-family="Space Mono, monospace" font-size="8" font-weight="800" fill="${textCol}">${spec.badge}</text>
      </svg>`;
    }

    if (spec.kind === "cab") {
      const coneSvg = spec.cones === 4
        ? [[41, 44], [79, 44], [41, 82], [79, 82]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="15" fill="none" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.22)"}" stroke-width="1.8"/><circle cx="${cx}" cy="${cy}" r="5.5" fill="${isWire ? "none" : "rgba(255,255,255,0.12)"}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.3)"}" stroke-width="1"/>`).join("")
        : spec.cones === 2
        ? [[41, 63], [79, 63]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="16.5" fill="none" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.24)"}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="6" fill="${isWire ? "none" : "rgba(255,255,255,0.12)"}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.3)"}" stroke-width="1"/>`).join("")
        : `<circle cx="60" cy="63" r="26" fill="none" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.25)"}" stroke-width="2.2"/><circle cx="60" cy="63" r="9.5" fill="${isWire ? "none" : "rgba(255,255,255,0.14)"}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.35)"}" stroke-width="1.2"/>`;
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        ${woodCheeks}${rackEars}
        <rect x="14" y="14" width="92" height="112" rx="10" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="2"/>
        <rect x="20" y="22" width="80" height="82" rx="5" fill="${faceFill}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.15)"}" stroke-width="1.2"/>
        ${coneSvg}
        ${spec.knobs.map(drawKnob).join("")}
        <rect x="34" y="109" width="52" height="12" rx="3" fill="${isWire ? "none" : "#0b0d12"}" stroke="${isWire ? strokeCol : accent}" stroke-width="1"/>
        <text x="60" y="117.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="7" font-weight="800" fill="${isWire ? textCol : "#f8fafc"}">${spec.badge} CAB</text>
      </svg>`;
    }

    if (spec.kind === "amp") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        ${woodCheeks}${rackEars}
        <rect x="10" y="16" width="100" height="108" rx="9" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="2"/>
        <!-- Amp Grille -->
        <rect x="16" y="22" width="88" height="54" rx="5" fill="${isWire ? "none" : "#0b0d12"}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.16)"}" stroke-width="1.2"/>
        <text x="60" y="53" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="13" font-weight="900" fill="${on ? accent : "#64748b"}" letter-spacing="1.2">${spec.badge}</text>
        <!-- Control Faceplate -->
        <rect x="16" y="80" width="88" height="38" rx="4" fill="${faceFill}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.22)"}" stroke-width="1.1"/>
        ${spec.knobs.map(drawKnob).join("")}
        ${spec.toggles.map(drawToggle).join("")}
        <circle cx="96" cy="110" r="3.6" fill="${on ? "#ef4444" : "#334155"}" stroke="#000" stroke-width="0.9"/>
        <text x="68" y="113" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.2" font-weight="700" fill="${textCol}">${spec.plate}</text>
      </svg>`;
    }

    if (spec.kind === "eq") {
      const faders = Array.from({ length: spec.faders || 6 }, (_, i) => {
        const x = 28 + i * 12.8;
        const v = normParam(ef, i, 0.5);
        const y = 74 - v * 40;
        return `
          <line x1="${x}" y1="30" x2="${x}" y2="76" stroke="${isWire ? strokeCol : "#334155"}" stroke-width="2.2" stroke-linecap="round"/>
          <rect x="${x - 3.6}" y="${y - 3}" width="7.2" height="6" rx="1.5" fill="${on ? accent : "#64748b"}" stroke="#000" stroke-width="0.8"/>
        `;
      }).join("");
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        ${woodCheeks}${rackEars}
        <rect x="16" y="10" width="88" height="120" rx="12" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="2"/>
        <rect x="22" y="24" width="76" height="58" rx="5" fill="${faceFill}" stroke="${isWire ? strokeCol : "rgba(255,255,255,0.16)"}" stroke-width="1"/>
        <circle cx="60" cy="17" r="3.2" fill="${on ? "#ef4444" : "#334155"}"/>
        ${faders}
        ${drawFootswitch()}
      </svg>`;
    }

    if (spec.kind === "nam") {
      return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
        ${woodCheeks}${rackEars}
        <rect x="10" y="14" width="100" height="112" rx="11" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="2"/>
        <rect x="16" y="20" width="88" height="22" rx="5" fill="${faceFill}" opacity="${on ? 0.92 : 0.35}"/>
        <path d="M22 31 Q26 23 30 31 T38 31" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
        <text x="64" y="34.5" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="12" font-weight="900" fill="#ffffff" letter-spacing="1.4">NAM</text>
        ${spec.toggles.map(drawToggle).join("")}
        <rect x="16" y="48" width="88" height="18" rx="4" fill="#07080d" stroke="${strokeCol}" stroke-width="1"/>
        <text x="60" y="60" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.4" font-weight="700" fill="${on ? "#c4b5fd" : "#64748b"}">${spec.plate}</text>
        ${spec.knobs.map(drawKnob).join("")}
      </svg>`;
    }

    // Standard / Wide Stompbox with exact real-world knobs, toggles, OLED & footswitch
    return `<svg viewBox="0 0 120 140" class="minimal-pedal-svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bodyFill}"/><stop offset="100%" stop-color="${faceFill === "none" ? bodyFill : faceFill}"/>
        </linearGradient>
      </defs>
      ${woodCheeks}${rackEars}
      <rect x="16" y="10" width="88" height="120" rx="13" fill="${isWire || isMonoDark || isMonoLight ? bodyFill : `url(#${uid}g)`}" stroke="${strokeCol}" stroke-width="2"/>
      ${spec.oled ? `<rect x="34" y="16" width="52" height="12" rx="3" fill="#05070b" stroke="${accent}" stroke-width="0.9"/><text x="60" y="24.5" text-anchor="middle" font-family="Space Mono, monospace" font-size="6.2" font-weight="700" fill="${on ? accent : "#64748b"}">${spec.badge}</text>` : `<circle cx="60" cy="19" r="3.4" fill="${on ? "#ef4444" : "#334155"}" stroke="#000" stroke-width="0.8"/>`}
      ${spec.knobs.map(drawKnob).join("")}
      ${spec.toggles.map(drawToggle).join("")}
      <text x="60" y="79" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="10.5" font-weight="900" fill="${textCol}" letter-spacing="0.8">${spec.badge}</text>
      <text x="60" y="87" text-anchor="middle" font-family="Space Mono, monospace" font-size="5.6" font-weight="700" fill="${textCol}" opacity="0.78">${spec.plate}</text>
      ${drawFootswitch()}
    </svg>`;
  }

  function render(ef, mode = "realistic") {
    const P = themePalette(mode);
    if (!ef || ef.isNone) return renderNone(P);
    if (mode === "gp200-hw") return renderGp200Hardware(ef);
    return renderRealistic(ef);
  }

  function skinColor(ef, mode = "realistic") {
    if (!ef || ef.isNone) return "#64748b";
    const fam = ef.familyName || "DST";
    if (mode === "gp200-hw") {
      const HW_GLOW = {
        PRE: "#3b98ff",
        WAH: "#94a3b8",
        DST: "#ff3856",
        AMP: "#c4a775",
        NR:  "#cbd5e1",
        CAB: "#94a3b8",
        EQ:  "#1fe09c",
        MOD: "#3cd6ff",
        DLY: "#ff3d96",
        RVB: "#ffac36",
        VOL: "#94a3b8",
        NAM: "#8b5cf6",
      };
      return HW_GLOW[fam] || "#ff3856";
    }
    const clean = String(ef.algorithmName || "").replace(/^(?:IR|NAM|SnapTone)\s*\d+\s*[·:\-_]?\s*/i, "").trim();
    const n = clean.toLowerCase();
    const empty = !clean || /^(vac[ií]o|empty|none|---|\d+)$/i.test(clean);
    if (fam === "WAH") return "#a855f7";
    if (fam === "VOL") return "#94a3b8";

    const brandGlow = () => {
      if (empty) return null;
      if (/juice|orange|ppc|rockerverb|ad30|terror/.test(n)) return "#f97316";
      if (/tweedy|tweed|bellman|bassman|dumb|dumble|^ac$|om$|jumbo|bird|ga$|mandolin|acoustic|taylor|martin/.test(n)) return "#d9a05b";
      if (/foxy|vox|ac\s?30|ac\s?15|alnico/.test(n)) return "#b91c1c";
      if (/solo|soldano|slo|revolt|revv/.test(n)) return "#a855f7";
      if (/^uk |marshall|1960|greenback|jcm|plexi|flagman|friedman|match|matt|dc\s?30|bad-?kt|bad\s?cat|mini\s?bass|markbass/.test(n)) return "#facc15";
      if (/ev\s?51|evh|5150|6505|dizz|diezel|vh4|j-?120|jc-?120|roland|dark |fender|twin|deluxe|silver|l-?star|lone\s?star|bog\s?blue|ampg|ampeg|svt|h-way|hiwatt|bass\s?pre|darkglass/.test(n)) return "#38bdf8";
      if (/z38|dr\.?\s?z|bog\s?red|eagle|engl|power\s?ld|mess\s?dual|mesa|recto|boogie/.test(n)) return "#ef4444";
      return null;
    };

    if (fam === "NAM") {
      const bg = brandGlow();
      if (bg) return bg;
      const ped = !empty ? resolveCatalogStompSpec({ ...ef, familyName: "DST", algorithmName: clean }, true) : null;
      if (ped) return ped.top || ped.accent || "#8b5cf6";
      return "#8b5cf6";
    }
    if (fam === "AMP") return brandGlow() || "#f59e0b";
    if (fam === "CAB") {
      const bg = brandGlow();
      if (bg) return bg;
      if (/^ir\s*\d+/i.test(ef.algorithmName || "")) return "#38bdf8";
      return "#f59e0b";
    }
    const sp = resolveCatalogStompSpec({ ...ef, algorithmName: clean || ef.algorithmName }, false);
    const darkSet = new Set(["#18181b", "#1c1917", "#1f2937", "#27272a", "#1e1b4b", "#09090b", "#1e3a5f"]);
    return darkSet.has((sp.top || "").toLowerCase()) ? (sp.accent || "#ef4444") : (sp.top || sp.accent || "#ef4444");
  }

  return { render, skinColor };
})();
