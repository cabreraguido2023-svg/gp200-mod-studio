#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export JAVA_HOME="${JAVA_HOME:-$HOME/Android/jdk17}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export PATH="$JAVA_HOME/bin:$HOME/Android/gradle-8.10.2/bin:$ANDROID_HOME/platform-tools:$PATH"

echo "[1/2] Syncing unified M-EFCS UI + full GP-200 catalog..."
python3 "${DIR}/sync_android_assets.py"

echo "[2/2] Building GP200-Mod-Studio.apk..."
cd "${DIR}/android-app"
gradle assembleDebug --no-daemon

APK_SRC="${DIR}/android-app/app/build/outputs/apk/debug/app-debug.apk"
APK_OUT="${DIR}/GP200-Mod-Studio.apk"
cp -f "$APK_SRC" "$APK_OUT"
cp -f "$APK_SRC" "${DIR}/Live-Studio.apk"

python3 - <<'PY' "${DIR}"
import hashlib, json, os, re, sys
root = sys.argv[1]
h = hashlib.sha256()
for rel in ("web/mobile.html", "web/pedal-art.js", "web/songbook.js", "web/cloud-sync.js", "web/icon.svg"):
    p = os.path.join(root, rel)
    if os.path.isfile(p):
        h.update(open(p, "rb").read())
ui_hash = h.hexdigest()[:12]
apk_p = os.path.join(root, "GP200-Mod-Studio.apk")
apk_hash = hashlib.sha256(open(apk_p, "rb").read()).hexdigest()[:12]
gr = open(os.path.join(root, "android-app/app/build.gradle.kts"), "r", encoding="utf-8").read()
vc = int(re.search(r"versionCode\s*=\s*(\d+)", gr).group(1))
vn = re.search(r'versionName\s*=\s*"([^"]+)"', gr).group(1)
wp_p = os.path.join(root, "web/worship-pack.json")
wp_hash = ""
wp_count = 0
if os.path.isfile(wp_p):
    wp_raw = open(wp_p, "rb").read()
    wp_hash = hashlib.sha256(wp_raw).hexdigest()[:12]
    try:
        wp_count = int(json.loads(wp_raw.decode("utf-8")).get("count", 0))
    except Exception:
        wp_count = 0
manifest = {
    "uiHash": ui_hash,
    "apkVersionCode": vc,
    "apkVersionName": vn,
    "apkHash": apk_hash,
    "apkUrl": "GP200-Mod-Studio.apk",
    "worshipPackHash": wp_hash,
    "worshipPackCount": wp_count,
}
open(os.path.join(root, "ota-manifest.json"), "w", encoding="utf-8").write(json.dumps(manifest, indent=2) + "\n")
print(f"ota-manifest.json generado (v{vn} vc={vc} uiHash={ui_hash})")
PY

ls -lh "$APK_OUT"
echo "APK listo en: $APK_OUT"
