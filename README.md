# opencode-subagents

Manage model-assigned subagents and route delegated tasks from OpenCode.

- Create, edit, enable/disable, and delete subagents without leaving the chat.
- Assign any configured provider/model to each subagent.
- Attach a role (`research`, `debug`, `code-review`, `testing`, `custom`) and custom system instructions.
- Route a task automatically, with an optional confirmation step, or pick agents manually.
- Run one or several subagents on a task and watch live status, model, state, and result summaries.
- Persist agents and routing in `.opencode/subagents.json` (the V1 bridge also writes local state/command files next to it, and team runs append `.opencode/subagents.team.<groupID>.jsonl` notes).
- Desktop (V2): a **Subagents** pill in the top bar and the `/subagents` command open the manager.

## Compatibility

| OpenCode | Config key | Plugin entry |
|---|---|---|
| **V1 (1.19.x, desktop/CLI)** | `plugin` | `"opencode-subagents"` or `"file:///absolute/path/to/opencode-subagents"` |
| **V2 desktop (2.4.x+)** | `plugin` | `"opencode-subagents"` or `"file:///absolute/path/to/opencode-subagents"` |

The package root export (`.`) is the V1 entry (`server`); `./tui` is the V1 TUI. V2 desktop uses `./v2` (`setup`) plus the prebuilt `./gui-experimental` bundle, and `./tui-v2` is the V2 TUI entry. The `opencode-subagents` npm entry resolves once the package is published (see Install); until then use the one-command installer or a local path.

## Install

### Install with one command

**GUI installer (recommended):**

```sh
git clone https://github.com/ayzlol/subagents-opencode.git
cd subagents-opencode
./install-gui.sh
```

- macOS: double-click `install-gui.command`
- Windows: double-click `install-gui.cmd` (needs Git Bash or WSL for `install.sh`)
- Linux: run `./install-gui.sh` (or double-click it in a file manager that runs shell scripts)

The GUI opens a local page in your browser. It runs only on `127.0.0.1`, uses a one-time token, and streams the real installer output. No `sudo`, no telemetry.

**Terminal:**

```sh
./install.sh
```

`install.sh` copies the checkout to `${HOME}/.local/share/opencode-subagents`, installs dependencies, builds the desktop GUI bundle, and adds the absolute install path to `~/.config/opencode/opencode.json` and `~/.config/opencode/tui.json` exactly once. Existing config files are backed up to `*.bak-subagents-installer-<timestamp>`. Paths with spaces are supported.

| Option | Meaning |
| --- | --- |
| `--from DIR` | Install from a local checkout instead of the script's directory |
| `--repo GIT_URL` | Clone `GIT_URL` instead of copying a checkout |
| `--prefix DIR` | Install location (default: `${HOME}/.local/share/opencode-subagents`) |
| `--dry-run` | Print the planned actions and change nothing |
| `--no-build` | Skip `npm install` and the GUI build |
| `--uninstall` | Remove the plugin from both configs and delete the prefix |

The script needs Node.js 20+, npm, and git (only for `--repo`). It never uses `sudo`. Afterwards, reload the OpenCode desktop window and run `/subagents`.

### npm

Not published to npm yet. Once it is, the plugin entry stays `opencode-subagents`:

```sh
npm install opencode-subagents
```

### V1 (OpenCode 1.19.x, desktop + CLI)

`opencode.json` / `opencode.jsonc`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-subagents"]
}
```

Local development:

```jsonc
{
  "plugin": ["/absolute/path/to/opencode-subagents"]
}
```

### V2 desktop (OpenCode 2.4.x+)

`opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-subagents"]
}
```

Local development (use an absolute `file://` path; restart the desktop after changing the plugin):

```jsonc
{
  "plugin": ["file:///absolute/path/to/opencode-subagents"]
}
```

After installing, restart OpenCode. In V1, config reload is picked up automatically for `.opencode/subagents.json`; agent list changes may require `/reload` or restart depending on host behavior. On V2 desktop, plugin GUI changes are picked up after a desktop restart (or a fresh service start).

## Usage

### Desktop (V2)

- Click the **Subagents** pill in the top bar, or run the **Subagents: Manage** command / `/subagents` slash command.
- Use the **Team: …** pill above the chat input to switch the team style without opening the manager.
- The manager dialog handles create/edit/delete/toggle (with explicit Edit and Delete actions per agent), model + variant, role &amp; rules, per-agent skill/MCP/plugin capabilities, routing mode, team style, and max parallel runs (1–16). Runs are started from chat (team style or `subagents_run`); the manager shows live run/session status.

### TUI (V1)

Open the manager with `/subagents` (alias `/agents`):

```
/subagents              open the main menu
/subagents status       open the live status panel
/subagents run <task>   start the run flow with a task
/subagents new          create a subagent
/subagents list         list configured subagents
```

If the argument is not one of the keywords above, it is treated as a task.

### Main menu

- **Manage subagents** — edit model, role, instructions, keywords, description, or name; toggle; delete.
- **Run a task** — route automatically or select one or more agents.
- **Create subagent** — guided flow with role presets and a searchable model picker.
- **Routing** — switch between `off`, `suggest`, and `auto`; set max parallel runs; keep or remove finished sessions.
- **Live status panel** — the same panel is available while a session is open.
- **Clear finished runs** — drop completed, failed, and cancelled runs from the panel.
- **Reload config** — re-read `.opencode/subagents.json` after a manual edit.

All dialogs are keyboard driven: Enter selects or confirms, Esc goes back or cancels, and select dialogs support type-to-search.

## Configuration

The default file is `.opencode/subagents.json` in the project directory. The desktop manager shows the exact path it loaded. Override the path with plugin options (object form under `plugins`; plain string entries under `plugin` cannot carry options, and relative paths resolve against the project directory):

```jsonc
{
  "plugins": [
    {
      "package": "opencode-subagents",
      "options": { "configPath": ".opencode/agents.json" }
    }
  ]
}
```

Example:

```jsonc
{
  "$schema": "../node_modules/opencode-subagents/schema.json",
  "version": 1,
  "routing": {
    "mode": "suggest",
    "routerModel": null,
    "maxParallel": 2,
    "keepSessions": true,
    "sessionReuse": "per-agent",
    "management": "manager"
  },
  "agents": [
    {
      "id": "research",
      "name": "Research",
      "role": "research",
      "description": "Finds, compares, and summarizes sources",
      "enabled": true,
      "model": {
        "providerID": "openrouter",
        "modelID": "nvidia/nemotron-120b"
      },
      "instructions": "Cite sources. Prefer primary documentation.",
      "keywords": ["research", "docs", "sources", "compare"],
      "createdAt": "2026-12-03T00:00:00.000Z",
      "updatedAt": "2026-12-03T00:00:00.000Z"
    },
    {
      "id": "debug",
      "name": "Debug",
      "role": "debug",
      "description": "Diagnoses failures and proposes minimal fixes",
      "enabled": true,
      "model": {
        "providerID": "deepseek",
        "modelID": "deepseek-v3.1"
      },
      "instructions": "Reproduce first. Report the smallest viable fix.",
      "keywords": ["debug", "error", "stack", "regression"],
      "createdAt": "2026-12-03T00:00:00.000Z",
      "updatedAt": "2026-12-03T00:00:00.000Z"
    }
  ]
}
```

### Fields

| Field | Type | Meaning |
| --- | --- | --- |
| `version` | `1` | Config schema version |
| `routing.mode` | `off \| suggest \| auto` | Routing behaviour |
| `routing.routerModel` | `{ providerID, modelID, variant? } \| null` | Optional model used only to break close routing ties |
| `routing.maxParallel` | integer `1..16` | Maximum concurrent subagent sessions |
| `routing.keepSessions` | boolean | Compatibility flag for old configs; when `sessionReuse` is omitted, `keepSessions: false` derives `sessionReuse: "off"` |
| `routing.sessionReuse` | `off \| per-agent` | Reuse one child session per agent scope (`parentSessionID + agent`) to avoid session pile-up. `off` creates a new session per run (legacy behavior) |
| `routing.management` | `off \| manager \| cowork \| split` | Team style injected into the primary session: manager plans/delegates/verifies, cowork works alongside the team, split gives each agent its own subtask, off adds no team policy |
| `routing.runTimeoutMs` | integer `0 \| 30000..7200000` | Per-run deadline in milliseconds (`0` = off, default 30 minutes). Timed-out runs fail with kind `timeout` |
| `routing.retryTransient` | boolean | Retry a failed run once when the failure is transient (rate limit or model unavailable), after a short delay. Default `false` |
| `agents[].id` | string | Stable lowercase slug; the OpenCode agent id is `subagent_<id>` |
| `agents[].name` | string | Display name |
| `agents[].role` | `research \| debug \| code-review \| testing \| custom` | Role preset and routing signal |
| `agents[].description` | string | Short description; used by routing and shown in the picker |
| `agents[].enabled` | boolean | Disabled agents are not registered and cannot run |
| `agents[].model` | `{ providerID, modelID, variant? } \| null` | `null` inherits the session default model |
| `agents[].instructions` | string | System instructions (rules) for the generated subagent |
| `agents[].keywords` | string[] | Extra routing signals |
| `agents[].capabilities` | `{ deniedSkills, deniedMcp, deniedPlugins }` | Installed skills, MCP servers, and plugins denied for this subagent only. Empty lists allow everything. Managed from the desktop **Capabilities** section. On V1 only `deniedSkills` is applied; MCP/plugin denial is V2 desktop |
| `agents[].createdAt` / `updatedAt` | ISO string | Managed by the plugin |

A JSON Schema is shipped as `schema.json` for editor completion and validation.

Enabled entries are registered as real OpenCode subagents with id `subagent_<id>`, so they also appear in agent mentions and follow normal permission rules. Renaming a subagent changes only its display name; the id stays stable.

## Routing

`off` — manual selection only.

`suggest` — the router scores enabled agents and asks for confirmation before dispatch.

`auto` — dispatches a confident match without confirmation; low-confidence results fall back to manual selection.

Scoring is deterministic and local:

1. A role word in the task (for example "review" for `code-review`): `+3`
2. Each keyword found in the task: `+2` per hit
3. Token overlap with the agent name or description: `+1` per token

When `routing.routerModel` is set and the top two scores are within one point, that model is asked to choose between the candidates. If the call fails or returns an unknown id, the heuristic result is used. Routing never blocks a run on a model call.

## Team styles

`routing.management` controls how the primary assistant works with the configured subagents. The desktop app exposes it as the **Team** pill above the chat input; `off` removes the injected team policy entirely.

| Style | Behaviour |
| --- | --- |
| `manager` | The assistant plans, delegates the parts a specialist handles better, and verifies the results before reporting. |
| `cowork` | The assistant works alongside the team: it starts the parallel parts, does the coordination or integration part itself, and follows up on blocked agents. |
| `split` | Every agent gets its own independent subtask, usually in one call with `assignments`; the assistant merges the results. |

The policy is a short system-prompt addition listing the enabled agents, the selected style, and the team-notes file. It is injected per request on V2 desktop and through `experimental.chat.system.transform` on V1; subagent sessions never receive it. Runs started together share a `groupID` and append notes to `.opencode/subagents.team.<groupID>.jsonl`, which is how agents leave decisions and blockers for each other. This is file-based coordination, not live chat.

To run 7 agents on one project, raise `routing.maxParallel` (up to 16). Extra runs stay queued until a slot opens. One `subagents_run` / `runStart` call can start at most 16 runs; repeating the same agent in `assignments` creates parallel runs on dedicated sessions instead of reusing one session.

## Execution and live status

Runs move through `queued → running → completed | failed | cancelled`.

- Run sessions are titled `[subagent] <name>: <task>`. With `sessionReuse: "off"` (and for parallel runs of the same agent) each run gets its own child session; with `per-agent` reuse, runs of the same agent from the same parent share one session.
- The configured agent and model are applied to that session. On V2 desktop the selected model (including its variant) is also enforced per request, so a reused or default-model session still runs the agent's saved model; the run record keeps both the configured model and the model actually used.
- Status transitions come from OpenCode execution events, with a session wait as a fallback. Each run also reports a live phase (`waiting for a slot`, `starting session`, `sending task`, `waiting for reply`, `reading result`), a live activity line (latest tool call such as `bash: npm test` or the file being edited, polled from the session while running), queue position while queued, and elapsed/total time. The desktop manager shows a **Live now** section for running/queued agents.
- On success the last assistant text is reduced to a short summary; on failure the error is shown with a classified kind (rate limit, model unavailable, model not found, timeout). With `routing.retryTransient`, a transient failure is retried once as a linked follow-up run (`attempt 2`, `retryOf` the original).
- Launching several agents queues them and respects `maxParallel` (up to 16 concurrent runs).
- With `sessionReuse: "per-agent"` (default), runs reuse one child session per agent scope (`parent + agent`) to avoid session pile-up; reused sessions are not removed on run completion.
- With `sessionReuse: "off"`, each run creates a new session and finished sessions are removed only when `keepSessions` is `false` (legacy cleanup behavior).

The status panel shows name, model, state, elapsed time, and summary for every run. A footer indicator appears while work is active. **Clear finished runs** also deletes those runs' sessions (including reuse targets, which are evicted), and deleting a subagent cancels its active runs and deletes all of its sessions. Turning **Keep finished sessions** off deletes existing finished sessions except active per-agent reuse targets.

When a run is started from a session, its child session is attached to that session as a normal OpenCode subagent, so results also arrive as a background result in the parent conversation.

## Model-facing tool

The server part registers `subagents_run`:

```json
{
  "task": "Find the current rate limits for the payments API",
  "agents": ["research"],
  "mode": "manual"
}
```

Give every agent its own subtask with `assignments` instead of a shared `task`:

```json
{
  "assignments": [
    { "agent": "coder", "task": "Implement game.py" },
    { "agent": "artist", "task": "Write sprites.py and a palette" },
    { "agent": "tester", "task": "Check both files and write README.md" }
  ]
}
```

`agents` is optional; when omitted the configured routing mode decides. The tool waits for the runs, then returns a compact report with the team id, each subagent's state, and a summary. Runs started this way appear in the same status panel and as child sessions of the current session.

## Development

```sh
npm install
npm run typecheck
```

The package ships TypeScript and TSX sources directly; OpenCode loads them through its plugin runtime. `npm run typecheck` is the quality gate before publishing.

Project layout:

```
src/
  index.ts        server entry and wiring
  rpc.ts          shared RPC contract
  tui.tsx         TUI entry, slash command, slots
  config/         types, presets, validation, atomic JSON store
  core/           agent registration, routing, runner, summary extraction
  server/         model-facing tool
  ui/             menus, model picker, status panel, footer
```

## Troubleshooting

**The `/subagents` command or top-bar pill is missing.** Confirm the package is listed under `plugin` in `opencode.json` (and `tui.json` for V1 TUI). On V1 run `/reload`; on V2 desktop restart the app/service so it picks up the `./gui-experimental` entry. Check `GET /api/plugin` for `opencode-subagents` with `gui: true` (desktop) or `tui: true` (V1).

**"Config: ... is not valid JSON".** Fix the file or delete it to start with defaults. The plugin never overwrites a file it could not parse.

**A subagent cannot run.** Disabled agents cannot start. Check that its model is still configured and that the role is valid.

**No models in the picker.** Configure a provider in OpenCode first, then reopen the dialog.

**Runs stay queued.** Increase `routing.maxParallel` or wait for a running subagent to finish.

## License

BSD-3-Clause. See [LICENSE](LICENSE). The bundled desktop GUI contains only this project's code plus permissively licensed build output, so the change from MIT is compatible with every dependency.
