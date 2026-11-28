"""Native Bluetooth RFCOMM (SPP) + UDP LAN Auto-Discovery bridge for Android <-> Linux GP-200 Mod Studio."""
import json
import os
import socket
import threading
import urllib.error
import urllib.request

SPP_UUID = "00001101-0000-1000-8000-00805f9b34fb"
RFCOMM_CHANNEL = 14
DISCOVERY_UDP_PORT = 18421

_PROFILE1_XML = """
<node>
  <interface name="org.bluez.Profile1">
    <method name="Release"/>
    <method name="NewConnection">
      <arg name="device" type="o" direction="in"/>
      <arg name="fd" type="h" direction="in"/>
      <arg name="fd_properties" type="a{sv}" direction="in"/>
    </method>
    <method name="RequestDisconnection">
      <arg name="device" type="o" direction="in"/>
    </method>
  </interface>
</node>
"""


class BtDiscoveryBridge:
    """Runs two lightweight background listeners alongside app.py:
    1. UDP port 18421: instant LAN auto-discovery for Android on Wi-Fi.
    2. BlueZ SPP RFCOMM (UUID 00001101-..., ch 14): direct Bluetooth JSON-RPC tunnel to local HTTP API.
    """

    def __init__(self, http_port: int, remote_mgr):
        self.http_port = http_port
        self.remote = remote_mgr
        self.bt_active = False
        self.bt_error = ""
        self.bt_clients = 0
        self._lock = threading.Lock()
        self._stop = threading.Event()

    def start(self):
        threading.Thread(target=self._udp_discovery_loop, name="gp200-udp-disc", daemon=True).start()
        threading.Thread(target=self._bt_dbus_loop, name="gp200-bt-spp", daemon=True).start()

    def info(self) -> dict:
        return {
            "sppActive": self.bt_active,
            "sppUuid": SPP_UUID,
            "rfcommChannel": RFCOMM_CHANNEL,
            "connectedClients": self.bt_clients,
            "discoveryUdpPort": DISCOVERY_UDP_PORT,
            "error": self.bt_error,
        }

    # ---------- 1. UDP LAN AUTO-DISCOVERY ----------
    def _udp_discovery_loop(self):
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
            sock.bind(("0.0.0.0", DISCOVERY_UDP_PORT))
            sock.settimeout(2.0)
        except Exception:
            return

        hostname = socket.gethostname()
        while not self._stop.is_set():
            try:
                data, addr = sock.recvfrom(512)
            except socket.timeout:
                continue
            except Exception:
                break
            if not data or b"GP200_DISCOVER" not in data:
                continue
            try:
                st = self.remote.status()
                reply = json.dumps(
                    {
                        "app": "gp200-mod-studio",
                        "name": hostname,
                        "port": self.http_port,
                        "enabled": st.get("enabled", False),
                        "ips": [x["ip"] for x in st.get("interfaces", [])],
                    },
                    ensure_ascii=False,
                ).encode("utf-8")
                sock.sendto(reply, addr)
            except Exception:
                pass

    # ---------- 2. BLUEZ D-BUS SPP SERVER ----------
    def _bt_dbus_loop(self):
        try:
            from gi.repository import Gio, GLib
        except Exception as e:
            self.bt_error = f"gi unavailable: {e}"
            return

        try:
            bus = Gio.bus_get_sync(Gio.BusType.SYSTEM, None)
            node_info = Gio.DBusNodeInfo.new_for_xml(_PROFILE1_XML)
            iface_info = node_info.interfaces[0]
            obj_path = "/com/gp200/modstudio/spp"

            def on_method_call(conn, sender, path, iface, method, params, invocation):
                if method == "NewConnection":
                    dev_path = params.get_child_value(0).get_string()
                    fd_idx = params.get_child_value(1).get_handle()
                    fd_list = invocation.get_message().get_unix_fd_list()
                    if fd_list is not None:
                        raw_fd = fd_list.get(fd_idx)
                        dup_fd = os.dup(raw_fd)
                        threading.Thread(
                            target=self._handle_bt_client,
                            args=(dup_fd, dev_path),
                            name="gp200-bt-client",
                            daemon=True,
                        ).start()
                    invocation.return_value(None)
                else:
                    invocation.return_value(None)

            bus.register_object(obj_path, iface_info, on_method_call, None, None)
            bus.call_sync(
                "org.bluez",
                "/org/bluez",
                "org.bluez.ProfileManager1",
                "RegisterProfile",
                GLib.Variant(
                    "(osa{sv})",
                    (
                        obj_path,
                        SPP_UUID,
                        {
                            "Role": GLib.Variant("s", "server"),
                            "Name": GLib.Variant("s", "GP-200 Mod Studio"),
                            "AutoConnect": GLib.Variant("b", True),
                            "RequireAuthentication": GLib.Variant("b", False),
                            "RequireAuthorization": GLib.Variant("b", False),
                        },
                    ),
                ),
                None,
                Gio.DBusCallFlags.NONE,
                4000,
                None,
            )
            self.bt_active = True
            self.bt_error = ""
            loop = GLib.MainLoop()
            loop.run()
        except Exception as e:
            self.bt_active = False
            self.bt_error = str(e)

    def _forward_to_local_http(self, req_obj: dict) -> dict:
        req_id = req_obj.get("id")
        method = str(req_obj.get("method") or "GET").upper()
        path = str(req_obj.get("path") or "/api/health")
        pin = str(req_obj.get("pin") or "").strip()
        body = req_obj.get("body")

        if not path.startswith("/api/"):
            return {"id": req_id, "status": 403, "data": {"error": "Ruta no permitida por Bluetooth."}}

        if not self.remote.enabled:
            return {"id": req_id, "status": 403, "data": {"error": "Control Móvil desactivado en el editor de PC."}}

        if path != "/api/remote/auth" and not self.remote.verify_pin(pin):
            return {"id": req_id, "status": 401, "data": {"error": "PIN inválido o requerido", "pinRequired": True}}

        url = f"http://127.0.0.1:{self.http_port}{path}"
        data_bytes = json.dumps(body).encode("utf-8") if (method == "POST" and body is not None) else (b"{}" if method == "POST" else None)
        headers = {"Content-Type": "application/json", "X-GP200-Pin": pin}
        req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                return {"id": req_id, "status": resp.status, "data": json.loads(raw)}
        except urllib.error.HTTPError as he:
            raw = he.read().decode("utf-8", errors="replace")
            try:
                parsed = json.loads(raw)
            except Exception:
                parsed = {"error": raw or f"HTTP {he.code}"}
            return {"id": req_id, "status": he.code, "data": parsed}
        except Exception as e:
            return {"id": req_id, "status": 500, "data": {"error": str(e)}}

    def _handle_bt_client(self, fd: int, dev_path: str):
        with self._lock:
            self.bt_clients += 1
        sock = None
        try:
            sock = socket.fromfd(fd, socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
            os.close(fd)
            fd = -1
            sock.settimeout(60.0)
            buf = b""
            while not self._stop.is_set():
                try:
                    chunk = sock.recv(4096)
                except socket.timeout:
                    continue
                if not chunk:
                    break
                buf += chunk
                if len(buf) > 4 * 1024 * 1024:
                    buf = b""
                    continue
                while b"\n" in buf:
                    line, buf = buf.split(b"\n", 1)
                    line = line.strip()
                    if not line:
                        continue
                    try:
                        req_obj = json.loads(line.decode("utf-8"))
                        resp_obj = self._forward_to_local_http(req_obj)
                    except Exception as e:
                        resp_obj = {"id": None, "status": 400, "data": {"error": str(e)}}
                    out = (json.dumps(resp_obj, ensure_ascii=False) + "\n").encode("utf-8")
                    sock.sendall(out)
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            if sock is not None:
                try:
                    sock.close()
                except Exception:
                    pass
            elif fd >= 0:
                try:
                    os.close(fd)
                except Exception:
                    pass
            with self._lock:
                self.bt_clients = max(0, self.bt_clients - 1)
