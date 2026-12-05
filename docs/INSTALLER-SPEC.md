# GUI installer spec

Goal: a one-click installer for people who cannot get through `install.sh`. The
installer is a zero-dependency Node process that serves a local page and opens
the browser. It never listens on the LAN.

## Files

```
install-gui.sh          launcher (Linux/macOS)
install-gui.command     macOS Finder double-click wrapper
installer/server.mjs    HTTP server, job runner, state, security
installer/index.html    static UI (Artist)
installer/styles.css    static UI (Artist)
installer/app.js        browser logic: fetch, SSE, buttons
```

## Server

`node installer/server.mjs [--port N] [--no-open] [--root DIR]`

- Bind `127.0.0.1` only; default port `0` (choose a free port).
- Print the URL with a one-time token: `http://127.0.0.1:<port>/?token=<token>`.
- Open the browser unless `--no-open` (`xdg-open`, `open`, `cmd /c start`; ignore failure and print the URL).
- On `GET /?token=<token>` set an `HttpOnly; SameSite=Strict; Path=/` cookie and redirect to `/`.
- Every other page and API requires that cookie. Reject with 403 when missing.
- For POST, also require `Origin` to equal `http://127.0.0.1:<port>`.
- Static files are read from `installer/`; unknown paths return 404. No directory listing.

## API

- `GET /api/state` -> `{ platform, arch, node, opencode, version, root, prefix, installed, busy, configs: [{ path, exists, hasPlugin }] }`
- `POST /api/install` `{ prefix?, skipBuild?, dryRun? }` -> `202 { jobId }`, `409` when busy.
- `POST /api/uninstall` `{ prefix? }` -> `202 { jobId }`; uses `install.sh --uninstall`.
- `POST /api/cancel` -> `202`, terminates the child (`SIGTERM`, then `SIGKILL` after 3 s).
- `GET /api/events` -> SSE. Events: `log` (`{ line }`), `done` (`{ ok, code, cancelled, summary }`), and `state`.

Run `bash install.sh` with an argument array (never a shell string):

- install: `--prefix <dir>` plus `--no-build` / `--dry-run` when selected
- uninstall: `--prefix <dir> --uninstall`

Defaults: prefix `$HOME/.local/share/opencode-subagents`; cwd = repo root. Expand
a leading `~`. Reject empty or non-absolute prefixes and a prefix containing
`..`. Only one job at a time; hard timeout 20 minutes. Strip ANSI escapes from
log lines.

## State

- `installed`: `prefix/package.json` has `name: "opencode-subagents"` and
  `prefix/dist/gui.cjs` exists.
- `opencode`: `opencode` found on `PATH` (best effort).
- `configs`: `~/.config/opencode/opencode.json` and `tui.json`; `hasPlugin` is
  true when the prefix string is in the `plugin` array.

## UI contract

The HTML uses these ids: `#app-status`, `#platform-info`, `#node-info`,
`#opencode-info`, `#install-card`, `#install-btn`, `#advanced-toggle`,
`#advanced`, `#prefix`, `#skip-build`, `#dry-run`, `#uninstall-btn`,
`#job-status`, `#progress`, `#log`, `#cancel-btn`, `#next-steps`, `#error-box`,
`#error-text`.

`app.js` must:

1. On load call `/api/state`, fill the chips and prefix placeholder, and show
   `Installed` when detected.
2. Open `/api/events` (EventSource), append `log` lines, and react to `done`.
3. On install: disable buttons, hide error/next steps, show running state, POST
   `/api/install`.
4. On success: show `#next-steps`, set success state. On failure: show
   `#error-box` with the last error line.
5. Copy buttons (`data-copy`) use `navigator.clipboard` with a textarea
   fallback.
6. Keep working if SSE drops: re-fetch `/api/state` and show a retry hint.
