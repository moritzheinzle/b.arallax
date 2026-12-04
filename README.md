<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/parallax-wordmark-dark.svg">
    <img alt="b.arallax" src="assets/brand/parallax-wordmark-light.svg" width="320">
  </picture>
</p>

<h3 align="center">3D-Simulator, Vision-Studio und Dual-Fisheye-Plattform für das RoboCupJunior Rescue Maze 2027</h3>

<p align="center">
  <a href="https://github.com/moritzheinzle/b.arallax/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/moritzheinzle/b.arallax/actions/workflows/ci.yml/badge.svg?branch=dev"></a>
  <img alt="Python 3.13" src="https://img.shields.io/badge/python-3.13-3776AB?logo=python&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black">
  <img alt="C++20" src="https://img.shields.io/badge/C%2B%2B-20-00599C?logo=cplusplus&logoColor=white">
  <img alt="Lizenz MIT" src="https://img.shields.io/badge/lizenz-MIT-blue">
  <img alt="Plattform Linux" src="https://img.shields.io/badge/plattform-linux-10B981">
</p>

<p align="center">
  <img alt="Arena: Roboter im 3D-Labyrinth mit Fisheye-Kameras, ToF-Sensoren und Auto-Exploration" src="docs/img/arena.png" width="900">
</p>

**b.arallax** ist eine Linux-Simulations- und Vision-Plattform für das **RoboCupJunior Rescue Maze 2027** Regelwerk. Der Simulator rendert die Dual-160°-Fisheye-Kameras eines Raspberry Pi CM5 Roboters (PBR-Beleuchtung, Materialphysik, ToF/PID-Autonavigation). Darauf aufbauend gibt es ein Studio für Labyrinthe, Datensätze, CNN-Training, Vision-Pipelines (OpenCV/ONNX, C++20-Export für den CM5) und die Roboter-Anbindung. Alles läuft im Browser.

## Highlights

- **Realistische Kameras:** Cubemap-Rendering mit Cook-Torrance-PBR, Poisson-Schatten und LED-Beleuchtung, projiziert in ein Kannala-Brandt-Fisheye (160°, 4:3), kalibrierbar mit echten OpenCV-Fisheye-Daten.
- **Autonomer Roboter:** Kinematik, ToF-Raycasts, PID, Frontier-BFS-Exploration, SLAM-Karte und Opfer-Signalisierung nach Regelwerk, dazu Evaluation und Replay.
- **Labyrinth-Editor:** zeichnen, gegen die 2027-Regeln prüfen, generieren, importieren und exportieren ([Format-Spezifikation](RCJMAZE_2027_SPEC.md)).
- **Daten und Training:** synthetische Datensätze (Fast 2D und 3D-PBR), CNN-Training mit Live-Kurven, ONNX-Export.
- **Vision-Studio:** Node-Graph-Pipelines (OpenCV/ONNX), Export als C++20 für den CM5 und Evolution von ROI-Pipelines (CGP + NSGA-II).
- **Roboter-Anbindung:** Deploy, Telemetrie, Kamera-Streams und Kalibrierung über SSH und HTTP, ohne Hardware per Fake-CM5 testbar.

<p align="center">
  <img alt="Maze: Labyrinth-Editor mit Regelprüfung" src="docs/img/maze.png" width="900">
</p>

Ausführliche Anleitung (englisch): [docs/USER_GUIDE.md](docs/USER_GUIDE.md). Architektur und Protokoll: [docs/WEB_ARCHITECTURE.md](docs/WEB_ARCHITECTURE.md). Hinweise für Entwickler und Agenten: [CLAUDE.md](CLAUDE.md), Beitragen: [CONTRIBUTING.md](CONTRIBUTING.md).

## Schnellstart

```bash
git clone https://github.com/moritzheinzle/b.arallax.git && cd b.arallax
uv sync && npm --prefix web ci
uv run rcj-sim                   # baut bei Bedarf die Oberfläche und öffnet http://127.0.0.1:8000
```

---

## 1. Installation

Voraussetzungen: Linux mit OpenGL 3.3 Core (oder EGL für den Betrieb ohne Display), [`uv`](https://docs.astral.sh/uv/) und Node.js mit `npm` (nur zum Bauen der Weboberfläche).

```bash
uv sync                          # Python-Abhängigkeiten in .venv
npm --prefix web ci              # Web-Abhängigkeiten
```

`uv run rcj-sim` baut `web/dist` beim Start automatisch, wenn es fehlt oder veraltet ist (überspringen mit `--no-build` oder `RCJ_NO_BUILD`). Manuell geht es mit `npm --prefix web run build`. Das Wheel enthält `web/dist` bereits.

---

## 2. Start

```bash
uv run rcj-sim                   # Server starten und den Browser öffnen
uv run rcj-sim --no-browser      # nur den Server starten
uv run rcj-sim-web               # Alias für denselben Server
```

Standardmäßig lauscht der Server auf `http://127.0.0.1:8000`. Das zuletzt geladene Labyrinth wird gemerkt (sonst `assets/sample_maze.json`).

Optionen (Stand X1/#89; `uv run rcj-sim --help` zeigt die aktuelle Liste, `--no-browser` ist die einzige Ergänzung gegenüber `rcj-sim-web`):

| Option | Bedeutung |
|---|---|
| `--maze PFAD` | Labyrinth (`.rcjmaze.json` oder v1.0-`.json`) laden, z. B. `assets/practice-2027.rcjmaze.json` |
| `--calib PFAD` | OpenCV-Fisheye-Kalibrierung (JSON) laden |
| `--host HOST` | Bind-Adresse, Standard `127.0.0.1` (siehe Abschnitt 3) |
| `--port N` | Port, Standard `8000`; `0` wählt einen freien Port |
| `--gl auto\|egl\|glfw` | GL-Backend; `egl` braucht kein Display |
| `--state-dir PFAD` | Einstellungen und Zustand, Standard `.rcj/` |
| `--runs-dir PFAD` | Experiment-Läufe, Standard `runs/` |
| `--live-api` | zusätzlich die Live-HTTP-API auf `127.0.0.1:8765` bereitstellen (standardmäßig aus) |
| `--live-api-port N` | Port der Live-API (`0` = frei) |
| `--token TOKEN` | API-/WebSocket-Token für Bearer-/Session-Cookie-Authentifizierung (oder `RCJ_TOKEN`) |
| `--dev` | Entwickler-Endpunkte (Demo-Jobs) aktivieren |
| `--no-browser` | den Browser nicht automatisch öffnen |
| `--no-build` | die automatische Prüfung und den Bau der Weboberfläche überspringen |

---

## 3. Fernzugriff

Der Server bindet standardmäßig nur an `127.0.0.1` und ist damit von anderen Rechnern nicht erreichbar. Der empfohlene Weg ist ein SSH-Portforward; der Server bleibt dabei auf Loopback:

```bash
# auf dem Rechner mit der GPU/dem Simulator
uv run rcj-sim --no-browser --gl egl
# auf dem Laptop
ssh -L 8000:127.0.0.1:8000 user@simulator-host
# danach im Laptop-Browser: http://127.0.0.1:8000
```

`--host 0.0.0.0` (oder eine andere Nicht-Loopback-Adresse) macht den Server für das gesamte Netzwerk erreichbar. **Standardmäßig gibt es keine Authentifizierung**: Setze `--token TOKEN` (oder `RCJ_TOKEN`), um eine HMAC-Session-Cookie- und Bearer-Token-Authentifizierung mit Rate-Limiting (`src/rcj_sim/server/auth.py`) zu aktivieren. HTTPS ist nicht eingebaut – für nicht vertrauenswürdige Netze bleibt ein SSH-Portforward oder ein TLS-Reverse-Proxy empfohlen.

Die Live-HTTP-API (`--live-api`) lauscht immer nur auf `127.0.0.1`.

---

## 4. Entwicklung

```bash
uv run rcj-sim --no-browser      # Terminal 1: Server auf :8000
npm --prefix web run dev         # Terminal 2: Vite-Dev-Server mit Hot Reload (proxyt /api und /ws auf :8000)
npm --prefix web run check       # tsc + oxlint + vitest
npm --prefix web run gen:api     # API-Typen neu erzeugen (nach jeder Änderung an Server-Modellen oder Routen)
```

Die generierten Dateien `web/src/api/openapi.json` und `schema.d.ts` nie von Hand ändern; `tests/test_openapi_drift.py` prüft das. Weitere Befehle (Playwright, Screenshots) stehen in [CLAUDE.md](CLAUDE.md).

---

## 5. Die sieben Bereiche

Die Navigation links wechselt mit den Tasten `1` bis `7`, `Ctrl+K` öffnet die Befehlspalette, `?` die Tastenübersicht. Mit `` ` `` (Backtick) schaltest du den Fahrmodus um: solange er an ist, steuern WASD und Pfeiltasten den Roboter in jeder Sektion (nicht beim Tippen und nicht bei offenem Dialog), ein kleines Dock zeigt Kamera und Pose.

1. **Arena** (`1`): Roboter im 3D-Labyrinth fahren (WASD), Auto-Exploration, Fisheye-Kameras mit Erkennungen, Licht und Linse, Evaluation und Replay.
2. **Maze** (`2`): Labyrinthe zeichnen, gegen die 2027-Regeln prüfen, generieren, importieren und exportieren.
3. **Data** (`3`): Opfer im Studio aufnehmen, Fast-2D- und 3D-PBR-Datensätze erzeugen, durchsuchen und bereinigen.
4. **Train** (`4`): CNNs mit Live-Kurven und Konfusionsmatrix trainieren, ONNX-Export testen.
5. **Vision** (`5`): Node-Graph-Pipelines (OpenCV/ONNX) live ansehen, als C++ exportieren und per Evolution ROI-Pipelines suchen.
6. **Runs** (`6`): alle Evaluations-, Trainings-, Evolutions- und Datensatz-Läufe ansehen und vergleichen.
7. **Robot** (`7`): CM5 verbinden, Modelle ausrollen, Telemetrie und Kameras ansehen, kalibrieren, Strom steuern.

Weitere Hintergründe: [RCJMAZE_2027_SPEC.md](RCJMAZE_2027_SPEC.md) (Labyrinth-Format), [docs/EVOLUTION_BACKEND.md](docs/EVOLUTION_BACKEND.md), [docs/WEB_PARITY.md](docs/WEB_PARITY.md).

---

## 6. Sicherheit beim Roboter

- Der Server startet **ohne konfigurierten Roboter** (leerer Host). Es verbindet sich nichts, bevor du im Bereich Robot selbst einen Host einträgst und aktiv verbindest.
- Aktionen, die den Roboter verändern (Deploy, Streamer, Kalibrierung), werden nur auf deinen Klick hin ausgeführt. Strom-Aktionen (Neustart, Herunterfahren) brauchen eine ausdrückliche Bestätigung: der Server gibt erst ein einmaliges, kurz gültiges Token zurück, erst die zweite Anfrage führt die Aktion aus.
- Diese Dokumentation und ihre Tests wurden **nicht gegen echte Hardware** geprüft. Die automatischen Tests nutzen einen Fake-CM5 und aufzeichnende Fake-`ssh`/`scp` nur auf `127.0.0.1`. Teste Deploy und Strom-Aktionen zuerst mit Vorsicht an einem Gerät, dessen Verlust nicht kritisch ist.
- Der Kalibrierungsdienst `scripts/pi_libcamera_calib.py` auf dem Pi hat standardmäßig `--bind 0.0.0.0`; über `--token` (oder `PI_CALIB_TOKEN`) lässt sich `POST /system` per Bearer-/`X-Auth-Token`-Header schützen. Betreibe ihn ohne Token nur in einem vertrauenswürdigen Netz.

---

## 7. Tests

```bash
uv run pytest -q                 # Python-Tests, brauchen einen GL-Kontext (EGL oder GLFW-Fenster)
npm --prefix web run check       # tsc, oxlint, vitest
cd web && npx playwright test    # End-to-End gegen einen echten Server (nur localhost)
```

---

## 8. Projektstruktur

```text
src/rcj_sim/
├── main.py       # CLI-Einstieg (rcj-sim)
├── server/       # FastAPI-App, Engine-Thread, WebSocket, Streams, Jobs, Einstellungen, Läufe
├── core/         # Domänenlogik ohne UI: Labyrinth-Schema/-Generator, Roboter, Evaluator, AppContext
├── render/       # PBR-Renderer, Fisheye-Rig, Meshes, Texturen, GLSL
├── vision/       # Node-Graph-Pipeline, Registry, C++-Export, Presets
├── evolution/    # ROI-Pipeline-Evolution (CGP+NSGA-II, Zufalls-Baseline)
├── dataset/      # Synthetische Daten (2D/3D), CNN-Training
└── hardware/     # CM5-Clients (SSH + HTTP), Kalibrierung
web/              # React/Vite-Oberfläche (src/app, ds, features, lib, ws, api)
assets/           # Beispiel-Labyrinthe, Vision-Pipelines, Modelle, Texturen
cm5/              # C++-Streamer für den Roboter (pipeline.hpp wird generiert)
docs/             # Architektur, Audit, Pläne
```

---

## 9. Herkunft und verwandte Projekte

b.arallax setzt die Arbeit aus [robocupJunior-viz](https://github.com/moritzheinzle/robocupJunior-viz) fort (3D-PBR-Simulator, Dual-160°-Fisheye-Rig und OpenCV-Vision-Lab).

Das Repository ist derzeit privat; der Link funktioniert nur mit Zugriff.

---

## 10. Lizenz

MIT, siehe [LICENSE](LICENSE).
