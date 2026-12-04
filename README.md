<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/parallax-wordmark-dark.svg">
    <img alt="b.arallax" src="assets/brand/parallax-wordmark-light.svg" width="320">
  </picture>
</p>

<h3 align="center">3D simulator, vision studio and dual-fisheye platform for RoboCupJunior Rescue Maze 2027</h3>

<p align="center">
  <a href="https://github.com/moritzheinzle/b.arallax/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/moritzheinzle/b.arallax/actions/workflows/ci.yml/badge.svg?branch=dev"></a>
  <img alt="Python 3.13" src="https://img.shields.io/badge/python-3.13-3776AB?logo=python&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black">
  <img alt="C++20" src="https://img.shields.io/badge/C%2B%2B-20-00599C?logo=cplusplus&logoColor=white">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Platform Linux" src="https://img.shields.io/badge/platform-linux-10B981">
</p>

<p align="center">
  <img alt="Arena: robot in a 3D maze with fisheye cameras, ToF sensors and auto-exploration" src="docs/img/arena.png" width="900">
</p>

**b.arallax** is a simulation and vision/ML toolchain for the **RoboCupJunior Rescue Maze 2027** rules, targeting a Raspberry Pi CM5 robot with dual side-mounted 160° fisheye cameras. It covers the full loop from maze design and synthetic data generation through model training and vision-pipeline development to deployment on the robot.

## Architecture at a glance

b.arallax is a client-server application:

- **Backend (Python 3.13, FastAPI):** a dedicated engine thread owns the OpenGL context (ModernGL, EGL or a hidden GLFW window) and runs the physically based renderer, the robot simulation and the vision pipelines. Long-running work (training, dataset generation, evolution) runs as managed jobs. Clients talk to the backend through a REST API and one multiplexed WebSocket that also carries the binary camera streams.
- **Frontend (React 19, Vite, TypeScript):** a single-page studio served by the backend, usable from any modern browser on the same or a remote machine.
- **Robot side (C++20):** vision pipelines are exported as C++ and run in an on-robot streamer on the CM5, deployed and monitored over SSH and HTTP.

See [docs/WEB_ARCHITECTURE.md](docs/WEB_ARCHITECTURE.md) for the protocol and engine/job design.

## Highlights

- **Physically based camera simulation:** cubemap rendering with Cook-Torrance PBR, Poisson shadows and LED lighting, projected into a Kannala-Brandt fisheye (160°, 4:3), calibratable with real OpenCV fisheye data.
- **Autonomous robot model:** kinematics, ToF raycasts, PID control, frontier-BFS exploration, SLAM mapping and rule-conformant victim signaling, plus run evaluation and replay.
- **Maze tooling:** editor with validation against the 2027 rules, procedural generation, import and export ([format specification](RCJMAZE_2027_SPEC.md)).
- **Data and training:** synthetic datasets (fast 2D and 3D PBR), CNN training with live metrics, ONNX export.
- **Vision studio:** node-graph pipelines (OpenCV/ONNX), C++20 export for the CM5, and automated search for ROI pipelines (CGP + NSGA-II).
- **Robot integration:** deployment, telemetry, camera streams and calibration over SSH and HTTP; the integration is testable without hardware through a fake CM5.

<p align="center">
  <img alt="Maze: maze editor with rule validation" src="docs/img/maze.png" width="900">
</p>

## Documentation

- [User guide](docs/USER_GUIDE.md)
- [Architecture and protocol](docs/WEB_ARCHITECTURE.md)
- [Maze format specification](RCJMAZE_2027_SPEC.md)
- [Contributing](CONTRIBUTING.md) and [developer notes](CLAUDE.md)

## Quick start

```bash
git clone https://github.com/moritzheinzle/b.arallax.git && cd b.arallax
uv sync && npm --prefix web ci
uv run rcj-sim                   # starts the server, builds the UI if needed, opens http://127.0.0.1:8000
```

---

## 1. Installation

Requirements: Linux with OpenGL 3.3 Core (or EGL for headless operation), [`uv`](https://docs.astral.sh/uv/) and Node.js with `npm` (only needed to build the web UI).

```bash
uv sync                          # Python dependencies into .venv
npm --prefix web ci              # web dependencies
```

`uv run rcj-sim` builds `web/dist` automatically on startup if it is missing or stale (skip with `--no-build` or `RCJ_NO_BUILD`). You can also build manually with `npm --prefix web run build`. The wheel already ships `web/dist`.

---

## 2. Running

```bash
uv run rcj-sim                   # start the server and open the browser
uv run rcj-sim --no-browser      # start the server only
uv run rcj-sim-web               # alias for the same server
```

By default the server listens on `http://127.0.0.1:8000`. The last loaded maze is remembered (otherwise `assets/sample_maze.json`).

Options (as of X1/#89; `uv run rcj-sim --help` shows the current list, `--no-browser` is the only addition compared to `rcj-sim-web`):

| Option | Meaning |
|---|---|
| `--maze PATH` | Load a maze (`.rcjmaze.json` or v1.0 `.json`), e.g. `assets/practice-2027.rcjmaze.json` |
| `--calib PATH` | Load an OpenCV fisheye calibration (JSON) |
| `--host HOST` | Bind address, default `127.0.0.1` (see section 3) |
| `--port N` | Port, default `8000`; `0` picks a free port |
| `--gl auto\|egl\|glfw` | GL backend; `egl` needs no display |
| `--state-dir PATH` | Settings and state, default `.rcj/` |
| `--runs-dir PATH` | Experiment runs, default `runs/` |
| `--live-api` | additionally serve the Live HTTP API on `127.0.0.1:8765` (off by default) |
| `--live-api-port N` | Live API port (`0` = free) |
| `--token TOKEN` | API/WebSocket token for Bearer/session-cookie authentication (or `RCJ_TOKEN`) |
| `--dev` | enable developer endpoints (demo jobs) |
| `--no-browser` | do not open the browser automatically |
| `--no-build` | skip the automatic check and build of the web UI |

---

## 3. Remote access

By default the server binds only to `127.0.0.1` and is therefore not reachable from other machines. The recommended approach is an SSH port forward; the server stays on loopback:

```bash
# on the machine with the GPU/simulator
uv run rcj-sim --no-browser --gl egl
# on the laptop
ssh -L 8000:127.0.0.1:8000 user@simulator-host
# then in the laptop browser: http://127.0.0.1:8000
```

`--host 0.0.0.0` (or any other non-loopback address) exposes the server to the whole network. **There is no authentication by default**: set `--token TOKEN` (or `RCJ_TOKEN`) to enable HMAC session-cookie and Bearer-token authentication with rate limiting (`src/rcj_sim/server/auth.py`). HTTPS is not built in; for untrusted networks an SSH port forward or a TLS reverse proxy remains recommended.

The Live HTTP API (`--live-api`) only ever listens on `127.0.0.1`.

---

## 4. Development

```bash
uv run rcj-sim --no-browser      # terminal 1: server on :8000
npm --prefix web run dev         # terminal 2: Vite dev server with hot reload (proxies /api and /ws to :8000)
npm --prefix web run check       # tsc + oxlint + vitest
npm --prefix web run gen:api     # regenerate API types (after every change to server models or routes)
```

Never edit the generated files `web/src/api/openapi.json` and `schema.d.ts` by hand; `tests/test_openapi_drift.py` enforces this. More commands (Playwright, screenshots) are in [CLAUDE.md](CLAUDE.md).

---

## 5. The seven sections

The studio UI is organized into seven sections. The left navigation switches with the keys `1` to `7`, `Ctrl+K` opens the command palette, `?` the shortcut overview. The backtick key (`` ` ``) toggles drive mode: while it is on, WASD and the arrow keys steer the robot in every section (not while typing and not while a dialog is open), and a small dock shows camera and pose.

1. **Arena** (`1`): drive the robot through the 3D maze (WASD), auto-exploration, fisheye cameras with detections, light and lens, evaluation and replay.
2. **Maze** (`2`): draw mazes, validate them against the 2027 rules, generate, import and export.
3. **Data** (`3`): capture victims in the studio, generate, browse and clean up Fast 2D and 3D PBR datasets.
4. **Train** (`4`): train CNNs with live curves and confusion matrix, test the ONNX export.
5. **Vision** (`5`): view node-graph pipelines (OpenCV/ONNX) live, export them as C++ and search for ROI pipelines via evolution.
6. **Runs** (`6`): view and compare all evaluation, training, evolution and dataset runs.
7. **Robot** (`7`): connect the CM5, deploy models, view telemetry and cameras, calibrate, control power.

Further background: [RCJMAZE_2027_SPEC.md](RCJMAZE_2027_SPEC.md) (maze format), [docs/EVOLUTION_BACKEND.md](docs/EVOLUTION_BACKEND.md), [docs/WEB_PARITY.md](docs/WEB_PARITY.md).

---

## 6. Robot safety

- The server starts **without a configured robot** (empty host). Nothing connects until you enter a host in the Robot section yourself and actively connect.
- Actions that change the robot (deploy, streamer, calibration) only run on your click. Power actions (reboot, shutdown) require explicit confirmation: the server first returns a one-time, short-lived token, and only the second request performs the action.
- This documentation and its tests have **not been verified against real hardware**. The automated tests use a fake CM5 and recording fake `ssh`/`scp` on `127.0.0.1` only. Try deploy and power actions with caution first, on a device whose loss is not critical.
- The calibration service `scripts/pi_libcamera_calib.py` on the Pi defaults to `--bind 0.0.0.0`; `--token` (or `PI_CALIB_TOKEN`) protects `POST /system` via a Bearer/`X-Auth-Token` header. Run it without a token only in a trusted network.

---

## 7. Tests

```bash
uv run pytest -q                 # Python tests, need a GL context (EGL or GLFW window)
npm --prefix web run check       # tsc, oxlint, vitest
cd web && npx playwright test    # end-to-end against a real server (localhost only)
```

---

## 8. Project structure

```text
src/rcj_sim/
├── main.py       # CLI entry point (rcj-sim)
├── server/       # FastAPI app, engine thread, WebSocket, streams, jobs, settings, runs
├── core/         # UI-free domain logic: maze schema/generator, robot, evaluator, AppContext
├── render/       # PBR renderer, fisheye rig, meshes, textures, GLSL
├── vision/       # node-graph pipeline, registry, C++ export, presets
├── evolution/    # ROI pipeline evolution (CGP+NSGA-II, random baseline)
├── dataset/      # synthetic data (2D/3D), CNN training
└── hardware/     # CM5 clients (SSH + HTTP), calibration
web/              # React/Vite UI (src/app, ds, features, lib, ws, api)
assets/           # sample mazes, vision pipelines, models, textures
cm5/              # C++ streamer for the robot (pipeline.hpp is generated)
docs/             # architecture, audit, plans
```

---

## 9. Origin and related projects

b.arallax continues the work of [robocupJunior-viz](https://github.com/moritzheinzle/robocupJunior-viz) (3D PBR simulator, dual 160° fisheye rig and OpenCV vision lab).

The repository is currently private; the link only works with access.

---

## 10. License

MIT, see [LICENSE](LICENSE).
