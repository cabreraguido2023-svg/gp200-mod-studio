"""Wi-Fi & 1-Click Stage Hotspot Mobile Remote Control manager (PIN auth, multi-interface discovery, QR SVG)."""
import json
import os
import secrets
import socket
import subprocess
import time

from .qr import make_qr_svg

CONFIG_DIR = os.path.expanduser("~/.config/gp200-mod-studio")
REMOTE_CFG_PATH = os.path.join(CONFIG_DIR, "remote.json")
HOTSPOT_CON_NAME = "GP200-Stage"

_SKIP_IFACE_PREFIXES = ("lo", "virbr", "docker", "br-", "veth", "cni", "podman", "wg", "tun", "tap", "tailscale")


def _run_cmd(args: list[str], timeout: float = 8.0) -> tuple[int, str, str]:
    try:
        cp = subprocess.run(args, capture_output=True, text=True, timeout=timeout)
        return cp.returncode, (cp.stdout or "").strip(), (cp.stderr or "").strip()
    except Exception as e:
        return 1, "", str(e)


def _classify_iface(ifname: str, ip: str = "", hotspot_active: bool = False) -> tuple[str, str, str, int]:
    low = ifname.lower()
    if hotspot_active and low.startswith("wl") and ip.startswith("10.42."):
        return "hotspot", "Hotspot GP-200 (Sin Internet)", "HOTSPOT", 1
    if low.startswith("wl"):
        return "wifi", "Wi-Fi", "WI-FI", 2
    if low.startswith(("usb", "rndis")) or (low.startswith("en") and "u" in low):
        return "usb", "USB Tethering", "USB", 3
    if low.startswith(("eth", "en")):
        return "ethernet", "Ethernet", "LAN", 4
    return "lan", ifname, "RED", 5


def get_wifi_iface() -> str:
    rc, out, _ = _run_cmd(["nmcli", "-t", "-f", "DEVICE,TYPE", "device", "status"], timeout=3.0)
    if rc == 0 and out:
        for line in out.splitlines():
            parts = line.split(":")
            if len(parts) >= 2 and parts[1] == "wifi":
                return parts[0]
    return "wlan0"


def get_active_wifi_connection() -> str | None:
    rc, out, _ = _run_cmd(["nmcli", "-t", "-f", "NAME,TYPE,DEVICE", "connection", "show", "--active"], timeout=3.0)
    if rc == 0 and out:
        for line in out.splitlines():
            parts = line.split(":")
            if len(parts) >= 2 and parts[1] in ("802-11-wireless", "wifi"):
                return parts[0]
    return None


def is_hotspot_active() -> bool:
    cur = get_active_wifi_connection()
    return cur == HOTSPOT_CON_NAME


def list_network_interfaces(hotspot_on: bool | None = None) -> list[dict]:
    """Return all active non-virtual IPv4 interfaces (Wi-Fi, Hotspot, USB, Ethernet)."""
    if hotspot_on is None:
        hotspot_on = is_hotspot_active()
    found: list[dict] = []
    rc, out, _ = _run_cmd(["ip", "-4", "-j", "addr", "show"], timeout=3.0)
    if rc == 0 and out:
        try:
            items = json.loads(out)
            for item in items:
                ifname = str(item.get("ifname") or "")
                if not ifname or ifname.lower().startswith(_SKIP_IFACE_PREFIXES):
                    continue
                operstate = str(item.get("operstate") or "UNKNOWN")
                for addr in item.get("addr_info") or []:
                    if addr.get("family") != "inet":
                        continue
                    ip = str(addr.get("local") or "")
                    if not ip or ip.startswith("127.") or ip.startswith("169.254."):
                        continue
                    kind, label, badge, prio = _classify_iface(ifname, ip, hotspot_on)
                    found.append(
                        {
                            "iface": ifname,
                            "ip": ip,
                            "prefix": int(addr.get("prefixlen") or 24),
                            "kind": kind,
                            "label": label,
                            "badge": badge,
                            "state": operstate,
                            "_prio": prio,
                        }
                    )
        except Exception:
            pass

    if not found:
        ip = detect_lan_ip()
        if ip and ip != "127.0.0.1":
            found.append(
                {
                    "iface": "wlan0",
                    "ip": ip,
                    "prefix": 24,
                    "kind": "wifi",
                    "label": "Red Local",
                    "badge": "LAN",
                    "state": "UP",
                    "_prio": 2,
                }
            )

    found.sort(key=lambda x: (x["_prio"], x["iface"]))
    for x in found:
        x.pop("_prio", None)
    return found


def detect_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
        finally:
            s.close()
    except Exception:
        pass
    return "127.0.0.1"


def is_ufw_active() -> bool:
    rc, out, _ = _run_cmd(["systemctl", "is-active", "ufw"], timeout=2.0)
    return rc == 0 and out.strip() == "active"


def is_local_client(client_ip: str) -> bool:
    return client_ip in ("127.0.0.1", "::1", "::ffff:127.0.0.1")


class RemoteManager:
    def __init__(self, port: int = 18420):
        self.port = port
        self.cfg = self._load()
        changed = False
        if not self.cfg.get("pin"):
            self.cfg["pin"] = f"{secrets.randbelow(9000) + 1000}"
            changed = True
        if not self.cfg.get("hotspotSsid"):
            self.cfg["hotspotSsid"] = "GP200-Stage"
            changed = True
        if not self.cfg.get("hotspotPassword"):
            self.cfg["hotspotPassword"] = f"gp200-{secrets.randbelow(9000) + 1000}"
            changed = True
        if changed:
            self._save()

    def _load(self) -> dict:
        if os.path.isfile(REMOTE_CFG_PATH):
            try:
                with open(REMOTE_CFG_PATH, "r", encoding="utf-8") as f:
                    d = json.load(f)
                    if isinstance(d, dict):
                        return d
            except Exception:
                pass
        return {
            "enabled": True,
            "pin": f"{secrets.randbelow(9000) + 1000}",
            "hotspotSsid": "GP200-Stage",
            "hotspotPassword": f"gp200-{secrets.randbelow(9000) + 1000}",
        }

    def _save(self):
        os.makedirs(CONFIG_DIR, exist_ok=True)
        with open(REMOTE_CFG_PATH, "w", encoding="utf-8") as f:
            json.dump(self.cfg, f, indent=2)
        try:
            os.chmod(REMOTE_CFG_PATH, 0o600)
        except OSError:
            pass

    @property
    def enabled(self) -> bool:
        return bool(self.cfg.get("enabled", False))

    @property
    def pin(self) -> str:
        return str(self.cfg.get("pin", "1234"))

    def set_config(self, enabled: bool | None = None, regenerate_pin: bool = False) -> dict:
        if enabled is not None:
            self.cfg["enabled"] = bool(enabled)
        if regenerate_pin:
            self.cfg["pin"] = f"{secrets.randbelow(9000) + 1000}"
        self._save()
        return self.status()

    def verify_pin(self, candidate: str) -> bool:
        return bool(candidate) and secrets.compare_digest(candidate.strip(), self.pin)

    def start_hotspot(self, ssid: str | None = None, password: str | None = None) -> dict:
        ssid_clean = (ssid or self.cfg.get("hotspotSsid") or "GP200-Stage").strip()[:32]
        pass_clean = (password or self.cfg.get("hotspotPassword") or "gp200-2026").strip()
        if len(pass_clean) < 8:
            raise ValueError("La contraseña del Hotspot Wi-Fi debe tener al menos 8 caracteres.")

        self.cfg["hotspotSsid"] = ssid_clean
        self.cfg["hotspotPassword"] = pass_clean
        self.cfg["enabled"] = True

        # Remember current home Wi-Fi so we can reconnect seamlessly when Hotspot stops
        cur_wifi = get_active_wifi_connection()
        if cur_wifi and cur_wifi != HOTSPOT_CON_NAME:
            self.cfg["prevWifiConn"] = cur_wifi
        self._save()

        iface = get_wifi_iface()
        _run_cmd(["nmcli", "radio", "wifi", "on"], timeout=4.0)
        # Cleanly bring down existing hotspot profile if present, then bring up fresh with requested SSID/password
        _run_cmd(["nmcli", "connection", "delete", HOTSPOT_CON_NAME], timeout=4.0)
        rc, out, err = _run_cmd(
            [
                "nmcli",
                "device",
                "wifi",
                "hotspot",
                "ifname",
                iface,
                "con-name",
                HOTSPOT_CON_NAME,
                "band",
                "bg",
                "ssid",
                ssid_clean,
                "password",
                pass_clean,
            ],
            timeout=18.0,
        )
        if rc != 0:
            raise RuntimeError(f"No se pudo activar el Hotspot ({err or out}).")

        # Wait briefly for 10.42.0.1 IP to come up
        for _ in range(10):
            ifaces = list_network_interfaces(hotspot_on=True)
            if any(x["kind"] == "hotspot" for x in ifaces):
                break
            time.sleep(0.35)

        return {
            "ok": True,
            "message": f"Hotspot '{ssid_clean}' activo. Conectá tu celular y tocá 'Buscar PC'.",
            "remote": self.status(),
        }

    def stop_hotspot(self) -> dict:
        _run_cmd(["nmcli", "connection", "down", HOTSPOT_CON_NAME], timeout=6.0)
        time.sleep(1.6)
        _run_cmd(["nmcli", "device", "wifi", "rescan"], timeout=4.0)
        prev = self.cfg.get("prevWifiConn")
        reconnected = ""
        if prev and prev != HOTSPOT_CON_NAME:
            rc, _, _ = _run_cmd(["nmcli", "connection", "up", prev], timeout=15.0)
            if rc == 0:
                reconnected = f" Volviste a tu Wi-Fi '{prev}'."
        time.sleep(0.6)
        return {
            "ok": True,
            "message": f"Hotspot GP-200 apagado.{reconnected}",
            "remote": self.status(),
        }

    def status(self) -> dict:
        hs_active = is_hotspot_active()
        raw_ifaces = list_network_interfaces(hotspot_on=hs_active)
        interfaces: list[dict] = []
        for item in raw_ifaces:
            base_url = f"http://{item['ip']}:{self.port}/mobile"
            qr_url = f"{base_url}?pin={self.pin}"
            interfaces.append(
                {
                    **item,
                    "mobileUrl": base_url,
                    "qrUrl": qr_url,
                    "qrSvg": make_qr_svg(qr_url, size_px=196),
                }
            )

        primary = interfaces[0] if interfaces else None
        ip = primary["ip"] if primary else "127.0.0.1"
        base_url = primary["mobileUrl"] if primary else f"http://127.0.0.1:{self.port}/mobile"
        qr_url = primary["qrUrl"] if primary else f"{base_url}?pin={self.pin}"
        qr_svg = primary["qrSvg"] if primary else make_qr_svg(qr_url, size_px=196)

        hs_ssid = self.cfg.get("hotspotSsid", "GP200-Stage")
        hs_pass = self.cfg.get("hotspotPassword", "gp200-2026")
        wifi_qr_payload = f"WIFI:T:WPA;S:{hs_ssid};P:{hs_pass};;"
        hs_ip = next((x["ip"] for x in interfaces if x["kind"] == "hotspot"), "10.42.0.1")

        iface = get_wifi_iface()
        ufw_cmd = (
            f"sudo ufw allow from 192.168.0.0/16 to any port {self.port} proto tcp && "
            f"sudo ufw allow from 10.0.0.0/8 to any port {self.port} proto tcp && "
            f"sudo ufw allow from 172.16.0.0/12 to any port {self.port} proto tcp && "
            f"sudo ufw allow from 192.168.0.0/16 to any port 18421 proto udp && "
            f"sudo ufw allow from 10.0.0.0/8 to any port 18421 proto udp && "
            f"sudo ufw allow in on {iface} to any port 67 proto udp && "
            f"sudo ufw allow in on {iface} to any port 53"
        )

        return {
            "enabled": self.enabled,
            "pin": self.pin,
            "localIp": ip,
            "port": self.port,
            "mobileUrl": base_url,
            "qrUrl": qr_url,
            "qrSvg": qr_svg,
            "interfaces": interfaces,
            "hotspot": {
                "active": hs_active,
                "ssid": hs_ssid,
                "password": hs_pass,
                "ip": hs_ip,
                "url": f"http://{hs_ip}:{self.port}/mobile",
                "wifiQrSvg": make_qr_svg(wifi_qr_payload, size_px=172),
                "prevWifi": self.cfg.get("prevWifiConn") or "",
            },
            "ufwActive": is_ufw_active(),
            "ufwCmd": ufw_cmd,
        }
