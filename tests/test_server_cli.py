from __future__ import annotations

import os
from pathlib import Path

from rcj_sim.server.cli import _ensure_web_built, build_parser
from rcj_sim.server.engine import InputState


def test_input_state_wasd_and_arrows() -> None:
    inp = InputState()
    for key, expected_fwd, expected_turn in (
        ("w", 1.0, 0.0),
        ("s", -1.0, 0.0),
        ("a", 0.0, 1.0),
        ("d", 0.0, -1.0),
        ("arrowup", 1.0, 0.0),
        ("arrowdown", -1.0, 0.0),
        ("arrowleft", 0.0, 1.0),
        ("arrowright", 0.0, -1.0),
    ):
        inp.set_key(key, True)
        snap = inp.snapshot()
        assert snap.keys_held is True
        assert snap.fwd == expected_fwd
        assert snap.turn == expected_turn
        inp.set_key(key, False)
        assert inp.snapshot().keys_held is False


def test_cli_env_defaults(monkeypatch, tmp_path: Path) -> None:
    monkeypatch.setenv("RCJ_HOST", "0.0.0.0")
    monkeypatch.setenv("RCJ_PORT", "9090")
    monkeypatch.setenv("RCJ_GL", "egl")
    monkeypatch.setenv("RCJ_STATE_DIR", str(tmp_path / "state"))
    monkeypatch.setenv("RCJ_RUNS_DIR", str(tmp_path / "runs"))
    monkeypatch.setenv("RCJ_LIVE_API", "1")
    monkeypatch.setenv("RCJ_NO_BROWSER", "true")

    args = build_parser().parse_args([])
    assert args.host == "0.0.0.0"
    assert args.port == 9090
    assert args.gl == "egl"
    assert args.state_dir == tmp_path / "state"
    assert args.runs_dir == tmp_path / "runs"
    assert args.live_api is True
    assert args.no_browser is True


def test_ensure_web_built_behavior(monkeypatch, tmp_path: Path) -> None:
    wdir = tmp_path / "web"
    (wdir / "src").mkdir(parents=True)
    (wdir / "package.json").write_text("{}", encoding="utf-8")
    src_file = wdir / "src" / "main.tsx"
    src_file.write_text("// app", encoding="utf-8")

    calls: list[list[str]] = []
    monkeypatch.setattr("rcj_sim.server.cli.shutil.which", lambda _name: "/usr/bin/npm")
    monkeypatch.setattr("rcj_sim.server.cli.subprocess.run", lambda cmd, check=False: calls.append(list(cmd)))

    # --no-build skips everything
    _ensure_web_built(skip=True, web_dir=wdir)
    assert calls == []

    # Missing dist + missing node_modules -> runs ci then build
    _ensure_web_built(web_dir=wdir)
    assert calls == [
        ["/usr/bin/npm", "--prefix", str(wdir), "ci"],
        ["/usr/bin/npm", "--prefix", str(wdir), "run", "build"],
    ]

    # Create node_modules and fresh dist -> skips build
    calls.clear()
    (wdir / "node_modules").mkdir()
    dist_index = wdir / "dist" / "index.html"
    dist_index.parent.mkdir()
    dist_index.write_text("<html></html>", encoding="utf-8")
    os.utime(src_file, (1000, 1000))
    os.utime(wdir / "package.json", (1000, 1000))
    os.utime(dist_index, (2000, 2000))
    _ensure_web_built(web_dir=wdir)
    assert calls == []

    # Force rebuild even when up to date
    _ensure_web_built(force=True, web_dir=wdir)
    assert calls == [["/usr/bin/npm", "--prefix", str(wdir), "run", "build"]]

    # Stale dist (source newer than dist) -> triggers build
    calls.clear()
    os.utime(src_file, (3000, 3000))
    _ensure_web_built(web_dir=wdir)
    assert calls == [["/usr/bin/npm", "--prefix", str(wdir), "run", "build"]]
