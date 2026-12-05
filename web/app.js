/* GP-200 Mod Studio v2 · Linux Frontend (100% Offline Local) */
const UI_ICONS = {
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
  bolt: '<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  eq: '<path d="M3 16c2.5 0 3.5-8 6-8s3.5 10 6 10 3.5-6 6-6"/>',
  hotspot: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4"/><path d="M19.1 4.9a10 10 0 0 1 0 14.2"/><path d="M4.9 19.1a10 10 0 0 1 0-14.2"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  upload: '<path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 19h16"/>',
};
function uiIco(name) {
  return `<svg class="ui-ico" viewBox="0 0 24 24">${UI_ICONS[name] || ""}</svg>`;
}

const FAMILY_ACCENT = {
  PRE: "#3b82f6", WAH: "#8b5cf6", DST: "#f97316", AMP: "#ef4444",
  NR: "#64748b", CAB: "#d97706", EQ: "#22c55e", MOD: "#06b6d4",
  DLY: "#6366f1", RVB: "#14b8a6", VOL: "#94a3b8", NAM: "#f59e0b",
};

/* Exact 20 Live Stage Color Accents (each works in Dark Glass & Light Glass!) */
const THEME_DEFS = [
  { id: "onstage-blue",      name: "Azul Escenario",    sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#1a8cff" },
  { id: "fuego-altar",       name: "Fuego de Altar",    sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#f59e0b" },
  { id: "obsidiana-carmesi", name: "Obsidiana Carmesí", sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#e11d48" },
  { id: "cobalto-nocturno",  name: "Cobalto Nocturno",  sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#3b82f6" },
  { id: "escenario-polar",   name: "Escenario Polar",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#38bdf8" },
  { id: "brasas-vivo",       name: "Brasas del Vivo",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#f97316" },
  { id: "consola-esmeralda", name: "Consola Esmeralda", sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#10b981" },
  { id: "horizonte-neon",    name: "Horizonte Neón",    sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#06b6d4" },
  { id: "acustica-indigo",   name: "Acústica Índigo",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#6366f1" },
  { id: "atmosfera-violeta", name: "Atmósfera Violeta", sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#a855f7" },
  { id: "bruma-nordica",     name: "Bruma Nórdica",     sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#67b7d1" },
  { id: "pergamino-vintage", name: "Pergamino Vintage", sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#d97706" },
  { id: "rosa-neon",         name: "Rosa Neón",         sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#ec4899" },
  { id: "menta-electrica",   name: "Menta Eléctrica",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#2dd4bf" },
  { id: "oro-estudio",       name: "Oro Estudio",       sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#eab308" },
  { id: "lavanda-estelar",   name: "Lavanda Estelar",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#c084fc" },
  { id: "lima-stage",        name: "Lima Stage",        sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#84cc16" },
  { id: "coral-sunset",      name: "Coral Sunset",      sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#fb7185" },
  { id: "turquesa-abismo",   name: "Turquesa Abismo",   sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#14b8a6" },
  { id: "titanio-puro",      name: "Titanio Puro",      sub: "Live Stage", bg: "#0f1113", s1: "#181a1d", fg: "#f5f7fa", red: "#94a3b8" },
];
const VALID_THEMES = THEME_DEFS.map((t) => t.id);
const LEGACY_THEME_MAP = {
  "nux-quicktone": "consola-esmeralda",
  "studio-amber": "fuego-altar",
  "glyph-dark": "obsidiana-carmesi",
  "glyph-color": "cobalto-nocturno",
  "glyph-light": "onstage-blue",
  "gp200-hw": "escenario-polar",
  "line6-helix": "brasas-vivo",
  "neural-qc": "horizonte-neon",
  "boss-bts": "acustica-indigo",
  "cyber-neon": "atmosfera-violeta",
  "nord-frost": "bruma-nordica",
  "boutique-cream": "pergamino-vintage",
  "bosque-profundo": "consola-esmeralda",
  "atardecer-coral": "coral-sunset",
  "medianoche-oro": "oro-estudio",
  "rubi-nocturno": "obsidiana-carmesi",
  "oceano-abismo": "turquesa-abismo",
  "lavanda-suave": "lavanda-estelar",
  "grafito-puro": "titanio-puro",
};

const PANEL_META = {
  preset: { name: "Barra de Preset", sub: "Selector, Nombre, Vol, BPM, TAP, A/B, Guardar" },
  scenes: { name: "Barra de Escenas", sub: "BASE, Escenas A–D, Capturar y .gpscene" },
  chain: { name: "Cadena de Señal", sub: "11 bloques arrastrables, Monitor DSP y Dual Chain" },
  inspector: { name: "Inspector & Perillas", sub: "Pedal grande, Perillas y Ficha Técnica" },
};
const DEFAULT_PANEL_ORDER = ["preset", "scenes", "chain", "inspector"];

const DEFAULT_PREFS = {
  theme: "onstage-blue",
  darkMode: true,
  accent: "",
  knobStyle: "glyph",
  pedalStyle: "realistic",
  font: "grotesk",
  radius: "round",
  density: "normal",
  fitScreen: true,
  showGearInfo: false,
  showScenes: true,
  showDsp: true,
  ambientGlow: false,
  panelOrder: [...DEFAULT_PANEL_ORDER],
  fsColors: ["", "", "", "", "", "", "", ""],
};

function loadUiPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem("gp200_ui_prefs") || "{}");
    const legacyTheme = localStorage.getItem("gp200_theme");
    const merged = { ...DEFAULT_PREFS, ...raw };
    if (!raw.theme && legacyTheme) merged.theme = legacyTheme;
    if (typeof raw.darkMode !== "boolean") {
      merged.darkMode = !(merged.theme === "glyph-light" || merged.theme === "boutique-cream");
    }
    if (LEGACY_THEME_MAP[merged.theme]) merged.theme = LEGACY_THEME_MAP[merged.theme];
    if (!VALID_THEMES.includes(merged.theme)) merged.theme = "onstage-blue";
    merged.accent = "";
    if (!["glyph", "hw", "classic"].includes(merged.knobStyle)) merged.knobStyle = "glyph";
    if (!["realistic", "gp200-hw"].includes(merged.pedalStyle)) merged.pedalStyle = "realistic";
    if (!Array.isArray(merged.fsColors) || merged.fsColors.length !== 8) merged.fsColors = [...DEFAULT_PREFS.fsColors];
    if (
      !Array.isArray(merged.panelOrder) ||
      merged.panelOrder.length !== DEFAULT_PANEL_ORDER.length ||
      !DEFAULT_PANEL_ORDER.every((k) => merged.panelOrder.includes(k))
    ) {
      merged.panelOrder = [...DEFAULT_PANEL_ORDER];
    }
    return merged;
  } catch (_) {
    return { ...DEFAULT_PREFS, panelOrder: [...DEFAULT_PANEL_ORDER], fsColors: [...DEFAULT_PREFS.fsColors] };
  }
}

const initialPrefs = loadUiPrefs();

const state = {
  catalog: null,
  device: null,
  settings: null,
  selectedModule: 3,
  theme: initialPrefs.theme,
  prefs: initialPrefs,
  namSlots: [],
  paramTimers: {},
  eqTimers: {},
  presetCache: {}, // slot -> device snapshot
  sceneCache: {},
  presetNames: {}, // slot -> name
  currentSlot: 0,
  userIrs: [],
  lastIrCurve: [],
  copiedBlock: null,
  undoStack: [],
  redoStack: [],
  abActive: "A",
  abBanks: { A: null, B: null },
  autoSync: true,
  autoSyncTimer: null,
  lastPollFp: null,
  tapTimes: [],
  isDraggingKnob: false,
  uiRevision: 0,
  remoteEnabled: false,
  remoteSyncTimer: null,
};

function isLightTheme() {
  return state.prefs.darkMode === false;
}

function pedalArtMode() {
  if (state.prefs.pedalStyle && state.prefs.pedalStyle !== "auto") return state.prefs.pedalStyle;
  return "realistic";
}

function activeKnobStyle() {
  if (state.prefs.knobStyle && state.prefs.knobStyle !== "auto") return state.prefs.knobStyle;
  return "glyph";
}

function currentAccentHex() {
  try {
    const v = getComputedStyle(document.body).getPropertyValue("--accent").trim();
    if (v) return v;
  } catch (_) {}
  return state.prefs.accent || "#10b981";
}

function saveUiPrefs() {
  localStorage.setItem("gp200_ui_prefs", JSON.stringify(state.prefs));
  localStorage.setItem("gp200_theme", state.prefs.theme);
}

function updateThemePickerUi() {
  const def = THEME_DEFS.find((t) => t.id === state.theme) || THEME_DEFS[0];
  if ($("tpLabel")) $("tpLabel").textContent = def.name;
  if ($("tpSwatch")) $("tpSwatch").style.background = state.prefs.accent || def.red;
}

function renderThemePickerMenu() {
  const list = $("tpList");
  if (!list) return;
  list.innerHTML = "";
  THEME_DEFS.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tp-item" + (t.id === state.theme ? " active" : "");
    btn.innerHTML = `
      <div class="tp-item-left">
        <span class="tp-item-name">${t.name}</span>
        <span class="tp-item-sub">${t.sub}</span>
      </div>
      <div class="tp-dots">
        <span style="background:${t.bg}"></span>
        <span style="background:${t.fg}"></span>
        <span style="background:${t.red}"></span>
      </div>
    `;
    btn.addEventListener("click", () => {
      applyTheme(t.id, true);
      closeThemePicker();
      toast(`Tema · ${t.name}`, "ok");
    });
    list.appendChild(btn);
  });
}

function openThemePicker() {
  renderThemePickerMenu();
  $("themePickerMenu")?.classList.remove("hidden");
  $("themePickerBtn")?.classList.add("open");
}

function closeThemePicker() {
  $("themePickerMenu")?.classList.add("hidden");
  $("themePickerBtn")?.classList.remove("open");
}

function applyPrefs(rerender = true) {
  const pr = state.prefs;
  state.theme = VALID_THEMES.includes(pr.theme) ? pr.theme : "consola-esmeralda";
  document.body.removeAttribute("data-theme");
  document.body.dataset.accent = state.theme;
  document.body.classList.toggle("light-mode", pr.darkMode === false);
  document.body.classList.add("glass-mode");
  document.body.dataset.font = pr.font || "doto";
  document.body.dataset.radius = pr.radius || "round";
  document.body.dataset.density = pr.density || "normal";
  document.body.dataset.fit = pr.fitScreen ? "1" : "0";
  document.body.dataset.glow = pr.ambientGlow ? "1" : "0";
  document.body.dataset.hideGearinfo = pr.showGearInfo ? "0" : "1";
  document.body.dataset.hideScenes = pr.showScenes === false ? "1" : "0";
  document.body.dataset.hideDsp = pr.showDsp ? "0" : "1";
  const uiScale = Math.max(75, Math.min(130, Number(pr.uiScale) || 100));
  pr.uiScale = uiScale;
  if (window.webkit?.messageHandlers?.setZoom) {
    document.documentElement.style.zoom = "";
    document.body.style.zoom = "";
    try { window.webkit.messageHandlers.setZoom.postMessage(uiScale / 100); } catch (_) {}
  } else {
    document.documentElement.style.zoom = "";
    document.body.style.zoom = uiScale === 100 ? "" : String(uiScale / 100);
  }
  if ($("uiScaleSlider")) $("uiScaleSlider").value = String(uiScale);
  if ($("uiScaleVal")) $("uiScaleVal").textContent = `${uiScale}%`;
  if (!document.body.dataset.activeTab) document.body.dataset.activeTab = "editor";

  if ($("btnToggleGearInfo")) {
    $("btnToggleGearInfo").textContent = pr.showGearInfo ? "ℹ Ficha ▴" : "ℹ Ficha ▾";
  }

  // Apply custom vertical order of editor panels
  const order = pr.panelOrder || DEFAULT_PANEL_ORDER;
  order.forEach((key, idx) => {
    const el = document.querySelector(`#tab-editor [data-panel="${key}"]`);
    if (el) el.style.order = String(idx + 1);
  });

  // Never force a hardcoded --red override; let each of the 20 themes control its own full palette like Android
  document.body.style.removeProperty("--red");

  saveUiPrefs();
  updateThemePickerUi();
  syncNativeWindowTitlebar(pr.darkMode !== false);

  if (rerender) {
    if (state.device) renderAll();
    if (state.settings) renderGlobalSettings();
    if (state.lastIrCurve.length) drawIrCurveSvg(state.lastIrCurve);
  }
  requestAnimationFrame(positionInspectorPointer);
}

let _lastTitlebarSig = "";
function _cssColorToHex(val, fallback) {
  const s = String(val || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  const m = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) {
    const h = (n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, "0");
    return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
  }
  return fallback;
}

function syncNativeWindowTitlebar(isDark) {
  try {
    const cs = getComputedStyle(document.body);
    const bg = _cssColorToHex(cs.getPropertyValue("--bg"), isDark ? "#0b0e14" : "#f4f6fa");
    const text = _cssColorToHex(cs.getPropertyValue("--text"), isDark ? "#eef2ff" : "#141926");
    const accent = _cssColorToHex(cs.getPropertyValue("--accent"), "#e11d48");
    const meta = document.getElementById("metaThemeColor");
    if (meta) meta.setAttribute("content", bg);
    const sig = `${isDark ? 1 : 0}|${bg}|${text}|${accent}`;
    if (sig === _lastTitlebarSig) return;
    _lastTitlebarSig = sig;
    fetch("/api/window/style", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dark: !!isDark, bg, text, accent }),
    }).catch(() => {});
  } catch (_) {}
}

function applyTheme(themeId, rerender = true) {
  state.prefs.theme = VALID_THEMES.includes(themeId) ? themeId : "onstage-blue";
  applyPrefs(rerender);
}

function resetToneHistory() {
  state.undoStack = [];
  state.redoStack = [];
  state.abActive = "A";
  state.abBanks = { A: null, B: null };
  updateUndoButtons();
  updateAbUi();
}

function rememberSnapshot(dev) {
  if (!dev) return;
  if (typeof dev.uiRevision === "number" && dev.uiRevision > (state.uiRevision || 0)) {
    state.uiRevision = dev.uiRevision;
  }
  if (!dev.preset || dev.offlineMode) return;
  const slot = dev.preset.index;
  const clone = JSON.parse(JSON.stringify(dev));
  state.presetCache[slot] = clone;
}

const $ = (id) => document.getElementById(id);

function toast(msg, kind = "") {
  const el = $("toast");
  el.textContent = msg;
  el.className = "toast " + kind;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 3800);
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || `HTTP ${res.status}`);
  if (!path.startsWith("/api/sync/version") && data && typeof data.uiRevision === "number" && data.uiRevision > (state.uiRevision || 0)) {
    state.uiRevision = data.uiRevision;
  }
  return data;
}

function slotLabel(slot) {
  return `${String(Math.floor(slot / 4) + 1).padStart(2, "0")}-${String.fromCharCode(65 + (slot % 4))}`;
}

/* ==================== ADAPTIVE KNOB COMPONENT (Glyph Dot-Ring / GP-200 Hardware Arc) ==================== */
function createRotaryKnob({ label, value, min, max, step, defaultVal, unit = "", color = "#f2f2f2", onChange, onCommit }) {
  const cell = document.createElement("div");
  cell.className = "knob-cell";

  let cur = Number(value);
  const decimals = step < 1 ? 1 : 0;
  const cx = 46, cy = 46, r = 36;
  const startDeg = -135, sweepDeg = 270;
  const theme = state.theme;
  const knobMode = activeKnobStyle();
  const isLight = isLightTheme();
  const customAcc = state.prefs.accent;

  const wrap = document.createElement("div");
  wrap.className = "knob-svg-wrap";
  wrap.title = "Arrastrá arriba/abajo o usá la rueda · Doble click = reset";

  const lbl = document.createElement("div");
  lbl.className = "knob-label";
  lbl.textContent = label;
  lbl.title = label;

  let renderVisual;

  if (knobMode === "hw") {
    // GP-200 Hardware LCD continuous arc + metallic knob
    const rArc = 35;
    const polar = (deg) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      return [cx + rArc * Math.cos(rad), cy + rArc * Math.sin(rad)];
    };
    const arcPath = (d0, d1) => {
      if (Math.abs(d1 - d0) < 0.5) return "";
      const [x0, y0] = polar(d0);
      const [x1, y1] = polar(d1);
      const large = Math.abs(d1 - d0) > 180 ? 1 : 0;
      return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rArc} ${rArc} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
    };
    const trackD = arcPath(startDeg, startDeg + sweepDeg);
    const arcColor = color || customAcc || "#38bdf8";
    const trackBg = isLight ? "#d4d4d4" : "#263046";
    const dialBg = isLight ? "#ececec" : "#1a2130";
    const dialInner = isLight ? "#ffffff" : "#111622";
    const ptrCol = isLight ? "#111111" : "#ffffff";
    const valCol = isLight ? "#111111" : "#eef3fc";
    wrap.innerHTML = `
      <svg width="92" height="92" viewBox="0 0 92 92">
        <path d="${trackD}" fill="none" stroke="${trackBg}" stroke-width="5.5" stroke-linecap="round"/>
        <path class="hw-arc" d="" fill="none" stroke="${arcColor}" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="24" fill="${dialBg}" stroke="${trackBg}" stroke-width="1.5"/>
        <circle cx="${cx}" cy="${cy}" r="19" fill="${dialInner}"/>
        <line class="hw-ptr" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 16}" stroke="${ptrCol}" stroke-width="2.6" stroke-linecap="round"/>
        <text class="hw-val" x="${cx}" y="86" text-anchor="middle" font-family="Space Mono, monospace" font-size="10.5" font-weight="700" fill="${valCol}">0</text>
      </svg>
    `;
    const arcEl = wrap.querySelector(".hw-arc");
    const ptrEl = wrap.querySelector(".hw-ptr");
    const valEl = wrap.querySelector(".hw-val");
    renderVisual = (v, norm) => {
      const ang = startDeg + norm * sweepDeg;
      arcEl.setAttribute("d", arcPath(startDeg, ang));
      ptrEl.setAttribute("transform", `rotate(${ang.toFixed(1)} ${cx} ${cy})`);
      valEl.textContent = v.toFixed(decimals) + (unit ? " " + unit : "");
    };
  } else if (knobMode === "classic") {
    // Boutique Studio Rotary Dial (minimalist clean potentiometer)
    const dialFill = isLight ? "#241d17" : "#1c1916";
    const dialRim = color || customAcc || (isLight ? "#c2410c" : "#f59e0b");
    const textCol = isLight ? "#1f1914" : "#f5ebd6";
    const tickCol = isLight ? "#b5a68e" : "#443a30";
    let ticks = "";
    for (let i = 0; i <= 10; i++) {
      const deg = startDeg + (i / 10) * sweepDeg;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x1 = cx + 31 * Math.cos(rad), y1 = cy + 31 * Math.sin(rad);
      const x2 = cx + 36 * Math.cos(rad), y2 = cy + 36 * Math.sin(rad);
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${tickCol}" stroke-width="1.6" stroke-linecap="round"/>`;
    }
    wrap.innerHTML = `
      <svg width="92" height="92" viewBox="0 0 92 92">
        ${ticks}
        <circle cx="${cx}" cy="${cy}" r="25" fill="${dialFill}" stroke="${dialRim}" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
        <line class="cl-ptr" x1="${cx}" y1="${cy - 8}" x2="${cx}" y2="${cy - 22}" stroke="${dialRim}" stroke-width="3" stroke-linecap="round"/>
        <text class="cl-val" x="${cx}" y="87" text-anchor="middle" font-family="Space Mono, monospace" font-size="10.5" font-weight="700" fill="${textCol}">0</text>
      </svg>
    `;
    const ptrEl = wrap.querySelector(".cl-ptr");
    const valEl = wrap.querySelector(".cl-val");
    renderVisual = (v, norm) => {
      const ang = startDeg + norm * sweepDeg;
      ptrEl.setAttribute("transform", `rotate(${ang.toFixed(1)} ${cx} ${cy})`);
      valEl.textContent = v.toFixed(decimals) + (unit ? " " + unit : "");
    };
  } else {
    // Glyph Dot-Ring Dial (24 LED dots + Doto center readout)
    const N = 24;
    const offColor = isLight ? "#d4cec2" : "#2a2a2a";
    const textColor = isLight ? "#0b0b0b" : "#f2f2f2";
    const unitColor = isLight ? "#6e6e6e" : "#8c8c8c";
    const litColor = color || customAcc || (isLight ? "#0b0b0b" : "#f2f2f2");

    let dotsMarkup = "";
    for (let i = 0; i < N; i++) {
      const deg = startDeg + (i / (N - 1)) * sweepDeg;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x = cx + r * Math.cos(rad);
      const y = cy + r * Math.sin(rad);
      dotsMarkup += `<circle class="g-dot" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.2" fill="${offColor}"/>`;
    }
    wrap.innerHTML = `
      <svg width="92" height="92" viewBox="0 0 92 92">
        ${dotsMarkup}
        <text class="g-val" x="${cx}" y="${cy + 7}" text-anchor="middle" font-family="Space Grotesk, system-ui, sans-serif" font-size="21" font-weight="800" fill="${textColor}">0</text>
        <text class="g-unit" x="${cx}" y="${cy + 21}" text-anchor="middle" font-family="Space Mono, monospace" font-size="8" font-weight="700" fill="${unitColor}" letter-spacing="1">${unit || ""}</text>
      </svg>
    `;
    const dotEls = wrap.querySelectorAll(".g-dot");
    const valEl = wrap.querySelector(".g-val");
    renderVisual = (v, norm) => {
      const lit = Math.round(norm * N);
      dotEls.forEach((d, idx) => {
        const isHead = lit > 0 && idx === lit - 1;
        d.setAttribute("fill", idx < lit ? litColor : offColor);
        d.setAttribute("r", isHead ? "2.8" : "2.15");
      });
      const txt = v.toFixed(decimals);
      valEl.textContent = txt;
      valEl.setAttribute("font-size", txt.length >= 5 ? "15" : (txt.length === 4 ? "18" : "21"));
    };
  }

  function clampSnap(v) {
    const clamped = Math.max(min, Math.min(max, v));
    const snapped = Math.round((clamped - min) / step) * step + min;
    return Math.max(min, Math.min(max, Number(snapped.toFixed(4))));
  }

  function renderKnob(v) {
    cur = clampSnap(v);
    const norm = max === min ? 0 : (cur - min) / (max - min);
    renderVisual(cur, norm);
  }

  let dragStartY = 0;
  let dragStartVal = cur;
  let dragging = false;

  wrap.addEventListener("pointerdown", (e) => {
    dragging = true;
    state.isDraggingKnob = true;
    pushUndoSnapshot();
    dragStartY = e.clientY;
    dragStartVal = cur;
    wrap.setPointerCapture(e.pointerId);
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dy = dragStartY - e.clientY;
    const range = max - min;
    const sensitivity = e.shiftKey ? 480 : 170;
    const next = clampSnap(dragStartVal + (dy / sensitivity) * range);
    if (next !== cur) {
      renderKnob(next);
      onChange?.(cur);
    }
  });
  wrap.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    state.isDraggingKnob = false;
    try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
    onCommit?.(cur);
  });
  wrap.addEventListener("wheel", (e) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    const mult = e.shiftKey ? 1 : Math.max(1, Math.round(((max - min) / step) / 40));
    const next = clampSnap(cur + dir * step * mult);
    if (next !== cur) {
      renderKnob(next);
      onChange?.(cur);
      onCommit?.(cur);
    }
  }, { passive: false });
  wrap.addEventListener("dblclick", () => {
    if (defaultVal !== undefined && defaultVal !== null) {
      renderKnob(defaultVal);
      onChange?.(cur);
      onCommit?.(cur);
    }
  });

  renderKnob(cur);
  cell.appendChild(wrap);
  cell.appendChild(lbl);
  return cell;
}

/* ==================== CUSTOM PRESET PICKER & RENDER ==================== */
function updatePresetPickerLabel(slot, name, isOffline = false) {
  state.currentSlot = slot;
  if (isOffline) {
    $("ppSlot").textContent = "OFF";
    $("ppName").textContent = name || "Preset Offline";
  } else {
    $("ppSlot").textContent = slotLabel(slot);
    const resolved = name || state.presetNames[String(slot)] || "—";
    $("ppName").textContent = resolved;
  }
}

function renderPresetPickerList(filter = "") {
  const list = $("ppList");
  if (!list) return;
  const q = filter.trim().toLowerCase();
  list.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 256; i++) {
    const pos = slotLabel(i);
    const nm = state.presetNames[String(i)] || "";
    if (q && !pos.toLowerCase().includes(q) && !nm.toLowerCase().includes(q)) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pp-item" + (i === state.currentSlot ? " active" : "");
    btn.dataset.slot = String(i);
    btn.innerHTML = `
      <span class="pp-item-pos">${pos}</span>
      <span class="pp-item-name ${nm ? "" : "empty"}">${escHtml(nm || "Sin leer aún")}</span>
    `;
    btn.addEventListener("click", () => {
      closePresetPicker();
      if (state._selectPresetFast) state._selectPresetFast(i);
    });
    frag.appendChild(btn);
  }
  if (!frag.childNodes.length) {
    const empty = document.createElement("div");
    empty.className = "hint";
    empty.style.padding = "10px";
    empty.textContent = "Sin coincidencias. Tocá '↻ 256' para leer todos los nombres de la GP-200.";
    frag.appendChild(empty);
  }
  list.appendChild(frag);
}

function openPresetPicker() {
  if (state.device?.offlineMode) return;
  const menu = $("presetPickerMenu");
  const btn = $("presetPickerBtn");
  menu.classList.remove("hidden");
  btn.classList.add("open");
  $("ppSearch").value = "";
  renderPresetPickerList("");
  const activeEl = $("ppList").querySelector(".pp-item.active");
  if (activeEl) activeEl.scrollIntoView({ block: "center" });
  $("ppSearch").focus();
}

function closePresetPicker() {
  $("presetPickerMenu")?.classList.add("hidden");
  $("presetPickerBtn")?.classList.remove("open");
}

function renderAll() {
  const d = state.device;
  if (!d) return;
  if (d.uiRevision) state.uiRevision = d.uiRevision;

  if (d.presetNames) {
    state.presetNames = { ...state.presetNames, ...d.presetNames };
  }

  const isOff = !!d.offlineMode;
  $("connDot").classList.toggle("online", !!d.connected && !isOff);
  if (isOff) {
    $("connSubtitle").style.display = "";
    $("connSubtitle").textContent = `Modo Offline Studio · ${d.offlineFilename || "Preset nuevo sin guardar"}`;
  } else {
    $("connSubtitle").textContent = "";
    $("connSubtitle").style.display = "none";
  }
  $("namBadge").textContent = `${d.namCount ?? 0}/32`;

  $("offlineBanner").classList.toggle("hidden", !isOff);
  if (isOff) {
    $("offlineFileLabel").textContent = d.offlineFilename
      ? `Editando: ${d.offlineFilename}`
      : `Nuevo preset offline · "${d.preset.name}" (sin guardar)`;
    $("btnOffPushLive").textContent = d.connected ? "⬆ Enviar a GP-200" : "⬆ Conectar y Enviar";
    $("btnOffExit").classList.toggle("hidden", !d.connected);
  }
  $("btnPrevPreset").disabled = isOff;
  $("btnNextPreset").disabled = isOff;
  $("presetPickerBtn").disabled = isOff;
  $("btnSavePreset").innerHTML = `${uiIco("save")} ${isOff ? "Guardar Offline (.prst)" : "Guardar en GP-200"}`;
  document.querySelector(".scenes-bar")?.classList.toggle("hidden", isOff);

  const p = d.preset;
  if (!isOff && p.name) {
    state.presetNames[String(p.index)] = p.name;
  }
  updatePresetPickerLabel(p.index, p.name, isOff);
  $("presetName").value = p.name;
  $("presetVol").value = p.volume;
  $("presetTempo").value = p.tempo;

  renderScenes(d.scenes);
  renderDsp(d.dsp);
  renderChain(p, d.dualChain);
  renderDualChain(d.dualChain, p);
  renderInspector(p);
}

function renderDsp(dsp) {
  if (!dsp) return;
  const pct = Number(dsp.estimatedPct || 0);
  const clamped = Math.max(0, Math.min(100, pct));
  const admitted = dsp.admission?.admitted !== false;
  const supported = !!dsp.admission?.supported;

  $("dspPct").textContent = `${pct}%`;
  const fill = $("dspFill");
  fill.style.width = `${clamped}%`;
  fill.classList.remove("warn", "danger");
  if (!admitted || pct >= 90) fill.classList.add("danger");
  else if (pct >= 72) fill.classList.add("warn");

  const badge = $("dspHwBadge");
  badge.classList.remove("ok", "bad");
  if (!supported) {
    badge.textContent = "ESTIMADO";
  } else if (admitted) {
    badge.textContent = "GP-200 OK";
    badge.classList.add("ok");
  } else {
    badge.textContent = "EXCEDE DSP";
    badge.classList.add("bad");
  }

  const dualTxt = dsp.dualOverheadPct ? ` · Dual Chain +${dsp.dualOverheadPct}%` : "";
  const peakTxt = dsp.peakPct !== undefined ? ` · Si prendés los 11: ${dsp.peakPct}%` : "";
  $("dspSummaryText").textContent =
    `En vivo: ${pct}% · Margen libre: ${dsp.headroomPct}%${peakTxt}${dualTxt}`;

  const warnBox = $("dspWarnings");
  if (dsp.warnings && dsp.warnings.length) {
    warnBox.classList.remove("hidden");
    warnBox.innerHTML = dsp.warnings.map((w) => `<div>⚠ ${escHtml(w)}</div>`).join("");
  } else {
    warnBox.classList.add("hidden");
    warnBox.innerHTML = "";
  }

  const grid = $("dspBlocksGrid");
  grid.innerHTML = "";
  (dsp.blocks || []).forEach((b) => {
    const chip = document.createElement("div");
    chip.className = "dsp-block-chip" + (b.enabled ? "" : " off") + (b.heavyEvenBypassed ? " heavy" : "");
    const barW = Math.min(100, Math.round((b.pct / 55) * 100));
    const subPct = !b.enabled && b.peakPct > b.pct ? ` (ON: ${b.peakPct}%)` : "";
    chip.innerHTML = `
      <div class="dsp-block-top">
        <span>${escHtml(b.familyName)}${b.heavyEvenBypassed ? " ★" : ""}</span>
        <span>${b.pct}%${b.enabled ? "" : subPct}</span>
      </div>
      <div class="dsp-block-name" title="${escHtml(b.algorithmName)}">${escHtml(b.algorithmName)}</div>
      <div class="dsp-mini-bar"><div style="width:${barW}%"></div></div>
    `;
    grid.appendChild(chip);
  });
}

function renderScenes(sc) {
  if (!sc) return;
  $("scenesToggle").checked = !!sc.enabled;
  let txt = "OFF";
  if (sc.enabled) {
    if (sc.activeScene === "BASE") txt = "BASE";
    else if (typeof sc.activeScene === "number") txt = `ESCENA ${"ABCD"[sc.activeScene]}`;
    else txt = "ON";
  }
  $("sceneStatusText").textContent = txt;
  $("btnSceneBase").classList.toggle("active", sc.enabled && sc.activeScene === "BASE");
  document.querySelectorAll(".scene-btn[data-recall]").forEach((btn) => {
    const idx = Number(btn.dataset.recall);
    btn.classList.toggle("active", sc.enabled && sc.activeScene === idx);
  });
}

function renderChain(p, dc) {
  const strip = $("chainStrip");
  strip.innerHTML = "";
  const order = p.chain;
  let suppressClickUntil = 0;

  const commitOrder = async (nextOrder) => {
    pushUndoSnapshot();
    p.chain = nextOrder;
    renderChain(p, dc);
    renderDualVisualMap(p, dc);
    try {
      const updated = await api("/api/chain/order", { method: "POST", body: { order: nextOrder } });
      state.device = updated;
      rememberSnapshot(updated);
      renderDualVisualMap(updated.preset, updated.dualChain);
    } catch (err) { toast(err.message, "error"); }
  };

  order.forEach((modIdx, pos) => {
    const ef = p.effects[modIdx];
    const tile = document.createElement("div");
    tile.className = `block-tile fam-${ef.familyName}` + (ef.enabled ? "" : " off") + (state.selectedModule === modIdx ? " selected" : "");
    tile.draggable = false;
    const skinGlow = window.PedalArt?.skinColor ? window.PedalArt.skinColor(ef, pedalArtMode()) : (FAMILY_ACCENT[ef.familyName] || "#ef4444");
    tile.style.setProperty("--mc", skinGlow);

    let branchHtml = "";
    if (dc && dc.enabled) {
      if (pos >= dc.start && pos < dc.split) branchHtml = `<span class="branch-tag branch-a">PATH A</span>`;
      else if (pos >= dc.split && pos < dc.end) branchHtml = `<span class="branch-tag branch-b">PATH B</span>`;
    }

    const artHtml = window.PedalArt ? window.PedalArt.render(ef, pedalArtMode()) : "";

    tile.innerHTML = `
      ${branchHtml}
      <div class="block-top">
        <button type="button" class="block-fam block-fam-btn fam-${ef.familyName}" title="Cambiar familia (Universal Block)">${ef.familyName}</button>
        <button type="button" class="led-btn ${ef.enabled ? "on" : ""}" title="Encender/Apagar bloque"></button>
      </div>
      <div class="block-art-wrap">
        ${artHtml}
      </div>
      <button type="button" class="block-model-btn" title="Cambiar modelo: ${escHtml(ef.algorithmName)}">
        <span>${escHtml(ef.algorithmName)}</span>
        <span class="bm-caret">▾</span>
      </button>
      <span class="block-cable-stem" aria-hidden="true"></span>
    `;

    tile.dataset.modIdx = String(modIdx);
    tile.dataset.chainPos = String(pos);

    const toggleTileBypass = async () => {
      pushUndoSnapshot();
      const nextEnabled = !ef.enabled;
      ef.enabled = nextEnabled;
      tile.classList.toggle("off", !nextEnabled);
      tile.querySelector(".led-btn")?.classList.toggle("on", nextEnabled);
      if (state.selectedModule === modIdx) renderInspector(p);
      try {
        state.device = await api("/api/effect/bypass", {
          method: "POST",
          body: { module: modIdx, enabled: nextEnabled },
        });
        rememberSnapshot(state.device);
        renderAll();
      } catch (err) { toast(err.message, "error"); }
    };

    tile.addEventListener("click", (e) => {
      if (Date.now() < suppressClickUntil) return;
      if (e.target.closest(".led-btn") || e.target.closest(".block-fam-btn") || e.target.closest(".block-model-btn")) return;
      // Clicking an ALREADY selected block toggles its bypass right from the chain!
      if (state.selectedModule === modIdx) {
        toggleTileBypass();
        return;
      }
      state.selectedModule = modIdx;
      strip.querySelectorAll(".block-tile.selected").forEach((t) => t.classList.remove("selected"));
      tile.classList.add("selected");
      renderInspector(p);
      requestAnimationFrame(positionInspectorPointer);
    });

    tile.querySelector(".led-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleTileBypass();
    });

    tile.querySelector(".block-fam-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.selectedModule !== modIdx) {
        state.selectedModule = modIdx;
        strip.querySelectorAll(".block-tile.selected").forEach((t) => t.classList.remove("selected"));
        tile.classList.add("selected");
        renderInspector(p);
        requestAnimationFrame(positionInspectorPointer);
      }
      openBlockPicker(modIdx, "family", e.currentTarget);
    });

    tile.querySelector(".block-model-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      if (state.selectedModule !== modIdx) {
        state.selectedModule = modIdx;
        strip.querySelectorAll(".block-tile.selected").forEach((t) => t.classList.remove("selected"));
        tile.classList.add("selected");
        renderInspector(p);
        requestAnimationFrame(positionInspectorPointer);
      }
      openBlockPicker(modIdx, "model", e.currentTarget);
    });

    /* Aesthetic Pointer-Events Drag & Drop (crisp elevated clone, zero ugly native PNG ghost) */
    tile.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target.closest(".led-btn") || e.target.closest(".block-fam-btn") || e.target.closest(".block-model-btn")) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const rect = tile.getBoundingClientRect();
      const offsetX = startX - rect.left;
      const offsetY = startY - rect.top;
      const accentCol = FAMILY_ACCENT[ef.familyName] || "#ef4444";

      let active = false;
      let ghost = null;
      let targetIdx = pos;
      let tilesSnap = [];

      const updateGhostPos = (cx, cy) => {
        if (!ghost) return;
        const x = cx - 36;
        const y = cy - 46;
        const tilt = Math.max(-6, Math.min(6, (cx - startX) * 0.03));
        ghost.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(1.12) rotate(${tilt.toFixed(1)}deg)`;
      };

      const updateTarget = (cx) => {
        let finalIdx = 0;
        for (let i = 0; i < tilesSnap.length; i++) {
          if (i === pos) continue;
          const tRect = tilesSnap[i].rect;
          const midX = tRect.left + tRect.width / 2;
          if (cx > midX) finalIdx++;
        }
        finalIdx = Math.max(0, Math.min(order.length - 1, finalIdx));
        if (finalIdx === targetIdx && tilesSnap._applied) return;
        tilesSnap._applied = true;
        targetIdx = finalIdx;

        tilesSnap.forEach(({ el, idx }) => {
          el.classList.remove("drag-shift-left", "drag-shift-right", "drag-drop-before", "drag-drop-after");
          el.style.setProperty("--dc", accentCol);
          if (idx === pos) return;
          if (pos < finalIdx && idx > pos && idx <= finalIdx) {
            el.classList.add("drag-shift-left");
          } else if (pos > finalIdx && idx >= finalIdx && idx < pos) {
            el.classList.add("drag-shift-right");
          }
          if (idx === finalIdx && finalIdx !== pos) {
            el.classList.add(finalIdx > pos ? "drag-drop-after" : "drag-drop-before");
          }
        });
      };

      const startDrag = (ev) => {
        active = true;
        state.isDraggingBlock = true;
        document.body.classList.add("chain-dragging");
        tilesSnap = Array.from(strip.querySelectorAll(".block-tile")).map((el, idx) => ({
          el,
          idx,
          rect: el.getBoundingClientRect(),
        }));

        tile.style.setProperty("--dc", accentCol);
        tile.classList.add("drag-origin");

        ghost = document.createElement("div");
        ghost.className = "chain-drag-ghost";
        ghost.style.setProperty("--dc", accentCol);
        ghost.innerHTML = window.PedalArt ? window.PedalArt.render({ ...ef, enabled: true }, pedalArtMode()) : "";

        document.body.appendChild(ghost);
        updateGhostPos(ev.clientX, ev.clientY);
        updateTarget(ev.clientX);
      };

      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!active) {
          if (Math.hypot(dx, dy) < 7) return;
          startDrag(ev);
        }
        ev.preventDefault();
        updateGhostPos(ev.clientX, ev.clientY);
        updateTarget(ev.clientX);
      };

      const cleanup = () => {
        state.isDraggingBlock = false;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        document.body.classList.remove("chain-dragging");
        tile.classList.remove("drag-origin");
        strip.querySelectorAll(".block-tile").forEach((t) => {
          t.classList.remove("drag-shift-left", "drag-shift-right", "drag-drop-before", "drag-drop-after");
        });
        if (ghost) { ghost.remove(); ghost = null; }
      };

      const onUp = () => {
        const wasActive = active;
        const dropIdx = targetIdx;
        cleanup();
        if (!wasActive) return;
        suppressClickUntil = Date.now() + 260;
        if (dropIdx !== pos) {
          const nextOrder = [...order];
          const [moved] = nextOrder.splice(pos, 1);
          nextOrder.splice(dropIdx, 0, moved);
          commitOrder(nextOrder);
        }
      };

      const onCancel = () => {
        if (active) suppressClickUntil = Date.now() + 200;
        cleanup();
      };

      window.addEventListener("pointermove", onMove, { passive: false });
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
    });

    strip.appendChild(tile);
  });
  requestAnimationFrame(positionInspectorPointer);
}

/* ==================== LINE 6–STYLE INSPECTOR POINTER & INLINE BLOCK PICKER ==================== */
function positionInspectorPointer() {
  const ptr = $("inspectorPointer");
  const card = $("inspectorCard");
  const chainCard = document.querySelector(".chain-card");
  const tile = document.querySelector(`.block-tile[data-mod-idx="${state.selectedModule}"]`);
  if (!ptr || !card || !chainCard || !tile) return;

  const cardRect = card.getBoundingClientRect();
  const chainRect = chainCard.getBoundingClientRect();
  const tileRect = tile.getBoundingClientRect();
  if (cardRect.width === 0 || tileRect.width === 0) {
    ptr.style.opacity = "0";
    return;
  }
  const center = tileRect.left + tileRect.width / 2 - cardRect.left;
  const clamped = Math.max(24, Math.min(cardRect.width - 24, center));
  ptr.style.left = `${clamped.toFixed(1)}px`;
  ptr.style.opacity = "1";
  // Flip downward if user placed Inspector above the Chain
  ptr.classList.toggle("flip-down", cardRect.bottom <= chainRect.top + 30);
}

const bpState = { modIdx: 3, tab: "model" };

function openBlockPicker(modIdx, tab = "model", anchorEl = null) {
  const menu = $("blockPickerMenu");
  if (!menu || !state.catalog || !state.device?.preset) return;
  bpState.modIdx = modIdx;
  bpState.tab = tab;
  menu.classList.remove("hidden");
  $("bpSearch").value = "";
  renderBlockPickerBody();

  // Position smartly near anchor inside viewport (big visual pedal skin browser)
  const rect = anchorEl ? anchorEl.getBoundingClientRect() : { left: 200, bottom: 260, top: 220, width: 100 };
  const menuW = Math.min(660, window.innerWidth * 0.94);
  const menuH = Math.min(560, window.innerHeight * 0.78);
  let left = rect.left + rect.width / 2 - menuW / 2;
  left = Math.max(12, Math.min(window.innerWidth - menuW - 12, left));
  let top = rect.bottom + 8;
  if (top + menuH > window.innerHeight - 12) {
    top = Math.max(12, window.innerHeight - menuH - 16);
  }
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
  if (tab === "model") $("bpSearch").focus();
}

function closeBlockPicker() {
  $("blockPickerMenu")?.classList.add("hidden");
}

function renderBlockPickerBody() {
  const ef = state.device?.preset?.effects?.[bpState.modIdx];
  if (!ef || !state.catalog) return;
  document.querySelectorAll(".bp-tab").forEach((b) => b.classList.toggle("active", b.dataset.bptab === bpState.tab));
  const searchEl = $("bpSearch");
  searchEl.classList.toggle("hidden", bpState.tab !== "model");
  const list = $("bpList");
  list.innerHTML = "";
  const artMode = pedalArtMode();

  if (bpState.tab === "family") {
    const grid = document.createElement("div");
    grid.className = "bp-fam-grid";
    state.catalog.families.forEach((f) => {
      const sampleAlgo = f.algorithms?.[0] || { name: f.name, ordinal: 0 };
      const fakeEf = {
        family: f.id, familyName: f.name, ordinal: sampleAlgo.ordinal || 0,
        algorithmName: sampleAlgo.name || f.name, enabled: true, isNone: false, module: 90 + f.id,
      };
      const glowCol = window.PedalArt?.skinColor ? window.PedalArt.skinColor(fakeEf, artMode) : (FAMILY_ACCENT[f.name] || "#ef4444");
      const artHtml = window.PedalArt ? window.PedalArt.render(fakeEf, artMode) : "";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bp-fam-btn" + (f.id === ef.family ? " active" : "");
      btn.style.setProperty("--mc", glowCol);
      btn.innerHTML = `<div class="bp-art">${artHtml}</div><span>${f.id === 11 ? "NAM A2" : escHtml(f.name)}</span><span class="bp-sub">${(f.algorithms || []).length} modelos</span>`;
      btn.addEventListener("click", () => {
        if (state._commitAlgorithm) state._commitAlgorithm(bpState.modIdx, f.id, 0);
        bpState.tab = "model";
        $("bpSearch").value = "";
        renderBlockPickerBody();
        $("bpSearch").focus();
      });
      grid.appendChild(btn);
    });
    list.appendChild(grid);
    return;
  }

  const fam = state.catalog.families.find((f) => f.id === Number(ef.family));
  if (!fam) return;
  const q = searchEl.value.trim().toLowerCase();
  const items = fam.algorithms.filter((a) => !q || a.name.toLowerCase().includes(q));
  if (!items.length) {
    list.innerHTML = `<div class="hint" style="padding:12px;">Sin resultados en ${escHtml(fam.name)}.</div>`;
    return;
  }
  const grid = document.createElement("div");
  grid.className = "bp-model-grid";
  items.forEach((a) => {
    const fakeEf = {
      family: fam.id, familyName: fam.name, ordinal: a.ordinal,
      algorithmName: a.name, enabled: true, isNone: !!a.isNone, module: 100 + a.ordinal,
    };
    const glowCol = window.PedalArt?.skinColor ? window.PedalArt.skinColor(fakeEf, artMode) : (FAMILY_ACCENT[fam.name] || "#ef4444");
    const artHtml = window.PedalArt ? window.PedalArt.render(fakeEf, artMode) : "";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bp-item" + (a.ordinal === ef.ordinal ? " active" : "");
    btn.style.setProperty("--mc", glowCol);
    btn.innerHTML = `
      <div class="bp-art">${artHtml}</div>
      <div class="bp-meta">
        <span class="bp-name">${escHtml(a.name)}</span>
        <span class="bp-sub">${a.isNone ? "VACÍO" : escHtml(fam.name)}${a.ordinal === ef.ordinal ? " · ACTIVO" : ""}</span>
      </div>
    `;
    btn.addEventListener("click", () => {
      if (state._commitAlgorithm) state._commitAlgorithm(bpState.modIdx, fam.id, a.ordinal);
      closeBlockPicker();
    });
    grid.appendChild(btn);
  });
  list.appendChild(grid);
  const activeEl = grid.querySelector(".bp-item.active");
  if (activeEl && !q) activeEl.scrollIntoView({ block: "center" });
}

function renderDualChain(dc, preset = null) {
  if (!dc) return;
  $("dcIndicatorDot").classList.toggle("on", !!dc.enabled);
  $("dualChainBadge").textContent = dc.enabled ? `ON (${dc.start}|${dc.split}|${dc.end})` : "OFF";
  $("dcEnabled").checked = dc.enabled;
  $("dcStart").value = dc.start;
  $("dcSplit").value = dc.split;
  $("dcEnd").value = dc.end;
  $("dcBlend").value = Math.round(dc.blend);
  $("dcBlendVal").textContent = Math.round(dc.blend);
  $("dcAlign").value = dc.align;
  $("dcAlignVal").textContent = dc.align;
  $("dcInvert").checked = dc.inverted;
  renderDualVisualMap(preset || state.device?.preset, dc);
}

function renderDualVisualMap(p, dc) {
  const wrap = $("dcVisualMap");
  if (!wrap || !p) return;
  const enabled = dc ? !!dc.enabled : $("dcEnabled").checked;
  const start = dc ? Number(dc.start) : Number($("dcStart").value);
  const split = dc ? Number(dc.split) : Number($("dcSplit").value);
  const end = dc ? Number(dc.end) : Number($("dcEnd").value);
  wrap.innerHTML = "";
  (p.chain || []).forEach((modIdx, pos) => {
    const ef = p.effects[modIdx];
    let cls = "";
    let tag = "SERIE";
    if (enabled) {
      if (pos < start) tag = "PRE";
      else if (pos >= start && pos < split) { cls = "path-a"; tag = "PATH A"; }
      else if (pos >= split && pos < end) { cls = "path-b"; tag = "PATH B"; }
      else tag = "POST";
    }
    const node = document.createElement("div");
    node.className = "dc-map-node " + cls;
    node.innerHTML = `
      <span class="dc-map-tag">${tag}</span>
      <strong>${escHtml(ef.familyName)}</strong>
      <span>#${pos}</span>
    `;
    wrap.appendChild(node);
  });
}

function renderInspector(p) {
  const ef = p.effects[state.selectedModule];
  if (!ef || !state.catalog) return;

  const accent = (window.PedalArt && typeof window.PedalArt.skinColor === "function")
    ? window.PedalArt.skinColor(ef, pedalArtMode())
    : (FAMILY_ACCENT[ef.familyName] || "#5b8cff");
  document.documentElement.style.setProperty("--glow-color", accent + "2b");

  const pill = $("inspFamilyPill");
  pill.textContent = ef.familyName;
  pill.className = `fam-pill fam-pill-btn fam-${ef.familyName}`;
  $("inspTitle").textContent = ef.algorithmName;
  $("inspSub").textContent = `Slot ${ef.module + 1} · ${ef.physicalName}`;

  const byp = $("inspBypassBtn");
  byp.textContent = ef.enabled ? "● ACTIVO" : "○ BYPASS";
  byp.className = "btn btn-sm " + (ef.enabled ? "btn-primary" : "btn-ghost");

  const showcase = $("pedalShowcase");
  showcase.className = `pedal-showcase fam-${ef.familyName}` + (ef.enabled ? "" : " bypassed");
  showcase.style.setProperty("--sc-accent", accent);
  const svgWrap = $("inspSvgWrap");
  if (window.PedalArt) {
    svgWrap.innerHTML = window.PedalArt.render(ef, pedalArtMode());
  }

  renderParams(ef, accent);
  renderGearInfo(ef);
  requestAnimationFrame(positionInspectorPointer);
}

function renderGearInfo(ef) {
  if (!window.GearInfo) return;
  const info = window.GearInfo.lookup(ef);
  $("giEmulates").textContent = info.emulates || "—";
  $("giTone").textContent = info.tone || "—";
  $("giUsage").textContent = info.usage || "—";
  $("giTip").textContent = info.tip || "—";
  const gWrap = $("giGenres");
  gWrap.innerHTML = "";
  (info.genres || []).forEach((g) => {
    const sp = document.createElement("span");
    sp.className = "gear-chip";
    sp.textContent = g;
    gWrap.appendChild(sp);
  });
}

const knobPageState = { key: "", page: 0 };

function renderParams(ef, accentColor) {
  const grid = $("paramsGrid");
  const pager = $("knobsPager");
  grid.innerHTML = "";
  if (!ef.paramDefs || ef.paramDefs.length === 0) {
    if (pager) pager.classList.add("hidden");
    grid.style.removeProperty("--knob-cols");
    grid.innerHTML = `<div class="hint">Este bloque no tiene parámetros editables (o está en NONE).</div>`;
    return;
  }

  const key = `${ef.module}:${ef.family}:${ef.ordinal}`;
  if (knobPageState.key !== key) {
    knobPageState.key = key;
    knobPageState.page = 0;
  }

  const total = ef.paramDefs.length;
  // GP-200 style horizontal layout: 1 single row (up to 6 big knobs per page, max 2 pages)
  const perPage = total <= 6 ? total : Math.ceil(total / 2);
  const pageCount = total <= 6 ? 1 : 2;
  if (knobPageState.page >= pageCount) knobPageState.page = 0;

  const start = knobPageState.page * perPage;
  const end = Math.min(total, start + perPage);
  const visible = ef.paramDefs.slice(start, end);

  grid.style.setProperty("--knob-cols", String(Math.max(1, visible.length)));

  if (pager) {
    if (pageCount > 1) {
      pager.classList.remove("hidden");
      $("knobsPageInfo").textContent = `PÁGINA ${knobPageState.page + 1} DE ${pageCount} · PERILLAS ${start + 1}–${end} DE ${total}`;
      $("btnKnobPrevPage").disabled = knobPageState.page === 0;
      $("btnKnobNextPage").disabled = knobPageState.page >= pageCount - 1;
      const pills = $("knobsPagePills");
      pills.innerHTML = "";
      for (let pi = 0; pi < pageCount; pi++) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mode-pill" + (pi === knobPageState.page ? " active" : "");
        b.textContent = `PÁG ${pi + 1}`;
        b.addEventListener("click", () => {
          knobPageState.page = pi;
          renderParams(ef, accentColor);
        });
        pills.appendChild(b);
      }
      $("btnKnobPrevPage").onclick = () => {
        if (knobPageState.page > 0) { knobPageState.page--; renderParams(ef, accentColor); }
      };
      $("btnKnobNextPage").onclick = () => {
        if (knobPageState.page < pageCount - 1) { knobPageState.page++; renderParams(ef, accentColor); }
      };
    } else {
      pager.classList.add("hidden");
    }
  }

  visible.forEach((pd) => {
    const curVal = Number(ef.parameters[pd.slot] ?? pd.default);
    if (pd.menus && pd.menus.length > 0) {
      const isToggle = pd.menus.length === 2;
      const activeOpt = pd.menus.find((m) => Number(m.value) === curVal) || pd.menus[0];
      const isOn = isToggle && activeOpt && Number(activeOpt.value) === Number(pd.menus[1].value);

      const box = document.createElement("div");
      box.className = "kcell-menu" + (isOn ? " is-on" : "");
      box.style.setProperty("--menu-accent", accentColor || "var(--fg)");
      box.title = isToggle
        ? `${pd.name}: clic para alternar (${pd.menus[0].name} / ${pd.menus[1].name})`
        : `${pd.name}: clic para elegir opción o usá la rueda`;
      box.innerHTML = `
        <div class="kcell-menu-dial">
          ${isToggle
            ? `<span class="kcell-menu-led"></span><span>${escHtml(activeOpt?.name || "—")}</span>`
            : `<span class="kcell-menu-caret">▾</span>`}
        </div>
        <div class="kcell-val">${escHtml(activeOpt?.name || "—")}</div>
        <div class="knob-label">${escHtml(pd.name)}</div>
      `;

      const applyMenuVal = (nv) => {
        const opt = pd.menus.find((m) => Number(m.value) === Number(nv)) || pd.menus[0];
        const onNow = isToggle && opt && Number(opt.value) === Number(pd.menus[1].value);
        ef.parameters[pd.slot] = Number(opt.value);
        box.classList.toggle("is-on", onNow);
        const valEl = box.querySelector(".kcell-val");
        if (valEl) valEl.textContent = opt?.name || "—";
        if (isToggle) {
          const sp = box.querySelector(".kcell-menu-dial span:last-child");
          if (sp) sp.textContent = opt?.name || "—";
        }
        if (window.PedalArt) {
          $("inspSvgWrap").innerHTML = window.PedalArt.render(ef, pedalArtMode());
        }
        sendParamDebounced(ef.module, pd.slot, Number(opt.value), true);
      };

      box.addEventListener("click", (ev) => {
        ev.stopPropagation();
        document.querySelectorAll(".pc-menu-popover").forEach((p) => p.remove());
        if (isToggle) {
          const curNow = Number(ef.parameters[pd.slot] ?? pd.default);
          const nextOpt = curNow === Number(pd.menus[0].value) ? pd.menus[1] : pd.menus[0];
          applyMenuVal(nextOpt.value);
          return;
        }
        const pop = document.createElement("div");
        pop.className = "pc-menu-popover";
        pop.style.setProperty("--menu-accent", accentColor || "var(--fg)");
        const curNow = Number(ef.parameters[pd.slot] ?? pd.default);
        pd.menus.forEach((m) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "pc-menu-opt" + (Number(m.value) === curNow ? " active" : "");
          b.innerHTML = `<span>${escHtml(m.name)}</span>${Number(m.value) === curNow ? "<span>●</span>" : ""}`;
          b.addEventListener("click", (e2) => {
            e2.stopPropagation();
            applyMenuVal(m.value);
            pop.remove();
          });
          pop.appendChild(b);
        });
        document.body.appendChild(pop);
        const r = box.getBoundingClientRect();
        const pw = pop.offsetWidth || 180;
        const ph = pop.offsetHeight || 200;
        const left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.left + r.width / 2 - pw / 2));
        const top = (r.bottom + ph + 8 < window.innerHeight) ? (r.bottom + 6) : Math.max(8, r.top - ph - 6);
        pop.style.left = `${left}px`;
        pop.style.top = `${top}px`;
        const dismiss = (e3) => {
          if (!pop.contains(e3.target)) {
            pop.remove();
            document.removeEventListener("pointerdown", dismiss, true);
          }
        };
        setTimeout(() => document.addEventListener("pointerdown", dismiss, true), 0);
      });

      box.addEventListener("wheel", (ev) => {
        ev.preventDefault();
        const curNow = Number(ef.parameters[pd.slot] ?? pd.default);
        const idx = Math.max(0, pd.menus.findIndex((m) => Number(m.value) === curNow));
        const nextIdx = Math.max(0, Math.min(pd.menus.length - 1, idx + (ev.deltaY < 0 ? 1 : -1)));
        if (nextIdx !== idx) applyMenuVal(pd.menus[nextIdx].value);
      }, { passive: false });

      grid.appendChild(box);
    } else {
      const step = pd.step > 0 ? pd.step : (pd.max - pd.min <= 10 ? 0.1 : 1);
      const knob = createRotaryKnob({
        label: pd.name,
        value: curVal,
        min: pd.min,
        max: pd.max,
        step,
        defaultVal: pd.default,
        unit: pd.unit || "",
        color: accentColor,
        onChange: (v) => {
          ef.parameters[pd.slot] = v;
          if (window.PedalArt) {
            $("inspSvgWrap").innerHTML = window.PedalArt.render(ef, pedalArtMode());
          }
          sendParamDebounced(ef.module, pd.slot, v, false);
        },
        onCommit: (v) => {
          ef.parameters[pd.slot] = v;
          sendParamDebounced(ef.module, pd.slot, v, true);
        },
      });
      grid.appendChild(knob);
    }
  });
}

function sendParamDebounced(module, slot, value, immediate) {
  const key = `${module}:${slot}`;
  clearTimeout(state.paramTimers[key]);
  const run = async () => {
    try {
      await api("/api/effect/param", { method: "POST", body: { module, slot, value } });
    } catch (err) { toast(err.message, "error"); }
  };
  if (immediate) run();
  else state.paramTimers[key] = setTimeout(run, 45);
}

/* ==================== PATCH SETTINGS MODAL (CTRL, EXP 1/2, QUICK & LOOP) ==================== */
function buildParamOptionsHtml(p, includeSpecialQuick = false) {
  let html = `<option value="255:0">— OFF (Sin asignar) —</option>`;
  if (includeSpecialQuick) {
    html += `<optgroup label="Preset"><option value="11:255">Patch Volume</option><option value="12:255">Patch Tempo (BPM)</option></optgroup>`;
  }
  (p.effects || []).forEach((ef) => {
    if (ef.isNone || !ef.paramDefs || !ef.paramDefs.length) return;
    html += `<optgroup label="Slot ${ef.module + 1} · ${escHtml(ef.familyName)} (${escHtml(ef.algorithmName)})">`;
    ef.paramDefs.forEach((pd) => {
      html += `<option value="${ef.module}:${pd.slot}">${escHtml(ef.familyName)} · ${escHtml(pd.name)}</option>`;
    });
    html += `</optgroup>`;
  });
  return html;
}

const _pmState = {
  ctrl: 0,
  quick: 0,
  quickMod: null,
  expBank: 0,
  expSweep: 50,
};

function renderHwKnobSvg(norm, accent, size = 56, disabled = false) {
  const n = Math.max(0, Math.min(1, Number.isFinite(norm) ? norm : 0));
  const r = 21;
  const cx = 28, cy = 28;
  const startDeg = 135;
  const sweepDeg = 270;
  const angDeg = startDeg + n * sweepDeg;
  const toXY = (deg, rad) => {
    const a = (deg * Math.PI) / 180;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
  };
  const arcPath = (d0, d1) => {
    if (Math.abs(d1 - d0) < 0.5) return "";
    const [x0, y0] = toXY(d0, r);
    const [x1, y1] = toXY(d1, r);
    const large = Math.abs(d1 - d0) > 180 ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const [px, py] = toXY(angDeg, 13);
  const [ix, iy] = toXY(angDeg, 5);
  const col = disabled ? "#475569" : (accent || "var(--accent, #ef4444)");
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 56 56" style="display:block;overflow:visible;">
      <path d="${arcPath(startDeg, startDeg + sweepDeg)}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="4" stroke-linecap="round"/>
      ${n > 0.005 ? `<path d="${arcPath(startDeg, angDeg)}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round"/>` : ""}
      <circle cx="${cx}" cy="${cy}" r="15.5" fill="#181c24" stroke="${disabled ? "rgba(148,163,184,0.2)" : col}" stroke-opacity="0.5" stroke-width="1.4"/>
      <line x1="${ix.toFixed(2)}" y1="${iy.toFixed(2)}" x2="${px.toFixed(2)}" y2="${py.toFixed(2)}" stroke="${disabled ? "#64748b" : "#f8fafc"}" stroke-width="2.4" stroke-linecap="round"/>
    </svg>
  `;
}

function createHwRotaryKnob({ label, min = 0, max = 100, step = 1, value = 0, defaultVal = null, accent = "", size = 56, disabled = false, formatValue = null, onInput = null, onCommit = null }) {
  let cur = Number.isFinite(Number(value)) ? Number(value) : min;
  const wrap = document.createElement("div");
  wrap.className = "hw-rotary-mini" + (disabled ? " disabled" : "");
  wrap.title = disabled ? "Sin asignar" : "Arrastrá verticalmente o usá la rueda · Doble clic = Reset";

  const lblEl = document.createElement("span");
  lblEl.className = "hw-rotary-lbl";
  lblEl.textContent = label;

  const svgHost = document.createElement("div");
  const valEl = document.createElement("span");
  valEl.className = "hw-rotary-val";

  wrap.appendChild(lblEl);
  wrap.appendChild(svgHost);
  wrap.appendChild(valEl);

  const clampSnap = (v) => {
    const c = Math.max(min, Math.min(max, v));
    const st = step > 0 ? step : 1;
    const snapped = Math.round((c - min) / st) * st + min;
    const dec = st < 1 ? 1 : 0;
    return Number(Math.max(min, Math.min(max, snapped)).toFixed(dec));
  };

  const paint = () => {
    const span = max - min || 1;
    const norm = (cur - min) / span;
    svgHost.innerHTML = renderHwKnobSvg(norm, accent, size, disabled);
    valEl.textContent = disabled ? "—" : (formatValue ? formatValue(cur) : String(cur));
  };
  paint();

  if (!disabled) {
    let dragging = false;
    let startY = 0;
    let startVal = cur;

    wrap.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragging = true;
      startY = e.clientY;
      startVal = cur;
      wrap.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      const sens = e.shiftKey ? 450 : 150;
      const next = clampSnap(startVal + (dy / sens) * (max - min));
      if (next !== cur) {
        cur = next;
        paint();
        onInput?.(cur);
      }
    });
    const finish = (e) => {
      if (!dragging) return;
      dragging = false;
      wrap.releasePointerCapture?.(e.pointerId);
      onCommit?.(cur);
    };
    wrap.addEventListener("pointerup", finish);
    wrap.addEventListener("pointercancel", finish);

    wrap.addEventListener("wheel", (e) => {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      const delta = (step > 0 ? step : 1) * (e.shiftKey ? 1 : Math.max(1, Math.round((max - min) / 40)));
      const next = clampSnap(cur + dir * delta);
      if (next !== cur) {
        cur = next;
        paint();
        onInput?.(cur);
        clearTimeout(wrap._wTimer);
        wrap._wTimer = setTimeout(() => onCommit?.(cur), 140);
      }
    }, { passive: false });

    wrap.addEventListener("dblclick", () => {
      const reset = defaultVal !== null ? defaultVal : (min < 0 && max > 0 ? 0 : min);
      cur = clampSnap(reset);
      paint();
      onInput?.(cur);
      onCommit?.(cur);
    });
  }

  wrap.setValue = (v) => {
    cur = clampSnap(Number(v));
    paint();
  };
  return wrap;
}

function openPatchSettingsModal() {
  const p = state.device?.preset;
  if (!p) return;
  $("patchModal").classList.remove("hidden");
  $("pmPan").value = p.pan ?? 0;
  $("pmSend").value = p.fxSendLevel ?? 50;
  $("pmReturn").value = p.fxReturnLevel ?? 50;
  const lm = $("pmLoopMode");
  lm.disabled = p.fxLoopMode > 1;
  lm.value = p.fxLoopMode === 1 ? "1" : "0";

  /* ==================== 1. CTRL 1-8 HARDWARE PEDALBOARD ==================== */
  const mat = $("ctrlMatrix");
  mat.innerHTML = "";
  const ctrlsBySlot = Object.fromEntries((p.controls || []).map((c) => [c.slot, c]));
  const ctrls = Array.from({ length: 8 }, (_, slot) => ctrlsBySlot[slot] || { slot, mask: 0 });
  if (_pmState.ctrl < 0 || _pmState.ctrl > 7) _pmState.ctrl = 0;

  const ctrlChassis = document.createElement("div");
  ctrlChassis.className = "hw-chassis";

  const fsGrid = document.createElement("div");
  fsGrid.className = "hw-fs-grid";

  ctrls.forEach((c) => {
    const assignedMods = p.chain.filter((modIdx) => (c.mask & (1 << modIdx)) !== 0);
    const firstFam = assignedMods.length ? p.effects[assignedMods[0]]?.familyName : null;
    const ledCol = firstFam ? (FAMILY_ACCENT[firstFam] || "var(--accent)") : "var(--s3)";
    const tagsTxt = assignedMods.length
      ? assignedMods.map((m) => p.effects[m].familyName).join(" · ")
      : "LIBRE";

    const unit = document.createElement("button");
    unit.type = "button";
    unit.className = "hw-fs-unit"
      + (c.slot === _pmState.ctrl ? " selected" : "")
      + (assignedMods.length ? " has-assign" : "");
    unit.style.setProperty("--fsc", ledCol);
    unit.innerHTML = `
      <div class="hw-fs-lcd">
        <span class="hw-fs-lcd-top">CTRL ${c.slot + 1}</span>
        <span class="hw-fs-lcd-tags" style="color:${assignedMods.length ? ledCol : "var(--grey)"}">${escHtml(tagsTxt)}</span>
      </div>
      <div class="hw-fs-stomp-wrap">
        <span class="hw-fs-ring"></span>
        <span class="hw-fs-cap"></span>
      </div>
    `;
    unit.addEventListener("click", () => {
      _pmState.ctrl = c.slot;
      openPatchSettingsModal();
    });
    fsGrid.appendChild(unit);
  });
  ctrlChassis.appendChild(fsGrid);

  // 11-Pedal interactive assignment tray for the selected CTRL
  const selCtrl = ctrls[_pmState.ctrl];
  const assignedCount = p.chain.filter((m) => (selCtrl.mask & (1 << m)) !== 0).length;
  const tray = document.createElement("div");
  tray.className = "hw-pedals-tray";
  tray.innerHTML = `
    <div class="card-head" style="margin-bottom:0;">
      <div>
        <span class="eyebrow">ASIGNAR BLOQUES A CTRL ${selCtrl.slot + 1}</span>
        <div class="hint" style="margin:2px 0 0;">Tocá cualquier pedal de la cadena para encender/apagar su vínculo con este footswitch (${assignedCount} asignado${assignedCount === 1 ? "" : "s"}).</div>
      </div>
      ${assignedCount ? `<button type="button" class="btn btn-ghost btn-sm" id="btnClearSelCtrl">Limpiar CTRL ${selCtrl.slot + 1}</button>` : ""}
    </div>
    <div class="hw-pedals-strip"></div>
  `;
  const strip = tray.querySelector(".hw-pedals-strip");
  p.chain.forEach((modIdx) => {
    const ef = p.effects[modIdx];
    const on = (selCtrl.mask & (1 << modIdx)) !== 0;
    const col = window.PedalArt?.skinColor ? window.PedalArt.skinColor(ef, pedalArtMode()) : (FAMILY_ACCENT[ef.familyName] || "#94a3b8");
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "hw-pedal-pick" + (on ? " assigned" : "");
    pick.style.setProperty("--mc", col);
    pick.title = `${ef.familyName}: ${ef.algorithmName} · Clic para ${on ? "quitar de" : "asignar a"} CTRL ${selCtrl.slot + 1}`;
    const art = window.PedalArt ? window.PedalArt.render({ ...ef, enabled: true }, pedalArtMode()) : "";
    pick.innerHTML = `${art}<span class="hw-pedal-pick-fam">${escHtml(ef.familyName)}</span>`;
    pick.addEventListener("click", async () => {
      const nextMask = selCtrl.mask ^ (1 << modIdx);
      try {
        state.device = await api("/api/preset/ctrl", {
          method: "POST",
          body: { slot: selCtrl.slot, mask: nextMask },
        });
        openPatchSettingsModal();
        toast(`CTRL ${selCtrl.slot + 1} actualizado`, "ok");
      } catch (err) { toast(err.message, "error"); }
    });
    strip.appendChild(pick);
  });

  tray.querySelector("#btnClearSelCtrl")?.addEventListener("click", async () => {
    try {
      state.device = await api("/api/preset/ctrl", {
        method: "POST",
        body: { slot: selCtrl.slot, mask: 0 },
      });
      openPatchSettingsModal();
      toast(`CTRL ${selCtrl.slot + 1} vaciado`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  ctrlChassis.appendChild(tray);
  mat.appendChild(ctrlChassis);

  /* ==================== 2. QUICK KNOBS (1-3) HARDWARE CONSOLE ==================== */
  const qMat = $("quickMatrix");
  qMat.innerHTML = "";
  const qBySlot = Object.fromEntries((p.quickKnobs || []).map((q) => [q.slot, q]));
  if (_pmState.quick < 0 || _pmState.quick > 2) _pmState.quick = 0;

  const describeQuick = (q) => {
    if (!q || q.module === 255) return { modLabel: "SIN ASIGNAR", paramLabel: "—", color: "#64748b", norm: 0, valTxt: "OFF" };
    if (q.module === 11) return { modLabel: "PRESET", paramLabel: "Preset Vol", color: "#f59e0b", norm: (p.volume ?? 50) / 100, valTxt: String(p.volume ?? 50) };
    if (q.module === 12) return { modLabel: "PRESET", paramLabel: "Tempo BPM", color: "#06b6d4", norm: ((p.tempo ?? 120) - 40) / 210, valTxt: `${p.tempo ?? 120} BPM` };
    const ef = p.effects[q.module];
    if (!ef) return { modLabel: `MOD ${q.module}`, paramLabel: `P${q.parameter + 1}`, color: "#94a3b8", norm: 0.5, valTxt: "—" };
    const pd = (ef.paramDefs || []).find((d) => d.slot === q.parameter);
    const curVal = ef.params?.[q.parameter];
    const col = FAMILY_ACCENT[ef.familyName] || "#5b8cff";
    const norm = pd && curVal !== undefined ? (curVal - pd.min) / (pd.max - pd.min || 1) : 0.5;
    return {
      modLabel: `${ef.familyName} · ${ef.algorithmName}`,
      paramLabel: pd ? pd.name : `Parámetro ${q.parameter + 1}`,
      color: col,
      norm,
      valTxt: curVal !== undefined ? `${Number(curVal).toFixed(pd && pd.step < 1 ? 1 : 0)}${pd?.unit ? " " + pd.unit : ""}` : "—",
    };
  };

  const qChassis = document.createElement("div");
  qChassis.className = "hw-chassis";

  const lcdBar = document.createElement("div");
  lcdBar.className = "hw-lcd-bar";
  const knobsRow = document.createElement("div");
  knobsRow.className = "hw-knobs-3";

  [0, 1, 2].forEach((sId) => {
    const cur = qBySlot[sId] || { slot: sId, module: 255, parameter: 0 };
    const info = describeQuick(cur);
    const isSel = _pmState.quick === sId;

    const cell = document.createElement("div");
    cell.className = "hw-lcd-cell" + (isSel ? " selected" : "");
    cell.style.setProperty("--qc", info.color);
    cell.innerHTML = `
      <div class="hw-lcd-slot">QUICK KNOB ${sId + 1}</div>
      <div class="hw-lcd-mod">${escHtml(info.modLabel)}</div>
      <div class="hw-lcd-param">${escHtml(info.paramLabel)}</div>
    `;
    cell.addEventListener("click", () => {
      _pmState.quick = sId;
      _pmState.quickMod = cur.module;
      openPatchSettingsModal();
    });
    lcdBar.appendChild(cell);

    const kUnit = document.createElement("div");
    kUnit.className = "hw-qk-unit" + (isSel ? " selected" : "");
    kUnit.style.setProperty("--qc", info.color);
    kUnit.innerHTML = `
      <span class="hw-rotary-lbl">PARA ${sId + 1}</span>
      ${renderHwKnobSvg(info.norm, info.color, 68, cur.module === 255)}
      <span class="hw-rotary-val" style="color:${cur.module === 255 ? "var(--grey)" : info.color}">${escHtml(info.valTxt)}</span>
    `;
    kUnit.addEventListener("click", () => {
      _pmState.quick = sId;
      _pmState.quickMod = cur.module;
      openPatchSettingsModal();
    });
    knobsRow.appendChild(kUnit);
  });

  qChassis.appendChild(lcdBar);
  qChassis.appendChild(knobsRow);

  // Block + Parameter chip assigner for selected Quick Knob
  const activeQ = qBySlot[_pmState.quick] || { slot: _pmState.quick, module: 255, parameter: 0 };
  if (_pmState.quickMod === null) _pmState.quickMod = activeQ.module;
  const assignPanel = document.createElement("div");
  assignPanel.className = "hw-assign-panel";

  const commitQuick = async (mod, param) => {
    try {
      state.device = await api("/api/preset/quick", {
        method: "POST",
        body: { slot: _pmState.quick, module: mod, parameter: param },
      });
      _pmState.quickMod = mod;
      openPatchSettingsModal();
      toast(`Quick Knob ${_pmState.quick + 1} asignado`, "ok");
    } catch (err) { toast(err.message, "error"); }
  };

  assignPanel.innerHTML = `<span class="eyebrow">1. ELEGÍ EL BLOQUE PARA QUICK ${_pmState.quick + 1}</span><div class="hw-chip-grid" id="hwQuickModChips"></div>`;
  const modChips = assignPanel.querySelector("#hwQuickModChips");

  const addModChip = (label, modVal, col, instantParam = null) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hw-chip-btn" + (_pmState.quickMod === modVal ? " active" : "");
    b.style.setProperty("--cc", col);
    b.textContent = label;
    b.addEventListener("click", () => {
      if (instantParam !== null) {
        commitQuick(modVal, instantParam);
      } else {
        _pmState.quickMod = modVal;
        openPatchSettingsModal();
      }
    });
    modChips.appendChild(b);
  };

  p.chain.forEach((modIdx) => {
    const ef = p.effects[modIdx];
    addModChip(ef.familyName, modIdx, FAMILY_ACCENT[ef.familyName] || "#5b8cff");
  });
  addModChip("Preset Vol", 11, "#f59e0b", 255);
  addModChip("BPM", 12, "#06b6d4", 255);
  addModChip("Sin asignar", 255, "#64748b", 0);

  if (_pmState.quickMod >= 0 && _pmState.quickMod < 11) {
    const ef = p.effects[_pmState.quickMod];
    const pHead = document.createElement("span");
    pHead.className = "eyebrow";
    pHead.style.marginTop = "4px";
    pHead.textContent = `2. ELEGÍ EL PARÁMETRO DE ${ef.familyName} (${ef.algorithmName})`;
    assignPanel.appendChild(pHead);

    const pChips = document.createElement("div");
    pChips.className = "hw-chip-grid";
    const defs = (ef.paramDefs || []).filter((d) => d.kind !== "select" || true);
    if (!defs.length) {
      pChips.innerHTML = `<span class="hint">Este algoritmo no expone parámetros asignables.</span>`;
    } else {
      defs.forEach((pd) => {
        const isOn = activeQ.module === _pmState.quickMod && activeQ.parameter === pd.slot;
        const pb = document.createElement("button");
        pb.type = "button";
        pb.className = "hw-chip-btn" + (isOn ? " active" : "");
        pb.style.setProperty("--cc", FAMILY_ACCENT[ef.familyName] || "#5b8cff");
        pb.textContent = pd.name;
        pb.addEventListener("click", () => commitQuick(_pmState.quickMod, pd.slot));
        pChips.appendChild(pb);
      });
    }
    assignPanel.appendChild(pChips);
  }

  qChassis.appendChild(assignPanel);
  qMat.appendChild(qChassis);

  /* ==================== 3. EXP 1 (MODE A / B) & EXP 2 STUDIO ==================== */
  const expMat = $("expMatrix");
  expMat.innerHTML = "";
  const expOpts = buildParamOptionsHtml(p, false);
  const expBanks = [
    { bank: 0, short: "EXP 1 · Mode A", title: "EXP 1 · Mode A (Pedal interno)", slots: [0, 1, 2] },
    { bank: 1, short: "EXP 1 · Mode B", title: "EXP 1 · Mode B (Pedal interno)", slots: [16, 17, 18] },
    { bank: 2, short: "EXP 2 (Externo TRS)", title: "EXP 2 (Pedal externo TRS)", slots: [32, 33, 34] },
  ];
  const expsBySlot = Object.fromEntries((p.expressions || []).map((x) => [x.slot, x]));
  const bk = expBanks[_pmState.expBank] || expBanks[0];

  const expChassis = document.createElement("div");
  expChassis.className = "hw-chassis";

  // Bank selector pills
  const bankPills = document.createElement("div");
  bankPills.className = "mode-pills";
  bankPills.style.marginBottom = "14px";
  expBanks.forEach((b) => {
    const activeCount = b.slots.filter((sId) => (expsBySlot[sId]?.module ?? 255) !== 255).length;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mode-pill" + (b.bank === bk.bank ? " active" : "");
    btn.textContent = `${b.short}${activeCount ? ` (${activeCount}/3)` : ""}`;
    btn.addEventListener("click", () => {
      _pmState.expBank = b.bank;
      openPatchSettingsModal();
    });
    bankPills.appendChild(btn);
  });
  expChassis.appendChild(bankPills);

  const expLayout = document.createElement("div");
  expLayout.className = "hw-exp-layout";

  // Left: Interactive Expression Pedal SVG preview + live heel-to-toe sweep test
  const pedalBox = document.createElement("div");
  pedalBox.className = "hw-exp-pedal-box";
  const expSvgHtml = window.PedalArt
    ? window.PedalArt.render({ familyName: "VOL", algorithmName: bk.short, enabled: true }, "realistic")
    : "";
  pedalBox.innerHTML = `
    <span class="eyebrow">${escHtml(bk.short)}</span>
    <div class="hw-exp-svg-tilt" id="hwExpSvgTilt" style="transition:transform 0.08s ease-out;">${expSvgHtml}</div>
    <div style="width:100%;">
      <div class="dc-slider-head" style="margin-bottom:4px;">
        <span class="hw-rotary-lbl">TALÓN 0%</span>
        <strong class="hw-rotary-val" id="hwExpSweepLbl">${_pmState.expSweep}%</strong>
        <span class="hw-rotary-lbl">PUNTA</span>
      </div>
      <input type="range" id="hwExpSweepRange" class="glyph-range" min="0" max="100" value="${_pmState.expSweep}">
    </div>
    <div class="hint" style="text-align:center;font-size:11px;margin:0;">Mové el barrido para ver el valor exacto en cada destino</div>
  `;
  expLayout.appendChild(pedalBox);

  // Right: 3 target cards with draggable rotary MIN/MAX knobs
  const targetsCol = document.createElement("div");
  targetsCol.className = "hw-exp-targets";
  const sweepUpdaters = [];

  bk.slots.forEach((sId, idx) => {
    const cur = expsBySlot[sId] || { slot: sId, module: 255, parameter: 0, min: 0, max: 100 };
    const curKey = cur.module === 255 ? "255:0" : `${cur.module}:${cur.parameter}`;
    const isOff = cur.module === 255;
    const ef = !isOff && cur.module < 11 ? p.effects[cur.module] : null;
    const pd = ef?.paramDefs?.find((d) => d.slot === cur.parameter) || null;
    const pMin = pd ? pd.min : 0;
    const pMax = pd ? pd.max : 100;
    const pStep = pd && pd.step ? pd.step : 1;
    const accent = ef ? (FAMILY_ACCENT[ef.familyName] || "#5b8cff") : "#64748b";

    const card = document.createElement("div");
    card.className = "hw-exp-slot-card" + (!isOff ? " active" : "");

    const infoCol = document.createElement("div");
    infoCol.style.display = "flex";
    infoCol.style.flexDirection = "column";
    infoCol.style.gap = "6px";
    infoCol.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span class="eyebrow" style="color:${!isOff ? accent : "var(--grey)"}">DESTINO ${idx + 1}</span>
        <span class="hw-rotary-val" data-live-readout style="color:${!isOff ? accent : "var(--grey)"}"></span>
      </div>
      <select class="exp-dest">${expOpts}</select>
    `;
    const sel = infoCol.querySelector(".exp-dest");
    const liveOut = infoCol.querySelector("[data-live-readout]");
    sel.value = curKey;
    if (sel.value !== curKey) sel.value = "255:0";

    let curMin = Number.isFinite(Number(cur.min)) ? Number(cur.min) : pMin;
    let curMax = Number.isFinite(Number(cur.max)) ? Number(cur.max) : pMax;

    const updateLiveReadout = (pct) => {
      if (isOff) {
        liveOut.textContent = "Sin asignar";
        return;
      }
      const interp = curMin + (curMax - curMin) * (pct / 100);
      const dec = pStep < 1 ? 1 : 0;
      liveOut.textContent = `Ahora: ${interp.toFixed(dec)}${pd?.unit ? " " + pd.unit : ""}`;
    };
    updateLiveReadout(_pmState.expSweep);
    sweepUpdaters.push(updateLiveReadout);

    const commitExp = async (mod, param, minV, maxV) => {
      try {
        state.device = await api("/api/preset/expression", {
          method: "POST",
          body: {
            slot: sId,
            module: mod,
            parameter: param,
            min: mod === 255 ? 0 : minV,
            max: mod === 255 ? 0 : maxV,
          },
        });
        openPatchSettingsModal();
        toast(`${bk.short} · Destino ${idx + 1} actualizado`, "ok");
      } catch (err) { toast(err.message, "error"); }
    };

    sel.addEventListener("change", () => {
      const [mStr, pStr] = sel.value.split(":");
      const mod = Number(mStr), param = Number(pStr);
      let nextMin = 0, nextMax = 100;
      if (mod < 11) {
        const nextPd = p.effects[mod]?.paramDefs?.find((d) => d.slot === param);
        if (nextPd) { nextMin = nextPd.min; nextMax = nextPd.max; }
      }
      commitExp(mod, param, nextMin, nextMax);
    });

    const minKnob = createHwRotaryKnob({
      label: "MIN · TALÓN",
      min: pMin,
      max: pMax,
      step: pStep,
      value: curMin,
      defaultVal: pMin,
      accent,
      size: 52,
      disabled: isOff,
      formatValue: (v) => `${v}${pd?.unit ? " " + pd.unit : ""}`,
      onInput: (v) => { curMin = v; updateLiveReadout(_pmState.expSweep); },
      onCommit: (v) => { curMin = v; commitExp(cur.module, cur.parameter, curMin, curMax); },
    });

    const maxKnob = createHwRotaryKnob({
      label: "MAX · PUNTA",
      min: pMin,
      max: pMax,
      step: pStep,
      value: curMax,
      defaultVal: pMax,
      accent,
      size: 52,
      disabled: isOff,
      formatValue: (v) => `${v}${pd?.unit ? " " + pd.unit : ""}`,
      onInput: (v) => { curMax = v; updateLiveReadout(_pmState.expSweep); },
      onCommit: (v) => { curMax = v; commitExp(cur.module, cur.parameter, curMin, curMax); },
    });

    card.appendChild(infoCol);
    card.appendChild(minKnob);
    card.appendChild(maxKnob);
    targetsCol.appendChild(card);
  });

  const sweepRange = pedalBox.querySelector("#hwExpSweepRange");
  const sweepLbl = pedalBox.querySelector("#hwExpSweepLbl");
  const tiltEl = pedalBox.querySelector("#hwExpSvgTilt");
  const applyTilt = (pct) => {
    const deg = -6 + (pct / 100) * 12;
    if (tiltEl) tiltEl.style.transform = `perspective(320px) rotateX(${deg.toFixed(1)}deg)`;
  };
  applyTilt(_pmState.expSweep);
  sweepRange.addEventListener("input", () => {
    const pct = Number(sweepRange.value);
    _pmState.expSweep = pct;
    sweepLbl.textContent = `${pct}%`;
    applyTilt(pct);
    sweepUpdaters.forEach((fn) => fn(pct));
  });

  expLayout.appendChild(targetsCol);
  expChassis.appendChild(expLayout);
  expMat.appendChild(expChassis);

  /* ==================== 4. FX LOOP & PAN VISUAL RACK ==================== */
  const loopRack = $("loopKnobsRack");
  if (loopRack) {
    loopRack.innerHTML = "";
    const commitLoopOpts = async () => {
      const body = {
        pan: Number($("pmPan").value),
        sendLevel: Number($("pmSend").value),
        returnLevel: Number($("pmReturn").value),
      };
      if (!$("pmLoopMode").disabled) body.loopMode = Number($("pmLoopMode").value);
      try {
        state.device = await api("/api/preset/options", { method: "POST", body });
        renderAll();
        toast("Pan / FX Loop aplicados en vivo", "ok");
      } catch (err) { toast(err.message, "error"); }
    };

    const panKnob = createHwRotaryKnob({
      label: "PAN ESTÉREO",
      min: -100,
      max: 100,
      step: 1,
      value: p.pan ?? 0,
      defaultVal: 0,
      accent: "#38bdf8",
      size: 66,
      formatValue: (v) => (v === 0 ? "CENTER" : v < 0 ? `L ${Math.abs(v)}` : `R ${v}`),
      onInput: (v) => { $("pmPan").value = v; },
      onCommit: commitLoopOpts,
    });
    const sendKnob = createHwRotaryKnob({
      label: "FX SEND LEVEL",
      min: 0,
      max: 100,
      step: 1,
      value: p.fxSendLevel ?? 50,
      defaultVal: 50,
      accent: "#f97316",
      size: 66,
      formatValue: (v) => `${v}%`,
      onInput: (v) => { $("pmSend").value = v; },
      onCommit: commitLoopOpts,
    });
    const retKnob = createHwRotaryKnob({
      label: "FX RETURN LEVEL",
      min: 0,
      max: 100,
      step: 1,
      value: p.fxReturnLevel ?? 50,
      defaultVal: 50,
      accent: "#10b981",
      size: 66,
      formatValue: (v) => `${v}%`,
      onInput: (v) => { $("pmReturn").value = v; },
      onCommit: commitLoopOpts,
    });

    loopRack.appendChild(panKnob);
    loopRack.appendChild(sendKnob);
    loopRack.appendChild(retKnob);

    $("pmPan").oninput = () => panKnob.setValue($("pmPan").value);
    $("pmSend").oninput = () => sendKnob.setValue($("pmSend").value);
    $("pmReturn").oninput = () => retKnob.setValue($("pmReturn").value);
  }
}

/* ==================== GLOBAL SETTINGS & FOOTSWITCHES ==================== */
async function loadGlobalSettings() {
  try {
    state.settings = await api("/api/settings");
    renderGlobalSettings();
  } catch (err) {
    toast("Error leyendo configuración global: " + err.message, "error");
  }
}

function actionGlowColor(name, fsIdx = -1) {
  const isLight = isLightTheme();
  const isHw = pedalArtMode() === "gp200-hw";
  const acc = currentAccentHex();
  if (!name || name === "None") return isLight ? "#d9d9d9" : "#2a2a2a";
  if (name.startsWith("Scene") || name === "Capture") return isHw ? "#f59e0b" : acc;
  if (name === "Looper" || name === "Tuner") return isHw ? "#22c55e" : acc;
  if (isHw && name.startsWith("CTRL")) return "#38bdf8";
  return isLight ? "#0b0b0b" : "#f2f2f2";
}

function renderGlobalSettings() {
  const s = state.settings;
  if (!s) return;

  // 1. Footswitch Mode & Hardware Pedalboard
  const mode = s.activeFootswitchMode ?? 0;
  $("gFsMode").value = String(s.globalsMap[35] ?? 0);
  $("btnResetFsTemplate").classList.toggle("hidden", mode === 3);

  document.querySelectorAll("#fsModePills .mode-pill").forEach((b) => {
    const m = Number(b.dataset.fsmode);
    b.classList.toggle("active", m === mode);
    if (m === 3) b.disabled = !s.scenesSupported;
  });

  const grid = $("fsHardwareGrid");
  grid.innerHTML = "";
  const isSceneMode = mode === 3;
  const actionsList = isSceneMode ? s.sceneActions : s.standardActions;
  const tplData = isSceneMode
    ? (s.sceneFootswitches?.actions || new Array(16).fill(0))
    : (s.footswitchTemplates?.[mode] || new Array(20).fill(0));

  for (let i = 0; i < 8; i++) {
    const tapSlot = i * 2;
    const holdSlot = i * 2 + 1;
    const tapVal = tplData[tapSlot] ?? 0;
    const holdVal = tplData[holdSlot] ?? 0;
    const tapName = actionsList[tapVal] || `Acción ${tapVal}`;
    const glow = actionGlowColor(tapName, i);

    const unit = document.createElement("div");
    unit.className = "fs-stomp-unit";
    unit.innerHTML = `
      <div class="fs-unit-title">FS ${i + 1}</div>
      <div class="fs-ring" style="--fs-glow:${glow};border-color:${glow}">${i + 1}</div>
      <div class="fs-assign-row"><span>TAP</span><select class="fs-sel-tap"></select></div>
      <div class="fs-assign-row"><span>HOLD</span><select class="fs-sel-hold"></select></div>
    `;

    const fillSel = (sel, slotIdx, curVal) => {
      actionsList.forEach((aname, aidx) => {
        const o = document.createElement("option");
        o.value = aidx;
        o.textContent = aname;
        sel.appendChild(o);
      });
      if (curVal >= actionsList.length) {
        const o = document.createElement("option");
        o.value = curVal;
        o.textContent = `Custom (${curVal})`;
        sel.appendChild(o);
      }
      sel.value = curVal;
      sel.addEventListener("change", async () => {
        const act = Number(sel.value);
        try {
          if (isSceneMode) {
            await api("/api/scenes/footswitch", { method: "POST", body: { slot: slotIdx, action: act } });
            await loadGlobalSettings();
          } else {
            state.settings = await api("/api/settings/footswitch", {
              method: "POST",
              body: { template: mode, slot: slotIdx, action: act },
            });
            renderGlobalSettings();
          }
          toast(`FS ${i + 1} (${slotIdx % 2 === 0 ? "TAP" : "HOLD"}) → ${actionsList[act] || act}`, "ok");
        } catch (err) { toast(err.message, "error"); }
      });
    };

    fillSel(unit.querySelector(".fs-sel-tap"), tapSlot, tapVal);
    fillSel(unit.querySelector(".fs-sel-hold"), holdSlot, holdVal);
    grid.appendChild(unit);
  }

  // Combos (only in Patch/Stomp/User)
  $("fsCombosWrap").classList.toggle("hidden", isSceneMode);
  if (!isSceneMode) {
    const cg = $("fsCombosGrid");
    cg.innerHTML = "";
    (s.comboNames || []).forEach((cname, cidx) => {
      const slotIdx = 16 + cidx;
      const curVal = tplData[slotIdx] ?? 0;
      const card = document.createElement("div");
      card.className = "fs-combo-card";
      card.innerHTML = `<strong>${cname}</strong><select></select>`;
      const sel = card.querySelector("select");
      s.standardActions.forEach((aname, aidx) => {
        const o = document.createElement("option");
        o.value = aidx;
        o.textContent = aname;
        sel.appendChild(o);
      });
      sel.value = curVal;
      sel.addEventListener("change", async () => {
        try {
          state.settings = await api("/api/settings/footswitch", {
            method: "POST",
            body: { template: mode, slot: slotIdx, action: Number(sel.value) },
          });
          renderGlobalSettings();
          toast(`${cname} → ${s.standardActions[Number(sel.value)]}`, "ok");
        } catch (err) { toast(err.message, "error"); }
      });
      cg.appendChild(card);
    });
  }

  // 2. Grouped global settings lists
  renderSettingGroup("settingsIoList", s.globals.filter((g) => g.group === "io"));
  renderSettingGroup("settingsUsbList", s.globals.filter((g) => g.group === "usb"));
  renderSettingGroup("settingsMidiList", s.globals.filter((g) => g.group === "midi"));
  const expMode = s.globalsMap[12] ?? 0;
  const extItems = s.globals.filter((g) => {
    if (g.selector === 12) return true;
    if (g.selector === 31) return expMode >= 1;
    if (g.selector === 33) return expMode >= 2;
    return false;
  });
  renderSettingGroup("settingsExtList", extItems);

  // 3. Global EQ
  $("gEqToggle").checked = (s.globalsMap[30] ?? 0) !== 0;
  renderGlobalEq(s);

  // 4. MIDI CC Table
  renderMidiCcTable(s.midiCcList || [], $("midiCcSearch").value);

  // 5. Drum Machine
  renderDrum(s);
}

function renderSettingGroup(containerId, items) {
  const el = $(containerId);
  el.innerHTML = "";
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "setting-row";
    row.innerHTML = `<label>${item.name}</label><div class="setting-ctrl"></div>`;
    const ctrl = row.querySelector(".setting-ctrl");

    if (item.choices) {
      const sel = document.createElement("select");
      item.choices.forEach((ch, idx) => {
        const o = document.createElement("option");
        o.value = item.min + idx;
        o.textContent = ch;
        sel.appendChild(o);
      });
      sel.value = item.value;
      sel.addEventListener("change", async () => {
        try {
          state.settings = await api("/api/settings/global", {
            method: "POST",
            body: { selector: item.selector, value: Number(sel.value) },
          });
          renderGlobalSettings();
          toast(`${item.name} = ${sel.options[sel.selectedIndex].textContent}`, "ok");
        } catch (err) { toast(err.message, "error"); }
      });
      ctrl.appendChild(sel);
    } else {
      const rng = document.createElement("input");
      rng.type = "range";
      rng.min = item.min;
      rng.max = item.max;
      rng.step = 1;
      rng.value = item.value;
      const valEl = document.createElement("span");
      valEl.className = "setting-val";
      valEl.textContent = `${item.value > 0 ? "+" : ""}${item.value} dB`;
      rng.addEventListener("input", () => {
        const v = Number(rng.value);
        valEl.textContent = `${v > 0 ? "+" : ""}${v} dB`;
      });
      rng.addEventListener("change", async () => {
        try {
          state.settings = await api("/api/settings/global", {
            method: "POST",
            body: { selector: item.selector, value: Number(rng.value) },
          });
          toast(`${item.name} = ${rng.value} dB`, "ok");
        } catch (err) { toast(err.message, "error"); }
      });
      ctrl.appendChild(rng);
      ctrl.appendChild(valEl);
    }
    el.appendChild(row);
  });
}

/* ==================== GLOBAL EQ CURVE + BANDS ==================== */
function renderGlobalEq(s) {
  drawEqSvg(s.eqMap);

  const grid = $("eqBandsGrid");
  grid.innerHTML = "";
  const bands = [
    { title: "Cuts & Master", selectors: [1, 28, 30] },
    { title: "Banda 1 (Low)", selectors: [8, 10, 9] },
    { title: "Banda 2 (Low-Mid)", selectors: [12, 14, 13] },
    { title: "Banda 3 (High-Mid)", selectors: [16, 18, 17] },
    { title: "Banda 4 (High)", selectors: [20, 22, 21] },
  ];

  bands.forEach((b) => {
    const card = document.createElement("div");
    card.className = "eq-band-card";
    card.innerHTML = `<div class="eq-band-title">${b.title}</div>`;

    b.selectors.forEach((selId) => {
      const def = s.eq.find((x) => x.selector === selId);
      if (!def) return;
      const row = document.createElement("div");
      row.className = "eq-param-row";
      const isLog = def.unit === "Hz";
      const step = def.unit === "Q" ? 0.1 : (def.unit === "dB" ? 0.5 : 1);

      // For Hz sliders use log scale 0..1000 for smooth musical control!
      const toSlider = (hz) => Math.round(((Math.log10(Math.max(19, hz)) - Math.log10(19)) / (Math.log10(20001) - Math.log10(19))) * 1000);
      const fromSlider = (pos) => {
        const hz = Math.pow(10, Math.log10(19) + (pos / 1000) * (Math.log10(20001) - Math.log10(19)));
        return Math.max(def.min, Math.min(def.max, Math.round(hz)));
      };

      const fmtVal = (v) => {
        if (selId === 1 && v <= 19) return "OFF (19 Hz)";
        if (selId === 28 && v >= 20001) return "OFF (20 kHz)";
        if (def.unit === "Hz") return v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${Math.round(v)} Hz`;
        if (def.unit === "dB") return `${v > 0 ? "+" : ""}${Number(v).toFixed(1)} dB`;
        if (def.unit === "Q") return Number(v).toFixed(1);
        return `${Math.round(v)}%`;
      };

      const shortName = def.name.includes("·") ? def.name.split("·")[1].trim() : def.name;
      row.innerHTML = `
        <div class="eq-param-top">
          <span class="hint">${shortName}</span>
          <strong class="eq-val">${fmtVal(def.value)}</strong>
        </div>
        <input type="range" min="${isLog ? 0 : def.min}" max="${isLog ? 1000 : def.max}" step="${isLog ? 1 : step}" value="${isLog ? toSlider(def.value) : def.value}">
      `;
      const rng = row.querySelector("input");
      const vSpan = row.querySelector(".eq-val");

      rng.addEventListener("input", () => {
        const realVal = isLog ? fromSlider(Number(rng.value)) : Number(rng.value);
        vSpan.textContent = fmtVal(realVal);
        s.eqMap[selId] = realVal;
        drawEqSvg(s.eqMap);
      });
      rng.addEventListener("change", async () => {
        const realVal = isLog ? fromSlider(Number(rng.value)) : Number(rng.value);
        try {
          state.settings = await api("/api/settings/eq", {
            method: "POST",
            body: { selector: selId, value: realVal },
          });
          drawEqSvg(state.settings.eqMap);
        } catch (err) { toast(err.message, "error"); }
      });
      card.appendChild(row);
    });
    grid.appendChild(card);
  });
}

function drawEqSvg(eqMap) {
  const svg = $("eqSvg");
  if (!svg || !eqMap) return;
  const W = 800, H = 220, padX = 24, padY = 18;
  const minLog = Math.log10(20), maxLog = Math.log10(20000);
  const xOf = (f) => padX + ((Math.log10(Math.max(20, Math.min(20000, f))) - minLog) / (maxLog - minLog)) * (W - 2 * padX);
  const yOf = (db) => padY + ((20 - Math.max(-20, Math.min(20, db))) / 40) * (H - 2 * padY);

  const bands = [
    { f: eqMap[8] || 100, g: eqMap[10] || 0, q: eqMap[9] || 0.7 },
    { f: eqMap[12] || 500, g: eqMap[14] || 0, q: eqMap[13] || 0.7 },
    { f: eqMap[16] || 1000, g: eqMap[18] || 0, q: eqMap[17] || 0.7 },
    { f: eqMap[20] || 5000, g: eqMap[22] || 0, q: eqMap[21] || 0.7 },
  ];
  const lowCut = eqMap[1] || 19;
  const highCut = eqMap[28] || 20001;

  function gainAt(freq) {
    let db = 0;
    for (const b of bands) {
      if (Math.abs(b.g) < 0.01) continue;
      const ratio = Math.log2(freq / b.f);
      const width = 1.0 / Math.max(0.15, b.q);
      db += b.g * Math.exp(-0.5 * Math.pow(ratio / (width * 0.65), 2));
    }
    if (lowCut > 20 && freq < lowCut) db -= Math.min(24, 12 * Math.log2(lowCut / freq));
    if (highCut < 20000 && freq > highCut) db -= Math.min(24, 12 * Math.log2(freq / highCut));
    return Math.max(-20, Math.min(20, db));
  }

  let gridSvg = "";
  for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) {
    const x = xOf(f);
    gridSvg += `<line x1="${x}" y1="${padY}" x2="${x}" y2="${H - padY}" stroke="rgba(148,163,184,0.1)"/>`;
    gridSvg += `<text x="${x}" y="${H - 4}" fill="#64748b" font-size="9.5" text-anchor="middle">${f >= 1000 ? f / 1000 + "k" : f}</text>`;
  }
  for (const db of [-12, 0, 12]) {
    const y = yOf(db);
    gridSvg += `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="${db === 0 ? "rgba(148,163,184,0.3)" : "rgba(148,163,184,0.1)"}"/>`;
  }

  const pts = [];
  for (let i = 0; i <= 140; i++) {
    const f = Math.pow(10, minLog + (i / 140) * (maxLog - minLog));
    pts.push(`${xOf(f).toFixed(1)},${yOf(gainAt(f)).toFixed(1)}`);
  }
  const areaPts = `${xOf(20).toFixed(1)},${yOf(0).toFixed(1)} ${pts.join(" ")} ${xOf(20000).toFixed(1)},${yOf(0).toFixed(1)}`;

  const isLight = isLightTheme();
  const isHw = pedalArtMode() === "gp200-hw";
  const lineCol = currentAccentHex();
  const dotBg = isHw ? "#38bdf8" : lineCol;
  const dotInk = isLight ? "#ffffff" : "#000000";
  const dotBorder = isLight ? "#ffffff" : "#000000";

  let dotsSvg = "";
  bands.forEach((b, idx) => {
    const x = xOf(b.f), y = yOf(gainAt(b.f));
    dotsSvg += `<circle cx="${x}" cy="${y}" r="8" fill="${dotBg}" stroke="${dotBorder}" stroke-width="2"/>`;
    dotsSvg += `<text x="${x}" y="${y + 3.2}" fill="${dotInk}" font-family="Space Mono, monospace" font-size="9" font-weight="700" text-anchor="middle">${idx + 1}</text>`;
  });

  svg.innerHTML = `
    <defs>
      <linearGradient id="eqFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lineCol}" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="${lineCol}" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${gridSvg}
    <polygon points="${areaPts}" fill="url(#eqFill)"/>
    <polyline points="${pts.join(" ")}" fill="none" stroke="${lineCol}" stroke-width="2.2" stroke-linejoin="round"/>
    ${dotsSvg}
  `;
}

function renderMidiCcTable(rows, query = "") {
  const body = $("midiCcBody");
  body.innerHTML = "";
  const q = query.trim().toLowerCase();
  rows
    .filter((r) => !q || String(r.Controller).includes(q) || String(r.Meaning || "").toLowerCase().includes(q))
    .forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>CC ${r.Controller}</td><td>${r.Range || ""}</td><td>${r.Meaning || ""}</td>`;
      body.appendChild(tr);
    });
}

function renderDrum(s) {
  const d = s.drum;
  const sel = $("drumPatternSelect");
  sel.innerHTML = "";
  (s.drumPatterns || []).forEach((name, idx) => {
    const o = document.createElement("option");
    o.value = idx;
    o.textContent = `${String(idx + 1).padStart(3, "0")} · ${name}`;
    sel.appendChild(o);
  });
  sel.value = d.pattern;

  const btn = $("btnDrumPlay");
  btn.textContent = d.playing ? "■ Detener Ritmo" : "▶ Reproducir Ritmo";
  btn.className = "btn " + (d.playing ? "btn-danger" : "btn-accent");

  const wrap = $("drumKnobs");
  wrap.innerHTML = "";
  wrap.appendChild(createRotaryKnob({
    label: "Volumen", value: d.volume, min: 0, max: 100, step: 1, defaultVal: 50, unit: "%", color: "#d71921",
    onCommit: async (v) => {
      try { state.settings = await api("/api/settings/drum", { method: "POST", body: { volume: Math.round(v) } }); }
      catch (err) { toast(err.message, "error"); }
    },
  }));
  wrap.appendChild(createRotaryKnob({
    label: "Tempo", value: d.tempo, min: 40, max: 250, step: 1, defaultVal: 120, unit: "BPM", color: "#f2f2f2",
    onCommit: async (v) => {
      try { state.settings = await api("/api/settings/drum", { method: "POST", body: { tempo: Math.round(v) } }); }
      catch (err) { toast(err.message, "error"); }
    },
  }));
}

/* ==================== NAM TAB ==================== */
async function loadNamSlots() {
  try {
    $("namStatusBox").textContent = "Leyendo los 32 slots NAM desde la GP-200...";
    const res = await api("/api/nam/slots");
    state.namSlots = res.slots;
    renderNamGrid();
    state.catalog = await api("/api/catalog");
    $("namBadge").textContent = `${state.namSlots.filter((s) => s.used).length}/32`;
    $("namStatusBox").textContent = "32 slots leídos correctamente. Elegí un slot disponible para cargar una captura .nam A2 Lite.";
  } catch (err) {
    $("namStatusBox").textContent = "Error: " + err.message;
    toast(err.message, "error");
  }
}

function renderNamGrid() {
  const grid = $("namGrid");
  const sel = $("namSlotSelect");
  const prevSel = sel.value || "0";
  grid.innerHTML = "";
  sel.innerHTML = "";

  state.namSlots.forEach((s) => {
    const o = document.createElement("option");
    o.value = s.index;
    o.textContent = `${s.slotLabel} · ${s.name || "Vacío"}${s.canLoad ? "" : " (" + s.reason + ")"}`;
    o.disabled = !s.canLoad;
    sel.appendChild(o);

    const card = document.createElement("div");
    card.className = "nam-slot" + (s.canLoad ? "" : " locked") + (String(s.index) === String(prevSel) ? " selected" : "");
    card.innerHTML = `
      <div class="nam-slot-num"><span>${s.slotLabel}</span><span>${s.canLoad ? "libre" : s.reason}</span></div>
      <div class="nam-slot-name ${s.used ? "nam-slot-used" : ""}">${s.name || "— vacío —"}</div>
    `;
    card.addEventListener("click", () => {
      if (!s.canLoad) return toast(`Slot ${s.slotLabel} bloqueado: ${s.reason}`, "error");
      sel.value = s.index;
      document.querySelectorAll(".nam-slot").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
    });
    grid.appendChild(card);
  });
  sel.value = prevSel;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ==================== TONE3000 & LOCAL NAM LIBRARY ==================== */
let lastOpenedT3kToneId = null;

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function loadNamLibrary() {
  const list = $("namLibList");
  const onlyCompat = $("namLibOnlyCompat")?.checked ?? true;
  try {
    const res = await api(`/api/nam/library?compatible=${onlyCompat ? 1 : 0}`);
    if (res.dir) $("namLibDir").textContent = res.dir;
    list.innerHTML = "";
    if (!res.files || !res.files.length) {
      list.innerHTML = `<div class="hint">${onlyCompat
        ? "No hay archivos .nam compatibles con A2 Lite (48 kHz) en la carpeta todavía. Bajá uno desde TONE3000 o guardalo desde arriba."
        : "Tu biblioteca local está vacía. Guardá o descargá capturas .nam acá."}</div>`;
      return;
    }
    res.files.forEach((f) => {
      const row = document.createElement("div");
      row.className = "nam-lib-row";
      row.innerHTML = `
        <div class="nam-lib-info">
          <div>
            <strong>${escHtml(f.filename)}</strong>
            <span class="compat-badge ${f.compatible ? "ok" : "bad"}">${f.compatible ? "✓ A2 LITE 48kHz" : "✕ INCOMPATIBLE"}</span>
          </div>
          <div class="hint">${escHtml(f.detail)} · ${(f.size / 1024).toFixed(1)} KB</div>
        </div>
        <div class="nam-lib-actions">
          <input type="text" class="nam-lib-name-input" maxlength="16" value="${escHtml(f.suggestedName)}" title="Nombre en pantalla GP-200 (máx. 16)">
          <button class="btn ${f.compatible ? "btn-primary" : "btn-ghost"} btn-sm btn-lib-up" ${f.compatible ? "" : "disabled"}>⬆ Subir al slot elegido</button>
        </div>
      `;
      const nameIn = row.querySelector(".nam-lib-name-input");
      const upBtn = row.querySelector(".btn-lib-up");
      upBtn.addEventListener("click", async () => {
        const slot = Number($("namSlotSelect").value || 0);
        const name = nameIn.value.trim() || f.suggestedName;
        upBtn.disabled = true;
        $("namStatusBox").textContent = `Subiendo '${name}' desde biblioteca al slot NAM ${String(slot + 1).padStart(2, "0")}... No desconectes la GP-200.`;
        try {
          const r = await api("/api/nam/library/upload-to-device", {
            method: "POST",
            body: { filename: f.filename, slot, name },
          });
          state.namSlots = r.slots;
          renderNamGrid();
          state.catalog = await api("/api/catalog");
          $("namBadge").textContent = `${state.namSlots.filter((s) => s.used).length}/32`;
          $("namStatusBox").textContent = `¡Listo! '${r.name}' subido y verificado byte-a-byte en NAM ${String(slot + 1).padStart(2, "0")} (CRC ${r.crc}).\nBackup previo: ${r.backupFile}`;
          toast(`NAM '${r.name}' cargado en slot ${String(slot + 1).padStart(2, "0")}`, "ok");
        } catch (err) {
          $("namStatusBox").textContent = "Error: " + err.message;
          toast(err.message, "error");
        } finally {
          upBtn.disabled = !f.compatible;
        }
      });
      list.appendChild(row);
    });
  } catch (err) {
    list.innerHTML = `<div class="hint">Error leyendo biblioteca local: ${escHtml(err.message)}</div>`;
  }
}

async function loadT3kStatus(autoOpenSelected = false) {
  try {
    const st = await api("/api/tone3000/status");
    const pill = $("t3kConnPill");
    if (st.connected) {
      pill.textContent = "CONECTADO · NAM A2";
      pill.style.background = "var(--fg)";
      pill.style.color = "var(--ink)";
      $("btnT3kDisconnect").classList.remove("hidden");
    } else if (st.hasKey) {
      pill.textContent = `KEY GUARDADA (${st.keyPrefix})`;
      pill.style.background = "";
      pill.style.color = "";
      $("btnT3kDisconnect").classList.add("hidden");
    } else {
      pill.textContent = "SIN CONECTAR";
      pill.style.background = "";
      pill.style.color = "";
      $("btnT3kDisconnect").classList.add("hidden");
    }
    if (st.hasKey && !$("t3kKeyInput").value) {
      $("t3kKeyInput").placeholder = `${st.keyPrefix} (guardada)`;
    }
    if (autoOpenSelected && st.connected && st.lastSelectedToneId && st.lastSelectedToneId !== lastOpenedT3kToneId) {
      lastOpenedT3kToneId = st.lastSelectedToneId;
      await openT3kModels(st.lastSelectedToneId);
    }
  } catch (err) {
    $("t3kStatusBox").textContent = "Error leyendo estado TONE3000: " + err.message;
  }
}

async function startT3kOauth(prompt = null) {
  try {
    const gear = $("t3kGear").value;
    const res = await api("/api/tone3000/oauth-start", { method: "POST", body: { prompt, gear } });
    window.open(res.authorizeUrl, "t3k_oauth", "width=560,height=740");
    $("t3kStatusBox").textContent = "Se abrió TONE3000 para autorizar / elegir captura NAM Architecture 2. Apenas confirmes, vuelve solo acá.";
  } catch (err) {
    $("t3kStatusBox").textContent = err.message;
    toast(err.message, "error");
  }
}

async function browseT3k(mode = "trending") {
  const q = $("t3kQuery").value.trim();
  const gear = $("t3kGear").value;
  if (mode === "search" && !q) {
    return toast("Escribí qué ampli o pedal querés buscar", "error");
  }
  $("t3kStatusBox").textContent = `Consultando TONE3000 (${mode}${q ? `: "${q}"` : ""})${$("t3kOnlyLite")?.checked ? " · Solo NAM A2 Lite" : " · Todos los resultados"}...`;
  const grid = $("t3kResults");
  grid.innerHTML = "";
  try {
    const onlyLite = $("t3kOnlyLite")?.checked ? "1" : "0";
    const params = new URLSearchParams({ mode, query: q, gear, page: "1", only_lite: onlyLite });
    const res = await api(`/api/tone3000/browse?${params.toString()}`);
    if (!res.tones || !res.tones.length) {
      $("t3kStatusBox").textContent = "No aparecieron resultados para esa búsqueda. Probá desactivar el filtro 'Solo NAM A2 Lite' o usar otro nombre.";
      return;
    }
    $("t3kStatusBox").textContent = `Encontrados ${res.tones.length} resultados en TONE3000. Hacé clic en "Ver modelos" para instalar en tu GP-200.`;
    res.tones.forEach((t) => {
      const card = document.createElement("div");
      card.className = "t3k-item";
      card.innerHTML = `
        <div>
          <div class="t3k-item-title">${escHtml(t.title)}</div>
          <div class="t3k-item-meta">
            ${t.gear ? `<span>${escHtml(t.gear.toUpperCase())}</span>` : ""}
            ${t.make ? `<span>· ${escHtml(t.make)}</span>` : ""}
            ${t.creator ? `<span>· @${escHtml(t.creator)}</span>` : ""}
            ${t.modelsCount ? `<span>· ${t.modelsCount} modelos</span>` : ""}
          </div>
          ${t.description ? `<div class="t3k-item-desc">${escHtml(t.description)}</div>` : ""}
        </div>
        <div class="t3k-item-foot">
          <a class="btn btn-ghost btn-sm" href="${escHtml(t.url)}" target="_blank" rel="noopener">Web ↗</a>
          <button class="btn btn-primary btn-sm btn-open-models">Ver modelos .nam</button>
        </div>
      `;
      card.querySelector(".btn-open-models").addEventListener("click", () => openT3kModels(t.id));
      const descEl = card.querySelector(".t3k-item-desc");
      if (descEl && t.description) autoTranslateT3kEl(descEl, t.description);
      grid.appendChild(card);
    });
  } catch (err) {
    $("t3kStatusBox").textContent = "Error TONE3000: " + err.message;
    toast(err.message, "error");
  }
}

const _t3kTransCache = new Map();
async function autoTranslateT3kEl(el, text) {
  const lang = (localStorage.getItem("gp200_lang_v1") || "es").toLowerCase();
  if (!el || !text || lang === "en") return;
  const key = `${lang}:${text}`;
  if (_t3kTransCache.has(key)) { el.textContent = _t3kTransCache.get(key); return; }
  try {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`);
    if (!r.ok) return;
    const data = await r.json();
    const translated = Array.isArray(data?.[0]) ? data[0].map((p) => p?.[0] || "").join("") : "";
    if (translated && translated.trim()) {
      _t3kTransCache.set(key, translated.trim());
      el.textContent = translated.trim();
    }
  } catch (_) {}
}

async function openT3kModels(toneId) {
  const box = $("t3kModelsBox");
  const onlyLite = $("t3kOnlyLite").checked;
  box.classList.remove("hidden");
  box.innerHTML = `<div class="hint">Cargando modelos .nam del tono #${escHtml(toneId)}...</div>`;
  try {
    const res = await api(`/api/tone3000/models?tone_id=${encodeURIComponent(toneId)}&only_lite=${onlyLite ? 1 : 0}`);
    const t = res.tone;
    box.innerHTML = `
      <div class="card-head" style="margin-bottom:6px;">
        <div>
          <h3>${escHtml(t.title)}</h3>
          <div class="subtitle">${t.creator ? `@${escHtml(t.creator)} · ` : ""}${escHtml(t.gear || "NAM A2")} · ${res.models.length} modelo(s)</div>
        </div>
        <div class="row-gap">
          <a class="btn btn-ghost btn-sm" href="${escHtml(t.url)}" target="_blank" rel="noopener">Abrir en TONE3000 ↗</a>
          <button class="btn btn-ghost btn-sm" id="btnCloseT3kModels">✕ Cerrar</button>
        </div>
      </div>
      <div id="t3kModelsList"></div>
    `;
    box.querySelector("#btnCloseT3kModels").addEventListener("click", () => box.classList.add("hidden"));
    const mList = box.querySelector("#t3kModelsList");
    if (!res.models.length) {
      mList.innerHTML = `<div class="hint">Este tono no trae modelos Architecture 2 publicados en el feed.</div>`;
      return;
    }
    res.models.forEach((m) => {
      const row = document.createElement("div");
      row.className = "t3k-model-row";
      const badgeTxt = m.isIr ? "CAB / IR" : (m.likelyA2Lite ? "NAM A2 LITE" : (m.size || "NAM → SnapTone"));
      const badgeCls = m.isIr ? "ok" : (m.likelyA2Lite ? "ok" : "");
      row.innerHTML = `
        <div>
          <strong>${escHtml(m.name)}</strong>
          <span class="compat-badge ${badgeCls}">${escHtml(badgeTxt)}</span>
        </div>
        <button class="btn btn-primary btn-sm btn-dl-model">⬇ Instalar en GP-200</button>
      `;
      const btn = row.querySelector(".btn-dl-model");
      btn.addEventListener("click", async () => {
        openSmartUploadDestinationModal({
          title: m.name,
          isIr: !!m.isIr,
          isA2Lite: !!m.likelyA2Lite,
          gear: m.gear || t.gear || "",
          onSelect: async (targetBlock, slotIdx) => {
            btn.disabled = true;
            btn.textContent = "Descargando e instalando...";
            try {
              const dl = await api("/api/tone3000/download", {
                method: "POST",
                body: { modelUrl: m.modelUrl, filename: m.name, toneTitle: t.title, targetBlock, slot: slotIdx },
              });
              const targetLabel = targetBlock === "ir" ? `IR ${String(slotIdx + 1).padStart(2, "0")}` : (targetBlock === "nam" ? `NAM ${String(slotIdx + 1).padStart(2, "0")}` : `SnapTone (${targetBlock.toUpperCase()} #${slotIdx + 1})`);
              const shortName = String(m.name || t.title || dl.filename || "TONE").replace(/\.[^.]+$/, "").slice(0, 16);
              if (state.connected && targetBlock === "nam") {
                await api("/api/nam/library/upload-to-device", {
                  method: "POST",
                  body: { filename: dl.filename, slot: slotIdx, name: shortName },
                });
                $("t3kStatusBox").textContent = `✓ Instalado en ${targetLabel}: ${dl.filename}`;
                toast(`✓ Instalado en ${targetLabel}: ${shortName}`, "ok");
                if (typeof refreshNamSlots === "function") refreshNamSlots().catch(() => {});
              } else if (state.connected && targetBlock === "ir") {
                await api("/api/ir/library/upload-to-device", {
                  method: "POST",
                  body: { filename: dl.filename, slot: slotIdx, name: shortName },
                });
                $("t3kStatusBox").textContent = `✓ Instalado en ${targetLabel}: ${dl.filename}`;
                toast(`✓ Instalado en ${targetLabel}: ${shortName}`, "ok");
                if (typeof refreshIrSlots === "function") refreshIrSlots().catch(() => {});
              } else {
                $("t3kStatusBox").textContent = `✓ Guardado para ${targetLabel}: ${dl.filename}\n${dl.message || ""}`;
                toast(`✓ Listo para ${targetLabel}: ${dl.filename}`, "ok");
              }
              await loadNamLibrary();
            } catch (err) {
              toast(err.message, "error");
            } finally {
              btn.disabled = false;
              btn.textContent = "⬇ Instalar en GP-200";
            }
          },
        });
      });
      mList.appendChild(row);
    });
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    box.innerHTML = `<div class="hint">Error cargando modelos: ${escHtml(err.message)}</div>`;
  }
}

function openSmartUploadDestinationModal({ title, isIr, isA2Lite, gear, onSelect }) {
  document.getElementById("smartUploadDestModal")?.remove();
  const bd = document.createElement("div");
  bd.id = "smartUploadDestModal";
  bd.className = "modal-backdrop";
  bd.style.zIndex = "130";

  const choices = [];
  if (isIr) {
    choices.push({ id: "ir", title: "Bloque CAB · Slots IR (01–20)", desc: "Captura de cabina / IR: solo se carga en el apartado de IRs.", slots: 20, prefix: "IR", recommended: true });
  } else {
    if (isA2Lite) {
      choices.push({ id: "nam", title: "Bloque NAM (Slots 01–32)", desc: "Compatible nativo NAM A2 Lite 48kHz en tu GP-200.", slots: 32, prefix: "NAM", recommended: true });
    }
    const isPedal = /pedal|od|dist|fuzz|drive/i.test(`${gear} ${title}`);
    choices.push({
      id: isPedal ? "dst" : "amp",
      title: isPedal ? "Bloque DST · SnapTone (1–5)" : "Bloque AMP · SnapTone (1–5)",
      desc: isA2Lite ? "Conversión automática a SnapTone para usar en bloque AMP/DST." : "No es NAM A2 Lite: el bloque NAM solo acepta A2 Lite. Se convierte automáticamente a SnapTone.",
      slots: 5,
      prefix: "SnapTone",
      recommended: !isA2Lite,
    });
    if (!isPedal) {
      choices.push({
        id: "dst",
        title: "Bloque DST · SnapTone (1–5)",
        desc: "Conversión automática a SnapTone en el bloque de distorsión/overdrive.",
        slots: 5,
        prefix: "SnapTone",
        recommended: false,
      });
    }
  }

  let selectedTarget = choices[0];
  bd.innerHTML = `
    <div class="modal glass-card" style="max-width:500px;width:92vw;">
      <div class="card-head" style="margin-bottom:10px;">
        <div>
          <span class="eyebrow">CARGAR EN LA GP-200</span>
          <h2 style="margin:2px 0 0;font-size:16px;">${escHtml(title)}</h2>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="btnCloseSmartDest">✕</button>
      </div>
      ${!isIr && !isA2Lite ? `<div class="hint" style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);color:#fde68a;">⚠ El bloque <strong>NAM</strong> solo acepta <strong>NAM A2 Lite</strong>. Esta captura se convertirá automáticamente a <strong>SnapTone</strong>.</div>` : ""}
      <div id="smartDestChoices" style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;"></div>
      <div class="row-gap" style="justify-content:space-between;align-items:center;">
        <label style="font-size:12px;color:var(--grey);">Slot destino:
          <select id="smartDestSlot" style="margin-left:6px;"></select>
        </label>
        <button type="button" class="btn btn-primary" id="btnConfirmSmartDest">⬇ Cargar en pedalera</button>
      </div>
    </div>
  `;
  document.body.appendChild(bd);

  const listEl = bd.querySelector("#smartDestChoices");
  const slotSel = bd.querySelector("#smartDestSlot");
  const populateSlots = (ch) => {
    slotSel.innerHTML = Array.from({ length: ch.slots }, (_, i) =>
      `<option value="${i}">${ch.prefix} ${String(i + 1).padStart(2, "0")}</option>`
    ).join("");
  };
  const renderChoices = () => {
    listEl.innerHTML = "";
    choices.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = selectedTarget.id === ch.id;
      btn.style.cssText = `width:100%;text-align:left;padding:10px 12px;border-radius:12px;cursor:pointer;border:1.5px solid ${active ? "var(--accent, #22c55e)" : "var(--s3)"};background:${active ? "color-mix(in srgb, var(--accent, #22c55e) 14%, var(--s1))" : "var(--bg)"};color:var(--fg);`;
      btn.innerHTML = `<div style="font-weight:800;font-size:13px;">${escHtml(ch.title)} ${ch.recommended ? `<span class="compat-badge ok" style="margin-left:6px;">RECOMENDADO</span>` : ""}</div><div class="hint" style="margin-top:3px;">${escHtml(ch.desc)}</div>`;
      btn.addEventListener("click", () => { selectedTarget = ch; populateSlots(ch); renderChoices(); });
      listEl.appendChild(btn);
    });
  };
  populateSlots(selectedTarget);
  renderChoices();

  bd.querySelector("#btnCloseSmartDest").addEventListener("click", () => bd.remove());
  bd.addEventListener("click", (e) => { if (e.target === bd) bd.remove(); });
  bd.querySelector("#btnConfirmSmartDest").addEventListener("click", () => {
    const slotIdx = Number(slotSel.value) || 0;
    const targetId = selectedTarget.id;
    bd.remove();
    if (onSelect) onSelect(targetId, slotIdx);
  });
}

// Wire clean direct Capture (.nam) & IR (.wav) upload buttons + discreet TONE3000 auth toggle
document.getElementById("btnToggleT3kAuth")?.addEventListener("click", () => {
  document.getElementById("t3kAuthBarWrap")?.classList.toggle("hidden");
});
document.getElementById("btnQuickLoadCapture")?.addEventListener("click", () => document.getElementById("quickCaptureInput")?.click());
document.getElementById("btnQuickLoadIr")?.addEventListener("click", () => document.getElementById("quickIrInput")?.click());

document.getElementById("quickCaptureInput")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  e.target.value = "";
  if (!f) return;
  const txt = await f.text().catch(() => "");
  const isA2Lite = /lite/i.test(f.name) || (/"architecture"\s*:\s*"WaveNet"/i.test(txt) && txt.length < 40000);
  openSmartUploadDestinationModal({
    title: f.name,
    isIr: false,
    isA2Lite,
    gear: "",
    onSelect: async (targetBlock, slotIdx) => {
      try {
        const shortName = f.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 16) || "CAPTURE";
        if (targetBlock === "nam") {
          await api("/api/nam/upload", { method: "POST", body: { slot: slotIdx, name: shortName, namText: txt, filename: f.name } });
          toast(`✓ Captura '${shortName}' cargada en NAM ${String(slotIdx + 1).padStart(2, "0")}`, "ok");
          await loadNamSlots?.();
        } else {
          toast(`✓ Captura '${shortName}' lista para ${targetBlock.toUpperCase()} SnapTone #${slotIdx + 1}`, "ok");
        }
      } catch (err) { toast(err.message, "error"); }
    },
  });
});

document.getElementById("quickIrInput")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  e.target.value = "";
  if (!f) return;
  openSmartUploadDestinationModal({
    title: f.name,
    isIr: true,
    isA2Lite: false,
    gear: "cab",
    onSelect: async (_targetBlock, slotIdx) => {
      try {
        const shortName = f.name.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9 _-]/g, "").slice(0, 16) || "USER_IR";
        const buf = await f.arrayBuffer();
        const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
        await api("/api/ir/upload", { method: "POST", body: { slot: slotIdx, name: shortName, wavBase64: b64, filename: f.name } });
        toast(`✓ IR '${shortName}' cargado en IR ${String(slotIdx + 1).padStart(2, "0")}`, "ok");
        await loadIrSlots?.();
      } catch (err) { toast(err.message, "error"); }
    },
  });
});

/* ==================== OFFLINE PRESETS LIBRARY ==================== */
let _offlineLibCache = [];

function formatOfflineTime(mtime) {
  if (!mtime) return "";
  const d = new Date(mtime * 1000);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const hhmm = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return `Hoy ${hhmm}`;
  const yest = new Date(now.getTime() - 86400000);
  if (d.toDateString() === yest.toDateString()) return `Ayer ${hhmm}`;
  return d.toLocaleDateString([], { day: "2-digit", month: "2-digit" });
}

function buildOfflineSlotOptions() {
  let slotOpts = "";
  for (let i = 0; i < 256; i++) {
    const nm = state.presetNames[String(i)];
    slotOpts += `<option value="${i}">${slotLabel(i)}${nm ? " · " + escHtml(nm.slice(0, 14)) : ""}</option>`;
  }
  return slotOpts;
}

function renderOfflineLibraryCards(query = "") {
  const list = $("offlineLibList");
  const countEl = $("offlineLibCount");
  if (!list) return;
  const q = (query || "").trim().toLowerCase();
  const filtered = q
    ? _offlineLibCache.filter((p) => {
        const hay = `${p.name || ""} ${p.amp || ""} ${p.filename || ""} ${(p.activeFamilies || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
    : _offlineLibCache;

  if (countEl) {
    countEl.textContent = q && _offlineLibCache.length
      ? `${filtered.length} / ${_offlineLibCache.length}`
      : String(_offlineLibCache.length);
  }

  list.innerHTML = "";
  if (!_offlineLibCache.length) {
    list.innerHTML = `
      <div class="offline-empty-state">
        <strong>Todavía no tenés presets offline</strong>
        <span class="hint">Tocá <b>＋ Crear desde cero</b>, cloná tu sonido actual o importá un archivo <code>.prst</code> / <code>.json</code> para editar aunque la GP-200 no esté enchufada.</span>
      </div>`;
    return;
  }
  if (!filtered.length) {
    list.innerHTML = `
      <div class="offline-empty-state">
        <strong>Sin resultados para "${escHtml(query.trim())}"</strong>
        <span class="hint">Probá buscando por nombre, ampli o tipo de efecto (ej: AMP, DLY, RVB).</span>
      </div>`;
    return;
  }

  const hwOnline = Boolean(state.device?.connected && !state.device?.offlineMode);
  const activeOfflineFile = state.device?.offlineMode ? state.device?.offlineFilename : null;

  filtered.forEach((p) => {
    const card = document.createElement("div");
    card.className = "offline-card";
    if (activeOfflineFile && activeOfflineFile === p.filename) {
      card.style.borderColor = "var(--accent, var(--red))";
    }

    const fams = Array.isArray(p.activeFamilies) ? p.activeFamilies : [];
    const chipsHtml = fams.length
      ? fams.map((fam) => {
          const col = FAMILY_ACCENT[fam] || "#94a3b8";
          return `<span class="off-fam-chip" style="border-color:${col}66;color:${col};background:${col}18">${escHtml(fam)}</span>`;
        }).join("")
      : `<span class="hint" style="font-size:11px;">Cadena en bypass</span>`;

    const when = formatOfflineTime(p.mtime);

    card.innerHTML = `
      <div class="offline-card-top">
        <div class="offline-card-title">
          <strong>${escHtml(p.name)}</strong>
          ${p.hasNam ? `<span class="compat-badge ok">NAM A2</span>` : ""}
          ${p.dualChain ? `<span class="badge">DUAL</span>` : ""}
        </div>
        ${when ? `<span class="hint" style="font-size:11px;white-space:nowrap;">${escHtml(when)}</span>` : ""}
      </div>
      <div class="offline-card-sub">
        <span class="badge">${escHtml(p.amp || "Sin ampli")}</span>
        <span class="hint" style="font-size:11.5px;">Vol ${p.volume ?? 50} · ${p.tempo ?? 120} BPM</span>
      </div>
      <div class="offline-card-chips">${chipsHtml}</div>
      <div class="offline-card-actions">
        <button class="btn btn-primary btn-sm btn-off-open" style="flex:1;">${uiIco("edit")} Editar</button>
        <button class="btn btn-ghost btn-sm btn-off-live" title="${hwOnline ? "Probar ahora mismo en la GP-200 sin sobrescribir ningún slot" : "Conectá la GP-200 por USB para probarlo en vivo"}">▶ Probar</button>
        <button class="btn btn-ghost btn-sm btn-off-toggle-flash" title="Elegir un slot de la GP-200 y grabarlo">${uiIco("save")} Grabar ▾</button>
      </div>
      <div class="offline-flash-bar hidden">
        <select class="offline-slot-sel" title="Slot destino en la GP-200"></select>
        <button class="btn btn-accent btn-sm btn-off-flash">Grabar</button>
      </div>
    `;

    card.querySelector(".btn-off-open").addEventListener("click", async () => {
      try {
        if (!state.catalog) state.catalog = await api("/api/catalog");
        state.device = await api("/api/offline/enter", { method: "POST", body: { mode: "open", filename: p.filename } });
        renderAll();
        switchTab("editor");
        toast(`Editando offline: ${p.name}`, "ok");
      } catch (err) { toast(err.message, "error"); }
    });

    card.querySelector(".btn-off-live").addEventListener("click", async () => {
      toast(`Enviando '${p.name}' en vivo a la GP-200...`);
      try {
        state.device = await api("/api/offline/push", { method: "POST", body: { filename: p.filename } });
        renderAll();
        switchTab("editor");
        toast(`'${p.name}' sonando en vivo en la GP-200`, "ok");
      } catch (err) { toast(err.message, "error"); }
    });

    const flashBar = card.querySelector(".offline-flash-bar");
    const slotSel = card.querySelector(".offline-slot-sel");
    const toggleFlashBtn = card.querySelector(".btn-off-toggle-flash");
    toggleFlashBtn.addEventListener("click", () => {
      const opening = flashBar.classList.contains("hidden");
      if (opening && !slotSel.options.length) {
        slotSel.innerHTML = buildOfflineSlotOptions();
        slotSel.value = String(state.currentSlot || 0);
      }
      flashBar.classList.toggle("hidden", !opening);
      toggleFlashBtn.innerHTML = opening ? "✕ Cerrar" : `${uiIco("save")} Grabar ▾`;
    });

    card.querySelector(".btn-off-flash").addEventListener("click", async () => {
      const slot = Number(slotSel.value);
      if (!confirm(`¿Grabar '${p.name}' en el slot ${slotLabel(slot)} de tu GP-200? (Se hace backup automático del slot previo)`)) return;
      toast(`Grabando '${p.name}' en ${slotLabel(slot)}...`);
      try {
        state.device = await api("/api/offline/push", { method: "POST", body: { filename: p.filename, saveSlot: slot } });
        renderAll();
        switchTab("editor");
        toast(`'${p.name}' grabado en ${slotLabel(slot)}`, "ok");
      } catch (err) { toast(err.message, "error"); }
    });

    list.appendChild(card);
  });
}

async function loadOfflineLibrary() {
  const list = $("offlineLibList");
  if (!list) return;
  try {
    const res = await api("/api/offline/list");
    if (res.dir && $("offlineLibDir")) $("offlineLibDir").textContent = res.dir;
    _offlineLibCache = res.presets || [];
    renderOfflineLibraryCards($("offlineLibSearch")?.value || "");
  } catch (err) {
    list.innerHTML = `<div class="offline-empty-state"><strong>Error leyendo presets offline</strong><span class="hint">${escHtml(err.message)}</span></div>`;
  }
}

async function enterOfflineStudio(mode = "new", filename = null) {
  try {
    resetToneHistory();
    if (!state.catalog) state.catalog = await api("/api/catalog");
    state.device = await api("/api/offline/enter", { method: "POST", body: { mode, filename } });
    renderAll();
    switchTab("editor");
    toast(mode === "clone" ? "Preset clonado a Modo Offline Studio" : "Modo Offline Studio activo", "ok");
  } catch (err) { toast(err.message, "error"); }
}

async function saveCurrentOfflinePreset() {
  const name = $("presetName").value.trim() || state.device?.preset?.name || "Offline Preset";
  try {
    const res = await api("/api/offline/save", { method: "POST", body: { name } });
    if (state.device?.offlineMode) {
      state.device.offlineFilename = res.filename;
      state.device.preset.name = res.name;
      renderAll();
    }
    toast(`Guardado offline: ${res.filename}`, "ok");
    loadOfflineLibrary();
  } catch (err) { toast(err.message, "error"); }
}

/* ==================== USER IR MANAGER & FREQUENCY CURVE ==================== */
async function loadUserIrs() {
  try {
    const res = await api("/api/ir/slots");
    state.userIrs = res.slots || [];
    renderIrGrid();
  } catch (err) {
    $("irStatusBox").textContent = "Error leyendo User IRs: " + err.message;
  }
}

function renderIrGrid() {
  const grid = $("irGrid");
  const sel = $("irSlotSelect");
  if (!grid || !sel) return;
  const prev = sel.value || "0";
  grid.innerHTML = "";
  sel.innerHTML = "";
  state.userIrs.forEach((ir) => {
    const o = document.createElement("option");
    o.value = ir.slot;
    o.textContent = `${ir.label} · ${ir.name || "Vacío"}`;
    sel.appendChild(o);

    const card = document.createElement("div");
    card.className = "nam-slot" + (String(ir.slot) === String(prev) ? " selected" : "");
    card.innerHTML = `
      <div class="nam-slot-num"><span>${ir.label}</span><span>${ir.used ? "ocupado" : "libre"}</span></div>
      <div class="nam-slot-name ${ir.used ? "nam-slot-used" : ""}">${escHtml(ir.name || "— vacío —")}</div>
    `;
    card.addEventListener("click", () => {
      sel.value = ir.slot;
      if (ir.name) $("irNameInput").value = ir.name;
      grid.querySelectorAll(".nam-slot").forEach((c) => c.classList.remove("selected"));
      card.classList.add("selected");
    });
    grid.appendChild(card);
  });
  sel.value = prev;
}

function drawIrCurveSvg(curve) {
  if (curve && curve.length) state.lastIrCurve = curve;
  const svg = $("irCurveSvg");
  if (!svg) return;
  const W = 600, H = 135, padX = 24, padY = 14;
  const minLog = Math.log10(25), maxLog = Math.log10(20000);
  const xOf = (f) => padX + ((Math.log10(Math.max(25, Math.min(20000, f))) - minLog) / (maxLog - minLog)) * (W - 2 * padX);
  const yOf = (db) => padY + ((0 - Math.max(-48, Math.min(0, db))) / 48) * (H - 2 * padY - 12);

  let grid = "";
  for (const f of [50, 100, 250, 500, 1000, 2000, 5000, 10000]) {
    const x = xOf(f);
    grid += `<line x1="${x}" y1="${padY}" x2="${x}" y2="${H - 18}" stroke="rgba(148,163,184,0.12)"/>`;
    grid += `<text x="${x}" y="${H - 4}" fill="#777" font-size="9" text-anchor="middle">${f >= 1000 ? (f / 1000) + "k" : f}</text>`;
  }
  for (const db of [-36, -24, -12, 0]) {
    const y = yOf(db);
    grid += `<line x1="${padX}" y1="${y}" x2="${W - padX}" y2="${y}" stroke="rgba(148,163,184,0.12)"/>`;
  }
  if (!curve || !curve.length) {
    svg.innerHTML = grid;
    return;
  }
  const pts = curve.map((c) => `${xOf(c.hz).toFixed(1)},${yOf(c.db).toFixed(1)}`);
  const baseY = yOf(-48).toFixed(1);
  const area = `${xOf(curve[0].hz).toFixed(1)},${baseY} ${pts.join(" ")} ${xOf(curve[curve.length - 1].hz).toFixed(1)},${baseY}`;
  const isLight = isLightTheme();
  const col = currentAccentHex();
  svg.innerHTML = `
    <defs><linearGradient id="irGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${col}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${col}" stop-opacity="0.02"/>
    </linearGradient></defs>
    ${grid}
    <polygon points="${area}" fill="url(#irGrad)"/>
    <polyline points="${pts.join(" ")}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
  `;
}

/* ==================== UNDO / REDO, A/B COMPARE, AUTO-SYNC & TAP TEMPO ==================== */
function capturePresetDiffState(p) {
  if (!p) return null;
  return {
    chain: [...p.chain],
    effects: p.effects.map((e) => ({
      module: e.module,
      family: e.family,
      ordinal: e.ordinal,
      enabled: !!e.enabled,
      parameters: (e.parameters || []).map((v) => (v === null || v === undefined ? 0 : Number(v))),
    })),
  };
}

function updateUndoButtons() {
  if ($("btnUndo")) $("btnUndo").disabled = state.undoStack.length === 0;
  if ($("btnRedo")) $("btnRedo").disabled = state.redoStack.length === 0;
}

function pushUndoSnapshot() {
  const snap = capturePresetDiffState(state.device?.preset);
  if (!snap) return;
  const serialized = JSON.stringify(snap);
  if (state.undoStack.length && state.undoStack[state.undoStack.length - 1]._key === serialized) return;
  snap._key = serialized;
  state.undoStack.push(snap);
  if (state.undoStack.length > 25) state.undoStack.shift();
  state.redoStack = [];
  updateUndoButtons();
}

async function applyPresetDiffState(targetSnap) {
  const cur = state.device?.preset;
  if (!cur || !targetSnap) return;
  for (let m = 0; m < 11; m++) {
    const a = cur.effects[m];
    const b = targetSnap.effects[m];
    const sameAlgo = a.family === b.family && a.ordinal === b.ordinal;
    const sameEnabled = !!a.enabled === !!b.enabled;
    const checkSlots = (a.paramDefs || []).map((pd) => pd.slot);
    const sameParams = checkSlots.every((s) => Math.abs((a.parameters[s] ?? 0) - (b.parameters[s] ?? 0)) < 0.001);
    if (!sameAlgo || !sameEnabled || !sameParams) {
      state.device = await api("/api/effect/paste", {
        method: "POST",
        body: {
          module: m,
          family: b.family,
          ordinal: b.ordinal,
          enabled: b.enabled,
          parameters: b.parameters,
        },
      });
    }
  }
  if (JSON.stringify(state.device.preset.chain) !== JSON.stringify(targetSnap.chain)) {
    state.device = await api("/api/chain/order", { method: "POST", body: { order: targetSnap.chain } });
  }
  rememberSnapshot(state.device);
  renderAll();
}

async function performUndo() {
  if (!state.undoStack.length) return;
  const cur = capturePresetDiffState(state.device?.preset);
  const prev = state.undoStack.pop();
  if (cur) state.redoStack.push(cur);
  updateUndoButtons();
  try {
    await applyPresetDiffState(prev);
    toast("Deshecho (Ctrl+Z)", "ok");
  } catch (err) { toast(err.message, "error"); }
}

async function performRedo() {
  if (!state.redoStack.length) return;
  const cur = capturePresetDiffState(state.device?.preset);
  const next = state.redoStack.pop();
  if (cur) state.undoStack.push(cur);
  updateUndoButtons();
  try {
    await applyPresetDiffState(next);
    toast("Rehecho (Ctrl+Y)", "ok");
  } catch (err) { toast(err.message, "error"); }
}

function updateAbUi() {
  if ($("btnAbToggle")) $("btnAbToggle").textContent = `A/B·${state.abActive}`;
  if ($("btnAbCopy")) $("btnAbCopy").textContent = state.abActive === "A" ? "A→B" : "B→A";
}

async function toggleAbCompare() {
  const curSnap = capturePresetDiffState(state.device?.preset);
  if (!curSnap) return;
  state.abBanks[state.abActive] = curSnap;
  const nextBank = state.abActive === "A" ? "B" : "A";
  if (!state.abBanks[nextBank]) {
    state.abBanks[nextBank] = JSON.parse(JSON.stringify(curSnap));
    state.abActive = nextBank;
    updateAbUi();
    return toast(`Banco ${nextBank} inicializado con tu tono actual. Editá y volvé a pulsar A/B para comparar.`, "ok");
  }
  state.abActive = nextBank;
  updateAbUi();
  try {
    await applyPresetDiffState(state.abBanks[nextBank]);
    toast(`Comparando Banco ${nextBank}`, "ok");
  } catch (err) { toast(err.message, "error"); }
}

function copyAbBank() {
  const curSnap = capturePresetDiffState(state.device?.preset);
  if (!curSnap) return;
  const other = state.abActive === "A" ? "B" : "A";
  state.abBanks[state.abActive] = curSnap;
  state.abBanks[other] = JSON.parse(JSON.stringify(curSnap));
  toast(`Tono copiado de ${state.abActive} → ${other}`, "ok");
}

async function triggerTapTempo() {
  const now = performance.now();
  if (state.tapTimes.length && now - state.tapTimes[state.tapTimes.length - 1] > 2000) {
    state.tapTimes = [];
  }
  state.tapTimes.push(now);
  if (state.tapTimes.length > 5) state.tapTimes.shift();
  if (state.tapTimes.length < 2) return toast("TAP Tempo · seguí marcando el pulso...");
  let sum = 0;
  for (let i = 1; i < state.tapTimes.length; i++) sum += state.tapTimes[i] - state.tapTimes[i - 1];
  const avgMs = sum / (state.tapTimes.length - 1);
  const bpm = Math.max(40, Math.min(250, Math.round(60000 / avgMs)));
  $("presetTempo").value = bpm;
  try {
    state.device = await api("/api/preset/general", { method: "POST", body: { tempo: bpm } });
    toast(`TAP Tempo · ${bpm} BPM`, "ok");
  } catch (err) { toast(err.message, "error"); }
}

let _pollHwInFlight = false;
async function pollLiveHardwareOnce() {
  if (_pollHwInFlight || !state.autoSync || document.hidden || state.isDraggingKnob || state.isDraggingBlock || state.device?.offlineMode) return;
  if (
    !$("patchModal").classList.contains("hidden") ||
    !$("appearanceModal").classList.contains("hidden") ||
    !$("presetPickerMenu").classList.contains("hidden")
  ) return;
  const activeTag = document.activeElement?.tagName;
  if (activeTag === "INPUT" || activeTag === "SELECT" || activeTag === "TEXTAREA") return;
  _pollHwInFlight = true;
  try {
    const res = await api("/api/poll");
    if (res.changed && res.fingerprint && res.state) {
      if (state.lastPollFp === null) {
        state.lastPollFp = res.fingerprint;
        return;
      }
      if (res.fingerprint !== state.lastPollFp) {
        state.lastPollFp = res.fingerprint;
        if (state.device?.preset?.index !== res.state.preset?.index) resetToneHistory();
        state.device = res.state;
        rememberSnapshot(res.state);
        renderAll();
      }
    }
  } catch (_) {
  } finally {
    _pollHwInFlight = false;
  }
}

/* ==================== APPEARANCE & UI CUSTOMIZER STUDIO ==================== */
function renderAppearanceStudio() {
  const pr = state.prefs;
  const grid = $("themeCardsGrid");
  if (grid) {
    grid.innerHTML = "";
    THEME_DEFS.forEach((t) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "theme-card" + (pr.theme === t.id ? " active" : "");
      card.innerHTML = `
        <span class="theme-card-dot" style="background:${t.bg};box-shadow:inset 0 0 0 4px ${t.red};"></span>
        <span class="theme-card-label">${t.name}</span>
      `;
      card.addEventListener("click", () => {
        state.prefs.theme = t.id;
        applyPrefs(true);
        renderAppearanceStudio();
      });
      grid.appendChild(card);
    });
  }

  // Swatches
  document.querySelectorAll("#accentSwatches .swatch-btn, #accentSwatches .swatch-dot").forEach((el) => {
    el.classList.toggle("active", (el.dataset.accent || "") === (pr.accent || ""));
  });
  if (pr.accent && $("customAccentPicker")) $("customAccentPicker").value = pr.accent;

  // Segmented controls
  document.querySelectorAll("#pcColorModeRow .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.cmode === (pr.darkMode === false ? "light" : "dark"));
  });
  document.querySelectorAll("#knobStyleRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.knob === pr.knobStyle));
  document.querySelectorAll("#pedalStyleRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.pedal === pr.pedalStyle));
  document.querySelectorAll("#fontStyleRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.font === pr.font));
  document.querySelectorAll("#radiusStyleRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.radius === pr.radius));
  document.querySelectorAll("#densityStyleRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.density === pr.density));

  if ($("prefFitScreen")) $("prefFitScreen").checked = !!pr.fitScreen;
  if ($("prefShowGearInfo")) $("prefShowGearInfo").checked = !!pr.showGearInfo;
  if ($("prefShowScenes")) $("prefShowScenes").checked = pr.showScenes !== false;
  if ($("prefShowDsp")) $("prefShowDsp").checked = !!pr.showDsp;
  if ($("prefAmbientGlow")) $("prefAmbientGlow").checked = !!pr.ambientGlow;
  const sc = Math.max(75, Math.min(130, Number(pr.uiScale) || 100));
  if ($("uiScaleSlider")) $("uiScaleSlider").value = String(sc);
  if ($("uiScaleVal")) $("uiScaleVal").textContent = `${sc}%`;

  // Panel order drag-and-drop + up/down arrows
  const poList = $("panelOrderList");
  if (poList) {
    poList.innerHTML = "";
    let dragFrom = null;
    const order = [...(pr.panelOrder || DEFAULT_PANEL_ORDER)];
    order.forEach((key, idx) => {
      const meta = PANEL_META[key] || { name: key, sub: "" };
      const item = document.createElement("div");
      item.className = "panel-order-item";
      item.draggable = true;
      item.innerHTML = `
        <div class="panel-order-left">
          <span class="panel-drag-handle">⋮⋮</span>
          <div>
            <div class="panel-order-name">${idx + 1}. ${meta.name}</div>
            <div class="panel-order-sub">${meta.sub}</div>
          </div>
        </div>
        <div class="row-gap">
          <button type="button" class="btn btn-ghost btn-sm po-up" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="btn btn-ghost btn-sm po-dn" ${idx === order.length - 1 ? "disabled" : ""}>↓</button>
        </div>
      `;
      const move = (from, to) => {
        if (to < 0 || to >= order.length || from === to) return;
        const next = [...order];
        const [m] = next.splice(from, 1);
        next.splice(to, 0, m);
        state.prefs.panelOrder = next;
        applyPrefs(false);
        renderAppearanceStudio();
      };
      item.querySelector(".po-up").addEventListener("click", () => move(idx, idx - 1));
      item.querySelector(".po-dn").addEventListener("click", () => move(idx, idx + 1));
      item.addEventListener("dragstart", (e) => {
        dragFrom = idx;
        item.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
      });
      item.addEventListener("dragend", () => {
        dragFrom = null;
        item.classList.remove("dragging");
      });
      item.addEventListener("dragover", (e) => {
        if (dragFrom === null || dragFrom === idx) return;
        e.preventDefault();
      });
      item.addEventListener("drop", (e) => {
        e.preventDefault();
        if (dragFrom === null || dragFrom === idx) return;
        move(dragFrom, idx);
      });
      poList.appendChild(item);
    });
  }
}

function setAutoSync(enabled) {
  state.autoSync = !!enabled;
  localStorage.setItem("gp200_autosync", state.autoSync ? "1" : "0");
  const btn = $("btnAutoSync");
  if (btn) {
    btn.innerHTML = `${uiIco("bolt")} ${state.autoSync ? "ON" : "Sync"}`;
    btn.classList.toggle("btn-primary", state.autoSync);
    btn.classList.toggle("btn-ghost", !state.autoSync);
  }
  clearInterval(state.autoSyncTimer);
  if (state.autoSync) {
    state.autoSyncTimer = setInterval(pollLiveHardwareOnce, 1500);
  }
}

/* ==================== QUICK IN / OUT CABLE POPOVER & MOBILE REMOTE SYNC ==================== */
function closeIoPopover() {
  $("ioPopoverMenu")?.classList.add("hidden");
  $("btnCableIn")?.classList.remove("open");
  $("btnCableOut")?.classList.remove("open");
}

async function openIoPopover(kind, anchorEl) {
  const menu = $("ioPopoverMenu");
  const body = $("ioPopBody");
  if (!menu || !body) return;

  const isSame = !menu.classList.contains("hidden") && menu.dataset.kind === kind;
  closeIoPopover();
  if (isSame) return;

  menu.dataset.kind = kind;
  menu.classList.remove("hidden");
  anchorEl.classList.add("open");
  $("ioPopTitle").textContent = kind === "in" ? "ENTRADA · IN" : "SALIDA · OUT";

  const rect = anchorEl.getBoundingClientRect();
  const menuW = Math.min(295, window.innerWidth * 0.9);
  let left = kind === "in" ? rect.left : rect.right - menuW;
  left = Math.max(10, Math.min(window.innerWidth - menuW - 10, left));
  let top = rect.bottom + 8;
  if (top + 280 > window.innerHeight - 10) top = Math.max(10, rect.top - 260);
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;

  if (!state.settings && state.device?.connected && !state.device?.offlineMode) {
    body.innerHTML = `<div class="hint">Leyendo niveles desde la GP-200...</div>`;
    try { state.settings = await api("/api/settings"); } catch (err) {
      body.innerHTML = `<div class="hint">Error: ${escHtml(err.message)}</div>`;
      return;
    }
  }

  const s = state.settings;
  const p = state.device?.preset;
  body.innerHTML = "";

  const addSlider = (label, val, min, max, unit, onCommit) => {
    const row = document.createElement("div");
    row.className = "io-pop-row";
    const fmt = (v) => `${unit === "dB" && v > 0 ? "+" : ""}${v}${unit ? " " + unit : ""}`;
    row.innerHTML = `
      <div class="io-pop-row-top"><span>${label}</span><strong class="io-pop-val">${fmt(val)}</strong></div>
      <input type="range" class="glyph-range" min="${min}" max="${max}" step="1" value="${val}">
    `;
    const rng = row.querySelector("input");
    const vEl = row.querySelector(".io-pop-val");
    rng.addEventListener("input", () => (vEl.textContent = fmt(Number(rng.value))));
    rng.addEventListener("change", () => onCommit(Number(rng.value)));
    body.appendChild(row);
  };

  const addSelect = (label, val, choices, onCommit) => {
    const row = document.createElement("div");
    row.className = "io-pop-row";
    row.innerHTML = `<div class="io-pop-row-top"><span>${label}</span></div><select>${choices.map((c, i) => `<option value="${i}">${c}</option>`).join("")}</select>`;
    const sel = row.querySelector("select");
    sel.value = String(val);
    sel.addEventListener("change", () => onCommit(Number(sel.value)));
    body.appendChild(row);
  };

  if (kind === "in") {
    if (!s) {
      body.innerHTML = `<div class="hint">Conectá la GP-200 para ajustar el nivel de entrada global.</div>`;
      return;
    }
    addSlider("Input Level", s.globalsMap?.[1] ?? 0, -20, 20, "dB", async (v) => {
      try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 1, value: v } }); } catch (e) { toast(e.message, "error"); }
    });
    addSelect("Input Mode", s.globalsMap?.[2] ?? 1, ["A.GT (Acústica)", "E.GT (Eléctrica)", "Line"], async (v) => {
      try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 2, value: v } }); } catch (e) { toast(e.message, "error"); }
    });
    addSlider("USB Rec Level", s.globalsMap?.[5] ?? 0, -20, 20, "dB", async (v) => {
      try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 5, value: v } }); } catch (e) { toast(e.message, "error"); }
    });
  } else {
    if (p) {
      addSlider("Preset Volume", p.volume ?? 50, 0, 100, "", async (v) => {
        $("presetVol").value = v;
        try { state.device = await api("/api/preset/general", { method: "POST", body: { volume: v } }); } catch (e) { toast(e.message, "error"); }
      });
    }
    if (s) {
      addSlider("Master Volume (Global)", Math.round(s.eqMap?.[30] ?? 50), 0, 100, "%", async (v) => {
        try { state.settings = await api("/api/settings/eq", { method: "POST", body: { selector: 30, value: v } }); } catch (e) { toast(e.message, "error"); }
      });
      addSlider("USB Monitor", s.globalsMap?.[9] ?? 0, -20, 20, "dB", async (v) => {
        try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 9, value: v } }); } catch (e) { toast(e.message, "error"); }
      });
      addSelect("No CAB L", s.globalsMap?.[3] ?? 0, ["OFF (con Cab)", "ON (sin Cab)"], async (v) => {
        try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 3, value: v } }); } catch (e) { toast(e.message, "error"); }
      });
      addSelect("No CAB R", s.globalsMap?.[4] ?? 0, ["OFF (con Cab)", "ON (sin Cab)"], async (v) => {
        try { state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 4, value: v } }); } catch (e) { toast(e.message, "error"); }
      });
      const eqBtn = document.createElement("button");
      eqBtn.type = "button";
      eqBtn.className = "btn btn-primary btn-sm";
      eqBtn.style.width = "100%";
      eqBtn.style.marginTop = "4px";
      eqBtn.innerHTML = `${uiIco("eq")} Abrir Global EQ (4 Bandas)`;
      eqBtn.addEventListener("click", () => {
        closeIoPopover();
        switchTab("global");
        switchGlobalSec("eq");
      });
      body.appendChild(eqBtn);
    }
  }
}

function renderSelectedRemoteInterface() {
  const r = state.remoteData;
  if (!r) return;
  const ifaces = r.interfaces || [];
  let chosen = ifaces.find((x) => x.iface === state.selectedRemoteIface) || ifaces[0] || null;
  if (chosen) state.selectedRemoteIface = chosen.iface;

  const pills = $("remoteIfacePills");
  pills.innerHTML = "";
  if (ifaces.length) {
    ifaces.forEach((ifc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "remote-iface-pill" + (chosen && ifc.iface === chosen.iface ? " active" : "");
      btn.innerHTML = `<span class="rif-badge">${escHtml(ifc.badge)}</span><span>${escHtml(ifc.ip)}</span>`;
      btn.title = `${ifc.label} (${ifc.iface})`;
      btn.addEventListener("click", () => {
        state.selectedRemoteIface = ifc.iface;
        renderSelectedRemoteInterface();
      });
      pills.appendChild(btn);
    });
  } else {
    pills.innerHTML = `<span class="hint">Sin interfaz de red activa (conectá Wi-Fi o Bluetooth PAN).</span>`;
  }

  $("remoteIfaceLabel").textContent = chosen ? `URL · ${chosen.label.toUpperCase()} (${chosen.iface})` : "URL EN TU RED LOCAL";
  $("remoteUrlText").textContent = chosen ? chosen.mobileUrl : (r.mobileUrl || "—");
  $("remotePinText").textContent = r.pin || "••••";
  $("remoteQrBox").innerHTML = chosen ? chosen.qrSvg : (r.qrSvg || "");
}

function renderRemoteHotspot() {
  const hs = state.remoteData?.hotspot;
  if (!hs) return;
  const active = !!hs.active;
  $("remoteHsStatusText").textContent = active
    ? `ACTIVO · Red "${hs.ssid}" · IP ${hs.ip}`
    : `Apagado${hs.prevWifi ? ` (al apagar vuelve a "${hs.prevWifi}")` : ""}`;
  const btn = $("btnToggleHotspot");
  btn.innerHTML = active
    ? `${uiIco("stop")} Apagar Hotspot y volver al Wi-Fi`
    : `${uiIco("hotspot")} Activar Hotspot GP-200`;
  btn.className = "btn btn-sm " + (active ? "btn-danger" : "btn-primary");

  if (document.activeElement !== $("remoteHsSsid")) $("remoteHsSsid").value = hs.ssid || "GP200-Stage";
  if (document.activeElement !== $("remoteHsPass")) $("remoteHsPass").value = hs.password || "gp200-2026";
  $("remoteHsWifiQrBox").innerHTML = hs.wifiQrSvg || "";

  const banner = $("remoteHsActiveBanner");
  if (active) {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <span>✓ <strong>Hotspot GP-200 activo</strong> · Conectá tu celular Android a <code>${escHtml(hs.ssid)}</code> y abrí <code>${escHtml(hs.url)}</code></span>
      <button type="button" class="btn btn-primary btn-sm" id="btnShowHsQr">Ver QR App</button>
    `;
    $("btnShowHsQr").addEventListener("click", () => {
      setRemoteModalTab("wifi");
      renderSelectedRemoteInterface();
    });
  } else {
    banner.classList.add("hidden");
  }
}

function setRemoteModalTab(mode) {
  document.querySelectorAll("#remoteModeTabs .mode-pill").forEach((b) => {
    b.classList.toggle("active", b.dataset.rmode === mode);
  });
  $("remotePaneWifi").classList.toggle("active", mode === "wifi");
  $("remotePaneHotspot").classList.toggle("active", mode === "hotspot");
}

function applyRemoteData(r) {
  if (!r) return;
  state.remoteData = r;
  state.remoteEnabled = !!r.enabled;
  $("remoteEnabledToggle").checked = state.remoteEnabled;
  const activeModes = [];
  if (r.hotspot?.active) activeModes.push(`Hotspot ${r.hotspot.ssid}`);
  else if ((r.interfaces || []).some((x) => x.kind === "wifi")) activeModes.push("Wi-Fi");
  if ((r.interfaces || []).some((x) => x.kind === "usb")) activeModes.push("USB");
  const modeTxt = activeModes.length ? activeModes.join(" + ") : "red local";
  $("remoteStateLabel").textContent = state.remoteEnabled ? `Control Móvil ACTIVO (${modeTxt})` : "Control Móvil desactivado";
  $("remoteUfwCmd").textContent = r.ufwCmd || "";
  $("remoteFwTitle").textContent = r.ufwActive
    ? "Firewall ufw ACTIVO en Linux (requiere abrir el puerto 18420):"
    : "Firewall (ufw inactivo / opcional):";
  $("btnRemoteModal").classList.toggle("btn-primary", state.remoteEnabled);
  $("btnRemoteModal").classList.toggle("btn-ghost", !state.remoteEnabled);
  renderSelectedRemoteInterface();
  renderRemoteHotspot();
  startStopRemoteSyncLoop(state.remoteEnabled);
}

async function loadRemoteStatus() {
  try {
    const r = await api("/api/remote/status");
    applyRemoteData(r);
  } catch (err) { toast(err.message, "error"); }
}

let _remoteSyncInFlight = false;
function startStopRemoteSyncLoop(active) {
  clearInterval(state.remoteSyncTimer);
  // Always keep lightweight /api/sync/version polling alive so mobile edits reflect immediately on PC (even in offline/demo mode)
  state.remoteSyncTimer = setInterval(async () => {
    if (_remoteSyncInFlight || document.hidden || state.isDraggingKnob || state.isDraggingBlock) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    _remoteSyncInFlight = true;
    try {
      const res = await api(`/api/sync/version?since=${state.uiRevision || 0}`);
      if (res.changed && res.state && res.uiRevision !== state.uiRevision) {
        state.uiRevision = res.uiRevision;
        state.device = res.state;
        rememberSnapshot(res.state);
        renderAll();
      }
    } catch (_) {
    } finally {
      _remoteSyncInFlight = false;
    }
  }, 650);
}
// Live Stage Unified Personalization (Always-On Atmospheric Glass Mode + 3-Language i18n)
(function initPcLiveStagePersonalization() {
  document.body.classList.add("glass-mode");

  // 3-Language i18n (Español / English / Português) — Full UI Coverage
  const LANG_KEY = "gp200_lang_v1";
  const PC_I18N = {
    es: {
      editor: "Editor", global: "Global", nam: "NAM", library: "Librería", firmware: "FW",
      save: "Guardar", saveGp: "Guardar en GP-200", connect: "Conectar", reconnect: "Reconectar",
      copy: "Copiar", paste: "Pegar", gearInfo: "Ficha", tap: "TAP",
      nameLbl: "NOMBRE", scenesLbl: "ESCENAS", chainLbl: "CADENA DE SEÑAL",
      gearTitle: "FICHA TÉCNICA · EMULACIÓN", toneLbl: "SONORIDAD", usageLbl: "USO IDEAL", tipLbl: "TIP PRÁCTICO",
      appearTitle: "Personalización", appearSub: "Elegí tema, idioma, pedales y perillas — todo se aplica en vivo.",
      resetBtn: "↺ Restablecer", themeLbl: "TEMA VISUAL", themeBadge: "20 ESTILOS · GLASS",
      langLbl: "IDIOMA", pedalLbl: "ESTILO DE PEDALES", knobLbl: "ESTILO DE PERILLAS (KNOBS)",
      kLed: "Anillo LED", kHw: "Hardware", kClassic: "Clásico",
      activeBtn: "● ACTIVO", bypassBtn: "○ BYPASS",
      phrases: {
        "CADENA DE SEÑAL": "CADENA DE SEÑAL",
        "ESCENAS": "ESCENAS",
        "NOMBRE": "NOMBRE",
        "Capturas e IRs": "Capturas e IRs",
        "Solo NAM A2 Lite": "Solo NAM A2 Lite",
        "Buscar": "Buscar",
        "Ajustes Globales": "Ajustes Globales",
        "Librería Offline": "Librería Offline",
      },
    },
    en: {
      editor: "Editor", global: "Global", nam: "NAM", library: "Library", firmware: "FW",
      save: "Save", saveGp: "Save to GP-200", connect: "Connect", reconnect: "Reconnect",
      copy: "Copy", paste: "Paste", gearInfo: "Info", tap: "TAP",
      nameLbl: "NAME", scenesLbl: "SCENES", chainLbl: "SIGNAL CHAIN",
      gearTitle: "TECH SHEET · EMULATION", toneLbl: "TONE CHARACTER", usageLbl: "IDEAL USE", tipLbl: "PRO TIP",
      appearTitle: "Personalization", appearSub: "Pick theme, language, pedals & knobs — changes apply live.",
      resetBtn: "↺ Reset", themeLbl: "VISUAL THEME", themeBadge: "20 STYLES · GLASS",
      langLbl: "LANGUAGE", pedalLbl: "PEDAL STYLE", knobLbl: "KNOB STYLE",
      kLed: "LED Ring", kHw: "Hardware", kClassic: "Classic",
      activeBtn: "● ACTIVE", bypassBtn: "○ BYPASS",
      phrases: {
        "CADENA DE SEÑAL": "SIGNAL CHAIN",
        "ESCENAS": "SCENES",
        "NOMBRE": "NAME",
        "Capturas e IRs": "Captures & IRs",
        "Solo NAM A2 Lite": "NAM A2 Lite Only",
        "Buscar": "Search",
        "Ajustes Globales": "Global Settings",
        "Librería Offline": "Offline Library",
      },
    },
    pt: {
      editor: "Editor", global: "Global", nam: "NAM", library: "Biblioteca", firmware: "FW",
      save: "Salvar", saveGp: "Salvar na GP-200", connect: "Conectar", reconnect: "Reconectar",
      copy: "Copiar", paste: "Colar", gearInfo: "Ficha", tap: "TAP",
      nameLbl: "NOME", scenesLbl: "CENAS", chainLbl: "CADEIA DE SINAL",
      gearTitle: "FICHA TÉCNICA · EMULAÇÃO", toneLbl: "SONORIDADE", usageLbl: "USO IDEAL", tipLbl: "DICA PRÁTICA",
      appearTitle: "Personalização", appearSub: "Escolha tema, idioma, pedais e knobs — tudo aplica ao vivo.",
      resetBtn: "↺ Redefinir", themeLbl: "TEMA VISUAL", themeBadge: "20 ESTILOS · GLASS",
      langLbl: "IDIOMA", pedalLbl: "ESTILO DOS PEDAIS", knobLbl: "ESTILO DOS KNOBS",
      kLed: "Anel LED", kHw: "Hardware", kClassic: "Clássico",
      activeBtn: "● ATIVO", bypassBtn: "○ BYPASS",
      phrases: {
        "CADENA DE SEÑAL": "CADEIA DE SINAL",
        "ESCENAS": "CENAS",
        "NOMBRE": "NOME",
        "Capturas e IRs": "Capturas e IRs",
        "Solo NAM A2 Lite": "Apenas NAM A2 Lite",
        "Buscar": "Buscar",
        "Ajustes Globales": "Ajustes Globais",
        "Librería Offline": "Biblioteca Offline",
      },
    },
  };
  const _setBtnLabel = (id, text) => {
    const el = document.getElementById(id);
    if (!el) return;
    const svg = el.querySelector("svg");
    if (svg) {
      el.innerHTML = "";
      el.appendChild(svg);
      el.appendChild(document.createTextNode(" " + text));
    } else {
      el.textContent = text;
    }
  };
  const applyPcLang = (lang) => {
    const code = PC_I18N[lang] ? lang : "es";
    const t = PC_I18N[code];
    window.__PC_LANG__ = code;
    document.documentElement.lang = code;
    try { localStorage.setItem(LANG_KEY, code); } catch (_) {}
    if (window.LiveStudioI18n) window.LiveStudioI18n.apply(code);
    document.querySelectorAll("#pcLangRow .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === code));
    const mapTab = { editor: t.editor, global: t.global, nam: t.nam, library: t.library, firmware: t.firmware };
    document.querySelectorAll(".topbar .tab[data-tab]").forEach((btn) => {
      const sp = btn.querySelector("span");
      if (sp && mapTab[btn.dataset.tab]) sp.textContent = mapTab[btn.dataset.tab];
    });
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt("pcLangLbl", t.langLbl);
    setTxt("btnTapTempo", t.tap);
    _setBtnLabel("btnSavePreset", t.saveGp);
    _setBtnLabel("btnCopyBlock", t.copy);
    _setBtnLabel("btnPasteBlock", t.paste);
    _setBtnLabel("btnToggleGearInfo", t.gearInfo + (state.prefs.showGearInfo ? " ▴" : " ▾"));
    const reconBtn = document.getElementById("btnReconnect");
    if (reconBtn) reconBtn.textContent = state.device?.connected ? t.reconnect : t.connect;

    // Editor eyebrows & Gear Info labels
    const scenesEy = document.querySelector(".scenes-left .eyebrow");
    if (scenesEy) scenesEy.textContent = t.scenesLbl;
    const chainEy = document.querySelector('[data-panel="chain"] .eyebrow');
    if (chainEy) chainEy.textContent = t.chainLbl;
    const nameLbl = document.querySelector('label[for="presetNameInput"], .preset-field-name .eyebrow, .preset-field-name label');
    if (nameLbl) nameLbl.textContent = t.nameLbl;
    const giHead = document.querySelector("#gearInfoCard .gear-info-title-row .eyebrow");
    if (giHead) giHead.textContent = t.gearTitle;
    const giLbls = document.querySelectorAll("#gearInfoCard .gear-info-label");
    if (giLbls[0]) giLbls[0].textContent = t.toneLbl;
    if (giLbls[1]) giLbls[1].textContent = t.usageLbl;
    if (giLbls[2]) giLbls[2].textContent = t.tipLbl;

    // Appearance modal
    const apModal = document.querySelector("#appearanceModal .appear-modal");
    if (apModal) {
      const h2 = apModal.querySelector(".appear-head h2");
      const sub = apModal.querySelector(".appear-head .subtitle");
      if (h2) h2.textContent = t.appearTitle;
      if (sub) sub.textContent = t.appearSub;
      setTxt("btnResetAppearance", t.resetBtn);
      const secEy = apModal.querySelectorAll(".appear-section > .appear-sec-head .eyebrow, .appear-section > .eyebrow");
      if (secEy[0]) secEy[0].textContent = t.themeLbl;
      const badge = apModal.querySelector(".appear-sec-badge");
      if (badge) badge.textContent = t.themeBadge;
      const pedalEy = apModal.querySelector("#pedalStyleRow")?.previousElementSibling;
      if (pedalEy) pedalEy.textContent = t.pedalLbl;
      const knobEy = apModal.querySelector("#knobStyleRow")?.previousElementSibling;
      if (knobEy) knobEy.textContent = t.knobLbl;
      const kLed = apModal.querySelector('#knobStyleRow [data-knob="glyph"] span');
      const kHw = apModal.querySelector('#knobStyleRow [data-knob="hw"] span');
      const kCl = apModal.querySelector('#knobStyleRow [data-knob="classic"] span');
      if (kLed) kLed.textContent = t.kLed;
      if (kHw) kHw.textContent = t.kHw;
      if (kCl) kCl.textContent = t.kClassic;
    }

    // Generic phrase sweep for eyebrows & section titles across Global / NAM / Library
    const reverseMap = {};
    Object.values(PC_I18N).forEach((dict) => {
      Object.entries(dict.phrases).forEach(([k, val]) => { reverseMap[val] = k; });
    });
    document.querySelectorAll(".eyebrow, .mode-pill, .tab-sub-btn, h2, h3").forEach((el) => {
      if (el.children.length > 0) return;
      const raw = (el.textContent || "").trim();
      const canon = reverseMap[raw];
      if (canon && t.phrases[canon]) el.textContent = t.phrases[canon];
    });
  };
  applyPcLang(localStorage.getItem(LANG_KEY) || "es");
  document.querySelectorAll("#pcLangRow .seg-btn").forEach((b) => b.addEventListener("click", () => applyPcLang(b.dataset.lang)));

  // Keep physical GP-200 hardware auto-sync active by default all the time
  if (!state.autoSyncTimer) {
    state.autoSync = true;
    state.autoSyncTimer = setInterval(pollLiveHardwareOnce, 650);
  }

  // Automatic USB plug-and-play connection watcher (runs immediately on load + every 2.5s when disconnected)
  let _usbAutoBusy = false;
  const tryUsbAutoConnect = async (silent = true) => {
    if (_usbAutoBusy || document.hidden || (state.device && state.device.connected && !state.device.offlineMode)) return;
    _usbAutoBusy = true;
    try {
      const res = await fetch("/api/connect", { method: "POST" });
      if (res.ok) {
        const d = await res.json();
        if (d && d.connected && !d.offlineMode) {
          state.device = d;
          if (!state.catalog) state.catalog = await api("/api/catalog").catch(() => null);
          rememberSnapshot(d);
          renderAll();
          if (!silent) toast("✓ Valeton GP-200 conectada automáticamente", "ok");
        }
      }
    } catch (_) {
    } finally {
      _usbAutoBusy = false;
    }
  };
  setTimeout(() => tryUsbAutoConnect(true), 250);
  setInterval(() => tryUsbAutoConnect(false), 2500);
})();

startStopRemoteSyncLoop(true);

/* ==================== LIBRARY & FIRMWARE ==================== */
async function loadLibraryRange() {
  const start = Number($("libBankRange").value);
  const grid = $("libraryGrid");
  grid.innerHTML = `<div class="hint">Leyendo 32 presets desde la GP-200...</div>`;
  try {
    const res = await api(`/api/library?start=${start}&count=32`);
    grid.innerHTML = "";
    const curIdx = state.device?.preset?.index ?? -1;
    res.presets.forEach((pr) => {
      const item = document.createElement("div");
      item.className = "lib-item" + (pr.slot === curIdx ? " current" : "");
      item.innerHTML = `<span class="lib-pos">${pr.position}</span><span class="lib-name">${escHtml(pr.name)}</span>`;
      item.addEventListener("click", async () => {
        try {
          resetToneHistory();
          state.device = await api("/api/preset/select", { method: "POST", body: { slot: pr.slot } });
          renderAll();
          toast(`Cargado ${pr.position} · ${state.device.preset.name}`, "ok");
          switchTab("editor");
        } catch (err) { toast(err.message, "error"); }
      });
      grid.appendChild(item);
    });
  } catch (err) { grid.innerHTML = `<div class="hint">Error: ${err.message}</div>`; }
}

async function loadLocalFirmware() {
  try {
    const data = await api("/api/firmware/local");
    $("fwRootPath").textContent = data.rootDir;
    const renderBins = (id, list, empty) => {
      const el = $(id);
      el.innerHTML = "";
      if (!list.length) { el.innerHTML = `<div class="hint">${empty}</div>`; return; }
      list.forEach((b) => {
        const div = document.createElement("div");
        div.className = "fw-item";
        div.innerHTML = `<div><strong>${escHtml(b.name)}</strong> <span class="badge">${(b.size / 1024 / 1024).toFixed(2)} MB</span><div class="hint">${escHtml(b.detected || "")}</div><div class="fw-meta">SHA-256: ${escHtml(b.sha256)}</div></div>`;
        el.appendChild(div);
      });
    };
    renderBins("fwStockList", data.stock, "Todavía no guardaste tu firmware .bin Stock original acá.");
    renderBins("fwModList", data.mod, "Todavía no guardaste ningún firmware .bin Mod acá.");

    const pEl = $("fwPatchersList");
    pEl.innerHTML = "";
    if (!data.patchers.length) {
      pEl.innerHTML = `<div class="hint">Sin patchers descargados todavía. Buscá actualizaciones arriba para bajar el último Custom0.7.x.html.</div>`;
    } else {
      data.patchers.forEach((p) => {
        const div = document.createElement("div");
        div.className = "fw-item";
        div.innerHTML = `<div><strong>${escHtml(p.name)}</strong> <span class="badge">${(p.size / 1024 / 1024).toFixed(2)} MB</span><div class="fw-meta">${escHtml(p.path)}</div></div><a class="btn btn-primary btn-sm" href="/firmware/patcher/${encodeURIComponent(p.name)}" target="_blank">Abrir Patcher</a>`;
        pEl.appendChild(div);
      });
    }
  } catch (err) { toast(err.message, "error"); }
}

async function checkFwUpdates() {
  $("fwRemoteBox").textContent = "Consultando GitHub (Goaltoday/GP-200-FIRMWARE-MODS)...";
  try {
    const res = await api("/api/firmware/updates");
    const box = $("fwRemoteBox");
    box.innerHTML = "";
    if (res.latestPatcher) {
      const top = document.createElement("div");
      top.className = "fw-item";
      top.style.marginBottom = "10px";
      top.innerHTML = `<div><strong>Último patcher: ${res.latestPatcher.name}</strong><div class="hint">${(res.latestPatcher.size / 1024 / 1024).toFixed(2)} MB · ${res.latestPatcher.downloaded ? "Ya descargado" : "Disponible"}</div></div><button class="btn btn-accent btn-sm" id="btnDlLatest">⬇ Descargar offline</button>`;
      box.appendChild(top);
      top.querySelector("#btnDlLatest").addEventListener("click", async () => {
        toast(`Descargando ${res.latestPatcher.name}...`);
        try {
          await api("/api/firmware/download-patcher", { method: "POST", body: { filename: res.latestPatcher.name } });
          toast(`${res.latestPatcher.name} descargado para uso offline`, "ok");
          await loadLocalFirmware();
        } catch (err) { toast(err.message, "error"); }
      });
    }
    if (res.changelog) {
      const pre = document.createElement("pre");
      pre.style.cssText = "margin:8px 0 0;white-space:pre-wrap;font-family:inherit;font-size:12px;max-height:210px;overflow:auto;";
      pre.textContent = res.changelog;
      box.appendChild(pre);
    }
  } catch (err) { $("fwRemoteBox").textContent = "Error consultando GitHub (¿sin conexión?): " + err.message; }
}

async function runFullBackup(statusEl) {
  if (statusEl) {
    statusEl.classList.remove("hidden");
    statusEl.textContent = "Respaldando los 256 presets desde la GP-200 (~15–25 s)...";
  }
  toast("Iniciando backup de 256 presets...");
  try {
    const res = await api("/api/backup/presets", { method: "POST", body: { start: 0, count: 256 } });
    const msg = `Backup completo: ${res.count} presets guardados en ${res.directory}`;
    if (statusEl) statusEl.textContent = msg;
    toast(msg, "ok");
  } catch (err) {
    if (statusEl) statusEl.textContent = "Error: " + err.message;
    toast(err.message, "error");
  }
}

/* ==================== NAVIGATION & EVENTS ==================== */
function switchTab(name) {
  document.body.dataset.activeTab = name;
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
  if (name === "global") loadGlobalSettings();
  if (name === "nam") {
    if (state.namSlots.length === 0) {
      if (state.device?.connected) loadNamSlots();
      else $("namStatusBox").textContent = "GP-200 desconectada · Igual podés buscar en TONE3000 y guardar capturas A2 Lite en tu biblioteca local.";
    }
    loadNamLibrary();
    loadT3kStatus();
    loadUserIrs();
  }
  if (name === "library") loadOfflineLibrary();
  if (name === "firmware") loadLocalFirmware();
  if (typeof window.__onPcTabSwitch === "function") window.__onPcTabSwitch(name);
}

function switchGlobalSec(name) {
  document.querySelectorAll(".gnav-btn").forEach((b) => b.classList.toggle("active", b.dataset.gsec === name));
  document.querySelectorAll(".gsec").forEach((p) => p.classList.toggle("active", p.id === `gsec-${name}`));
}

async function connectAndSync() {
  try {
    $("connSubtitle").textContent = "Conectando a la GP-200 por ALSA raw MIDI...";
    state.device = await api("/api/connect", { method: "POST" });
    state.catalog = await api("/api/catalog");
    rememberSnapshot(state.device);
    renderAll();
    toast(`Conectada · ${state.device.preset.position} ${state.device.preset.name}`, "ok");
  } catch (err) {
    $("connDot").classList.remove("online");
    // Auto-enter Offline Studio so the user can create/edit presets anywhere without the GP-200!
    try {
      state.catalog = await api("/api/catalog");
      const namesRes = await api("/api/presets/names");
      if (namesRes.names) state.presetNames = namesRes.names;
      state.device = await api("/api/offline/enter", { method: "POST", body: { mode: "new" } });
      renderAll();
      toast("GP-200 no detectada · Modo Offline Studio listo para crear o editar presets", "ok");
    } catch (_) {
      $("connSubtitle").textContent = "Desconectada: " + err.message;
      toast(err.message, "error");
    }
  }
}

function wireEvents() {
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.querySelectorAll(".gnav-btn").forEach((b) => b.addEventListener("click", () => switchGlobalSec(b.dataset.gsec)));
  $("btnReloadGlobal").addEventListener("click", loadGlobalSettings);

  $("btnReconnect").addEventListener("click", connectAndSync);
  $("btnRefresh").addEventListener("click", async () => {
    try {
      state.device = await api("/api/state");
      renderAll();
      toast(state.device?.offlineMode ? "Estado Offline actualizado" : "Sincronizado con la GP-200", "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  let presetReqSeq = 0;
  async function selectPresetFast(slot) {
    if (state.device?.offlineMode) return;
    if (slot < 0 || slot > 255) return;
    resetToneHistory();
    state.lastPollFp = null;
    updatePresetPickerLabel(slot, state.presetNames[String(slot)] || "", false);
    if (state.presetCache[slot]) {
      state.device = JSON.parse(JSON.stringify(state.presetCache[slot]));
      renderAll();
    }
    const seq = ++presetReqSeq;
    try {
      const updated = await api("/api/preset/select", { method: "POST", body: { slot } });
      if (seq !== presetReqSeq) return;
      state.device = updated;
      rememberSnapshot(updated);
      renderAll();
    } catch (err) { toast(err.message, "error"); }
  }
  state._selectPresetFast = selectPresetFast;

  $("presetPickerBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !$("presetPickerMenu").classList.contains("hidden");
    if (isOpen) closePresetPicker();
    else openPresetPicker();
  });
  $("ppSearch").addEventListener("input", (e) => renderPresetPickerList(e.target.value));
  $("btnSyncAllNames").addEventListener("click", async (e) => {
    e.stopPropagation();
    const btn = $("btnSyncAllNames");
    btn.disabled = true;
    btn.textContent = "Leyendo...";
    toast("Leyendo los 256 nombres de presets desde la GP-200 (~8 s)...");
    try {
      const res = await api("/api/presets/names?refresh=1");
      state.presetNames = res.names || {};
      renderPresetPickerList($("ppSearch").value);
      updatePresetPickerLabel(state.currentSlot, state.device?.preset?.name, !!state.device?.offlineMode);
      toast(`${res.count} nombres leídos y guardados en caché`, "ok");
    } catch (err) { toast(err.message, "error"); }
    finally { btn.disabled = false; btn.textContent = "↻ 256"; }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#presetPicker")) closePresetPicker();
    if (!e.target.closest("#themePicker")) closeThemePicker();
    if (!e.target.closest("#ioPopoverMenu") && !e.target.closest("#btnCableIn") && !e.target.closest("#btnCableOut")) closeIoPopover();
    if (!e.target.closest("#blockPickerMenu") && !e.target.closest(".block-fam-btn") && !e.target.closest(".block-model-btn") && !e.target.closest("#inspFamilyPill") && !e.target.closest("#inspTitleBtn")) {
      closeBlockPicker();
    }
  });
  $("btnCableIn").addEventListener("click", (e) => { e.stopPropagation(); openIoPopover("in", e.currentTarget); });
  $("btnCableOut").addEventListener("click", (e) => { e.stopPropagation(); openIoPopover("out", e.currentTarget); });
  $("btnCloseIoPop").addEventListener("click", closeIoPopover);

  /* Mobile Wi-Fi & Bluetooth PAN Remote Modal */
  $("btnRemoteModal").addEventListener("click", async () => {
    $("remoteModal").classList.remove("hidden");
    await loadRemoteStatus();
  });
  $("btnCloseRemoteModal").addEventListener("click", () => $("remoteModal").classList.add("hidden"));
  $("btnRefreshRemote").addEventListener("click", async () => {
    await loadRemoteStatus();
    toast("Interfaces y Bluetooth actualizados", "ok");
  });
  document.querySelectorAll("#remoteModeTabs .mode-pill").forEach((b) => {
    b.addEventListener("click", () => setRemoteModalTab(b.dataset.rmode));
  });
  $("remoteEnabledToggle").addEventListener("change", async (e) => {
    try {
      const r = await api("/api/remote/config", { method: "POST", body: { enabled: e.target.checked } });
      applyRemoteData(r);
      toast(e.target.checked ? "Control Móvil activado" : "Control Móvil desactivado", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnRegenPin").addEventListener("click", async () => {
    try {
      const r = await api("/api/remote/config", { method: "POST", body: { regeneratePin: true } });
      applyRemoteData(r);
      toast("Nuevo PIN generado", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnCopyRemoteUrl").addEventListener("click", async () => {
    const url = $("remoteUrlText").textContent.trim();
    if (!url || url === "—") return;
    try {
      await navigator.clipboard.writeText(url);
      toast("URL copiada al portapapeles", "ok");
    } catch (_) { toast(url, "ok"); }
  });
  $("btnCopyUfwCmd").addEventListener("click", async () => {
    const cmd = $("remoteUfwCmd").textContent.trim();
    if (!cmd) return;
    try {
      await navigator.clipboard.writeText(cmd);
      toast("Comando ufw copiado. Pegalo en tu terminal.", "ok");
    } catch (_) { toast("Copialo manualmente del recuadro", "error"); }
  });
  $("btnToggleHotspot").addEventListener("click", async () => {
    const active = !!state.remoteData?.hotspot?.active;
    const btn = $("btnToggleHotspot");
    btn.disabled = true;
    btn.textContent = active ? "Apagando Hotspot..." : "Activando Hotspot...";
    try {
      const res = active
        ? await api("/api/remote/hotspot/stop", { method: "POST", body: {} })
        : await api("/api/remote/hotspot/start", {
            method: "POST",
            body: { ssid: $("remoteHsSsid").value.trim(), password: $("remoteHsPass").value.trim() },
          });
      applyRemoteData(res.remote);
      toast(res.message, "ok");
    } catch (err) {
      toast(err.message, "error");
      renderRemoteHotspot();
    } finally {
      btn.disabled = false;
    }
  });
  window.addEventListener("resize", () => requestAnimationFrame(positionInspectorPointer));
  $("chainStrip").addEventListener("scroll", () => requestAnimationFrame(positionInspectorPointer));

  const applyGeneralLive = async () => {
    try {
      state.device = await api("/api/preset/general", {
        method: "POST",
        body: { name: $("presetName").value, volume: Number($("presetVol").value), tempo: Number($("presetTempo").value) },
      });
      renderAll();
      toast("Nombre / Vol / BPM aplicados", "ok");
    } catch (err) { toast(err.message, "error"); }
  };
  ["presetName", "presetVol", "presetTempo"].forEach((id) => {
    $(id).addEventListener("change", applyGeneralLive);
    $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") { e.target.blur(); } });
  });
  $("btnPrevPreset").addEventListener("click", () => selectPresetFast(state.currentSlot - 1));
  $("btnNextPreset").addEventListener("click", () => selectPresetFast(state.currentSlot + 1));

  /* Offline Studio Buttons */
  $("btnOffNew").addEventListener("click", () => enterOfflineStudio("new"));
  $("btnOffSave").addEventListener("click", saveCurrentOfflinePreset);
  $("btnOffExit").addEventListener("click", async () => {
    try {
      state.device = await api("/api/offline/exit", { method: "POST" });
      renderAll();
      toast("Volviste al modo en vivo con GP-200", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnOffPushLive").addEventListener("click", async () => {
    toast("Validando DSP y enviando preset offline en vivo a la GP-200...");
    try {
      state.device = await api("/api/offline/push", { method: "POST", body: {} });
      renderAll();
      toast(`'${state.device.preset.name}' enviado en vivo a la GP-200`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnOffImportBtn").addEventListener("click", () => $("offImportFile").click());
  $("btnLibImportPrst").addEventListener("click", () => $("offImportFile").click());
  $("offImportFile").addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      if (!state.catalog) state.catalog = await api("/api/catalog");
      const b64 = await fileToBase64(f);
      const res = await api("/api/offline/import", {
        method: "POST",
        body: { filename: f.name, contentBase64: b64, openNow: true },
      });
      if (res.state) {
        state.device = res.state;
        renderAll();
        switchTab("editor");
      }
      toast(`Importado en Modo Offline: ${res.name}`, "ok");
      loadOfflineLibrary();
    } catch (err) { toast(err.message, "error"); }
    finally { e.target.value = ""; }
  });
  $("btnLibNewOffline").addEventListener("click", () => enterOfflineStudio("new"));
  $("btnLibCloneOffline").addEventListener("click", () => enterOfflineStudio("clone"));
  $("btnRefreshOfflineLib").addEventListener("click", loadOfflineLibrary);
  $("offlineLibSearch")?.addEventListener("input", (e) => renderOfflineLibraryCards(e.target.value));

  $("btnApplyGeneral").addEventListener("click", async () => {
    try {
      state.device = await api("/api/preset/general", {
        method: "POST",
        body: { name: $("presetName").value, volume: Number($("presetVol").value), tempo: Number($("presetTempo").value) },
      });
      renderAll();
      toast("Nombre / Vol / BPM aplicados en vivo", "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  $("btnSavePreset").addEventListener("click", async () => {
    if (state.device?.offlineMode) {
      return saveCurrentOfflinePreset();
    }
    const slot = state.device?.preset?.index ?? 0;
    const name = $("presetName").value.trim() || state.device?.preset?.name || "Preset";
    try {
      state.device = await api("/api/preset/save", { method: "POST", body: { slot, name } });
      renderAll();
      toast(`Guardado en ${slotLabel(slot)} (backup previo automático hecho)`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  /* Patch Settings Modal */
  $("btnPatchSettings").addEventListener("click", openPatchSettingsModal);
  $("btnClosePatchModal").addEventListener("click", () => $("patchModal").classList.add("hidden"));
  $("btnApplyPatchOpts").addEventListener("click", async () => {
    const body = {
      pan: Number($("pmPan").value),
      sendLevel: Number($("pmSend").value),
      returnLevel: Number($("pmReturn").value),
    };
    if (!$("pmLoopMode").disabled) body.loopMode = Number($("pmLoopMode").value);
    try {
      state.device = await api("/api/preset/options", { method: "POST", body });
      renderAll();
      toast("Pan / FX Loop aplicados en vivo", "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  /* Scenes */
  let sceneBusy = false;
  async function runSceneAction(body, successMsg = "") {
    if (sceneBusy) return;
    sceneBusy = true;
    const btns = document.querySelectorAll(".scene-btn, .scene-cap, #scenesToggle");
    btns.forEach((el) => (el.disabled = true));
    try {
      const updated = await api("/api/scenes/action", { method: "POST", body });
      state.device = updated;
      rememberSnapshot(updated);
      renderAll();
      if (successMsg) toast(successMsg, "ok");
    } catch (err) {
      if (state.device?.scenes) renderScenes(state.device.scenes);
      toast(err.message, "error");
    } finally {
      sceneBusy = false;
      btns.forEach((el) => (el.disabled = false));
    }
  }

  $("scenesToggle").addEventListener("change", (e) => {
    runSceneAction({ action: e.target.checked ? "on" : "off" }, e.target.checked ? "Modo Escenas activado" : "Modo Escenas desactivado");
  });
  $("btnSceneBase").addEventListener("click", () => {
    runSceneAction({ action: "base" }, "Escena BASE cargada");
  });
  document.querySelectorAll(".scene-btn[data-recall]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.recall);
      runSceneAction({ action: "recall", scene: idx });
    });
  });
  document.querySelectorAll(".scene-cap[data-capture]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.capture);
      runSceneAction({ action: "capture", scene: idx }, `Escena ${"ABCD"[idx]} capturada. Recordá pulsar "Guardar en GP-200".`);
    });
  });

  /* Custom Glyph Theme Picker & Dual Chain */
  $("themePickerBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = !$("themePickerMenu").classList.contains("hidden");
    if (isOpen) closeThemePicker();
    else openThemePicker();
  });
  $("btnTpOpenStudio").addEventListener("click", (e) => {
    e.stopPropagation();
    closeThemePicker();
    renderAppearanceStudio();
    $("appearanceModal").classList.remove("hidden");
  });
  $("btnToggleDspDetail").addEventListener("click", () => {
    const panel = $("dspDetailPanel");
    panel.classList.toggle("hidden");
    $("btnToggleDspDetail").textContent = panel.classList.contains("hidden") ? "▾" : "▴";
    requestAnimationFrame(positionInspectorPointer);
  });
  $("btnToggleDualPanel").addEventListener("click", () => {
    $("dualPanel").classList.toggle("hidden");
    requestAnimationFrame(positionInspectorPointer);
  });
  const syncDcMapPreview = () => {
    let s = Math.max(0, Math.min(11, Number($("dcStart").value || 0)));
    let sp = Math.max(0, Math.min(11, Number($("dcSplit").value || 0)));
    let en = Math.max(0, Math.min(11, Number($("dcEnd").value || 0)));
    if (sp < s) sp = s;
    if (en < sp) en = sp;
    $("dcStart").value = s;
    $("dcSplit").value = sp;
    $("dcEnd").value = en;
    renderDualVisualMap(state.device?.preset, {
      enabled: $("dcEnabled").checked,
      start: s,
      split: sp,
      end: en,
    });
  };
  document.querySelectorAll(".dc-step").forEach((b) => {
    b.addEventListener("click", () => {
      const inp = $(b.dataset.target);
      const next = Math.max(0, Math.min(11, Number(inp.value || 0) + Number(b.dataset.delta)));
      inp.value = next;
      if (b.dataset.target === "dcStart" && Number($("dcSplit").value) < next) $("dcSplit").value = next;
      if (b.dataset.target === "dcSplit" && Number($("dcStart").value) > next) $("dcStart").value = next;
      if (b.dataset.target === "dcSplit" && Number($("dcEnd").value) < next) $("dcEnd").value = next;
      if (b.dataset.target === "dcEnd" && Number($("dcSplit").value) > next) $("dcSplit").value = next;
      if (b.dataset.target === "dcEnd" && Number($("dcStart").value) > next) $("dcStart").value = next;
      syncDcMapPreview();
    });
  });
  ["dcEnabled", "dcStart", "dcSplit", "dcEnd"].forEach((id) => $(id).addEventListener("change", syncDcMapPreview));
  $("dcBlend").addEventListener("input", (e) => ($("dcBlendVal").textContent = e.target.value));
  $("dcAlign").addEventListener("input", (e) => ($("dcAlignVal").textContent = e.target.value));
  $("btnApplyDualChain").addEventListener("click", async () => {
    try {
      state.device = await api("/api/chain/dual", {
        method: "POST",
        body: {
          enabled: $("dcEnabled").checked,
          start: Number($("dcStart").value),
          split: Number($("dcSplit").value),
          end: Number($("dcEnd").value),
          blend: Number($("dcBlend").value),
          align: Number($("dcAlign").value),
          inverted: $("dcInvert").checked,
        },
      });
      renderAll();
      toast("Dual Chain actualizado", "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  /* Inspector */
  let algoReqSeq = 0;
  function applyAlgorithmOptimistic(modIdx, famId, ordinal) {
    const p = state.device?.preset;
    const fam = state.catalog?.families?.find((f) => f.id === Number(famId));
    const alg = fam?.algorithms?.find((a) => a.ordinal === Number(ordinal));
    if (!p || !fam || !alg) return;
    const ef = p.effects[modIdx];
    ef.family = fam.id;
    ef.familyName = fam.name;
    ef.ordinal = alg.ordinal;
    ef.isNone = !!alg.isNone;
    ef.algorithmName = alg.name;
    ef.paramDefs = alg.parameters || [];
    const params = new Array(15).fill(0);
    ef.paramDefs.forEach((pd) => { params[pd.slot] = pd.default; });
    ef.parameters = params;
    renderChain(p, state.device.dualChain);
    renderInspector(p);
  }

  async function commitAlgorithm(modIdx, famId, ordinal) {
    pushUndoSnapshot();
    applyAlgorithmOptimistic(modIdx, famId, ordinal);
    const seq = ++algoReqSeq;
    try {
      const updated = await api("/api/effect/algorithm", {
        method: "POST",
        body: { module: modIdx, family: famId, ordinal },
      });
      if (seq !== algoReqSeq) return; // Ignore stale response if user picked another quickly
      state.device = updated;
      rememberSnapshot(updated);
      renderDsp(state.device.dsp);
      renderChain(state.device.preset, state.device.dualChain);
      renderDualVisualMap(state.device.preset, state.device.dualChain);
      renderInspector(state.device.preset);
    } catch (err) { toast(err.message, "error"); }
  }
  state._commitAlgorithm = commitAlgorithm;

  /* Inline Block Picker Popover Events */
  document.querySelectorAll(".bp-tab").forEach((b) => {
    b.addEventListener("click", () => {
      bpState.tab = b.dataset.bptab;
      renderBlockPickerBody();
      if (bpState.tab === "model") $("bpSearch").focus();
    });
  });
  $("bpSearch").addEventListener("input", renderBlockPickerBody);
  $("btnCloseBlockPicker").addEventListener("click", closeBlockPicker);
  $("inspFamilyPill").addEventListener("click", (e) => {
    e.stopPropagation();
    openBlockPicker(state.selectedModule, "family", e.currentTarget);
  });
  $("inspTitleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    openBlockPicker(state.selectedModule, "model", e.currentTarget);
  });
  const toggleSelectedBypass = async () => {
    const p = state.device?.preset;
    const ef = p?.effects?.[state.selectedModule];
    if (!ef) return;
    pushUndoSnapshot();
    const nextEnabled = !ef.enabled;
    ef.enabled = nextEnabled;
    const tile = document.querySelector(`.block-tile[data-mod-idx="${state.selectedModule}"]`);
    if (tile) {
      tile.classList.toggle("off", !nextEnabled);
      tile.querySelector(".led-btn")?.classList.toggle("on", nextEnabled);
    }
    renderInspector(p);
    try {
      state.device = await api("/api/effect/bypass", { method: "POST", body: { module: state.selectedModule, enabled: nextEnabled } });
      rememberSnapshot(state.device);
      renderDsp(state.device.dsp);
    } catch (err) { toast(err.message, "error"); }
  };
  $("inspBypassBtn").addEventListener("click", toggleSelectedBypass);
  $("pedalShowcase").addEventListener("click", toggleSelectedBypass);

  /* Copy / Paste Block, Undo / Redo, A/B Compare, TAP Tempo, Auto-Sync, Shortcuts */
  $("btnCopyBlock").addEventListener("click", () => {
    const ef = state.device?.preset?.effects?.[state.selectedModule];
    if (!ef) return;
    state.copiedBlock = {
      family: ef.family,
      ordinal: ef.ordinal,
      enabled: !!ef.enabled,
      parameters: [...(ef.parameters || [])],
      familyName: ef.familyName,
      algorithmName: ef.algorithmName,
    };
    $("btnPasteBlock").disabled = false;
    toast(`Copiado: ${ef.familyName} · ${ef.algorithmName}`, "ok");
  });
  $("btnPasteBlock").addEventListener("click", async () => {
    if (!state.copiedBlock) return;
    pushUndoSnapshot();
    const b = state.copiedBlock;
    try {
      state.device = await api("/api/effect/paste", {
        method: "POST",
        body: {
          module: state.selectedModule,
          family: b.family,
          ordinal: b.ordinal,
          enabled: b.enabled,
          parameters: b.parameters,
        },
      });
      rememberSnapshot(state.device);
      renderAll();
      toast(`Pegado ${b.familyName} · ${b.algorithmName} en slot ${state.selectedModule + 1}`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  $("btnUndo").addEventListener("click", performUndo);
  $("btnRedo").addEventListener("click", performRedo);
  $("btnAbToggle").addEventListener("click", toggleAbCompare);
  $("btnAbCopy").addEventListener("click", copyAbBank);
  $("btnTapTempo").addEventListener("click", triggerTapTempo);
  $("btnAutoSync").addEventListener("click", () => setAutoSync(!state.autoSync));
  $("btnShortcuts").addEventListener("click", () => $("shortcutsModal").classList.toggle("hidden"));
  $("btnCloseShortcuts").addEventListener("click", () => $("shortcutsModal").classList.add("hidden"));

  /* Appearance Studio Modal */
  $("btnAppearance").addEventListener("click", () => {
    renderAppearanceStudio();
    $("appearanceModal").classList.remove("hidden");
  });
  $("btnCloseAppearance").addEventListener("click", () => $("appearanceModal").classList.add("hidden"));
  $("btnResetAppearance").addEventListener("click", () => {
    state.prefs = { ...DEFAULT_PREFS, panelOrder: [...DEFAULT_PANEL_ORDER], fsColors: [...DEFAULT_PREFS.fsColors] };
    document.body.classList.add("glass-mode");
    applyPrefs(true);
    renderAppearanceStudio();
    toast("Apariencia restablecida a fábrica", "ok");
  });
  $("btnToggleGearInfo")?.addEventListener("click", () => {
    state.prefs.showGearInfo = !state.prefs.showGearInfo;
    applyPrefs(false);
  });
  $("prefFitScreen")?.addEventListener("change", (e) => { state.prefs.fitScreen = e.target.checked; applyPrefs(false); });
  $("prefShowScenes")?.addEventListener("change", (e) => { state.prefs.showScenes = e.target.checked; applyPrefs(false); });
  $("btnResetPanelOrder")?.addEventListener("click", () => {
    state.prefs.panelOrder = [...DEFAULT_PANEL_ORDER];
    applyPrefs(false);
    renderAppearanceStudio();
    toast("Orden de paneles restablecido", "ok");
  });
  document.querySelectorAll("#accentSwatches .swatch-btn, #accentSwatches .swatch-dot").forEach((el) => {
    el.addEventListener("click", () => {
      state.prefs.accent = el.dataset.accent || "";
      applyPrefs(true);
      renderAppearanceStudio();
    });
  });
  $("customAccentPicker")?.addEventListener("input", (e) => {
    state.prefs.accent = e.target.value;
    applyPrefs(true);
    document.querySelectorAll("#accentSwatches .swatch-btn, #accentSwatches .swatch-dot").forEach((el) => el.classList.remove("active"));
  });
  document.querySelectorAll("#pcColorModeRow .seg-btn").forEach((b) => b.addEventListener("click", () => {
    state.prefs.darkMode = b.dataset.cmode !== "light";
    applyPrefs(true);
    renderAppearanceStudio();
  }));
  document.querySelectorAll("#knobStyleRow .seg-btn").forEach((b) => b.addEventListener("click", () => { state.prefs.knobStyle = b.dataset.knob; applyPrefs(true); renderAppearanceStudio(); }));
  document.querySelectorAll("#pedalStyleRow .seg-btn").forEach((b) => b.addEventListener("click", () => { state.prefs.pedalStyle = b.dataset.pedal; applyPrefs(true); renderAppearanceStudio(); }));
  document.querySelectorAll("#fontStyleRow .seg-btn").forEach((b) => b.addEventListener("click", () => { state.prefs.font = b.dataset.font; applyPrefs(false); renderAppearanceStudio(); }));
  document.querySelectorAll("#radiusStyleRow .seg-btn").forEach((b) => b.addEventListener("click", () => { state.prefs.radius = b.dataset.radius; applyPrefs(false); renderAppearanceStudio(); }));
  document.querySelectorAll("#densityStyleRow .seg-btn").forEach((b) => b.addEventListener("click", () => { state.prefs.density = b.dataset.density; applyPrefs(false); renderAppearanceStudio(); }));
  $("prefShowGearInfo")?.addEventListener("change", (e) => { state.prefs.showGearInfo = e.target.checked; applyPrefs(false); });
  $("prefShowDsp")?.addEventListener("change", (e) => { state.prefs.showDsp = e.target.checked; applyPrefs(false); });
  $("prefAmbientGlow")?.addEventListener("change", (e) => { state.prefs.ambientGlow = e.target.checked; applyPrefs(false); });
  $("btnResetFsColors")?.addEventListener("click", () => {
    state.prefs.fsColors = [...DEFAULT_PREFS.fsColors];
    saveUiPrefs();
    renderAppearanceStudio();
    if (state.settings) renderGlobalSettings();
    toast("Colores de footswitches restablecidos", "ok");
  });

  /* Patch Modal sub-tabs */
  document.querySelectorAll("#pmTabs .mode-pill").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#pmTabs .mode-pill").forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll(".pm-sec").forEach((s) => s.classList.toggle("active", s.id === `pmsec-${b.dataset.pmsec}`));
    });
  });

  /* NAM / User IR sub-tabs */
  document.querySelectorAll("[data-namsec]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-namsec]").forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll(".nam-subsec").forEach((s) => s.classList.toggle("active", s.id === `namsec-${b.dataset.namsec}`));
      if (b.dataset.namsec === "ir-main") {
        loadUserIrs();
        drawIrCurveSvg([]);
      }
    });
  });

  /* Scenes .gpscene import */
  $("btnImportScene").addEventListener("click", () => $("sceneImportFile").click());
  $("sceneImportFile").addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!confirm(`¿Restaurar las 4 escenas de '${f.name}' sobre el preset activo de la GP-200?`)) {
      e.target.value = "";
      return;
    }
    toast(`Restaurando paquete .gpscene '${f.name}'...`);
    try {
      const b64 = await fileToBase64(f);
      state.device = await api("/api/scenes/import", { method: "POST", body: { contentBase64: b64 } });
      rememberSnapshot(state.device);
      renderAll();
      toast("Escenas .gpscene restauradas. Recordá Guardar en GP-200.", "ok");
    } catch (err) { toast(err.message, "error"); }
    finally { e.target.value = ""; }
  });

  /* User IRs (.wav preview, upload, rename, clear) */
  $("btnRefreshIr").addEventListener("click", loadUserIrs);
  $("irFileInput").addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!$("irNameInput").value.trim()) {
      $("irNameInput").value = f.name.replace(/\.wav$/i, "").replace(/[^A-Za-z0-9 _.-]/g, "_").slice(0, 16);
    }
    $("irMetaText").textContent = "Analizando .wav y calculando curva de frecuencia...";
    try {
      const b64 = await fileToBase64(f);
      const pv = await api("/api/ir/preview", { method: "POST", body: { contentBase64: b64, name: $("irNameInput").value || f.name } });
      $("irMetaText").textContent = `${pv.sourceRate} Hz · ${pv.sourceBits}-bit · ${pv.sourceChannels === 1 ? "Mono" : "Estéreo (L)"} · ${pv.retainedFrames}/1024 smp`;
      drawIrCurveSvg(pv.curve);
    } catch (err) {
      $("irMetaText").textContent = "Error: " + err.message;
      toast(err.message, "error");
    }
  });
  $("btnUploadIr").addEventListener("click", async () => {
    const f = $("irFileInput").files?.[0];
    const slot = Number($("irSlotSelect").value || 0);
    const name = $("irNameInput").value.trim();
    if (!f) return toast("Elegí un archivo .wav primero", "error");
    if (!name) return toast("Escribí un nombre (1–16 caracteres)", "error");
    $("btnUploadIr").disabled = true;
    $("irStatusBox").textContent = `Resampleando a 44.1 kHz / 1024 smp y subiendo '${name}' a IR ${String(slot + 1).padStart(2, "0")}...`;
    try {
      const b64 = await fileToBase64(f);
      const res = await api("/api/ir/upload", {
        method: "POST",
        body: { slot, name, filename: f.name, contentBase64: b64 },
      });
      state.userIrs = res.irs || [];
      renderIrGrid();
      drawIrCurveSvg(res.curve);
      state.catalog = await api("/api/catalog");
      $("irStatusBox").textContent = `¡Listo! '${res.name}' subido a IR ${String(slot + 1).padStart(2, "0")} (${res.confirmed ? "confirmado por GP-200" : "enviado"}).\nCopia local: ${res.savedWav}`;
      toast(`User IR '${res.name}' cargado en IR ${String(slot + 1).padStart(2, "0")}`, "ok");
    } catch (err) {
      $("irStatusBox").textContent = "Error: " + err.message;
      toast(err.message, "error");
    } finally { $("btnUploadIr").disabled = false; }
  });
  $("btnRenameIr").addEventListener("click", async () => {
    const slot = Number($("irSlotSelect").value || 0);
    const name = $("irNameInput").value.trim();
    if (!name) return toast("Escribí el nuevo nombre (1–16 caracteres)", "error");
    try {
      const res = await api("/api/ir/rename", { method: "POST", body: { slot, name } });
      state.userIrs = res.irs || [];
      renderIrGrid();
      state.catalog = await api("/api/catalog");
      toast(`IR ${String(slot + 1).padStart(2, "0")} renombrado a '${res.name}'`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnClearIr").addEventListener("click", async () => {
    const slot = Number($("irSlotSelect").value || 0);
    if (!confirm(`¿Vaciar el slot User IR ${String(slot + 1).padStart(2, "0")} en tu GP-200?`)) return;
    try {
      const res = await api("/api/ir/clear", { method: "POST", body: { slot } });
      state.userIrs = res.irs || [];
      renderIrGrid();
      state.catalog = await api("/api/catalog");
      toast(`Slot IR ${String(slot + 1).padStart(2, "0")} limpiado`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });

  /* Global Keyboard Shortcuts */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("patchModal").classList.add("hidden");
      $("shortcutsModal").classList.add("hidden");
      $("appearanceModal").classList.add("hidden");
      $("remoteModal").classList.add("hidden");
      closePresetPicker();
      closeThemePicker();
      closeBlockPicker();
      closeIoPopover();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      const modalOpen = ["patchModal", "shortcutsModal", "appearanceModal", "remoteModal"].some(
        (id) => !$(id).classList.contains("hidden")
      );
      if (!modalOpen && $("tab-editor").classList.contains("active")) {
        $("btnSavePreset").click();
      }
      return;
    }
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    const anyModalOpen =
      !$("patchModal").classList.contains("hidden") ||
      !$("shortcutsModal").classList.contains("hidden") ||
      !$("appearanceModal").classList.contains("hidden") ||
      !$("remoteModal").classList.contains("hidden") ||
      !$("presetPickerMenu").classList.contains("hidden") ||
      !$("blockPickerMenu").classList.contains("hidden") ||
      !$("ioPopoverMenu").classList.contains("hidden");
    if (e.key === "?") {
      e.preventDefault();
      $("shortcutsModal").classList.toggle("hidden");
      return;
    }
    if (anyModalOpen) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) performRedo();
      else performUndo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      performRedo();
      return;
    }
    if (!document.querySelector("#tab-editor.active")) return;

    if (e.code === "Space") {
      e.preventDefault();
      triggerTapTempo();
      const tb = $("btnTapTempo");
      if (tb) { tb.classList.add("btn-primary"); clearTimeout(tb._fl); tb._fl = setTimeout(() => tb.classList.remove("btn-primary"), 160); }
    } else if (e.key.toLowerCase() === "b") {
      e.preventDefault();
      toggleSelectedBypass();
    } else if (e.key.toLowerCase() === "t") {
      e.preventDefault();
      triggerTapTempo();
    } else if (e.key === "0" && !state.device?.offlineMode) {
      $("btnSceneBase").click();
    } else if (["1", "2", "3", "4"].includes(e.key) && !state.device?.offlineMode) {
      const idx = Number(e.key) - 1;
      document.querySelector(`.scene-btn[data-recall="${idx}"]`)?.click();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (e.altKey) {
        const ch = state.device?.preset?.chain || [];
        const pIdx = ch.indexOf(state.selectedModule);
        if (pIdx > 0) {
          state.selectedModule = ch[pIdx - 1];
          renderChain(state.device.preset, state.device.dualChain);
          renderInspector(state.device.preset);
        }
      } else if (!state.device?.offlineMode) {
        selectPresetFast(state.currentSlot - 1);
      }
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (e.altKey) {
        const ch = state.device?.preset?.chain || [];
        const pIdx = ch.indexOf(state.selectedModule);
        if (pIdx >= 0 && pIdx < ch.length - 1) {
          state.selectedModule = ch[pIdx + 1];
          renderChain(state.device.preset, state.device.dualChain);
          renderInspector(state.device.preset);
        }
      } else if (!state.device?.offlineMode) {
        selectPresetFast(state.currentSlot + 1);
      }
    }
  });

  /* Global Footswitch Mode / Reset / EQ / MIDI Search / Drum */
  document.querySelectorAll("#fsModePills .mode-pill").forEach((b) => {
    b.addEventListener("click", async () => {
      const m = Number(b.dataset.fsmode);
      try {
        state.settings = await api("/api/settings/footswitch-mode", { method: "POST", body: { mode: m } });
        renderGlobalSettings();
        toast(`Modo Footswitch cambiado a ${b.textContent.trim()}`, "ok");
      } catch (err) { toast(err.message, "error"); }
    });
  });
  $("gFsMode").addEventListener("change", async (e) => {
    try {
      state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 35, value: Number(e.target.value) } });
      renderGlobalSettings();
      toast("FS Mode actualizado", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnResetFsTemplate").addEventListener("click", async () => {
    const mode = state.settings?.activeFootswitchMode ?? 0;
    if (mode > 2) return;
    if (!confirm("¿Restablecer esta plantilla de Footswitches a fábrica? (Se guarda backup previo automático)")) return;
    try {
      state.settings = await api("/api/settings/footswitch-reset", { method: "POST", body: { template: mode } });
      renderGlobalSettings();
      toast("Plantilla restablecida (backup previo guardado)", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("gEqToggle").addEventListener("change", async (e) => {
    try {
      state.settings = await api("/api/settings/global", { method: "POST", body: { selector: 30, value: e.target.checked ? 1 : 0 } });
      toast(`Global EQ ${e.target.checked ? "ON" : "OFF"}`, "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("midiCcSearch").addEventListener("input", (e) => {
    if (state.settings) renderMidiCcTable(state.settings.midiCcList || [], e.target.value);
  });
  $("drumPatternSelect").addEventListener("change", async (e) => {
    try { state.settings = await api("/api/settings/drum", { method: "POST", body: { pattern: Number(e.target.value) } }); }
    catch (err) { toast(err.message, "error"); }
  });
  $("btnDrumPlay").addEventListener("click", async () => {
    const playing = !(state.settings?.drum?.playing);
    try {
      state.settings = await api("/api/settings/drum", { method: "POST", body: { playing } });
      renderDrum(state.settings);
    } catch (err) { toast(err.message, "error"); }
  });

  /* NAM */
  $("btnRefreshNam").addEventListener("click", loadNamSlots);
  $("namFileInput").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (f && !$("namNameInput").value.trim()) {
      $("namNameInput").value = f.name.replace(/\.nam$/i, "").replace(/[^A-Za-z0-9 _-]/g, "_").slice(0, 16);
    }
  });
  $("btnUploadNam").addEventListener("click", async () => {
    const f = $("namFileInput").files?.[0];
    const slot = Number($("namSlotSelect").value);
    const name = $("namNameInput").value.trim();
    if (!f) return toast("Elegí un archivo .nam primero", "error");
    if (!name) return toast("Escribí un nombre (1–16 caracteres)", "error");
    $("btnUploadNam").disabled = true;
    $("namStatusBox").textContent = `Validando A2 Lite, respaldando slot ${slot + 1} y subiendo '${name}'... No desconectes la GP-200.`;
    try {
      const b64 = await fileToBase64(f);
      const res = await api("/api/nam/upload", { method: "POST", body: { slot, name, contentBase64: b64 } });
      state.namSlots = res.slots;
      renderNamGrid();
      state.catalog = await api("/api/catalog");
      $("namBadge").textContent = `${state.namSlots.filter((s) => s.used).length}/32`;
      $("namStatusBox").textContent = `¡Listo! '${res.name}' subido y verificado byte-a-byte en NAM ${String(slot + 1).padStart(2, "0")} (CRC ${res.crc}).\nBackup previo: ${res.backupFile}`;
      toast(`NAM '${res.name}' cargado y verificado`, "ok");
    } catch (err) {
      $("namStatusBox").textContent = "Error: " + err.message;
      toast(err.message, "error");
    } finally { $("btnUploadNam").disabled = false; }
  });

  $("btnSaveNamToLib").addEventListener("click", async () => {
    const f = $("namFileInput").files?.[0];
    if (!f) return toast("Elegí un archivo .nam primero", "error");
    try {
      const b64 = await fileToBase64(f);
      const res = await api("/api/nam/library/save", { method: "POST", body: { filename: f.name, contentBase64: b64 } });
      toast(res.compatible ? `Guardado en biblioteca (✓ A2 Lite): ${res.filename}` : `Guardado (no es A2 Lite 48kHz): ${res.filename}`, res.compatible ? "ok" : "error");
      await loadNamLibrary();
    } catch (err) { toast(err.message, "error"); }
  });

  /* TONE3000 & Local NAM Library */
  $("btnRefreshNamLib").addEventListener("click", loadNamLibrary);
  $("namLibOnlyCompat").addEventListener("change", loadNamLibrary);

  $("btnT3kSaveKey").addEventListener("click", async () => {
    try {
      await api("/api/tone3000/key", { method: "POST", body: { key: $("t3kKeyInput").value } });
      $("t3kKeyInput").value = "";
      await loadT3kStatus();
      toast("Publishable Key guardada", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnT3kConnect").addEventListener("click", () => startT3kOauth(null));
  $("btnT3kSelectFlow").addEventListener("click", () => startT3kOauth("select_tone"));
  $("btnT3kDisconnect").addEventListener("click", async () => {
    try {
      await api("/api/tone3000/disconnect", { method: "POST" });
      await loadT3kStatus();
      toast("Desconectado de TONE3000", "ok");
    } catch (err) { toast(err.message, "error"); }
  });
  $("btnT3kSearch").addEventListener("click", () => browseT3k("search"));
  $("t3kQuery").addEventListener("keydown", (e) => {
    if (e.key === "Enter") browseT3k("search");
  });
  document.querySelectorAll(".t3k-feed-btn").forEach((b) => {
    b.addEventListener("click", () => browseT3k(b.dataset.mode));
  });
  window.addEventListener("message", (ev) => {
    if (ev.data && ev.data.type === "t3k-callback") {
      if (ev.data.ok) {
        toast("TONE3000 autorizado", "ok");
        loadT3kStatus(true);
      } else {
        toast("Error en autorización de TONE3000", "error");
      }
    }
  });

  /* Library & Firmware */
  $("btnLoadLibRange").addEventListener("click", loadLibraryRange);
  $("btnFullBackup").addEventListener("click", () => runFullBackup($("libStatusBox")));
  $("btnCheckFwUpdates").addEventListener("click", checkFwUpdates);
  $("btnPreFlashBackup").addEventListener("click", () => runFullBackup(null));
  $("btnUploadBin").addEventListener("click", async () => {
    const f = $("fwFileInput").files?.[0];
    if (!f) return toast("Elegí un archivo .bin o .zip", "error");
    try {
      const b64 = await fileToBase64(f);
      const res = await api("/api/firmware/upload-bin", {
        method: "POST",
        body: { category: $("fwUploadCat").value, filename: f.name, contentBase64: b64 },
      });
      toast(`Guardado: ${res.name} (SHA-256 verificado)`, "ok");
      await loadLocalFirmware();
    } catch (err) { toast(err.message, "error"); }
  });
}

applyPrefs(false);
setAutoSync(localStorage.getItem("gp200_autosync") === "1");
wireEvents();
renderAppearanceStudio();

window.GP200PC = {
  getState: () => state,
  api,
  toast,
  switchTab,
  selectPreset: (slot) => (typeof state._selectPresetFast === "function" ? state._selectPresetFast(slot) : Promise.resolve()),
  selectScene: async (sceneKey) => {
    const idxMap = { base: -1, A: 0, B: 1, C: 2, D: 3 };
    const idx = idxMap[String(sceneKey)] ?? -1;
    try {
      const body = idx < 0 ? { action: "base" } : { action: "recall", scene: idx };
      const updated = await api("/api/scenes/action", { method: "POST", body });
      state.device = updated;
      renderAll();
    } catch (_) {}
  },
  slotCode: (slot) => {
    const s = Math.max(0, Math.min(255, Number(slot) || 0));
    const bank = Math.floor(s / 4) + 1;
    const ch = ["A", "B", "C", "D"][s % 4];
    return `${String(bank).padStart(2, "0")}${ch}`;
  },
};

// PC UI Zoom / Scale controls (75% - 130% — Native WebKit2GTK + Chromium/Edge + Firefox)
function setPcUiScale(nextScale, showBadge = false) {
  const clamped = Math.max(75, Math.min(130, Math.round(Number(nextScale))));
  state.prefs.uiScale = clamped;
  applyPrefs(false);
  if (showBadge) toast(`Zoom UI: ${clamped}%`);
}
window.setPcUiScale = setPcUiScale;

const _uiScaleSlider = $("uiScaleSlider");
if (_uiScaleSlider) {
  const startZoomPreview = () => $("appearanceModal")?.classList.add("zoom-previewing");
  const endZoomPreview = () => $("appearanceModal")?.classList.remove("zoom-previewing");
  _uiScaleSlider.addEventListener("pointerdown", startZoomPreview);
  _uiScaleSlider.addEventListener("mousedown", startZoomPreview);
  _uiScaleSlider.addEventListener("touchstart", startZoomPreview, { passive: true });
  window.addEventListener("pointerup", endZoomPreview);
  window.addEventListener("pointercancel", endZoomPreview);
  window.addEventListener("mouseup", endZoomPreview);
  window.addEventListener("touchend", endZoomPreview);
  window.addEventListener("blur", endZoomPreview);
  _uiScaleSlider.addEventListener("input", (e) => setPcUiScale(e.target.value, false));
  _uiScaleSlider.addEventListener("change", (e) => { setPcUiScale(e.target.value, false); endZoomPreview(); });
}
$("btnUiScaleDown")?.addEventListener("click", () => setPcUiScale((state.prefs.uiScale || 100) - 5, false));
$("btnUiScaleUp")?.addEventListener("click", () => setPcUiScale((state.prefs.uiScale || 100) + 5, false));
$("btnUiScaleReset")?.addEventListener("click", () => setPcUiScale(100, false));
window.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  const k = e.key || "";
  const c = e.code || "";
  if (k === "+" || k === "=" || c === "NumpadAdd" || c === "Equal") {
    e.preventDefault();
    setPcUiScale((state.prefs.uiScale || 100) + 5, true);
  } else if (k === "-" || k === "_" || c === "NumpadSubtract" || c === "Minus") {
    e.preventDefault();
    setPcUiScale((state.prefs.uiScale || 100) - 5, true);
  } else if (k === "0" || c === "Digit0" || c === "Numpad0") {
    e.preventDefault();
    setPcUiScale(100, true);
  }
}, true);
window.addEventListener("wheel", (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  setPcUiScale((state.prefs.uiScale || 100) + (e.deltaY < 0 ? 5 : -5), false);
}, { passive: false });

connectAndSync().then(() => loadRemoteStatus().catch(() => {}));
