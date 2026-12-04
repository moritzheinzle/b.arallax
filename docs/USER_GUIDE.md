# b.arallax User Guide

This guide walks through b.arallax from installation to deploying a vision pipeline on the robot. For the architecture and protocol see [WEB_ARCHITECTURE.md](WEB_ARCHITECTURE.md); for the maze file format see [RCJMAZE_2027_SPEC.md](../RCJMAZE_2027_SPEC.md).

**Contents**

1. [Requirements and installation](#1-requirements-and-installation)
2. [Starting the app](#2-starting-the-app)
3. [The interface](#3-the-interface)
4. [Arena](#4-arena)
5. [Maze](#5-maze)
6. [Data](#6-data)
7. [Train](#7-train)
8. [Vision](#8-vision)
9. [Runs](#9-runs)
10. [Robot](#10-robot)
11. [A typical workflow](#11-a-typical-workflow)
12. [Settings, files and storage](#12-settings-files-and-storage)
13. [Remote access and security](#13-remote-access-and-security)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Requirements and installation

- Linux with OpenGL 3.3 Core, or EGL for headless machines without a display
- [`uv`](https://docs.astral.sh/uv/) (installs Python and the dependencies)
- Node.js with `npm` (only needed to build the web interface from a checkout)
- Optional: an NVIDIA/AMD GPU for high frame rates and CNN training

```bash
git clone https://github.com/moritzheinzle/b.arallax.git
cd b.arallax
uv sync                  # Python dependencies into .venv
npm --prefix web ci      # web dependencies
```

You do not need to build the interface by hand: `uv run rcj-sim` builds `web/dist` on startup when it is missing or out of date (skip this with `--no-build` or `RCJ_NO_BUILD`). The manual command is `npm --prefix web run build`.

## 2. Starting the app

```bash
uv run rcj-sim                   # start the server and open the browser
uv run rcj-sim --no-browser      # start the server only
```

The server listens on `http://127.0.0.1:8000`. The most recently loaded maze is remembered; on the first start `assets/sample_maze.json` is used.

| Option | Meaning |
|---|---|
| `--maze PATH` | load a maze (`.rcjmaze.json` or v1.0 `.json`), for example `assets/practice-2027.rcjmaze.json` |
| `--calib PATH` | load an OpenCV fisheye calibration (JSON) |
| `--host HOST` / `--port N` | bind address and port (default `127.0.0.1:8000`; port `0` picks a free one) |
| `--gl auto\|egl\|glfw` | GL backend; `egl` needs no display, `glfw` uses a hidden window |
| `--state-dir PATH` | settings and state (default `.rcj/`) |
| `--runs-dir PATH` | experiment runs (default `runs/`) |
| `--live-api`, `--live-api-port N` | additionally serve the Live HTTP API on `127.0.0.1:8765` |
| `--token TOKEN` | require a token (also `RCJ_TOKEN`), see [section 13](#13-remote-access-and-security) |
| `--no-browser`, `--no-build`, `--dev` | skip opening the browser, skip the UI build check, enable developer endpoints |

`uv run rcj-sim --help` always shows the current list.

## 3. The interface

![Arena](img/arena.png)

- **Rail (left):** the seven sections. Press `1` to `7` to switch.
- **Header:** the section name, the pipeline status (Sim, Data, Train, Eval, Deploy) and the command palette.
- **Status bar (bottom):** connection state, robot state, background jobs and frame timings.
- **Jobs tray:** every background job (dataset generation, training, evolution, evaluation) with progress and cancel.
- **Themes:** light and dark, switchable in the rail or in Settings.

### Keyboard

| Key | Action |
|---|---|
| `1` – `7` | switch section |
| `Ctrl+K` | command palette (every command, with its shortcut) |
| `?` | shortcut cheat sheet |
| `` ` `` | global drive mode: WASD and arrow keys steer the robot in any section (not while typing or with a dialog open) |

Each section adds its own shortcuts; they appear next to the commands in the palette. All sections are fully usable with the keyboard.

## 4. Arena

Drive the robot through the 3D maze and watch what its two cameras see.

- **Views:** 3D, 2D map or split (`Alt+1`, `Alt+2`, `Alt+3`). In 3D, drag to orbit, right-drag to pan, scroll to zoom.
- **Driving:** WASD or arrow keys. `Space` toggles **auto-explore**, `R` resets the robot to the spawn tile.
- **Cameras:** the left and right 160° fisheye views are shown below the scene (`C` shows or hides them) with detections drawn over them.
- **Inspector tabs:**
  - *Drive*: status, coverage, victims mapped and reported, ToF sensor readings, manual and automatic speed, overlays (ToF rays, SLAM map, follow camera) and victim signaling (stand and blink).
  - *Scene*: scene settings.
  - *Lights*: overhead diffusers and robot LEDs.
  - *Lens*: fisheye parameters (Kannala-Brandt); load a real calibration with `--calib` or on the Robot page.
- **Evaluation and replay:** `E` opens the evaluation drawer. It runs the robot on the maze, scores coverage and victims, and records the run so it can be replayed and found again under [Runs](#9-runs).

## 5. Maze

![Maze editor](img/maze.png)

A 2D editor for RoboCupJunior Rescue Maze 2027 mazes, with several floors.

- **Tools** (left): select, tiles, paint surfaces, victims, checkpoints, start and more. Click a tile or drag a box to select it and set its properties in the inspector.
- **Floors:** switch with `PageUp` / `PageDown`, add or remove with the `+` and `−` buttons.
- **Validation:** `Shift+V` checks the maze against the 2027 rules; errors and warnings are listed in the inspector.
- **Generate:** `G` opens the maze generator.
- **Open / Save:** `Ctrl+S` saves; the Open menu loads mazes from the maze folder or from a file. Mazes use the format described in [RCJMAZE_2027_SPEC.md](../RCJMAZE_2027_SPEC.md).
- **Apply to 3D:** `Ctrl+Enter` sends the maze to the Arena; *Auto-apply* does so on every change.
- Undo with `Ctrl+Z`, redo with `Ctrl+Shift+Z`, `0` fits the maze to the view.

## 6. Data

Generates labelled victim images for training.

1. **Victim studio:** place a victim in a studio scene and capture views (`N`). Camera pose, lighting and variance settings control how much each capture varies.
2. **Generate:** two generators are available. *Fast 2D* composes synthetic images quickly without the 3D renderer; *3D PBR* renders each sample through the real fisheye pipeline. Generation runs as a background job.
3. **Explore and clean:** browse a dataset as a grid, filter, relabel and delete samples.

Datasets are written to `datasets/` (not tracked by git).

## 7. Train

Trains a CNN on a dataset and exports it to ONNX.

- Choose the dataset and training settings, then start training (the command palette lists the shortcut). Loss and accuracy curves and the confusion matrix update live; a training run can be cancelled at any time.
- The **tester** runs the exported ONNX model on single images, including a perturbation pad to check how robust it is against noise and distortion.
- Finished runs are saved under [Runs](#9-runs); trained models go to `models/`.

Training uses PyTorch and runs in its own process. It uses the GPU if one is available.

## 8. Vision

Build image-processing pipelines as a graph of nodes (OpenCV operations and ONNX models) and see the result live.

- **Graph:** add nodes with `A`, connect ports, select and delete, duplicate, bypass or fit the graph to the view. Every node shows its timing; click a node to preview its output and edit its parameters.
- **Source:** pick what the pipeline runs on: the simulator's cameras, a dataset sample, the robot's cameras, or frames you POST to the Live API (`--live-api`). Sources that are not available say why.
- **Tabs:** keep several prototypes side by side.
- **Presets:** load or save pipelines. Examples live in `assets/vision_pipelines/`.
- **C++ export:** converts the graph to `pipeline.hpp` for the on-robot streamer `cm5/rcj_vision_stream.cpp`.
- **Evolve:** searches ROI pipelines automatically with CGP and NSGA-II. Build a benchmark from a dataset, start the evolution, then inspect candidates, follow the champion and open or export a candidate as a new tab, as C++ or as a saved pipeline. Backends are described in [EVOLUTION_BACKEND.md](EVOLUTION_BACKEND.md).
- **Deploy:** sends the pipeline to the connected robot.

## 9. Runs

Every evaluation, training, evolution, dataset and deploy run is stored with its configuration, metrics and artifacts in `runs/<timestamp>_<kind>_<id>/`.

- Search by id, name, notes or tags and filter by kind and status.
- Open a run to see its details; tick several runs and **Compare** them side by side.
- **Benchmark** shows a matrix across runs.
- Navigate with the arrow keys, `Space` to tick, `Enter` to open and `C` to compare.

## 10. Robot

Connects to the Raspberry Pi CM5 robot. The connection is defined once and used by every action on this page.

- **Connect:** enter the host of the robot and connect. Nothing is contacted before you do this.
- **Deploy center:** ship an ONNX model and the compiled vision pipeline, and manage the streamer on the robot.
- **Stream and telemetry:** see the robot's cameras, state and map mirrored in the app.
- **Calibration:** calibrate the fisheye cameras with a checkerboard (boards in `calib_boards/`). The calibration service runs on the Pi (`scripts/pi_libcamera_calib.py`).
- **Power:** reboot and shutdown ask for confirmation twice, because the server first hands out a short-lived token that the second request has to present.

> **Note:** the tests run against a fake CM5 on `127.0.0.1`, not against real hardware. Try deploys and power actions first on a device whose loss is not critical.

## 11. A typical workflow

1. **Maze:** open or generate a maze, validate it, apply it to 3D.
2. **Arena:** drive or auto-explore, check the camera views, adjust lights and lens.
3. **Data:** capture victims and generate a 3D PBR dataset.
4. **Train:** train a CNN, check the confusion matrix, export to ONNX.
5. **Vision:** build or evolve a pipeline that uses the model, preview it on the simulated cameras.
6. **Arena / Runs:** evaluate the pipeline and compare runs.
7. **Robot:** export to C++, deploy to the CM5 and verify on the real cameras.

The header's pipeline status (Sim, Data, Train, Eval, Deploy) shows where you are and offers the next step.

## 12. Settings, files and storage

Settings are stored in `.rcj/settings.json` and can be changed in the Settings dialog. A damaged settings file is backed up as `settings.json.bak` and replaced by defaults.

| Path | Content |
|---|---|
| `assets/` | sample mazes, vision pipelines, models, textures, brand assets |
| `configs/victim_presets/` | victim presets |
| `datasets/` | generated datasets (git-ignored) |
| `models/` | trained models and presets |
| `runs/` | experiment runs (git-ignored) |
| `.rcj/` | settings and server state (git-ignored) |
| `.cache/` | tessellated profiles and texture caches (git-ignored) |

## 13. Remote access and security

By default the server only listens on `127.0.0.1` and cannot be reached from other machines. The recommended way to use a remote GPU machine is an SSH port forward:

```bash
# on the machine with the GPU
uv run rcj-sim --no-browser --gl egl
# on your laptop
ssh -L 8000:127.0.0.1:8000 user@simulator-host
# then open http://127.0.0.1:8000 in the laptop's browser
```

`--host 0.0.0.0` exposes the server to the whole network. **There is no authentication by default.** Set `--token TOKEN` (or `RCJ_TOKEN`) to enable bearer-token and session-cookie authentication with rate limiting. HTTPS is not built in; on untrusted networks use an SSH forward or a TLS reverse proxy. The Live HTTP API only ever listens on `127.0.0.1`.

The calibration service on the Pi binds `0.0.0.0` by default. Protect it with `--token` (or `PI_CALIB_TOKEN`) unless the network is trusted.

## 14. Troubleshooting

| Symptom | What to try |
|---|---|
| The page shows only an API, no interface | `web/dist` is missing. Start without `--no-build`, or run `npm --prefix web run build`. |
| `rcj-sim` fails to create a GL context | On a machine without a display use `--gl egl`; with a display try `--gl glfw`. |
| Low frame rate | Use a machine with a discrete GPU; install `libjpeg-turbo` so PyTurboJPEG is used for encoding; check the frame timings in the status bar. |
| Cannot reach the server from another machine | The server binds `127.0.0.1` by default. Use an SSH forward (section 13). |
| Robot connection fails | Check the host, that the streamer is running on the Pi, and that nothing blocks the ports. |

Found a bug or have an idea? Please [open an issue](https://github.com/moritzheinzle/b.arallax/issues). Contributions are described in [CONTRIBUTING.md](../CONTRIBUTING.md).
