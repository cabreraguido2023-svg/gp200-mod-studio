/* GP-200 Mod Studio · Clean Desktop Music Suite (Tab Música + Ctrl+K)
 * Zero interference with #tab-editor or .topbar.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtTime = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
  };
  const debounce = (fn, ms = 60) => { let t = 0; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const pcApi = (url, opts) => (window.GP200PC?.api ? window.GP200PC.api(url, opts) : fetch(url, opts).then((r) => r.json()));
  const pcToast = (msg, kind = "") => window.GP200PC?.toast?.(msg, kind);
  const getSongSlot = (s) => (Number.isInteger(s?.gpSlot) && s.gpSlot >= 0) ? s.gpSlot : (Number.isInteger(s?.gpPresetSlot) && s.gpPresetSlot >= 0 ? s.gpPresetSlot : -1);

  /* ==================== 1. CANCIONES + GP-200 PRESET LINK + ESCALAS ==================== */
  const MUSIC = {
    loaded: false, songs: [], setlists: [], activeId: "", activeSub: "songs",
    transpose: 0, scaleOpen: false, scaleIdx: 0, scaleBox: 0, scrollTimer: 0,
    chordModalList: [], chordModalIdx: 0, chordModalName: "", editingId: "",
  };

  async function loadPcSongbook(force = false) {
    if (MUSIC.loaded && !force) return;
    try {
      const data = await pcApi("/api/songbook");
      MUSIC.songs = Array.isArray(data.songs) ? data.songs : [];
      MUSIC.setlists = Array.isArray(data.setlists) ? data.setlists : [];
      MUSIC.loaded = true;
      $("pcSongsBadge").textContent = String(MUSIC.songs.length);
      renderPcSongsList();
      if (!MUSIC.activeId && MUSIC.songs.length) selectPcSong(MUSIC.songs[0].id, { autoSwitchPreset: false });
    } catch (_) {}
  }

  async function savePcSongbook() {
    try {
      await pcApi("/api/songbook", { method: "POST", body: { songs: MUSIC.songs, setlists: MUSIC.setlists } });
      $("pcSongsBadge").textContent = String(MUSIC.songs.length);
    } catch (e) { pcToast("Error guardando Songbook: " + e.message, "error"); }
  }

  function renderPcSongsList() {
    const list = $("pcSongsList");
    if (!list) return;
    const q = ($("pcSongSearch")?.value || "").trim().toLowerCase();
    const items = q
      ? MUSIC.songs.filter((s) => (s.title || "").toLowerCase().includes(q) || (s.artist || "").toLowerCase().includes(q) || (s.key || "").toLowerCase().includes(q))
      : MUSIC.songs;
    list.innerHTML = "";
    if (!items.length) { list.innerHTML = `<div class="hint" style="padding:14px;text-align:center;">Sin canciones</div>`; return; }
    const frag = document.createDocumentFragment();
    items.forEach((s) => {
      const row = document.createElement("div");
      row.className = "pc-song-row" + (s.id === MUSIC.activeId ? " active" : "");
      const slot = getSongSlot(s);
      const code = slot >= 0 && window.GP200PC ? window.GP200PC.slotCode(slot) : "";
      row.innerHTML = `
        <div style="min-width:0;flex:1;">
          <div class="pc-song-row-title">${esc(s.title || "Sin título")}</div>
          <div class="pc-song-row-sub">${esc(s.artist || "—")}</div>
        </div>
        <div class="pc-song-badges">
          ${code ? `<span class="pc-mini-badge gp">${code}${s.gpScene ? `·${s.gpScene}` : ""}</span>` : ""}
          ${s.key ? `<span class="pc-mini-badge">${esc(s.key)}</span>` : ""}
        </div>`;
      row.addEventListener("click", () => selectPcSong(s.id, { autoSwitchPreset: true }));
      frag.appendChild(row);
    });
    list.appendChild(frag);
  }

  const getActiveSong = () => MUSIC.songs.find((s) => s.id === MUSIC.activeId) || null;

  async function selectPcSong(id, opts = {}) {
    const song = MUSIC.songs.find((s) => s.id === id);
    if (!song) return;
    MUSIC.activeId = song.id;
    MUSIC.transpose = Number(song.transpose || 0);
    stopPcScroll();
    renderPcSongsList();
    renderPcSongViewer();

    const linkedSlot = getSongSlot(song);
    if (opts.autoSwitchPreset && linkedSlot >= 0 && window.GP200PC?.getState()?.device?.connected) {
      const code = window.GP200PC.slotCode(linkedSlot);
      await window.GP200PC.selectPreset(linkedSlot);
      if (song.gpScene) await window.GP200PC.selectScene(song.gpScene);
      pcToast(`GP-200 → ${code}${song.gpScene ? ` · Esc. ${song.gpScene}` : ""}`, "ok");
    }
  }

  function renderPcSongViewer() {
    const E = window.SongbookEngine;
    const song = getActiveSong();
    if (!song || !E) return;
    $("pcSvTitle").textContent = song.title || "Sin título";
    $("pcSvMeta").textContent = [song.artist || "—", song.bpm ? `${song.bpm} BPM` : "", song.capo ? `Capo ${song.capo}` : ""].filter(Boolean).join(" · ");

    const rawKey = song.key || E.detectKeyFromText(song.body || "") || "C";
    const effKey = E.transposeChord(rawKey, MUSIC.transpose);
    $("pcSvKeyBadge").textContent = effKey;

    const linkBtn = $("pcSvLinkPresetBtn");
    const slot = getSongSlot(song);
    if (slot >= 0) {
      const code = window.GP200PC ? window.GP200PC.slotCode(slot) : String(slot);
      linkBtn.textContent = `GP-200: ${code}${song.gpScene ? `·${song.gpScene}` : ""}`;
      linkBtn.classList.add("btn-primary"); linkBtn.classList.remove("btn-ghost");
    } else {
      linkBtn.textContent = "Vincular GP-200";
      linkBtn.classList.remove("btn-primary"); linkBtn.classList.add("btn-ghost");
    }

    const rendered = E.renderSongHtml(song.body || "", MUSIC.transpose, { useFlats: E.shouldUseFlats(effKey), showChords: true });
    const lyricsEl = $("pcSvLyrics");
    lyricsEl.innerHTML = rendered.html || `<div class="hint">Canción vacía. Tocá Editar para agregar letra y acordes.</div>`;
    lyricsEl.querySelectorAll(".sb-chord, .sb-ch").forEach((el) => {
      el.addEventListener("click", () => openPcChordModal(el.dataset.chord || el.textContent.trim()));
    });

    const strip = $("pcSvChordsStrip");
    strip.innerHTML = "";
    (rendered.chords || []).forEach((ch) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "pc-chord-chip"; b.textContent = ch;
      b.addEventListener("click", () => openPcChordModal(ch));
      strip.appendChild(b);
    });

    if (MUSIC.scaleOpen) renderPcSongScales(rendered.chords || [], effKey);
  }

  function renderPcSongScales(chords, keyHint) {
    const E = window.SongbookEngine;
    if (!E) return;
    const recs = E.analyzeSongScales(chords, keyHint)?.recommendations || [];
    if (!recs.length) { $("pcSvScaleName").textContent = "Sin suficientes acordes"; $("pcSvScaleBoard").innerHTML = ""; return; }
    if (MUSIC.scaleIdx >= recs.length) MUSIC.scaleIdx = 0;
    const active = recs[MUSIC.scaleIdx];
    $("pcSvScaleName").textContent = `${active.root} ${active.name} (${active.score}%)`;

    const pills = $("pcSvScalePills"); pills.innerHTML = "";
    recs.slice(0, 5).forEach((r, idx) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mode-pill" + (idx === MUSIC.scaleIdx ? " active" : "");
      b.textContent = `${r.root} ${r.shortName || r.name}`;
      b.addEventListener("click", () => { MUSIC.scaleIdx = idx; renderPcSongScales(chords, keyHint); });
      pills.appendChild(b);
    });

    const boxPills = $("pcSvScaleBoxPills"); boxPills.innerHTML = "";
    ["0–12", "Caja 1", "Caja 2", "Caja 3", "Caja 4", "Caja 5"].forEach((lbl, bi) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "mode-pill" + (bi === MUSIC.scaleBox ? " active" : "");
      b.textContent = lbl;
      b.addEventListener("click", () => { MUSIC.scaleBox = bi; renderPcSongScales(chords, keyHint); });
      boxPills.appendChild(b);
    });

    const range = MUSIC.scaleBox === 0 ? { start: 0, end: 12 } : E.getScaleBoxRange(active.root, active.scaleId, MUSIC.scaleBox);
    $("pcSvScaleBoard").innerHTML = E.renderScaleFretboardSvg(active.root, active.scaleId, { startFret: range.start, endFret: range.end, tuningId: "standard", width: 440 });
    $("pcSvScalePlay").onclick = () => E.playScaleAudio(active.root, active.scaleId);
  }

  function stopPcScroll() {
    if (MUSIC.scrollTimer) { clearInterval(MUSIC.scrollTimer); MUSIC.scrollTimer = 0; }
    const b = $("pcSvScrollBtn");
    if (b) { b.textContent = "Scroll"; b.classList.remove("btn-primary"); b.classList.add("btn-ghost"); }
  }

  function openPcChordModal(chordName) {
    const E = window.SongbookEngine;
    if (!E || !chordName) return;
    MUSIC.chordModalName = chordName;
    MUSIC.chordModalList = E.searchChordVoicings ? E.searchChordVoicings(chordName, { filter: "all", limit: 24 }) : E.getChordVoicings(chordName);
    MUSIC.chordModalIdx = 0;
    renderPcChordModal();
    $("pcChordModal").classList.remove("hidden");
  }
  function renderPcChordModal() {
    const E = window.SongbookEngine;
    const list = MUSIC.chordModalList;
    $("pcChordModalTitle").textContent = MUSIC.chordModalName;
    if (!list.length) { $("pcChordModalSvg").innerHTML = `<div class="hint">Sin digitaciones</div>`; $("pcChordModalIdx").textContent = "0 / 0"; return; }
    $("pcChordModalSvg").innerHTML = E.renderChordSvg(MUSIC.chordModalName, list[MUSIC.chordModalIdx], { width: 220, height: 260 });
    $("pcChordModalIdx").textContent = `${MUSIC.chordModalIdx + 1} / ${list.length}`;
  }

  /* ==================== 2. LOOPER A-B CON VELOCIDAD (50%–100%) ==================== */
  const LOOPER = { audio: new Audio(), url: "", a: null, b: null, raf: 0 };
  LOOPER.audio.preservesPitch = LOOPER.audio.webkitPreservesPitch = LOOPER.audio.mozPreservesPitch = true;

  function updateLooperUi() {
    const a = LOOPER.audio, dur = a.duration || 0, cur = a.currentTime || 0;
    $("pcLooperTime").textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    if (dur > 0) $("pcLooperSeek").value = String((cur / dur) * 100);
    if (LOOPER.a !== null && LOOPER.b !== null && LOOPER.b > LOOPER.a + 0.15 && cur >= LOOPER.b) a.currentTime = LOOPER.a;
    LOOPER.raf = !a.paused ? requestAnimationFrame(updateLooperUi) : 0;
  }

  function wireLooper() {
    $("pcLooperFile")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (LOOPER.url) URL.revokeObjectURL(LOOPER.url);
      LOOPER.url = URL.createObjectURL(f);
      LOOPER.audio.src = LOOPER.url;
      LOOPER.a = LOOPER.b = null;
      ["pcLooperPlay", "pcLooperSeek", "pcLooperSetA", "pcLooperSetB", "pcLooperClear"].forEach((id) => { $(id).disabled = false; });
      $("pcLooperSetA").textContent = "A"; $("pcLooperSetB").textContent = "B";
      $("pcLooperSetA").classList.remove("loop-set"); $("pcLooperSetB").classList.remove("loop-set");
      LOOPER.audio.onloadedmetadata = () => { $("pcLooperTime").textContent = `0:00 / ${fmtTime(LOOPER.audio.duration)}`; };
      pcToast(`Pista lista: ${f.name}`, "ok");
    });
    $("pcLooperPlay")?.addEventListener("click", () => {
      if (LOOPER.audio.paused) { LOOPER.audio.play().catch(() => {}); $("pcLooperPlay").textContent = "❚❚"; if (!LOOPER.raf) LOOPER.raf = requestAnimationFrame(updateLooperUi); }
      else { LOOPER.audio.pause(); $("pcLooperPlay").textContent = "▶"; }
    });
    LOOPER.audio.addEventListener("ended", () => { $("pcLooperPlay").textContent = "▶"; });
    $("pcLooperSeek")?.addEventListener("input", (e) => {
      const dur = LOOPER.audio.duration || 0;
      if (dur > 0) { LOOPER.audio.currentTime = (Number(e.target.value) / 100) * dur; $("pcLooperTime").textContent = `${fmtTime(LOOPER.audio.currentTime)} / ${fmtTime(dur)}`; }
    });
    $("pcLooperSpeed")?.addEventListener("input", (e) => {
      const sp = Number(e.target.value);
      LOOPER.audio.playbackRate = sp; LOOPER.audio.preservesPitch = true;
      $("pcLooperSpeedVal").textContent = `${Math.round(sp * 100)}%`;
    });
    $("pcLooperSetA")?.addEventListener("click", () => { LOOPER.a = LOOPER.audio.currentTime || 0; $("pcLooperSetA").textContent = `A ${fmtTime(LOOPER.a)}`; $("pcLooperSetA").classList.add("loop-set"); });
    $("pcLooperSetB")?.addEventListener("click", () => {
      if (LOOPER.a === null) LOOPER.a = 0;
      LOOPER.b = Math.max(LOOPER.a + 0.3, LOOPER.audio.currentTime || 0);
      $("pcLooperSetB").textContent = `B ${fmtTime(LOOPER.b)}`; $("pcLooperSetB").classList.add("loop-set");
      LOOPER.audio.currentTime = LOOPER.a;
    });
    $("pcLooperClear")?.addEventListener("click", () => {
      LOOPER.a = LOOPER.b = null;
      $("pcLooperSetA").textContent = "A"; $("pcLooperSetB").textContent = "B";
      $("pcLooperSetA").classList.remove("loop-set"); $("pcLooperSetB").classList.remove("loop-set");
    });
  }

  /* ==================== 3. DICCIONARIO DE ACORDES & QUINTAS ==================== */
  const DICT = { root: "C", qual: "", bass: "", filter: "all" };
  function renderPcDict() {
    const E = window.SongbookEngine;
    if (!E) return;
    const chordName = `${DICT.root}${DICT.qual}${DICT.bass ? `/${DICT.bass}` : ""}`;
    $("pcDictTitle").textContent = chordName;
    const makeChips = (elId, items, curVal, onPick) => {
      const wrap = $(elId); if (!wrap) return; wrap.innerHTML = "";
      items.forEach((it) => {
        const val = typeof it === "string" ? it : it.id;
        const lbl = typeof it === "string" ? (it || "Natural") : it.label;
        const b = document.createElement("button");
        b.type = "button"; b.className = "mode-pill" + (val === curVal ? " active" : ""); b.textContent = lbl;
        b.addEventListener("click", () => onPick(val));
        wrap.appendChild(b);
      });
    };
    makeChips("pcDictRoots", E.DICT_ROOTS, DICT.root, (v) => { DICT.root = v; if (DICT.bass === v) DICT.bass = ""; renderPcDict(); });
    makeChips("pcDictQuals", E.DICT_QUALITIES, DICT.qual, (v) => { DICT.qual = v; renderPcDict(); });
    makeChips("pcDictBass", ["", ...E.DICT_ROOTS], DICT.bass, (v) => { DICT.bass = v === DICT.root ? "" : v; renderPcDict(); });
    makeChips("pcDictFilters", [
      { id: "all", label: "Todas" }, { id: "open", label: "Abiertos" }, { id: "triads", label: "Tríadas" },
      { id: "barre", label: "Cejilla" }, { id: "jazz", label: "Jazz" },
    ], DICT.filter, (v) => { DICT.filter = v; renderPcDict(); });

    const th = E.getChordTheory(chordName);
    $("pcDictTheory").textContent = th ? `${th.name || chordName} · Notas: ${(th.notes || []).join(" · ")}${th.formula ? `  |  ${th.formula}` : ""}` : "";
    const voicings = E.searchChordVoicings(chordName, { filter: DICT.filter, limit: 24 });
    const grid = $("pcDictGrid"); grid.innerHTML = "";
    if (!voicings.length) { grid.innerHTML = `<div class="hint">Sin digitaciones con este filtro.</div>`; return; }
    voicings.forEach((v, idx) => {
      const card = document.createElement("div"); card.className = "pc-dict-card";
      card.innerHTML = E.renderChordSvg(chordName, v, { width: 132, height: 158 }) + `<span class="pc-mono">#${idx + 1}</span>`;
      card.addEventListener("click", () => E.strumChord(chordName, idx));
      grid.appendChild(card);
    });
    $("pcDictPlayBtn").onclick = () => E.strumChord(chordName, 0);
  }

  const COF = { idx: 0, angle: 0 };
  function renderPcCof() {
    const E = window.SongbookEngine;
    if (!E) return;
    const entry = E.CIRCLE_OF_FIFTHS[COF.idx] || E.CIRCLE_OF_FIFTHS[0];
    $("pcCofKeyTitle").textContent = `${entry.major} Mayor / ${entry.minor}`;
    const wrap = $("pcCofWheelWrap");
    wrap.innerHTML = E.renderCircleOfFifthsSvg(COF.idx, { size: 370, rotationDeg: COF.angle });
    wrap.querySelectorAll("[data-cof-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        const target = Number(el.dataset.cofIdx);
        if (Number.isFinite(target)) { COF.idx = target; COF.angle = -target * 30; renderPcCof(); }
      });
    });
    const kd = E.getKeyDegrees(COF.idx, false);
    const degWrap = $("pcCofDegrees"); degWrap.innerHTML = "";
    (kd?.degrees || []).forEach((d) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pc-cof-deg-btn";
      b.innerHTML = `<span class="pc-mono">${esc(d.roman)}</span><strong style="font-size:16px;">${esc(d.chord)}</strong><span class="pc-mono">${esc(d.role || "")}</span>`;
      b.addEventListener("click", () => { E.strumChord(d.chord, 0); openPcChordModal(d.chord); });
      degWrap.appendChild(b);
    });
    const progWrap = $("pcCofProgs"); progWrap.innerHTML = "";
    (kd?.progressions || []).forEach((p) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "pc-cof-prog-btn";
      b.innerHTML = `<div><strong>${esc(p.name)}</strong><div class="pc-mono">${esc((p.chords || []).join("  →  "))}</div></div><span>▶</span>`;
      b.addEventListener("click", () => E.playChordProgression(p.chords || []));
      progWrap.appendChild(b);
    });
  }

  /* ==================== 4. AFINADOR EMBEBIDO (AGUJA + STROBE + USB) ==================== */
  const PCT = {
    active: false, view: "needle", inst: "guitar", mode: "std", a4: 440, deviceId: "",
    stream: null, ctx: null, analyser: null, buf: null, raf: 0,
    freqHist: [], smoothCents: 0, lastValidTs: 0, strobePhase: 0, strobeLastTs: 0,
    tuned: new Set(), activeStr: -1, lockStart: 0, meterInit: false, ticks: [], needle: null, hub: null,
  };

  function initPcTunerMeter() {
    const svg = $("pcTunerMeterSvg");
    if (!svg || PCT.meterInit) return;
    const cx = 180, cy = 158, rLed = 128, rNeedle = 108;
    const degOf = (c) => -90 + (c / 50) * 68;
    const polar = (r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
    let html = "";
    for (let c = -50; c <= 50; c += 5) {
      const d = degOf(c), isZero = c === 0, isMajor = c % 25 === 0;
      const [x1, y1] = polar(isZero ? rLed - 14 : (isMajor ? rLed - 10 : rLed - 7), d);
      const [x2, y2] = polar(isZero ? rLed + 9 : rLed + 4, d);
      html += `<line class="pt-tick" data-c="${c}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isZero ? "var(--fg)" : "var(--s3)"}" stroke-width="${isZero ? "4.5" : (isMajor ? "3.2" : "2.4")}" stroke-linecap="round"/>`;
    }
    html += `<text x="36" y="148" text-anchor="middle" font-family="monospace" font-size="13" font-weight="900" fill="var(--grey)">♭</text>`;
    html += `<text x="180" y="16" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="var(--grey)">0¢</text>`;
    html += `<text x="324" y="148" text-anchor="middle" font-family="monospace" font-size="13" font-weight="900" fill="var(--grey)">♯</text>`;
    html += `<line id="pcTmNeedle" x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - rNeedle}" stroke="var(--s3)" stroke-width="4" stroke-linecap="round"/>`;
    html += `<circle id="pcTmHub" cx="${cx}" cy="${cy}" r="8" fill="var(--bg)" stroke="var(--s3)" stroke-width="3"/>`;
    svg.innerHTML = html;
    PCT.ticks = Array.from(svg.querySelectorAll(".pt-tick")).map((el) => ({ el, c: Number(el.dataset.c), isZero: Number(el.dataset.c) === 0 }));
    PCT.needle = $("pcTmNeedle"); PCT.hub = $("pcTmHub"); PCT.meterInit = true;
  }

  function drawPcNeedle(cents, active, kind) {
    initPcTunerMeter();
    const clamped = Math.max(-50, Math.min(50, cents));
    for (const tk of PCT.ticks) {
      let lit = false;
      if (active) {
        if (tk.isZero && Math.abs(clamped) <= 3.5) lit = true;
        else if (tk.c < 0 && clamped <= tk.c + 2.5 && clamped < -2) lit = true;
        else if (tk.c > 0 && clamped >= tk.c - 2.5 && clamped > 2) lit = true;
      }
      tk.el.setAttribute("stroke", lit ? (Math.abs(tk.c) <= 5 ? "#22c55e" : (Math.abs(tk.c) <= 15 ? "#fbbf24" : "#d71921")) : (tk.isZero ? "var(--fg)" : "var(--s3)"));
    }
    const rad = ((-90 + ((active ? clamped : 0) / 50) * 68) * Math.PI) / 180;
    const col = !active ? "var(--s3)" : (kind === "ok" ? "#22c55e" : (kind === "close" ? "#fbbf24" : "#d71921"));
    PCT.needle.setAttribute("x2", (180 + 108 * Math.cos(rad)).toFixed(1));
    PCT.needle.setAttribute("y2", (158 + 108 * Math.sin(rad)).toFixed(1));
    PCT.needle.setAttribute("stroke", col); PCT.hub.setAttribute("stroke", col);
  }

  function drawPcStrobe(cents, active, kind, nowMs) {
    const cv = $("pcTunerStrobeCanvas"); if (!cv) return;
    const g = cv.getContext("2d"), W = cv.width, H = cv.height;
    const dt = PCT.strobeLastTs ? Math.min(0.08, (nowMs - PCT.strobeLastTs) / 1000) : 0.016;
    PCT.strobeLastTs = nowMs;
    if (active) {
      const speed = Math.abs(cents) < 0.8 ? 0 : cents * 0.22;
      PCT.strobePhase = (PCT.strobePhase + speed * dt * Math.PI * 2) % (Math.PI * 2);
    }
    g.clearRect(0, 0, W, H); g.fillStyle = "#0a0a0a"; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    const accent = !active ? "#333" : (kind === "ok" ? "#22c55e" : (kind === "close" ? "#fbbf24" : "#d71921"));
    [{ r: 68, w: 17, segs: 12, mul: 1 }, { r: 44, w: 13, segs: 16, mul: 2 }].forEach((b) => {
      const step = (Math.PI * 2) / b.segs;
      for (let i = 0; i < b.segs; i += 2) {
        const a0 = PCT.strobePhase * b.mul + i * step;
        g.beginPath(); g.arc(cx, cy, b.r, a0, a0 + step * 0.82); g.strokeStyle = accent; g.lineWidth = b.w; g.stroke();
      }
    });
    g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cx, 6); g.lineTo(cx, H - 6); g.stroke();
    g.fillStyle = "#e5e5e5"; g.font = "700 11px monospace"; g.textAlign = "center";
    g.fillText(active ? (kind === "ok" ? "LOCKED · 0¢" : (cents < 0 ? "← ♭ APRETAR" : "AFLOJAR ♯ →")) : "STROBE LISTO", cx, H - 8);
  }

  function renderPcTunerSelectors() {
    const E = window.SongbookEngine; if (!E?.TUNER_INSTRUMENTS) return;
    const iSel = $("pcTunerInstSel"), mSel = $("pcTunerModeSel");
    if (!iSel.options.length) iSel.innerHTML = E.TUNER_INSTRUMENTS.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join("");
    iSel.value = PCT.inst;
    const inst = E.TUNER_INSTRUMENTS.find((x) => x.id === PCT.inst) || E.TUNER_INSTRUMENTS[0];
    if (!inst.tunings.some((t) => t.id === PCT.mode)) PCT.mode = inst.tunings[0].id;
    mSel.innerHTML = inst.tunings.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join("");
    mSel.value = PCT.mode;
    mSel.classList.toggle("hidden", inst.id === "chromatic");
    renderPcTunerStrings();
  }

  function renderPcTunerStrings() {
    const E = window.SongbookEngine, mode = E?.getTunerMode(PCT.mode);
    const wrap = $("pcTunerStrings"), hint = $("pcTunerHint");
    wrap.innerHTML = "";
    hint.textContent = mode?.hint || "Tocá una cuerda para escuchar su tono de referencia";
    if (!mode?.notes?.length) return;
    const total = mode.notes.length;
    mode.notes.forEach((midi, idx) => {
      const lbl = E.midiToNoteLabel(midi, !!mode.useFlats);
      const b = document.createElement("button"); b.type = "button";
      b.className = "pc-tuner-str" + (PCT.tuned.has(idx) ? " tuned" : "") + (PCT.activeStr === idx ? " hearing" : "");
      b.innerHTML = `<span style="font-size:10px;opacity:0.7;">${PCT.tuned.has(idx) ? "✓" : `C.${total - idx}`}</span><strong style="font-size:18px;">${esc(lbl.name)}</strong><span style="font-size:10px;opacity:0.7;">${lbl.oct}</span>`;
      b.addEventListener("click", () => E.playReferenceTone(E.midiToFreq(midi, PCT.a4)));
      wrap.appendChild(b);
    });
  }

  async function refreshAudioInputs(selId) {
    const sel = $(selId); if (!sel || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput");
      sel.innerHTML = `<option value="">Audio predeterminado</option>` +
        devs.map((d, i) => `<option value="${esc(d.deviceId)}">${esc(d.label || `Entrada ${i + 1}`)}</option>`).join("");
      const gp = devs.find((d) => /gp-?200|valeton/i.test(d.label || ""));
      if (gp && !PCT.deviceId) { PCT.deviceId = gp.deviceId; sel.value = gp.deviceId; }
      else if (PCT.deviceId) sel.value = PCT.deviceId;
    } catch (_) {}
  }

  async function startPcTunerAudio() {
    stopPcTunerAudio();
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: PCT.deviceId ? { exact: PCT.deviceId } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      await refreshAudioInputs("pcTunerDeviceSel");
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      if (ctx.state === "suspended") await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 24;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1950;
      const an = ctx.createAnalyser(); an.fftSize = 4096;
      src.connect(hp); hp.connect(lp); lp.connect(an);
      PCT.stream = stream; PCT.ctx = ctx; PCT.analyser = an; PCT.buf = new Float32Array(an.fftSize);
      PCT.freqHist = []; PCT.smoothCents = 0;

      const tick = (ts) => {
        if (!PCT.active || !PCT.analyser) return;
        PCT.analyser.getFloatTimeDomainData(PCT.buf);
        const E = window.SongbookEngine, r = E?.detectPitchYin(PCT.buf, PCT.ctx.sampleRate), now = Date.now();
        if (r && r.freq > 24 && r.clarity >= 0.78 && r.rms >= 0.006) {
          const prev = PCT.freqHist[PCT.freqHist.length - 1];
          if (prev && Math.abs(1200 * Math.log2(r.freq / prev)) > 80) PCT.freqHist = [r.freq];
          else { PCT.freqHist.push(r.freq); if (PCT.freqHist.length > 5) PCT.freqHist.shift(); }
          const med = [...PCT.freqHist].sort((a, b) => a - b)[Math.floor(PCT.freqHist.length / 2)];
          const info = E.freqToPitchInfo(med, PCT.a4, PCT.mode);
          if (info) {
            PCT.smoothCents += (info.cents - PCT.smoothCents) * (Math.abs(info.cents - PCT.smoothCents) > 14 ? 0.55 : 0.28);
            PCT.lastValidTs = now;
            const c = PCT.smoothCents, inTune = Math.abs(c) <= 3.0, kind = inTune ? "ok" : (Math.abs(c) <= 12 ? "close" : "off");
            $("pcTunerStage").classList.toggle("in-tune", inTune);
            $("pcTunerNote").textContent = info.note; $("pcTunerOct").textContent = String(info.octave);
            const pill = $("pcTunerStatus"); pill.className = "pc-tuner-pill " + kind;
            pill.textContent = inTune ? "✓ AFINADO" : (c < 0 ? "♭ APRETAR" : "♯ AFLOJAR");
            $("pcTunerReadout").textContent = `${c >= 0 ? "+" : ""}${c.toFixed(1)} cents · ${med.toFixed(1)} Hz`;
            if (PCT.view === "strobe") drawPcStrobe(c, true, kind, ts); else drawPcNeedle(c, true, kind);
            if (info.stringIdx !== PCT.activeStr) { PCT.activeStr = info.stringIdx; PCT.lockStart = 0; renderPcTunerStrings(); }
            if (inTune && info.stringIdx >= 0) {
              if (!PCT.lockStart) PCT.lockStart = now;
              if (now - PCT.lockStart >= 450 && !PCT.tuned.has(info.stringIdx)) { PCT.tuned.add(info.stringIdx); renderPcTunerStrings(); }
            } else PCT.lockStart = 0;
          }
        } else if (now - PCT.lastValidTs > 950) {
          $("pcTunerStage").classList.remove("in-tune");
          $("pcTunerStatus").className = "pc-tuner-pill"; $("pcTunerStatus").textContent = "TOCÁ UNA CUERDA";
          if (PCT.view === "strobe") drawPcStrobe(0, false, "idle", ts); else drawPcNeedle(0, false, "idle");
        }
        PCT.raf = requestAnimationFrame(tick);
      };
      PCT.raf = requestAnimationFrame(tick);
    } catch (err) { $("pcTunerStatus").textContent = "SIN ACCESO AL MIC / USB"; }
  }

  function stopPcTunerAudio() {
    if (PCT.raf) { cancelAnimationFrame(PCT.raf); PCT.raf = 0; }
    if (PCT.stream) { PCT.stream.getTracks().forEach((t) => t.stop()); PCT.stream = null; }
    if (PCT.ctx) { try { PCT.ctx.close(); } catch (_) {} PCT.ctx = null; }
    PCT.analyser = null;
  }

  /* ==================== 5. RIFFS GRABADOS (/api/riffs) ==================== */
  const RIFF = { rec: null, chunks: [], stream: null, startTs: 0, timer: 0, items: [] };
  async function loadRiffs() {
    try {
      const data = await pcApi("/api/riffs");
      RIFF.items = Array.isArray(data.riffs) ? data.riffs : [];
      $("pcRiffsBadge").textContent = String(RIFF.items.length);
      const list = $("pcRiffsList"); if (!list) return;
      if (!RIFF.items.length) { list.innerHTML = `<div class="hint" style="padding:16px;text-align:center;">Sin riffs grabados todavía.</div>`; return; }
      list.innerHTML = "";
      RIFF.items.forEach((it) => {
        const row = document.createElement("div"); row.className = "pc-riff-row";
        row.innerHTML = `<div style="min-width:160px;flex:1;"><strong>${esc(it.title)}</strong><div class="pc-mono">${esc([it.songTitle, it.presetName, `${Math.round(it.durationSec || 0)}s`].filter(Boolean).join(" · "))}</div></div><audio controls preload="none" src="/api/riffs/file?name=${encodeURIComponent(it.filename)}"></audio><button type="button" class="btn btn-ghost btn-sm" data-del="${esc(it.id)}">✕</button>`;
        row.querySelector("[data-del]")?.addEventListener("click", async () => {
          if (!confirm(`¿Eliminar "${it.title}"?`)) return;
          await pcApi("/api/riffs/delete", { method: "POST", body: { id: it.id } }); loadRiffs();
        });
        list.appendChild(row);
      });
    } catch (_) {}
  }

  async function toggleRiffRecording() {
    if (RIFF.rec && RIFF.rec.state === "recording") { RIFF.rec.stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return pcToast("Grabación no disponible", "error");
    try {
      const devId = $("pcRiffInputSel")?.value || "";
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: devId ? { exact: devId } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      RIFF.stream = stream; RIFF.rec = rec; RIFF.chunks = []; RIFF.startTs = Date.now();
      rec.ondataavailable = (ev) => { if (ev.data?.size) RIFF.chunks.push(ev.data); };
      rec.onstop = () => {
        clearInterval(RIFF.timer);
        if (RIFF.stream) { RIFF.stream.getTracks().forEach((t) => t.stop()); RIFF.stream = null; }
        $("pcRiffRecBtn").classList.remove("recording"); $("pcRiffRecBtn").textContent = "● Grabar";
        $("pcRiffTimer").textContent = "00:00";
        const blob = new Blob(RIFF.chunks, { type: mime }), dur = (Date.now() - RIFF.startTs) / 1000;
        const reader = new FileReader();
        reader.onloadend = async () => {
          const song = getActiveSong(), pr = window.GP200PC?.getState()?.device?.preset;
          const title = ($("pcRiffTitleInput")?.value || "").trim() || (song ? `Idea · ${song.title}` : `Riff ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`);
          await pcApi("/api/riffs/save", { method: "POST", body: { title, songId: song?.id || "", songTitle: song?.title || "", presetSlot: Number.isInteger(pr?.slot) ? pr.slot : null, presetName: pr?.name || "", durationSec: dur, mime, contentBase64: String(reader.result || "") } });
          if ($("pcRiffTitleInput")) $("pcRiffTitleInput").value = "";
          pcToast(`Riff guardado: ${title}`, "ok"); loadRiffs();
        };
        reader.readAsDataURL(blob);
      };
      rec.start();
      $("pcRiffRecBtn").classList.add("recording"); $("pcRiffRecBtn").textContent = "■ Detener";
      RIFF.timer = setInterval(() => {
        const s = Math.floor((Date.now() - RIFF.startTs) / 1000);
        $("pcRiffTimer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      }, 250);
    } catch (err) { pcToast("No se pudo grabar: " + err.message, "error"); }
  }

  /* ==================== 6. COMMAND PALETTE (ATAJO SILENCIOSO CTRL+K) ==================== */
  const CMD = { open: false, items: [], sel: 0 };
  function renderCmdResults() {
    const qRaw = $("pcCmdInput")?.value || "", q = qRaw.trim().toLowerCase(), out = [];
    if (qRaw && window.SongbookEngine?.isChordToken(qRaw.trim())) {
      const ch = qRaw.trim();
      out.push({ cat: "ACORDE", title: `Digitaciones de ${ch}`, run: () => openPcChordModal(ch) });
    }
    [
      { cat: "MÚSICA", title: "Afinador USB / Strobe", run: () => { window.GP200PC?.switchTab("music"); switchMusicSub("tuner"); } },
      { cat: "MÚSICA", title: "Diccionario de Acordes", run: () => { window.GP200PC?.switchTab("music"); switchMusicSub("dict"); } },
      { cat: "MÚSICA", title: "Círculo de Quintas", run: () => { window.GP200PC?.switchTab("music"); switchMusicSub("cof"); } },
      { cat: "MÚSICA", title: "Riffs Grabados", run: () => { window.GP200PC?.switchTab("music"); switchMusicSub("riffs"); } },
    ].forEach((a) => { if (!q || a.title.toLowerCase().includes(q)) out.push(a); });

    MUSIC.songs.forEach((s) => {
      if (!q || `${s.title || ""} ${s.artist || ""}`.toLowerCase().includes(q)) {
        out.push({ cat: "CANCIÓN", title: `${s.title}${s.artist ? ` — ${s.artist}` : ""}`, run: () => { window.GP200PC?.switchTab("music"); switchMusicSub("songs"); selectPcSong(s.id, { autoSwitchPreset: true }); } });
      }
    });
    const names = window.GP200PC?.getState()?.presetNames || {};
    if (q) {
      for (let slot = 0; slot < 256; slot++) {
        const code = window.GP200PC ? window.GP200PC.slotCode(slot) : String(slot), nm = names[String(slot)] || "";
        if (`${code} ${nm}`.toLowerCase().includes(q)) {
          out.push({ cat: "PRESET", title: `${code}${nm ? ` · ${nm}` : ""}`, run: () => { window.GP200PC?.selectPreset(slot); window.GP200PC?.switchTab("editor"); } });
        }
      }
    }
    CMD.items = out.slice(0, 24);
    if (CMD.sel >= CMD.items.length) CMD.sel = 0;
    const list = $("pcCmdResults"); list.innerHTML = "";
    CMD.items.forEach((it, idx) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "pc-cmd-item" + (idx === CMD.sel ? " selected" : "");
      b.innerHTML = `<span>${esc(it.title)}</span><span class="pc-cmd-cat">${esc(it.cat)}</span>`;
      b.addEventListener("click", () => { CMD.open = false; $("pcCmdModal").classList.add("hidden"); it.run(); });
      list.appendChild(b);
    });
  }

  /* ==================== 7. CUSTOM FIRMWARE STUDIO (TAB FIRMWARE) ==================== */
  const FWC = { loaded: false, screen: "play", blockStyle: "realistic", theme: "stock", tint: "#d71921", saveColor: 2, tntMods: new Set(["patch-names", "tap-tempo"]), meta: null };

  function readSavedFsColors() {
    try {
      const raw = JSON.parse(localStorage.getItem("gp200_ui_prefs_v2") || localStorage.getItem("gp200_ui_prefs") || "{}");
      if (Array.isArray(raw.fsColors)) return raw.fsColors.map((x) => String(x || "")).join(",");
    } catch {}
    return "";
  }

  function refreshFwPreview() {
    const img = $("fwCustomPreviewImg");
    if (!img) return;
    const qs = new URLSearchParams({
      screen: FWC.screen,
      blockStyle: FWC.blockStyle,
      theme: FWC.theme,
      tint: FWC.tint,
      saveColor: String(FWC.saveColor),
      fsColors: readSavedFsColors(),
      t: String(Date.now()),
    });
    img.src = `/api/firmware/custom/preview?${qs.toString()}`;
  }
  window.addEventListener("gp200:fscolors", () => { if (FWC.loaded) refreshFwPreview(); });

  async function loadFwCustomStudio() {
    if (FWC.loaded) return;
    try {
      const st = await pcApi("/api/firmware/custom/status");
      FWC.meta = st;
      if (!st.ready) {
        $("fwCustomBaseBadge").textContent = "Falta Custom0.7.5.html";
        $("fwCustomInfoLine").textContent = st.error || "No se encontró la base Custom0.7.5.html.";
        return;
      }
      FWC.loaded = true;
      $("fwCustomBaseBadge").textContent = `${st.baseVersion} · ${st.bitmapCount} bitmaps (${st.blockIconCount || 53} bloques)`;

      // Render 5-Screen Preview switcher
      const sWrap = $("fwScreenPills");
      if (sWrap) {
        sWrap.innerHTML = "";
        (st.screens || []).forEach((sc) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "mode-pill" + (sc.id === FWC.screen ? " active" : "");
          b.textContent = sc.name;
          b.addEventListener("click", () => {
            FWC.screen = sc.id;
            sWrap.querySelectorAll(".mode-pill").forEach((x, idx) => x.classList.toggle("active", st.screens[idx].id === FWC.screen));
            refreshFwPreview();
          });
          sWrap.appendChild(b);
        });
      }

      // Render Block Icon Style pills
      const bWrap = $("fwBlockStylePills");
      if (bWrap) {
        bWrap.innerHTML = "";
        (st.blockStyles || []).forEach((bs) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "mode-pill" + (bs.id === FWC.blockStyle ? " active" : "");
          b.textContent = bs.name;
          b.title = bs.desc || "";
          b.addEventListener("click", () => {
            FWC.blockStyle = bs.id;
            bWrap.querySelectorAll(".mode-pill").forEach((x, idx) => x.classList.toggle("active", st.blockStyles[idx].id === FWC.blockStyle));
            refreshFwPreview();
          });
          bWrap.appendChild(b);
        });
      }

      // Render Theme pills
      const tWrap = $("fwThemePills"); tWrap.innerHTML = "";
      (st.themes || []).forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mode-pill" + (t.id === FWC.theme ? " active" : "");
        b.innerHTML = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(t.accent)};margin-right:6px;"></span>${esc(t.name)}`;
        b.title = t.desc || "";
        b.addEventListener("click", () => {
          FWC.theme = t.id;
          tWrap.querySelectorAll(".mode-pill").forEach((x, idx) => x.classList.toggle("active", st.themes[idx].id === FWC.theme));
          $("fwCustomTintRow").classList.toggle("hidden", FWC.theme !== "custom");
          refreshFwPreview();
        });
        tWrap.appendChild(b);
      });

      // Render LED color pills (1..7)
      const lWrap = $("fwLedPills"); lWrap.innerHTML = "";
      (st.ledColors || []).forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mode-pill" + (c.id === FWC.saveColor ? " active" : "");
        b.innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${esc(c.hex)};margin-right:6px;box-shadow:0 0 6px ${esc(c.hex)};"></span>${esc(c.name)}`;
        b.addEventListener("click", () => {
          FWC.saveColor = c.id;
          lWrap.querySelectorAll(".mode-pill").forEach((x, idx) => x.classList.toggle("active", st.ledColors[idx].id === FWC.saveColor));
          refreshFwPreview();
        });
        lWrap.appendChild(b);
      });

      // Render TNT checkboxes
      const mWrap = $("fwTntChecks"); mWrap.innerHTML = "";
      (st.tntMods || []).forEach((m) => {
        const lbl = document.createElement("label");
        lbl.style.cssText = "display:flex;align-items:flex-start;gap:7px;padding:7px 9px;border-radius:10px;border:1px solid var(--s3);background:var(--bg);cursor:pointer;font-size:12px;";
        const checked = FWC.tntMods.has(m.id);
        lbl.innerHTML = `<input type="checkbox" ${checked ? "checked" : ""} style="margin-top:2px;"><div><strong style="display:block;">${esc(m.name)}</strong><span class="pc-mono" style="font-size:10.5px;">${esc(m.desc || m.id)}</span></div>`;
        lbl.querySelector("input").addEventListener("change", (e) => {
          if (e.target.checked) FWC.tntMods.add(m.id); else FWC.tntMods.delete(m.id);
        });
        mWrap.appendChild(lbl);
      });

      $("fwCustomTint")?.addEventListener("input", debounce((e) => { FWC.tint = e.target.value; refreshFwPreview(); }, 120));
      $("btnBuildCustomFw")?.addEventListener("click", async () => {
        const btn = $("btnBuildCustomFw");
        const box = $("fwCustomResultBox");
        btn.disabled = true; btn.textContent = "Compilando .bin...";
        try {
          const res = await pcApi("/api/firmware/custom/build", {
            method: "POST",
            body: {
              name: ($("fwCustomName")?.value || "GP200_Guido_Custom.bin").trim(),
              blockStyle: FWC.blockStyle,
              theme: FWC.theme,
              tint: FWC.tint,
              saveColor: FWC.saveColor,
              tntMods: Array.from(FWC.tntMods),
            },
          });
          box.classList.remove("hidden");
          box.innerHTML = `<strong>✓ Firmware listo y verificado:</strong> <code>${esc(res.filename)}</code> (${res.size.toLocaleString("es-AR")} bytes · Checksum <code>0x${res.checksum.toString(16).padStart(2, "0")}</code> · ${res.blocksReplaced || 0} bloques custom · ${res.bitmapsRecolored} recoloreados · TNT: ${esc((res.tntApplied || []).join(", ") || "ninguno")})<br><span class="pc-mono">SHA-256: ${esc(res.sha256)}</span>`;
          const dl = $("btnDownloadCustomFw");
          dl.href = `/api/firmware/custom/download?name=${encodeURIComponent(res.filename)}`;
          dl.download = res.filename;
          dl.classList.remove("hidden");
          pcToast(`Firmware ${res.filename} generado y verificado`, "ok");
        } catch (err) {
          box.classList.remove("hidden");
          box.textContent = "Error: " + err.message;
          pcToast(err.message, "error");
        } finally {
          btn.disabled = false; btn.textContent = "Generar mi .bin Custom";
        }
      });

      refreshFwPreview();
    } catch (_) {}
  }

  /* ==================== 8. SUBTABS & INIT ==================== */
  function switchMusicSub(sub) {
    MUSIC.activeSub = sub;
    document.querySelectorAll("#pcMusicSubTabs .mode-pill").forEach((b) => b.classList.toggle("active", b.dataset.msub === sub));
    document.querySelectorAll(".pc-mpane").forEach((p) => p.classList.toggle("active", p.id === `mpane-${sub}`));
    if (sub === "tuner") {
      PCT.active = true;
      renderPcTunerSelectors();
      drawPcNeedle(0, false, "idle");
      refreshAudioInputs("pcTunerDeviceSel").then(() => startPcTunerAudio());
    } else {
      PCT.active = false;
      stopPcTunerAudio();
    }
    if (sub === "songs") loadPcSongbook();
    if (sub === "dict") renderPcDict();
    if (sub === "cof") renderPcCof();
    if (sub === "riffs") { refreshAudioInputs("pcRiffInputSel"); loadRiffs(); }
  }

  window.__onPcTabSwitch = function (tabName) {
    if (tabName === "music") {
      loadPcSongbook(); loadRiffs();
      if (MUSIC.activeSub === "tuner") { PCT.active = true; startPcTunerAudio(); }
    } else {
      PCT.active = false;
      stopPcTunerAudio();
    }
    if (tabName === "firmware") loadFwCustomStudio();
  };

  function init() {
    document.querySelectorAll("#pcMusicSubTabs .mode-pill").forEach((b) => b.addEventListener("click", () => switchMusicSub(b.dataset.msub)));
    $("pcSongSearch")?.addEventListener("input", debounce(renderPcSongsList, 60));
    $("pcSvTransDown")?.addEventListener("click", () => { MUSIC.transpose--; renderPcSongViewer(); });
    $("pcSvTransUp")?.addEventListener("click", () => { MUSIC.transpose++; renderPcSongViewer(); });
    $("pcSvLooperToggle")?.addEventListener("click", () => {
      const open = !$("pcLooperBar").classList.toggle("hidden");
      $("pcSvLooperToggle").classList.toggle("btn-primary", open);
      $("pcSvLooperToggle").classList.toggle("btn-ghost", !open);
    });
    $("pcSvScaleToggle")?.addEventListener("click", () => {
      MUSIC.scaleOpen = !MUSIC.scaleOpen;
      $("pcSvScalePanel").classList.toggle("hidden", !MUSIC.scaleOpen);
      $("pcSvBodyGrid").classList.toggle("with-scale", MUSIC.scaleOpen);
      $("pcSvScaleToggle").classList.toggle("btn-primary", MUSIC.scaleOpen);
      $("pcSvScaleToggle").classList.toggle("btn-ghost", !MUSIC.scaleOpen);
      renderPcSongViewer();
    });
    $("pcSvScrollBtn")?.addEventListener("click", () => {
      if (MUSIC.scrollTimer) return stopPcScroll();
      const el = $("pcSvLyrics");
      MUSIC.scrollTimer = setInterval(() => { el.scrollTop += 1; }, 48);
      $("pcSvScrollBtn").textContent = "❚❚ Scroll";
      $("pcSvScrollBtn").classList.add("btn-primary"); $("pcSvScrollBtn").classList.remove("btn-ghost");
    });

    $("pcSvLinkPresetBtn")?.addEventListener("click", async () => {
      const song = getActiveSong(); if (!song) return;
      const st = window.GP200PC?.getState(), pr = st?.device?.preset, cur = getSongSlot(song);
      if (!pr || !Number.isInteger(pr.slot)) {
        if (cur >= 0 && confirm("¿Quitar vínculo GP-200?")) {
          song.gpSlot = -1; delete song.gpPresetSlot; delete song.gpPresetName; delete song.gpScene;
          await savePcSongbook(); renderPcSongsList(); renderPcSongViewer();
        } else pcToast("Conectá la GP-200 para vincular el preset actual", "error");
        return;
      }
      const scIdx = st?.device?.scenes?.activeScene;
      const scLetter = Number.isInteger(scIdx) && scIdx >= 0 && scIdx <= 3 ? ["A", "B", "C", "D"][scIdx] : "";
      const code = window.GP200PC.slotCode(pr.slot);
      if (cur === pr.slot && (song.gpScene || "") === scLetter) {
        if (confirm(`Ya vinculada a ${code}. ¿Desvincular?`)) {
          song.gpSlot = -1; delete song.gpPresetSlot; delete song.gpPresetName; delete song.gpScene;
          await savePcSongbook(); renderPcSongsList(); renderPcSongViewer();
        }
        return;
      }
      song.gpSlot = pr.slot; song.gpPresetName = pr.name || code; song.gpScene = scLetter;
      await savePcSongbook(); renderPcSongsList(); renderPcSongViewer();
      pcToast(`Vinculada a GP-200 ${code}${scLetter ? ` · Esc. ${scLetter}` : ""}`, "ok");
    });

    const openEditor = (song) => {
      MUSIC.editingId = song ? song.id : "";
      $("pcSongEditTitle").textContent = song ? "Editar Canción" : "Nueva Canción";
      $("pcSeTitle").value = song?.title || ""; $("pcSeArtist").value = song?.artist || "";
      $("pcSeKey").value = song?.key || ""; $("pcSeBpm").value = song?.bpm || ""; $("pcSeBody").value = song?.body || "";
      $("pcSeDeleteBtn").classList.toggle("hidden", !song);
      $("pcSongEditModal").classList.remove("hidden");
    };
    $("btnPcNewSong")?.addEventListener("click", () => openEditor(null));
    $("pcSvEditBtn")?.addEventListener("click", () => { const s = getActiveSong(); if (s) openEditor(s); });
    $("btnClosePcSongEdit")?.addEventListener("click", () => $("pcSongEditModal").classList.add("hidden"));
    $("pcSeCancelBtn")?.addEventListener("click", () => $("pcSongEditModal").classList.add("hidden"));
    $("pcSeSaveBtn")?.addEventListener("click", async () => {
      const title = $("pcSeTitle").value.trim() || "Sin título", body = $("pcSeBody").value;
      const key = $("pcSeKey").value.trim() || window.SongbookEngine?.detectKeyFromText(body) || "";
      const bpm = Number($("pcSeBpm").value) || 0, artist = $("pcSeArtist").value.trim();
      if (MUSIC.editingId) {
        const s = MUSIC.songs.find((x) => x.id === MUSIC.editingId);
        if (s) { s.title = title; s.artist = artist; s.key = key; s.bpm = bpm; s.body = body; s.updatedAt = Date.now(); }
      } else {
        const ns = { id: "s_" + Date.now(), title, artist, key, bpm, body, createdAt: Date.now(), updatedAt: Date.now() };
        MUSIC.songs.unshift(ns); MUSIC.activeId = ns.id;
      }
      await savePcSongbook(); $("pcSongEditModal").classList.add("hidden"); renderPcSongsList(); renderPcSongViewer();
      pcToast("Canción guardada", "ok");
    });
    $("pcSeDeleteBtn")?.addEventListener("click", async () => {
      if (!MUSIC.editingId || !confirm("¿Eliminar canción?")) return;
      MUSIC.songs = MUSIC.songs.filter((x) => x.id !== MUSIC.editingId);
      MUSIC.activeId = MUSIC.songs[0]?.id || "";
      await savePcSongbook(); $("pcSongEditModal").classList.add("hidden"); renderPcSongsList(); renderPcSongViewer();
    });

    $("btnClosePcChordModal")?.addEventListener("click", () => $("pcChordModal").classList.add("hidden"));
    $("pcChordModal")?.addEventListener("click", (e) => { if (e.target === $("pcChordModal")) $("pcChordModal").classList.add("hidden"); });
    $("pcChordModalPrev")?.addEventListener("click", () => { if (!MUSIC.chordModalList.length) return; MUSIC.chordModalIdx = (MUSIC.chordModalIdx - 1 + MUSIC.chordModalList.length) % MUSIC.chordModalList.length; renderPcChordModal(); });
    $("pcChordModalNext")?.addEventListener("click", () => { if (!MUSIC.chordModalList.length) return; MUSIC.chordModalIdx = (MUSIC.chordModalIdx + 1) % MUSIC.chordModalList.length; renderPcChordModal(); });
    $("pcChordModalPlay")?.addEventListener("click", () => window.SongbookEngine?.strumChord(MUSIC.chordModalName, MUSIC.chordModalIdx));

    $("pcCofPrev")?.addEventListener("click", () => { COF.idx = (COF.idx + 11) % 12; COF.angle += 30; renderPcCof(); });
    $("pcCofNext")?.addEventListener("click", () => { COF.idx = (COF.idx + 1) % 12; COF.angle -= 30; renderPcCof(); });

    $("pcTunerViewNeedle")?.addEventListener("click", () => { PCT.view = "needle"; $("pcTunerViewNeedle").classList.add("active"); $("pcTunerViewStrobe").classList.remove("active"); $("pcTunerMeterSvg").classList.remove("hidden"); $("pcTunerStrobeCanvas").classList.add("hidden"); });
    $("pcTunerViewStrobe")?.addEventListener("click", () => { PCT.view = "strobe"; $("pcTunerViewStrobe").classList.add("active"); $("pcTunerViewNeedle").classList.remove("active"); $("pcTunerMeterSvg").classList.add("hidden"); $("pcTunerStrobeCanvas").classList.remove("hidden"); drawPcStrobe(0, false, "idle", performance.now()); });
    $("pcTunerDeviceSel")?.addEventListener("change", (e) => { PCT.deviceId = e.target.value; startPcTunerAudio(); });
    $("pcTunerInstSel")?.addEventListener("change", (e) => { PCT.inst = e.target.value; PCT.tuned.clear(); renderPcTunerSelectors(); });
    $("pcTunerModeSel")?.addEventListener("change", (e) => { PCT.mode = e.target.value; PCT.tuned.clear(); renderPcTunerStrings(); });
    $("pcTunerA4Down")?.addEventListener("click", () => { PCT.a4 = Math.max(430, PCT.a4 - 1); $("pcTunerA4Val").textContent = `${PCT.a4} Hz`; });
    $("pcTunerA4Up")?.addEventListener("click", () => { PCT.a4 = Math.min(450, PCT.a4 + 1); $("pcTunerA4Val").textContent = `${PCT.a4} Hz`; });
    $("pcTunerA4Val")?.addEventListener("click", () => { PCT.a4 = PCT.a4 === 440 ? 432 : 440; $("pcTunerA4Val").textContent = `${PCT.a4} Hz`; });

    wireLooper();
    $("pcRiffRecBtn")?.addEventListener("click", toggleRiffRecording);

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        loadPcSongbook();
        CMD.open = !CMD.open;
        $("pcCmdModal").classList.toggle("hidden", !CMD.open);
        if (CMD.open) { $("pcCmdInput").value = ""; CMD.sel = 0; renderCmdResults(); requestAnimationFrame(() => $("pcCmdInput").focus()); }
        return;
      }
      if (CMD.open) {
        if (e.key === "Escape") { CMD.open = false; $("pcCmdModal").classList.add("hidden"); }
        else if (e.key === "ArrowDown") { e.preventDefault(); CMD.sel = Math.min(CMD.items.length - 1, CMD.sel + 1); renderCmdResults(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); CMD.sel = Math.max(0, CMD.sel - 1); renderCmdResults(); }
        else if (e.key === "Enter" && CMD.items[CMD.sel]) { e.preventDefault(); const fn = CMD.items[CMD.sel].run; CMD.open = false; $("pcCmdModal").classList.add("hidden"); fn(); }
      } else if (e.key === "Escape") {
        $("pcChordModal")?.classList.add("hidden"); $("pcSongEditModal")?.classList.add("hidden");
      }
    });
    $("pcCmdInput")?.addEventListener("input", () => { CMD.sel = 0; renderCmdResults(); });
    $("pcCmdModal")?.addEventListener("click", (e) => { if (e.target === $("pcCmdModal")) { CMD.open = false; $("pcCmdModal").classList.add("hidden"); } });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
