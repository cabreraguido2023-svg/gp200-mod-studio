#!/usr/bin/env python3
"""USB hotplug watcher: auto-launches GP-200 Mod Studio whenever Valeton GP-200 (84ef:002a) is plugged in."""
import json
import os
import subprocess
import time
import urllib.request

VENDOR_ID = "84ef"
PRODUCT_ID = "002a"
LAUNCH_SCRIPT = os.path.expanduser("~/Proyectos/gp200-linux-editor/launch.sh")
API_URL = "http://127.0.0.1:18420"
DEBOUNCE_SEC = 5.0


def ensure_alsa_full_volume():
    for ctrl in ("PCM,0", "PCM,1", "Mic,0", "Mic,1"):
        subprocess.run(
            ["amixer", "-c", "GP200", "sset", ctrl, "99", "unmute"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )


def is_window_open() -> bool:
    try:
        out = subprocess.check_output(["hyprctl", "clients", "-j"], stderr=subprocess.DEVNULL, timeout=2)
        clients = json.loads(out.decode("utf-8", errors="ignore"))
        for c in clients:
            cls = (c.get("class") or "").lower()
            title = (c.get("title") or "").lower()
            if "gp200-mod-studio" in cls or "com.gp200.modstudio" in cls or "127.0.0.1" in cls or "gp-200 mod studio" in title:
                return True
    except Exception:
        pass
    return False


def trigger_gp200_connected():
    # Wait briefly for ALSA /dev/snd/midiC*D0 and PipeWire node to settle
    time.sleep(1.3)
    ensure_alsa_full_volume()

    # Ensure backend service is running
    subprocess.run(
        ["systemctl", "--user", "start", "gp200-mod-studio.service"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.5)

    # Reconnect backend to new MIDI device
    try:
        req = urllib.request.Request(
            f"{API_URL}/api/connect",
            method="POST",
            data=b"{}",
            headers={"Content-Type": "application/json"},
        )
        urllib.request.urlopen(req, timeout=8).read()
    except Exception:
        pass

    if not is_window_open():
        subprocess.Popen(
            [LAUNCH_SCRIPT],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )


def main():
    last_trigger = 0.0
    proc = subprocess.Popen(
        ["udevadm", "monitor", "--udev", "--subsystem-match=usb", "--property"],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        text=True,
        bufsize=1,
    )
    event = {}
    assert proc.stdout is not None
    for line in proc.stdout:
        s = line.strip()
        if not s:
            if (
                event.get("ACTION") == "add"
                and event.get("DEVTYPE") == "usb_device"
                and event.get("ID_VENDOR_ID", "").lower() == VENDOR_ID
                and event.get("ID_MODEL_ID", "").lower() == PRODUCT_ID
            ):
                now = time.monotonic()
                if now - last_trigger > DEBOUNCE_SEC:
                    last_trigger = now
                    try:
                        trigger_gp200_connected()
                    except Exception:
                        pass
            event = {}
        elif "=" in s:
            k, v = s.split("=", 1)
            event[k] = v


if __name__ == "__main__":
    main()
