# App audit: current status

**Last checked:** 2026-11-26 against `dev` (after #5).
The full original audit (2026-11-20, written against the old ImGui app and the `rcj-maze-sim` repo layout) is in
[archive/APP_AUDIT_2026-11.md](archive/APP_AUDIT_2026-11.md). Its numbering (`#1`–`#15`, `§2.1` …) is used below.

Verify an item against the code before acting on it. "Read" means checked by reading the code; "test" means a regression
test covers it.

## Open

| Item | Where | Notes |
|---|---|---|
| Large modules | `vision/genetic_evolver.py` (1,880 LOC), `core/robot_controller.py` (1,262), `render/pbr_renderer.py` (1,086), `core/maze_evaluator.py` (998), `core/maze_generator.py` (944) | Maintainability only; no behaviour bug attached |
| GL / e2e / perf only run locally | `.github/workflows/ci.yml` | CI runs web checks and non-GL Python tests; full `pytest`, Playwright and perf need a GPU |
| CNN export relies on the legacy TorchScript ONNX exporter | `src/rcj_sim/dataset/cnn_trainer.py` (`export_tiny_cnn_onnx`) | The dynamo exporter's models fail to load in `cv2.dnn` (Gemm shape error, torch 2.15 / OpenCV 5.1), so `dynamo=False` stays and its deprecation warning is muted for that call. Before torch removes it: pin torch, or post-process the graph. `tests/test_onnx_export_compat.py` guards cv2 loading |
| Maze checkpoint has no separate marker | `WEB_PARITY.md` G8 | Needs a rules decision and an asset format change |

### Performance items not re-measured
Startup 4K texture generation (§4.5), redundant PBR uniforms per cubemap pass (§4.7), and vision/training CPU churn
(§4.9) were never re-measured after the web migration. Use `npm --prefix web run perf` before working on them.

## Fixed

| Item | Evidence |
|---|---|
| #1 maze export `NameError` | `maze_data_to_rcjmaze_2027` takes `maze.settings` (`core/maze_generator.py`) |
| #2 alu posts fallback `NameError` | restructured around `has_glb` (`render/mesh_builder.py`) |
| #3 `cam_y` `UnboundLocalError` | assigned before the retry loops (`dataset/pose_sampler.py`) |
| #4 64×64 fake patch generated at 32×32 | `generate_grayscale_fake_patch(size, rng)` (`dataset/exporter_3d.py`) |
| #5 `fitEllipse` crash | size guard + `try/except` in Python and the C++ emitters (`vision/nodes/cognitive.py`, `contours.py`); test |
| #6 64×64 datasets downscaled on load | native size kept (`dataset/explorer.py`) |
| #7 5-class Fast 2D only 4 rings | `cog_idx` passed as `combo_idx` (`dataset/synth_2d.py`) |
| #8 CM5 `--w/--h`, `--v4l2` ignored | hub and C++ parser agree (`hardware/cm5_vision_hub.py`, `cm5/rcj_vision_stream.cpp`) |
| #9 cognitive rings 2× radius in C++ | `rx * 0.725f` (`vision/nodes/cognitive.py`); test |
| #10 left-cam victims gated by right wall | `detection_wall_ok(robot, cam)` (`core/sim_tick.py`) |
| #11 ONNX tester ignores `otsu` | sidecar `preprocess` applied (`dataset/cnn_trainer.py`) |
| #12 `rpicam-vid` stderr deadlock | `stderr=subprocess.DEVNULL` (`scripts/pi_libcamera_calib.py`) |
| #13 C++ detached client threads | client threads tracked and joined on exit (`cm5/rcj_vision_stream.cpp`) |
| #14 blocking `accept()`, no timeouts | `poll()` loop, `SO_RCVTIMEO` |
| #15 stale JPEG in `json` mode | `latest_jpeg.reset()`, `shared_ptr` |
| §2.1 `TrainState` races | `_lock` guards state (`dataset/cnn_trainer.py`) |
| §2.1 C++ `static` state | no `static` net/deque in generated code |
| §2.2 scene GPU leak on maze rebuild | old static items, victim textures and `_textures_to_release` are released on rebuild (`core/app_context.py`, `render/pbr_renderer.py`) |
| §2.2 fisheye FBO leak | `release()` on the rig (`render/fisheye_rig.py`) |
| §2.2 unbounded caches | LRU caps: `MAX_STUDIO_CACHE = 4` (`dataset/studio_scene.py`), 8 (`vision/nodes/undistort.py`) |
| §2.3 unquoted SSH commands | `shlex.quote` and `--` (`hardware/*`, `deploy.sh`) |
| §2.3 Pi `POST /system` unauthenticated | `--token` / `PI_CALIB_TOKEN`, `hmac.compare_digest`; `Content-Length` capped (`scripts/pi_libcamera_calib.py`); test |
| §2.3 Live API DoS, lock-held I/O, unbounded tiles | `Content-Length` cap, lock released before I/O, `discovered_tiles` ≤ 5,000 (`core/live_api.py`) |
| §2.3 dataset `append=True` corruption | `dataset.npz` rebuilt from `metadata.jsonl` |
| Web server auth | `--token` / `RCJ_TOKEN`: HMAC session cookie + Bearer, rate-limited (`server/auth.py`); test |
| §3 LED shadow texel size | shader uses `384.0` |
| §3 duplicate `invert` op | one registry entry |
| §3 pin-type / cycle validation | `VisionGraph.add_link` validates both |
| §3 preset `min_circ` | legacy key read as fallback, `SHADOWED_PARAMS` drops it on edit (`vision/graph_edit.py`); test |
| §3 `fill_holes` border | `copyMakeBorder` pad in C++ |
| §3 dead `max_aspect` filter | both bounds used |
| §3 `onnx_classifier` stale votes | `_vote_hist` cleared on `"NO ROI"` |
| §3 ops without C++ emitters | all 41 ops emit C++ |
| §3 YUV420 FPS double-count | `count_fps=False` in `_run_yuv420_vid_loop`; test |
| §4.3 CM5 hub short-lived TCP connections | `PersistentHttpClient` |
| §4.4 per-frame GPU readbacks | render on demand with signature gating (`docs/WEB_ARCHITECTURE.md` §5) |
| §2.1 CM5 hub `busy` / `status_msg` lock | `_run_bg` and task callbacks guard `busy`/`status_msg` with `state._lock` (`hardware/cm5_vision_hub.py`); test |
| §2.1 Pi calib `FisheyeParams` mutation | Web path (`server/robot_calib.py`) calibrates into a fresh `FisheyeParams` and applies via `engine.call`; `calibrate_and_apply_pi` stages into a local `FisheyeParams` (`hardware/pi_calib_hub.py`) |

Everything else in the original audit concerned the removed ImGui UI (`main.py` loop, `ui/`, `vision_ui.py`,
`file_browser.py`, dataset explorer textures) and no longer applies.
