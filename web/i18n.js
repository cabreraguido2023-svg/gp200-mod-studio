/* Live Studio Unified 3-Language UI Translator (ES / EN / PT) */
(function () {
  const LANG_KEY = "gp200_lang_v1";

  // Canonical Spanish -> [English, Português]
  const DICT = {
    // Topbar & Navigation
    "Editor": ["Editor", "Editor"],
    "Global": ["Global", "Global"],
    "NAM": ["NAM", "NAM"],
    "Librería": ["Library", "Biblioteca"],
    "Studio": ["Studio", "Estúdio"],
    "Offline": ["Offline", "Offline"],
    "OTA": ["OTA", "OTA"],
    "Conectar": ["Connect", "Conectar"],
    "Reconectar": ["Reconnect", "Reconectar"],
    "Desconectado": ["Disconnected", "Desconectado"],
    "Conectando...": ["Connecting...", "Conectando..."],
    "Conectado": ["Connected", "Conectado"],
    "Volver": ["Back", "Voltar"],
    "‹ Volver": ["‹ Back", "‹ Voltar"],

    // Preset & Scenes Bar
    "NOMBRE": ["NAME", "NOME"],
    "Nombre": ["Name", "Nome"],
    "VOL": ["VOL", "VOL"],
    "BPM": ["BPM", "BPM"],
    "TAP": ["TAP", "TAP"],
    "ESCENAS": ["SCENES", "CENAS"],
    "Escenas": ["Scenes", "Cenas"],
    "BASE": ["BASE", "BASE"],
    "Modo Preset": ["Preset Mode", "Modo Preset"],
    "Modo Escenas": ["Scene Mode", "Modo Cenas"],
    "Guardar": ["Save", "Salvar"],
    "Guardar en GP-200": ["Save to GP-200", "Salvar na GP-200"],
    "GUARDAR EN GP-200": ["SAVE TO GP-200", "SALVAR NA GP-200"],
    "Exportar": ["Export", "Exportar"],
    "Importar": ["Import", "Importar"],
    "BORRADOR OFFLINE": ["OFFLINE DRAFT", "RASCUNHO OFFLINE"],
    "Nuevo preset sin guardar": ["Unsaved new preset", "Novo preset não salvo"],
    "MODO OFFLINE · PRESET LOCAL": ["OFFLINE MODE · LOCAL PRESET", "MODO OFFLINE · PRESET LOCAL"],
    "Sin guardar": ["Unsaved", "Não salvo"],
    "Guardado local": ["Saved locally", "Salvo localmente"],
    "En PC": ["On PC", "No PC"],

    // Signal Chain & Inspector
    "CADENA DE SEÑAL": ["SIGNAL CHAIN", "CADEIA DE SINAL"],
    "Cadena de Señal": ["Signal Chain", "Cadeia de Sinal"],
    "Copiar": ["Copy", "Copiar"],
    "COPIAR": ["COPY", "COPIAR"],
    "Pegar": ["Paste", "Colar"],
    "PEGAR": ["PASTE", "COLAR"],
    "Ficha": ["Info", "Ficha"],
    "ACTIVO": ["ACTIVE", "ATIVO"],
    "BYPASS": ["BYPASS", "BYPASS"],
    "ON": ["ON", "ON"],
    "OFF": ["OFF", "OFF"],
    "Seleccioná un bloque": ["Select a block", "Selecione um bloco"],
    "Sin perillas editables": ["No editable knobs", "Sem knobs editáveis"],
    "Este bloque no tiene parámetros editables (o está en NONE).": [
      "This block has no editable parameters (or is set to NONE).",
      "Este bloco não possui parâmetros editáveis (ou está em NONE).",
    ],

    // Gear Info
    "FICHA TÉCNICA · EMULACIÓN": ["TECH SHEET · EMULATION", "FICHA TÉCNICA · EMULAÇÃO"],
    "SONORIDAD": ["TONE CHARACTER", "SONORIDADE"],
    "USO IDEAL": ["IDEAL USE", "USO IDEAL"],
    "TIP PRÁCTICO": ["PRO TIP", "DICA PRÁTICA"],

    // Personalization Modal
    "Personalización": ["Personalization", "Personalização"],
    "PERSONALIZACIÓN UNIFICADA": ["UNIFIED PERSONALIZATION", "PERSONALIZAÇÃO UNIFICADA"],
    "Temas, Pedales y Perillas": ["Themes, Pedals & Knobs", "Temas, Pedais e Knobs"],
    "Elegí tema, idioma, pedales y perillas — todo se aplica en vivo.": [
      "Choose theme, language, pedals & knobs — changes apply live.",
      "Escolha tema, idioma, pedais e knobs — tudo aplica ao vivo.",
    ],
    "Restablecer": ["Reset", "Redefinir"],
    "TEMA VISUAL": ["VISUAL THEME", "TEMA VISUAL"],
    "COLOR Y AMBIENTE (20 ESTILOS · GLASS)": ["COLOR & MOOD (20 STYLES · GLASS)", "COR E AMBIENTE (20 ESTILOS · GLASS)"],
    "1. COLOR Y AMBIENTE (20 ESTILOS · GLASS)": ["1. COLOR & MOOD (20 STYLES · GLASS)", "1. COR E AMBIENTE (20 ESTILOS · GLASS)"],
    "Oscuro": ["Dark", "Escuro"],
    "Claro": ["Light", "Claro"],
    "1. TEMA VISUAL (20 ESTILOS)": ["1. VISUAL THEME (20 STYLES)", "1. TEMA VISUAL (20 ESTILOS)"],
    "20 ESTILOS · GLASS": ["20 STYLES · GLASS", "20 ESTILOS · GLASS"],
    "IDIOMA": ["LANGUAGE", "IDIOMA"],
    "IDIOMA / LANGUAGE / IDIOMA": ["LANGUAGE", "IDIOMA"],
    "IDIOMA (ES / EN / PT)": ["LANGUAGE (ES / EN / PT)", "IDIOMA (ES / EN / PT)"],
    "ESTILO DE PEDALES": ["PEDAL STYLE", "ESTILO DOS PEDAIS"],
    "2. ESTILO DE PEDALES EN LA CADENA": ["2. PEDAL CHAIN STYLE", "2. ESTILO DOS PEDAIS NA CADEIA"],
    "ESTILO DE PERILLAS (KNOBS)": ["KNOB STYLE", "ESTILO DOS KNOBS"],
    "3. ESTILO DE PERILLAS": ["3. KNOB STYLE", "3. ESTILO DOS KNOBS"],
    "Anillo LED": ["LED Ring", "Anel LED"],
    "Hardware": ["Hardware", "Hardware"],
    "Clásico": ["Classic", "Clássico"],

    // Global Settings & I/O
    "Ajustes Globales": ["Global Settings", "Ajustes Globais"],
    "AJUSTES GLOBALES": ["GLOBAL SETTINGS", "AJUSTES GLOBAIS"],
    "Entrada y Salida": ["Input & Output", "Entrada e Saída"],
    "ENTRADA Y SALIDA": ["INPUT & OUTPUT", "ENTRADA E SAÍDA"],
    "Volumen Maestro": ["Master Volume", "Volume Master"],
    "Nivel de Entrada": ["Input Level", "Nível de Entrada"],
    "Modo de Entrada": ["Input Mode", "Modo de Entrada"],
    "Monitor USB": ["USB Monitor", "Monitor USB"],
    "EQ Global": ["Global EQ", "EQ Global"],
    "EQ GLOBAL": ["GLOBAL EQ", "EQ GLOBAL"],
    "Caja de Ritmos": ["Drum Machine", "Bateria Eletrônica"],
    "CAJA DE RITMOS": ["DRUM MACHINE", "BATERIA ELETRÔNICA"],
    "Ritmos": ["Drums", "Bateria"],
    "Patrón": ["Pattern", "Padrão"],
    "Volumen": ["Volume", "Volume"],
    "Reproducir": ["Play", "Tocar"],
    "Detener": ["Stop", "Parar"],
    "Sin Cabina": ["No Cab", "Sem Gabinete"],
    "Sin Cabina (L)": ["No Cab (L)", "Sem Gabinete (L)"],
    "Sin Cabina (R)": ["No Cab (R)", "Sem Gabinete (R)"],
    "Pedal de Expresión": ["Expression Pedal", "Pedal de Expressão"],
    "Respaldo Completo": ["Full Backup", "Backup Completo"],
    "Respaldos": ["Backups", "Backups"],
    "Idioma": ["Language", "Idioma"],
    "Cerrar": ["Close", "Fechar"],
    "Cancelar": ["Cancel", "Cancelar"],
    "Aplicar": ["Apply", "Aplicar"],
    "Aceptar": ["OK", "OK"],
    "Eliminar": ["Delete", "Excluir"],
    "Editar": ["Edit", "Editar"],
    "Cargar": ["Load", "Carregar"],
    "Descargar": ["Download", "Baixar"],
    "Subir": ["Upload", "Enviar"],
    "Subir a GP-200": ["Upload to GP-200", "Enviar para GP-200"],
    "Actualizar": ["Refresh", "Atualizar"],

    // NAM / TONE3000 / IRs
    "Capturas e IRs": ["Captures & IRs", "Capturas e IRs"],
    "CAPTURAS E IRS": ["CAPTURES & IRS", "CAPTURAS E IRS"],
    "Buscar": ["Search", "Buscar"],
    "Solo NAM A2 Lite": ["NAM A2 Lite Only", "Apenas NAM A2 Lite"],
    "Todos los modelos": ["All models", "Todos os modelos"],
    "Amplis": ["Amps", "Amps"],
    "Pedales": ["Pedals", "Pedais"],
    "Cabinas / IRs": ["Cabs / IRs", "Gabinetes / IRs"],
    "Elegir destino": ["Choose destination", "Escolher destino"],
    "Subir archivo .nam": ["Upload .nam file", "Enviar arquivo .nam"],
    "Subir archivo .wav": ["Upload .wav file", "Enviar arquivo .wav"],
    "Slots NAM": ["NAM Slots", "Slots NAM"],
    "Slots IR de Usuario": ["User IR Slots", "Slots IR do Usuário"],

    // Offline & Library
    "Librería Offline": ["Offline Library", "Biblioteca Offline"],
    "LIBRERÍA OFFLINE": ["OFFLINE LIBRARY", "BIBLIOTECA OFFLINE"],
    "Mis Presets": ["My Presets", "Meus Presets"],
    "Nuevo preset": ["New preset", "Novo preset"],
    "+ Nuevo preset": ["+ New preset", "+ Novo preset"],
    "Importar .prst": ["Import .prst", "Importar .prst"],
    "Exportar .prst": ["Export .prst", "Exportar .prst"],
    "Sincronizar con PC": ["Sync with PC", "Sincronizar com PC"],
    "Enviar a GP-200": ["Send to GP-200", "Enviar para GP-200"],

    // Connection & OTA
    "CONEXIÓN": ["CONNECTION", "CONEXÃO"],
    "Conexión": ["Connection", "Conexão"],
    "Buscar PC automáticamente": ["Auto-discover PC", "Buscar PC automaticamente"],
    "Conectar por Wi-Fi": ["Connect via Wi-Fi", "Conectar via Wi-Fi"],
    "Conectar por USB": ["Connect via USB", "Conectar via USB"],
    "Usar en Modo Offline": ["Use Offline Mode", "Usar Modo Offline"],
    "Actualización de Live Studio": ["Live Studio Update", "Atualização do Live Studio"],
    "ACTUALIZACIÓN": ["UPDATE", "ATUALIZAÇÃO"],
    "Buscar e instalar actualización": ["Check & install update", "Buscar e instalar atualização"],
    "Buscar actualizaciones": ["Check for updates", "Buscar atualizações"],
    "Versión instalada": ["Installed version", "Versão instalada"],
    "Actualización automática": ["Automatic updates", "Atualização automática"],
    "SELECCIONAR OPCIÓN": ["SELECT OPTION", "SELECIONAR OPÇÃO"],

    // Placeholders
    "Buscar preset (01-A o nombre)...": ["Search preset (01-A or name)...", "Buscar preset (01-A ou nome)..."],
    "Buscar 01-A o nombre del patch...": ["Search 01-A or patch name...", "Buscar 01-A ou nome do patch..."],
    "Buscar amplis, pedales, IRs en TONE3000...": ["Search amps, pedals, IRs on TONE3000...", "Buscar amps, pedais, IRs no TONE3000..."],
    "Buscar...": ["Search...", "Buscar..."],
    "Nombre del preset (1-16)": ["Preset name (1-16)", "Nome do preset (1-16)"],
    "Atajos de teclado": ["Keyboard Shortcuts", "Atalhos de Teclado"],
    "Atajos de Teclado · GP-200 Mod Studio": ["Keyboard Shortcuts · Live Studio", "Atalhos de Teclado · Live Studio"],

    // PC Editor, Dual Chain, DSP, Patch Settings, Shortcuts
    "Sin conectar": ["Not connected", "Desconectado"],
    "Preset anterior": ["Previous preset", "Preset anterior"],
    "Preset siguiente": ["Next preset", "Próximo preset"],
    "Nuevo": ["New", "Novo"],
    "Guardar borrador": ["Save draft", "Salvar rascunho"],
    "Probar en GP-200": ["Audition on GP-200", "Testar na GP-200"],
    "Volver a GP-200": ["Back to GP-200", "Voltar para GP-200"],
    "MONITOR DE DSP · BLOQUE POR BLOQUE": ["DSP MONITOR · BLOCK BY BLOCK", "MONITOR DE DSP · BLOCO POR BLOCO"],
    "DUAL CHAIN · RUTAS PARALELAS": ["DUAL CHAIN · PARALLEL PATHS", "DUAL CHAIN · ROTAS PARALELAS"],
    "Dividí la cadena en dos ramas independientes y mezclalas con alineación de fase.": [
      "Split the signal chain into two independent paths and blend them with phase alignment.",
      "Divida a cadeia em dois caminhos independentes e misture com alinhamento de fase.",
    ],
    "FASE B (Ø)": ["PHASE B (Ø)", "FASE B (Ø)"],
    "Aplicar Dual Chain": ["Apply Dual Chain", "Aplicar Dual Chain"],
    "START (INICIO A)": ["START (PATH A)", "START (INÍCIO A)"],
    "SPLIT (A | B)": ["SPLIT (A | B)", "SPLIT (A | B)"],
    "END (MEZCLA)": ["END (MERGE)", "END (MISTURA)"],
    "BLEND A / B": ["BLEND A / B", "BLEND A / B"],
    "ALIGN (FASE)": ["ALIGN (PHASE)", "ALIGN (FASE)"],
    "MENÚ GLOBAL GP-200": ["GP-200 GLOBAL MENU", "MENU GLOBAL GP-200"],
    "Footswitches & Modos": ["Footswitches & Modes", "Footswitches e Modos"],
    "Entrada / Salida & USB": ["Input / Output & USB", "Entrada / Saída e USB"],
    "Global EQ (4 Bandas)": ["Global EQ (4-Band)", "EQ Global (4 Bandas)"],
    "MIDI & Clock": ["MIDI & Clock", "MIDI e Clock"],
    "EXP Externo & Ritmos": ["External EXP & Drums", "EXP Externo e Bateria"],
    "Releer Global": ["Reload Global", "Recarregar Global"],
    "Pedalera de Footswitches (FS 1 – FS 8)": ["Footswitch Board (FS 1 – FS 8)", "Pedaleira de Footswitches (FS 1 – FS 8)"],
    "Cambiá el modo activo de la GP-200 y personalizá la acción TAP y HOLD de cada pedal.": [
      "Switch the active GP-200 mode and customize TAP and HOLD actions for each footswitch.",
      "Altere o modo ativo da GP-200 e personalize as ações TAP e HOLD de cada footswitch.",
    ],
    "Mis Presets Offline": ["My Offline Presets", "Meus Presets Offline"],
    "Crear desde cero": ["Create from scratch", "Criar do zero"],
    "Clonar sonido actual": ["Clone current tone", "Clonar timbre atual"],
    "Importar .prst / .json": ["Import .prst / .json", "Importar .prst / .json"],
    "Librería de Presets (01-A a 64-D)": ["Preset Library (01-A to 64-D)", "Biblioteca de Presets (01-A a 64-D)"],
    "Hacé clic en cualquier preset para cargarlo en vivo en la GP-200.": [
      "Click any preset to load it live on your GP-200.",
      "Clique em qualquer preset para carregá-lo ao vivo na GP-200.",
    ],
    "Leer rango": ["Read range", "Ler intervalo"],
    "Backup completo (256)": ["Full Backup (256)", "Backup completo (256)"],
    "Ajustes del Preset Activo · CTRL, EXP 1/2, Quick Knobs & FX Loop": [
      "Active Preset Settings · CTRL, EXP 1/2, Quick Knobs & FX Loop",
      "Ajustes do Preset Ativo · CTRL, EXP 1/2, Quick Knobs e FX Loop",
    ],
    "Los cambios se aplican en vivo (y también funcionan en Modo Offline). Recordá guardar el preset.": [
      "Changes apply live (and also work in Offline Mode). Remember to save your preset.",
      "As alterações aplicam ao vivo (e funcionam no Modo Offline). Lembre-se de salvar o preset.",
    ],
    "Aplicar Loop / Pan": ["Apply Loop / Pan", "Aplicar Loop / Pan"],
    "Espacio": ["Space", "Espaço"],
    "Activar / Bypass del bloque seleccionado": ["Toggle / Bypass selected block", "Ativar / Bypass do bloco selecionado"],
    "Cambiar a Escena A, B, C o D": ["Switch to Scene A, B, C or D", "Alternar para Cena A, B, C ou D"],
    "Volver a Escena BASE": ["Return to BASE Scene", "Voltar para Cena BASE"],
    "Preset anterior / siguiente": ["Previous / next preset", "Preset anterior / próximo"],
    "Bloque anterior / siguiente en la cadena": ["Previous / next block in chain", "Bloco anterior / próximo na cadeia"],
    "Tap Tempo (ajusta BPM en vivo)": ["Tap Tempo (live BPM)", "Tap Tempo (ajusta BPM ao vivo)"],
    "Deshacer / Rehacer cambio de tono": ["Undo / Redo tone edit", "Desfazer / Refazer alteração"],
    "Guardar preset (GP-200 o archivo Offline)": ["Save preset (GP-200 or Offline file)", "Salvar preset (GP-200 ou Offline)"],
    "Abrir / cerrar esta ayuda": ["Open / close this help", "Abrir / fechar esta ajuda"],
    "ENTRADA · IN": ["INPUT · IN", "ENTRADA · IN"],
    "SALIDA · OUT": ["OUTPUT · OUT", "SAÍDA · OUT"],
    "Editás tranquilo sin tocar tu pedalera · Guardalo en tu biblioteca o probalo en vivo cuando quieras.": [
      "Edit freely without touching your pedalboard · Save to your library or audition live anytime.",
      "Edite tranquilo sem mexer na pedaleira · Salve na biblioteca ou teste ao vivo quando quiser.",
    ],
    "PERILLAS 1–6": ["KNOBS 1–6", "KNOBS 1–6"],
    "Página anterior": ["Previous page", "Página anterior"],
    "Página siguiente": ["Next page", "Próxima página"],
  };

  // Build normalized lookup (lowercase trimmed Spanish -> entry)
  const EXACT = new Map();
  Object.entries(DICT).forEach(([es, pair]) => {
    EXACT.set(es.trim().toLowerCase(), { es, en: pair[0], pt: pair[1] });
  });

  const PREFIX_RE = /^([●○↺⬇⬆✕‹›+\s✨🔍📂🎛️🎸⚡✓⚠]*)(.*?)(\s*[▾▴→←]?)$/;

  function translateString(raw, lang) {
    if (!raw || typeof raw !== "string") return raw;
    if (lang === "es") return raw;
    const idx = lang === "en" ? "en" : "pt";

    // Preserve surrounding whitespace
    const lead = raw.match(/^\s*/)[0];
    const trail = raw.match(/\s*$/)[0];
    const core = raw.trim();
    if (!core) return raw;

    // 1. Direct exact match
    const hit = EXACT.get(core.toLowerCase());
    if (hit) return lead + hit[idx] + trail;

    // 2. Prefix/suffix symbol match (e.g. "● ACTIVO", "↺ Restablecer", "Ficha ▾")
    const pm = core.match(PREFIX_RE);
    if (pm && pm[2]) {
      const innerHit = EXACT.get(pm[2].trim().toLowerCase());
      if (innerHit) return lead + pm[1] + innerHit[idx] + pm[3] + trail;
    }

    // 3. Dynamic template & phrase patterns
    let out = core;
    if (lang === "en") {
      out = out
        .replace(/^PÁGINA (\d+) DE (\d+) · PERILLAS (\d+)[–-](\d+) DE (\d+)$/i, "PAGE $1 OF $2 · KNOBS $3–$4 OF $5")
        .replace(/^PÁG (\d+)\/(\d+)$/i, "PAGE $1/$2")
        .replace(/^PÁG (\d+)$/i, "PG $1")
        .replace(/^ESCENA ([A-D])$/i, "SCENE $1")
        .replace(/^Escena ([A-D])$/i, "Scene $1")
        .replace(/^Slot físico (\S+) · Arrastrá perillas · Doble click = Reset$/i, "Physical slot $1 · Drag knobs · Double-click = Reset")
        .replace(/^Margen libre:\s*/i, "Headroom: ")
        .replace(/^Capturar sonido actual en Escena ([A-D])$/i, "Capture current tone to Scene $1")
        .replace(/^Versión instalada:\s*/i, "Installed version: ")
        .replace(/^Actualizaciones automáticas/i, "Automatic updates")
        .replace(/^Guardado en GP-200/i, "Saved to GP-200")
        .replace(/^Cargando\.\.\./i, "Loading...")
        .replace(/^(\d+) presets?$/i, "$1 presets");
    } else if (lang === "pt") {
      out = out
        .replace(/^PÁGINA (\d+) DE (\d+) · PERILLAS (\d+)[–-](\d+) DE (\d+)$/i, "PÁGINA $1 DE $2 · KNOBS $3–$4 DE $5")
        .replace(/^ESCENA ([A-D])$/i, "CENA $1")
        .replace(/^Escena ([A-D])$/i, "Cena $1")
        .replace(/^Slot físico (\S+) · Arrastrá perillas · Doble click = Reset$/i, "Slot físico $1 · Arraste knobs · Duplo clique = Reset")
        .replace(/^Margen libre:\s*/i, "Margem livre: ")
        .replace(/^Capturar sonido actual en Escena ([A-D])$/i, "Capturar timbre atual na Cena $1")
        .replace(/^Versión instalada:\s*/i, "Versão instalada: ")
        .replace(/^Actualizaciones automáticas/i, "Atualizações automáticas")
        .replace(/^Guardado en GP-200/i, "Salvo na GP-200")
        .replace(/^Cargando\.\.\./i, "Carregando...");
    }
    return out !== core ? (lead + out + trail) : raw;
  }

  const origText = new WeakMap();
  const origAttr = new WeakMap();
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "PRE", "SVG", "PATH", "TEXT"]);
  const SKIP_SEL = ".block-model-btn, .mblock-model, #inspTitle, #mName, #presetNameInput, #mOffNameInput";

  let currentLang = localStorage.getItem(LANG_KEY) || "es";
  if (!["es", "en", "pt"].includes(currentLang)) currentLang = "es";
  let applying = false;

  function shouldSkipEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.has(el.tagName)) return true;
    if (el.closest && el.closest(SKIP_SEL)) return true;
    return false;
  }

  function processNode(root, lang) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || shouldSkipEl(parent)) continue;
      if (!origText.has(node)) {
        origText.set(node, node.nodeValue);
      }
      const base = origText.get(node);
      const next = lang === "es" ? base : translateString(base, lang);
      if (node.nodeValue !== next) node.nodeValue = next;
    }

    if (root.querySelectorAll) {
      root.querySelectorAll("[placeholder], [title]").forEach((el) => {
        if (shouldSkipEl(el)) return;
        let rec = origAttr.get(el);
        if (!rec) {
          rec = {
            placeholder: el.getAttribute("placeholder"),
            title: el.getAttribute("title"),
          };
          origAttr.set(el, rec);
        }
        if (rec.placeholder != null) {
          const np = lang === "es" ? rec.placeholder : translateString(rec.placeholder, lang);
          if (el.getAttribute("placeholder") !== np) el.setAttribute("placeholder", np);
        }
        if (rec.title != null) {
          const nt = lang === "es" ? rec.title : translateString(rec.title, lang);
          if (el.getAttribute("title") !== nt) el.setAttribute("title", nt);
        }
      });
    }
  }

  function applyGlobalLang(lang) {
    const code = ["es", "en", "pt"].includes(lang) ? lang : "es";
    currentLang = code;
    document.documentElement.lang = code;
    try { localStorage.setItem(LANG_KEY, code); } catch (_) {}
    applying = true;
    try {
      if (document.body) processNode(document.body, code);
    } finally {
      applying = false;
    }
  }

  let _moTimer = null;
  const observer = new MutationObserver(() => {
    if (applying || currentLang === "es") return;
    clearTimeout(_moTimer);
    _moTimer = setTimeout(() => {
      if (applying || currentLang === "es") return;
      applying = true;
      try {
        if (document.body) processNode(document.body, currentLang);
      } finally {
        applying = false;
      }
    }, 40);
  });

  function startObserver() {
    if (!document.body) return;
    applyGlobalLang(currentLang);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }

  window.LiveStudioI18n = {
    apply: applyGlobalLang,
    getLang: () => currentLang,
    t: (s) => translateString(s, currentLang),
  };
})();
