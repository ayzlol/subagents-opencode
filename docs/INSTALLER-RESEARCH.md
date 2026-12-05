# GUI Installer Research — opencode-subagents

## 1. Stack choice
| Option | Linux | macOS | Windows | Verdict |
|---|---|---|---|---|
| Zero-dep loopback web UI (Node http + browser) | ✅ Node only | ✅ Node only | ✅ Node only (bash via Git/WSL) | **Recommended** |
| Electron / Tauri | heavy, sandbox issues | unsigned → Gatekeeper block | SmartScreen + 100MB+ | ✗ |
| zenity / kdialog | ✅ if installed | ✗ | ✗ (needs PowerShell) | ✗ cross-platform |

Node ≥20 and npm are **already hard requirements** of `install.sh`, so a Node HTTP wrapper adds zero new prerequisites and one UI codebase for all three OSes. Electron/Tauri add download size, signing, and OS security prompts — the exact friction we are removing. **Recommend the loopback web UI.**

## 2. Open browser + free port (no deps)
Free port — never scan; let the kernel pick (race-free):
```js
const srv = http.createServer(app).listen(0, "127.0.0.1", () => srv.address().port);
```
Open browser via `child_process.spawn` with argv arrays (never a shell string):
- darwin: `spawn("open", [url])`
- win32: `spawn("cmd", ["/c", "start", "", url])` (`""` = empty title arg)
- linux: `spawn("xdg-open", [url])`, fallbacks `gio open`, `sensible-browser`, `x-www-browser`; WSL: `wslview` then `cmd.exe /c start "" <url>`
- **Fallback always:** print `Open: <url>` to the terminal and keep serving; never fail the install because the opener failed. Detach with `{stdio:"ignore", detached:true}` + `unref()`.

## 3. Minimal localhost security rules
1. Bind **only** `127.0.0.1` (reject `0.0.0.0`/`::`). No LAN exposure.
2. Per-run token: `crypto.randomBytes(32).toString("hex")`; page URL `?t=<token>`; then `HttpOnly; SameSite=Strict` cookie and/or `X-Installer-Token` header on every request.
3. **Host check** (DNS rebinding): `Host` must equal `127.0.0.1:<port>` or `localhost:<port>`; else 403.
4. **Origin check** on POST/SSE: must be `http://127.0.0.1:<port>`; missing/foreign Origin → 403.
5. **CSRF:** install/cancel only via `POST` + token header; no `Access-Control-Allow-Origin`; answer `OPTIONS` with 403; require `Content-Type: application/json` (forces preflight).
6. Fixed argv only — browser can never supply a command, path, or flag. One job at a time; reject concurrent installs.
7. Serve only known in-memory assets (no path traversal). Shut server down on job end / idle timeout.

## 4. Streaming output
**SSE (`text/event-stream`)** — server→browser is one-way, plain HTTP, zero deps, `EventSource` auto-reconnects, shares the token cookie. WebSocket needs hand-rolled upgrade framing (no `ws` dep) — overkill. Polling is the fallback only. Cancel = separate `POST /cancel`.

## 5. Launchers
- **macOS `.command`**: `chmod +x`; shebang `#!/bin/bash`; Gatekeeper quarantine on download → user right-clicks → Open, or `xattr -d com.apple.quarantine`. Terminal PATH often lacks nvm/homebrew Node → probe `/opt/homebrew/bin/node`, `/usr/local/bin/node`, or `source ~/.zshrc`.
- **Linux `.desktop`**: `Type=Application`, `Terminal=true`, `Exec=/abs/run.sh`; must `chmod +x` and mark trusted ("Allow launching"); avoid `noexec` mounts (`/tmp`).
- **Windows `.cmd`**: double-click works; MOTW → "Windows protected your PC" → Properties → Unblock (`Unblock-File`). Add `pause` so errors stay visible. `install.sh` is **bash** → require Git Bash (`C:\Program Files\Git\bin\bash.exe`) or WSL; detect and message clearly.
- **Private-repo ZIP caveat:** GitHub "Download ZIP"/codeload requires auth — an anonymous one-click download from a private repo is **impossible**. Options: ship the ZIP with the launcher, use an authenticated `gh` CLI, a release asset + PAT (never embed the PAT), or make the repo public. ZIP also drops Unix exec bits → re-`chmod +x` after extract.

## 6. Top pitfalls
- **Spaces in paths:** quote every bash var (`"$PREFIX_DIR"`); spawn argv arrays, not shell strings; URL-encode tokens.
- **Cancel:** POSIX `spawn(..., {detached:true})` then `process.kill(-pid,"SIGTERM")` → SIGKILL after grace; Windows `taskkill /pid <pid> /T /F`; await exit before reporting.
- **Node missing/old:** launcher checks `node -v` ≥20 first, shows a download link instead of a stack trace.
- **npm failure:** surface stderr verbatim, add timeouts, allow retry, never report success on non-zero exit.
- **Partial install:** copy succeeds but build/config fails → prefix exists, config unchanged; report exit code, don't claim done.
- **Idempotency:** `install.sh` already dedupes config, `rm -rf` the prefix, reruns `npm install`; keep that as the single source of truth — the GUI only wraps it, never reimplements it.

## GO / NO-GO
**GO** — zero-dep loopback web UI wrapping the existing `install.sh`. Conditions: 127.0.0.1-only + token + Host/Origin checks; SSE; ship launchers with the bundle (private-repo auto-ZIP is NO-GO). Keep all install logic in `install.sh`.

## Recommended layout
```
installer/
  gui.mjs              # zero-dep server: port, token, browser open, SSE, spawn install.sh, cancel
  public/index.html    # single static page, inline CSS/JS, EventSource
  run.sh               # generic entry (checks node ≥20)
  run.command          # macOS launcher (chmod +x)
  run.desktop          # Linux launcher (Terminal=true)
  run.cmd              # Windows launcher (Git Bash / WSL detect, pause)
```
