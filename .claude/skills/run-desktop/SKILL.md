---
name: run-desktop
description: Build, run, and drive the GeoMap Veri Girişi Electron desktop app. Use when asked to start the desktop app, take a screenshot of it, build it, or interact with its UI.
---

GeoMap Veri Girişi is an Electron + React desktop app. For agent/automated use, drive it via the
Playwright REPL at `.claude/skills/run-desktop/driver.mjs`. Works on macOS directly (no xvfb needed);
on Linux, wrap with `xvfb-run -a`.

All paths are relative to the repo root (`DataEntry/`).

## Build

```bash
npm install
npm run build   # electron-vite build → out/main, out/preload, out/renderer
```

## Run (agent path)

```bash
node .claude/skills/run-desktop/driver.mjs
```

Wrap in tmux for interactive use:

```bash
tmux new-session -d -s app -x 200 -y 50
tmux send-keys -t app 'cd /path/to/DataEntry && node .claude/skills/run-desktop/driver.mjs' Enter
timeout 20 bash -c 'until tmux capture-pane -t app -p | grep -q "driver>"; do sleep 0.2; done'
tmux send-keys -t app 'launch' Enter
timeout 30 bash -c 'until tmux capture-pane -t app -p | grep -q "launched"; do sleep 0.2; done'
tmux send-keys -t app 'ss landing' Enter
tmux capture-pane -t app -p
```

Screenshots land in `/tmp/geomap-shots/` (override: `SCREENSHOT_DIR`).

### Commands

| command | what it does |
|---|---|
| `launch` | launch the app (production build in `out/`), wait for the window |
| `ss [name]` | screenshot → `/tmp/geomap-shots/<name>.png` |
| `click <css-sel>` | click element via DOM `.click()` |
| `click-text <text>` | click the button/link whose text matches |
| `type <text>` / `press <key>` | keyboard input |
| `wait <css-sel>` | wait for element, 10s timeout |
| `eval <js>` | evaluate in the page, print JSON |
| `text [css-sel]` | print innerText |
| `windows` | list open windows |
| `quit` | close app, exit |

## Run (human path)

```bash
npm run dev   # electron-vite dev, opens a real window with HMR
```

## Gotchas

- **`ELECTRON_RUN_AS_NODE=1` in the parent shell silently breaks everything.** When set, the
  Electron binary runs as a plain Node process instead of launching the app — `app`/`BrowserWindow`
  are `undefined`, and `electron --version` prints the bundled Node version (e.g. `v20.18.3`) instead
  of the Electron version. The driver's `launch` command strips this env var before spawning; if you
  invoke the Electron binary directly outside the driver, do the same (`env -u ELECTRON_RUN_AS_NODE …`).
- **`package.json` must NOT have `"type": "module"`.** electron-vite builds main/preload as CJS by
  default; with `type: module` present, Node tries to load `electron.app` via ESM interop and fails
  with `Cannot read properties of undefined (reading 'exports')` inside `cjsPreparseModuleExports`.
- **The driver launches the production build (`out/`), not the dev server.** Run `npm run build`
  first. For live-reload development, use `npm run dev` directly (human path) instead.

## Troubleshooting

- **Launch timeout (30s):** run `npm run build` first — `out/main/main.js` must exist.
- **Blank window / immediate crash:** check the terminal running the driver for a main-process stack
  trace (Electron prints crashes to stdout/stderr of the process that spawned it).
