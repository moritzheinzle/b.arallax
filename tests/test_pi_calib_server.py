"""Unit tests for ``scripts/pi_libcamera_calib.py`` server hardening and FPS accounting."""

from __future__ import annotations

import argparse
import importlib.util
import json
import threading
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path


def _load_pi_calib_module():
    path = Path(__file__).resolve().parents[1] / "scripts" / "pi_libcamera_calib.py"
    spec = importlib.util.spec_from_file_location("pi_libcamera_calib", path)
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _make_args(**overrides) -> argparse.Namespace:
    defaults = {
        "camera": 0,
        "width": 640,
        "height": 480,
        "fps": 15,
        "format": "yuv420",
        "cols": 9,
        "rows": 6,
        "square_mm": 25.0,
        "model": "fisheye",
        "board_dir": "calib_boards",
        "out": "fisheye_calib.json",
        "input_dir": "",
        "token": "",
    }
    defaults.update(overrides)
    return argparse.Namespace(**defaults)


def test_publish_jpeg_count_fps_flag(tmp_path: Path) -> None:
    mod = _load_pi_calib_module()
    st = mod._PiCalibServerState(_make_args(board_dir=str(tmp_path / "boards"), out=str(tmp_path / "out.json")))
    assert st._fps_count == 0
    st._publish_jpeg(b"", count_fps=False)
    assert st._fps_count == 0
    st._publish_jpeg(b"", count_fps=True)
    assert st._fps_count == 1


def test_pi_calib_server_system_token_and_content_length(tmp_path: Path) -> None:
    mod = _load_pi_calib_module()
    st = mod._PiCalibServerState(
        _make_args(board_dir=str(tmp_path / "boards"), out=str(tmp_path / "out.json"), token="secret-tok")
    )
    server = ThreadingHTTPServer(("127.0.0.1", 0), mod._make_calib_handler(st))
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        def _post(path: str, body: dict, headers: dict[str, str] | None = None) -> tuple[int, dict]:
            req = urllib.request.Request(
                f"{base}{path}",
                data=json.dumps(body).encode("utf-8"),
                headers={"Content-Type": "application/json", **(headers or {})},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=2.0) as resp:
                    return resp.status, json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as err:
                return err.code, json.loads(err.read().decode("utf-8"))

        # Missing or wrong token on /system -> 401
        code, payload = _post("/system", {"action": "restart_stream"})
        assert code == 401 and payload["ok"] is False

        code, _ = _post("/system", {"action": "restart_stream"}, {"Authorization": "Bearer wrong"})
        assert code == 401

        # Valid Bearer token -> 200
        code, payload = _post("/system", {"action": "restart_stream"}, {"Authorization": "Bearer secret-tok"})
        assert code == 200 and payload == {"ok": True, "action": "restart_stream"}
        assert st._cfg_dirty is True

        # Valid X-Auth-Token -> 200
        st._cfg_dirty = False
        code, payload = _post("/system", {"action": "restart_stream"}, {"X-Auth-Token": "secret-tok"})
        assert code == 200 and st._cfg_dirty is True

        # Invalid Content-Length -> 400; oversized Content-Length -> 413
        import socket

        with socket.create_connection(("127.0.0.1", server.server_address[1]), timeout=2.0) as sock:
            sock.sendall(b"POST /config HTTP/1.1\r\nHost: localhost\r\nContent-Length: nope\r\n\r\n")
            resp = sock.recv(4096).decode("utf-8", errors="ignore")
            assert "400" in resp.splitlines()[0]

        with socket.create_connection(("127.0.0.1", server.server_address[1]), timeout=2.0) as sock:
            sock.sendall(b"POST /config HTTP/1.1\r\nHost: localhost\r\nContent-Length: 2097152\r\n\r\n")
            resp = sock.recv(4096).decode("utf-8", errors="ignore")
            assert "413" in resp.splitlines()[0]
    finally:
        server.shutdown()
        server.server_close()
