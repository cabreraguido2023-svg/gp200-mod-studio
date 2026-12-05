<p align="center">
  <img src="web/icon.svg" alt="Live Studio" width="88" height="88" />
</p>

<h1 align="center">Live Studio</h1>

<p align="center">
  <strong>Editor profesional de escritorio (Windows y Linux) + App Android nativa para la pedalera Valeton GP-200.</strong><br/>
  Compatible con <strong>Firmware Original (Stock)</strong> y <strong>Mod Comunitario Goaltoday MX42 / MX43</strong> (NAM A2 Lite, Dual Chain y SnapTone).
</p>

<p align="center">
  <a href="https://livestage-labs.github.io/">
    <img src="https://img.shields.io/badge/Portal_Oficial-Descargar-D71921?style=for-the-badge&logo=githubpages&logoColor=white" alt="Portal Oficial de Descargas" />
  </a>
  <a href="https://livestage-labs.github.io/">
    <img src="https://img.shields.io/badge/Versi%C3%B3n-v1.7.2-10b981?style=for-the-badge" alt="Versión v1.7.2" />
  </a>
  <img src="https://img.shields.io/badge/Plataformas-Windows_%C2%B7_Linux_%C2%B7_Android-0ea5e9?style=for-the-badge" alt="Windows · Linux · Android" />
  <br/>
  <img src="https://img.shields.io/badge/Estado-Experimental_%C2%B7_En_desarrollo-f59e0b?style=for-the-badge" alt="Proyecto experimental en desarrollo" />
</p>

> [!WARNING]
> **Proyecto experimental en desarrollo activo:** Live Studio es un proyecto experimental que todavía se encuentra en desarrollo continuo, por lo que puede contener bugs, errores inesperados o cambios entre versiones. Se recomienda hacer un **backup completo de tus presets** antes de realizar cambios importantes o pruebas de firmware.

---

## Descarga oficial

- **Portal oficial de descargas:** [https://livestage-labs.github.io/](https://livestage-labs.github.io/)
- **Windows 10 / 11 (Instalador):** [Live-Studio-Windows-Setup.exe](https://livestage-labs.github.io/downloads/Live-Studio-Windows-Setup.exe)
- **Android (APK):** [Live-Studio-Android.apk](https://livestage-labs.github.io/downloads/Live-Studio-Android.apk)
- **Linux (Arch / Ubuntu / Fedora):** instalación rápida en una línea (ver [Guía de instalación](#guía-de-instalación-y-uso))

---

## Capturas de pantalla

### Live Studio PC (Windows & Linux)
![Live Studio PC — Cobalto Nocturno](docs/screenshots/live-studio-pc.jpg)
![Live Studio PC — Pergamino Vintage](docs/screenshots/live-studio-pc-vintage.jpg)

### Live Studio Android (Wi-Fi / Hotspot, USB-C OTG y Modo Offline)
<p align="center">
  <img src="docs/screenshots/live-studio-android.jpg" alt="Live Studio Android Cobalto Nocturno" width="280" />
  <img src="docs/screenshots/live-studio-android-light.jpg" alt="Live Studio Android Pergamino Vintage" width="280" />
</p>

---

## Cómo funciona

**Live Studio** se comunica de forma bidireccional y en tiempo real con tu **Valeton GP-200** mediante protocolo USB-MIDI SysEx, ofreciendo **cuatro formas de trabajo** que se adaptan tanto al estudio como al escenario en vivo:

1. **PC directo por USB (Plug & Play)**: conectás tu GP-200 por USB a Windows o Linux. Live Studio detecta automáticamente la pedalera sin instalar drivers ni software extra, lee el preset activo, la cadena de 11 bloques, escenas y nombres de los 256 slots, y refleja cada movimiento de perilla al instante.
2. **Android ↔ PC por Wi-Fi o Hotspot privado (sin PIN)**: la app de PC expone un puente en tu red local o zona Wi-Fi privada. **Live Studio Android** encuentra tu PC automáticamente por descubrimiento local (UDP + escaneo de subred) sin pedir códigos ni PIN, sincronizando ambos dispositivos en vivo.
3. **Android ↔ GP-200 directo por cable USB-C OTG (sin PC)**: conectás tu teléfono directo a la pedalera con un cable USB-C OTG para editar presets, cadena de efectos, modelos y perillas directo en el escenario sin llevar computadora.
4. **Modo Offline Studio (sin pedalera ni PC)**: armá, editá, cloná y organizá presets completos con los más de 360 efectos del catálogo en cualquier lugar. Se guardan como archivos `.prst` reales compatibles con la GP-200 y podés enviarlos a la pedalera en un toque cuando volvés a conectarla.

---

## Funciones y características

### Editor en tiempo real y Cadena de Señal
- **Cadena interactiva de 11 bloques** (`PRE`, `WAH`, `DST`, `AMP`, `NR`, `CAB`, `EQ`, `MOD`, `DLY`, `RVB`, `VOL`) con cableado visual y reordenamiento libre (arrastrar y soltar en PC; botones `◀ / ▶` en Android).
- **366 modelos catalogados** con **skins 3D realistas únicas** por pedal, amplificador y cabina, o modo visual **GP-200 Stock**.
- **Perillas y switches táctiles con brillo skin-matched**: los anillos luminosos, los indicadores y el halo del showcase adoptan automáticamente el color real de la carcasa del pedal seleccionado. Incluye **3 estilos de perillas** (*Anillo LED*, *Hardware* y *Clásico*), switches táctiles (`FAT`, `AIR`, `SYNC`) y menús emergentes de vidrio.
- **Copiar / Pegar bloque**, historial **Deshacer / Rehacer**, comparador **A/B**, **Tap Tempo** instantáneo (`Espacio` en PC / botón `TAP` en Android) y doble clic para resetear cualquier perilla a su valor por defecto.
- **Escenas `BASE / A / B / C / D` y selector rápido `Modo Preset | Modo Escenas`**: capturá y dispará hasta 4 escenas por preset y exportá/restaurá backups `.gpscene`.

### Personalización y Motor de Color Glass
- **20 paletas de color profesionales × Modo Oscuro y Modo Claro** unificadas en PC y Android.
- **Estilo Glass atmosférico predefinido** en todas las paletas y modos, con tarjetas traslúcidas, iluminación radial dinámica y contraste adaptado automáticamente (`--accent-ink`).
- **Selector de apariencia en vivo**: combiná cualquiera de los 20 colores, Oscuro/Claro, 2 estilos de pedales (*Stompbox 3D* / *GP-200 Stock*), 3 estilos de perillas, **zoom de interfaz en PC (`75% – 130%` con previsualización transparente)** y orden personalizable de paneles.

### TONE3000, Capturas NAM e Impulsos IR
- **Buscador integrado de TONE3000** desde PC y Android con traducción automática de descripciones y filtro opcional **Solo NAM A2 Lite**.
- **Enrutamiento inteligente de destino**:
  - Archivos `.wav` (cabinas/impulsos) → directo a **Bloque CAB · Slots IR (01–20)** con vista previa de curva de frecuencia (`25 Hz – 20 kHz`).
  - Capturas **NAM A2 Lite 48 kHz** → **Bloque NAM (Slots 01–32)** o conversión a **SnapTone**.
  - Capturas **NAM estándar** → conversión automática a **SnapTone (AMP / DST)**.
- **Reconocimiento automático de skins**: al cargar un IR o perfil NAM nombrado por marca/modelo (ej. *Match DC30*, *Vox AC30*, *Klon*), Live Studio le asigna automáticamente su skin 3D y color de brillo.

### Motor de Presets Offline y Biblioteca
- Creación desde cero, clonación de presets actuales, renombre, edición completa de bloques/knobs/switches y guardado local.
- **Exportación e importación real de archivos `.prst`** (formato nativo 1224 bytes de Valeton GP-200) y respaldos `.json`.
- **Sincronización bidireccional PC ↔ Android**: editá presets offline en el celular y sincronizalos como `.prst` reales hacia tu computadora o probalos en vivo en la GP-200 sin sobrescribir ningún slot.

### Configuración Global, Ritmos y Custom Firmware Studio
- **Global Settings completos**: Volumen Maestro, Nivel/Modo de Entrada (`E.GT` / `A.GT`), `No CAB (L/R)`, Monitor USB, **Global EQ Paramétrico de 4 Bandas** con gráfica interactiva, **MIDI & Clock**, **Pedales de Expresión (EXP1/EXP2)**, **Quick Knobs**, **CTRL 1–8** y **Footswitches**.
- **Caja de ritmos (100 patrones)** con control de tempo y volumen desde PC y Android.
- **Backup completo de los 256 presets** en un clic.
- **Custom Firmware Studio**: personalización visual del binario de pantalla LCD emWin RLE, colores de LED SAVE y biblioteca local de firmwares `.bin` (Stock y Mod) con verificación SHA-256.

### Idiomas y Actualizaciones Automáticas (OTA)
- **3 idiomas completos al 100%**: **Español**, **English** y **Português** en toda la interfaz de PC y Android (incluyendo cuadros dinámicos, tooltips, placeholders y notificaciones).
- **Actualizador OTA integrado en Android**: pestaña dedicada que consulta nuevas versiones desde la nube, descarga e instala el APK actualizado en un toque y soporta canal Estable (`main`) y canal Desarrollador (`dev`).

---

## Compatibilidad: Firmware Stock vs Mod MX42 / MX43

| Función | Firmware Original (Stock) | Mod Goaltoday MX42 / MX43 |
|---|:---:|:---:|
| Edición en vivo de los 11 bloques, 366 modelos y cadena | Sí | Sí |
| Skins 3D, 20 colores Glass, 3 estilos de perillas y ES/EN/PT | Sí | Sí |
| Modo Offline Studio y archivos `.prst` reales | Sí | Sí |
| Control Android por Wi-Fi / Hotspot y cable USB-C OTG | Sí | Sí |
| Global Settings, Global EQ 4 bandas, Footswitches, IRs y Backups | Sí | Sí |
| Escenas instantáneas (`BASE / A / B / C / D`) y `.gpscene` | — | Sí |
| Carga nativa de capturas **NAM A2 Lite** (32 slots) | — | Sí |
| **Dual Chain** (ruta paralela configurable + blend) | — | Sí |
| **Custom Firmware Studio** (UI pantalla LCD + LEDs) | — | Sí |

---

## Guía de instalación y uso

### 1. Windows 10 / 11
1. Descargá **`Live-Studio-Windows-Setup.exe`** desde **[livestage-labs.github.io](https://livestage-labs.github.io/)**.
2. Ejecutá el instalador. Es 100% autocontenido (no requiere instalar Python ni drivers externos), crea accesos directos en el Escritorio y Menú Inicio, e incluye desinstalador oficial.
3. Enchufá tu Valeton GP-200 por USB y abrí **Live Studio**.

### 2. Linux (Arch / Ubuntu / Fedora)
Instalá desde la terminal en una sola línea (funciona con `git` o solo `curl`/`wget` + `python3`):

```bash
curl -fsSL https://livestage-labs.github.io/downloads/install_linux.sh | bash
```

*(Si no tenés `curl`, podés usar `wget -qO- https://livestage-labs.github.io/downloads/install_linux.sh | bash`)*

Crea automáticamente el acceso directo **Live Studio** en el menú de aplicaciones (con ícono oficial) y el comando de terminal `live-studio`. Para desinstalarlo en cualquier momento, ejecutá el script con `--uninstall`.

### 3. Android
1. Descargá **`Live-Studio-Android.apk`** desde **[livestage-labs.github.io](https://livestage-labs.github.io/)** e instalalo.
2. Elegí cómo querés trabajar desde el asistente de conexión:
   - **Wi-Fi / Hotspot**: asegurate de estar en la misma red que tu PC (o activá el Hotspot del teléfono) y tocá **Buscar mi PC**.
   - **USB-C OTG**: enchufá un cable USB-C OTG directo del celular a la Valeton GP-200 y tocá **Conectar GP-200 por USB-C**.
   - **Modo Offline**: entrá directo a crear y editar presets sin hardware conectado.

### Atajos útiles en PC
- `Espacio`: Tap Tempo en vivo.
- `Ctrl + K`: Buscador rápido de presets (`01A–64D`), bloques o efectos.
- `Ctrl + Z` / `Ctrl + Y`: Deshacer / Rehacer cambios de tono.
- `Ctrl + S`: Guardar preset en GP-200 o archivo Offline.
- **Doble clic en cualquier perilla**: restablecer a su valor por defecto.
- **Rueda del mouse sobre perillas o switches**: ajuste fino sin arrastrar.

---

## Versiones destacadas y cambios

### `v1.7.1` (Build 33) — Auditoría Integral de Motores, Zoom PC y Estabilidad
- **TONE3000 IR & NAM Direct Flash**: agregado endpoint `/api/ir/library/upload-to-device` y subida directa al slot elegido (NAM `01–32` o IR `01–20`) tanto en PC como en Android.
- **Zoom de Interfaz en PC (`75% – 130%`)**: barra deslizante en vivo con previsualización transparente al arrastrar, atajos `Ctrl + +` / `Ctrl + -` / `Ctrl + 0`, `Ctrl + Rueda` y puntito LED rojo fijo en los bloques de efectos para todos los estilos.
- **Idiomas ES / EN / PT al 100%**: ampliado el traductor automático a atributos dinámicos (`placeholder`, `title`, `aria-label`) con más de 260 cadenas nuevas traducidas.
- **Personalización, Modo Claro Glass y OTA**: corrección de contraste en `.btn-accent` (`var(--accent-ink)`), overrides de modo claro para modales/menús, limpieza de referencias heredadas de temas viejos y corrección del actualizador OTA hacia `version.json`.

### `v1.7.0` (Build 32) — Motor Unificado de 20 Colores × Oscuro/Claro + Glass Predefinido
- Nuevo motor completo de **20 acentos × Modo Oscuro / Modo Claro** con **Glass atmosférico siempre activo** unificado entre Live Studio PC y Android.

### `v1.6.0 – v1.6.3` — Switches Táctiles, Modo Preset/Escenas y Motor i18n
- Nuevos switches táctiles (`FAT`, `AIR`, `SYNC`) y menús de vidrio en PC idénticos a Android.
- Barra segmentada **`Modo Preset | Modo Escenas`** en Android.
- Rediseño del modal de Personalización en PC con vistas previas SVG de perillas.
- Enfoque 100% dedicado a la edición de Valeton GP-200 y nuevo traductor unificado `i18n.js` en 3 idiomas.

### `v1.5.7 – v1.5.9` — Instalador Windows `.exe` y Brillo Skin-Matched
- Nuevo instalador autocontenido **`Live-Studio-Windows-Setup.exe`** (Inno Setup + ejecutable nativo sin requerir Python).
- Sincronización del color de las perillas y del halo del showcase con el color real de cada skin 3D / GP-200 Stock en todos los bloques.
- Portal oficial rediseñado en **[livestage-labs.github.io](https://livestage-labs.github.io/)**.

### `v1.5.3 – v1.5.6` — Actualizador OTA en la Nube y Aislamiento de Modos
- Pestaña dedicada **OTA** en Android con actualización directa por `version.json` vía puente HTTP nativo (sin caché WebView) y canal Desarrollador (`dev`).
- Aislamiento estricto entre Wi-Fi, USB-C OTG y Modo Offline (sin reconexiones forzadas cuando elegís Offline o USB) y conexión local sin PIN.

### `v1.0.0 – v1.4.x` — Base del Motor GP-200
- Motor bidireccional USB-MIDI SysEx para Linux y Windows, cadena visual de 11 bloques con 366 modelos y skins 3D, escenas `BASE / A / B / C / D`, Dual Chain, buscador TONE3000 con filtro NAM A2 Lite, Modo Offline `.prst`, Global Settings/EQ/Ritmos y Custom Firmware Studio.

---

## Créditos y tecnologías base

Live Studio se apoya en la investigación abierta de la comunidad de **Valeton GP-200**, **Goaltoday MX42/MX43**, **Neural Amp Modeler (NAM)** y **TONE3000**.

---

## Reportar bugs y enviar comentarios

¿Encontraste un error, un problema con tu pedalera o tenés una sugerencia para mejorar Live Studio? Podés enviarlo directamente desde GitHub Issues (con formulario guiado):

- **Reportar un error o enviar sugerencias:** [Abrir un nuevo reporte en GitHub Issues](https://github.com/livestage-labs/Live-Studio/issues/new/choose)
- **Ver reportes y mejoras en curso:** [Lista de Issues](https://github.com/livestage-labs/Live-Studio/issues)
