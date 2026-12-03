# Live Studio — Editor Profesional para Valeton GP-200

**Live Studio** es un editor de escritorio (Linux y Windows) y controlador remoto Android diseñado desde cero para la pedalera **Valeton GP-200** — compatible tanto con **firmware original (Stock)** como con el mod comunitario **Goaltoday MX42 / MX43** (NAM A2 Lite, Dual Chain y SnapTone).

> Portal oficial de descargas: **[https://livestage-labs.github.io/](https://livestage-labs.github.io/)**

---

## Capturas de pantalla

### Live Studio PC — Cobalto Nocturno & Pergamino Vintage
![Live Studio PC Cobalto Nocturno](docs/screenshots/live-studio-pc.jpg)
![Live Studio PC Pergamino Vintage](docs/screenshots/live-studio-pc-vintage.jpg)

### Live Studio Android (Control remoto Wi-Fi / Hotspot, USB-OTG y Modo Offline)
<p align="center">
  <img src="docs/screenshots/live-studio-android.jpg" alt="Live Studio Android Cobalto Nocturno" width="280" />
  <img src="docs/screenshots/live-studio-android-light.jpg" alt="Live Studio Android Pergamino Vintage" width="280" />
</p>

---

## Características principales

- **Conexión automática USB-MIDI (Plug & Play)**: enchufás tu Valeton GP-200 y Live Studio la detecta y sincroniza automáticamente en Linux (`/dev/snd/midi*` / ALSA) y Windows (`winmm.dll` sin dependencias externas).
- **Skins 3D realistas únicas por modelo**: cada pedal, amplificador y cabina del catálogo de la GP-200 cuenta con su propia skin 3D, perillas que giran en vivo, faders de EQ y brillo ambiental sincronizado con el color real de cada skin. También incluye el modo **GP-200 Stock**.
- **Reconocimiento inteligente en IRs, NAM, AMP, PRE y DST**: si cargás un IR o un perfil NAM con nombre de marca/ampli/pedal (ej. `IR 02 · Match DC 30`, `Vox AC30`, `Klon Centaur`), Live Studio aplica automáticamente su skin 3D y color de brillo.
- **Selector visual de efectos en grilla**: menú amplio con vista previa de la skin 3D de cada efecto, ampli o cabina junto a su nombre.
- **TONE3000 + Gestor inteligente de Capturas e IRs**: buscá capturas e IRs en TONE3000 (con traducción automática de descripciones y filtro opcional **Solo NAM A2 Lite**), guardalas en tus listas y cargalas a la GP-200 eligiendo bloque destino (IRs solo en CAB/IR, NAM A2 Lite en bloque NAM y conversión automática a SnapTone para AMP/DST).
- **App Android compañera**: dock flotante de vidrio, 20 temas visuales + Modo Glass atmosférico, conexión automática por Wi-Fi o Hotspot del celular, Tap Tempo en la barra del Studio, controles táctiles en Global y modo Offline.
- **Tap Tempo instantáneo**: con la tecla `Space` en PC y botón `TAP` en la app Android.
- **3 idiomas**: Español, English y Português.

---

## Instalación rápida

### Linux (Arch / CachyOS / Ubuntu / Fedora)
```bash
curl -fsSL https://raw.githubusercontent.com/livestage-labs/gp200-mod-studio/main/installers/install_linux.sh | bash
```
O descargá y ejecutá [installers/install_linux.sh](installers/install_linux.sh). Crea el acceso directo **Live Studio** en tu menú de aplicaciones y el comando `live-studio`.

### Windows 10 / 11
1. Descargá **`Live-Studio-Windows-Setup.exe`** desde **[livestage-labs.github.io](https://livestage-labs.github.io/)**.
2. Ejecutá el instalador: instala Live Studio (autocontenido, **no requiere instalar Python ni drivers**), crea acceso directo en el Escritorio y Menú Inicio, e incluye desinstalador oficial en Windows.
3. Usa `winmm.dll` nativo de Windows para detectar automáticamente tu Valeton GP-200 por USB.

### Android
Descargá `Live-Studio-Android.apk` desde el portal oficial **[livestage-labs.github.io](https://livestage-labs.github.io/)**.

---

## Cómo usarlo

1. **En PC**: conectá tu Valeton GP-200 por USB y abrí **Live Studio**. Se conecta automáticamente y sincroniza presets, escenas (`BASE / A / B / C / D`), cadena de señal y parámetros en tiempo real.
2. **En Android**: conectá el celular al mismo Wi-Fi o activá el Hotspot del celular y conectá la PC; **Live Studio Android** detecta automáticamente tu PC y se sincroniza en vivo.
3. **TONE3000 / Capturas e IRs**: entrá en la pestaña **NAM**, buscá en **TONE3000** o cargá tus archivos `.nam` / `.wav` desde **Capturas e IRs**.

---

## Proyectos base y créditos

Live Studio se apoya e inspira en el ecosistema abierto de la comunidad de guitarristas y desarrolladores:

- **Valeton GP-200** — arquitectura de presets, cadena de 11 bloques y protocolo USB-MIDI SysEx.
- **Goaltoday MX42 / MX43 Community Mod** — investigación del protocolo extendido para **NAM A2 Lite**, **Dual Chain** y carga de capturas en GP-200.
- **Neural Amp Modeler (NAM)** & **TONE3000** — formato abierto de capturas neuronales e integración de búsqueda de tonos.

---

Desarrollado por **LiveStage Labs**.
