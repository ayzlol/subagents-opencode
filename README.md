<p align="center">
  <img src="assets/agent.svg" width="128" alt="opencode-subagents logo" />
</p>

<h1 align="center">opencode-subagents</h1>

<p align="center">
  Manage model-assigned subagents and route delegated work from OpenCode.
</p>

<p align="center">
  <a href="https://github.com/ayzlol/subagents-opencode/blob/main/LICENSE"><img alt="License" src="https://img.shields.io/badge/license-BSD--3--Clause-blue.svg" /></a>
  <img alt="OpenCode Plugin" src="https://img.shields.io/badge/OpenCode-plugin-111111.svg" />
  <a href="https://www.npmjs.com/package/opencode-subagents"><img alt="npm version" src="https://img.shields.io/npm/v/opencode-subagents.svg" /></a>
</p>

---

`opencode-subagents` is an OpenCode plugin that lets you create, manage, and run named subagents with their own models, roles, rules, and capabilities. It works in both OpenCode V1 (1.19.x) and V2 desktop (2.4.x+), with a TUI flow and a desktop manager.

> **Note:** The OpenCode GUI (desktop app) is currently the recommended way to use this plugin. The CLI version is not as polished yet, so please prefer the GUI. I hope you find the plugin useful — if you run into any problems, please [open an issue](https://github.com/ayzlol/subagents-opencode/issues).

## Features

- **Subagent management** — Create, edit, enable/disable, and delete subagents without leaving chat.
- **Per-agent models** — Assign any configured provider/model (and variant) to each subagent.
- **Roles & instructions** — Use built-in roles (`research`, `debug`, `code-review`, `testing`, `custom`) and add mandatory rules enforced in the subagent's system prompt.
- **Smart routing** — Route tasks automatically, with confirmation, or pick agents manually.
- **Parallel runs** — Run one or several subagents on a task and track live status, phase, model, and result summaries.
- **Team styles** — Choose how the main assistant collaborates with the team: `manager`, `cowork`, `split`, or `off`.
- **Capabilities control** — Deny selected skills, MCP servers, or plugins per subagent (desktop/V2 capabilities UI).
- **Persistent config** — Agents and routing are stored in `.opencode/subagents.json`.
- **Desktop + TUI** — Desktop manager via the **Subagents** pill / `/subagents`, plus TUI commands for V1.

## Screenshots

| Settings | Models |
|---|---|
| ![Subagents manager settings](screenshots/screenshot-01-settings.png) | ![Configured models](screenshots/screenshot-02-models.png) |

| Creating a model | Creating a model — V1 |
|---|---|
| ![Creating a model](screenshots/screenshot-03-create-model.png) | ![Creating a model, V1 flow](screenshots/screenshot-04-create-model-v1.png) |

| Skills, MCP servers and plugin options |
|---|
| ![Per-agent skills, MCP servers and plugins](screenshots/screenshot-05-capabilities.png) |

## Compatibility

| OpenCode | Config key | Plugin entry |
|---|---|---|
| **V1 (1.19.x, desktop/CLI)** | `plugin` | `"opencode-subagents"` or an absolute local path |
| **V2 desktop (2.4.x+)** | `plugins` | `"opencode-subagents"` or `"file:///absolute/path/to/opencode-subagents"` |

Package exports:
- `.` — V1 server entry
- `./tui` — V1 TUI entry
- `./v2` — V2 server/setup entry
- `./gui-experimental` — prebuilt V2 desktop GUI bundle
- `./tui-v2` — V2 TUI entry

## Installation

### Recommended: GUI installer

```sh
git clone https://github.com/ayzlol/subagents-opencode.git
cd subagents-opencode
./install-gui.sh
```

- **macOS:** double-click `install-gui.command`
- **Windows:** double-click `install-gui.cmd` (requires Git Bash or WSL)
- **Linux:** run `./install-gui.sh`

The GUI runs locally on `127.0.0.1`, uses a one-time token, and streams real installer output. No `sudo`, no telemetry.

### Terminal installer

```sh
git clone https://github.com/ayzlol/subagents-opencode.git
cd subagents-opencode
./install.sh
```

`install.sh` copies the checkout to `~/.local/share/opencode-subagents`, installs dependencies, builds the desktop GUI bundle, and adds the absolute install path to `~/.config/opencode/opencode.json` and `~/.config/opencode/tui.json` (once). Existing config files are backed up before changes.

| Option | Description |
|---|---|
| `--from DIR` | Install from a local checkout instead of the script directory |
| `--repo GIT_URL` | Clone a repository instead of copying a checkout |
| `--prefix DIR` | Install location (default: `~/.local/share/opencode-subagents`) |
| `--dry-run` | Print planned actions without changing anything |
| `--no-build` | Skip `npm install` and GUI build |
| `--uninstall` | Remove plugin entries and delete the install prefix |

Requirements: Node.js 20+, npm, and git (only for `--repo`).

After install, reload/restart OpenCode and run `/subagents`.

### npm

Install from npm:

```sh
npm install opencode-subagents
```

Package page: [npmjs.com/package/opencode-subagents](https://www.npmjs.com/package/opencode-subagents)

Then register the package in your OpenCode config: add `"opencode-subagents"` to `plugins` in `opencode.json` (V2), or to `plugin` (V1).

The package ships TypeScript sources and runs inside OpenCode (Bun). Importing it from plain Node.js is not supported.

### Manual local setup

**V1 (`opencode.json` / `opencode.jsonc`):**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["/absolute/path/to/opencode-subagents"]
}
```

**V2 desktop (`opencode.json`):**

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["file:///absolute/path/to/opencode-subagents"]
}
```

Restart OpenCode after changing plugin configuration.

## Usage

### Desktop (V2)

- Click the **Subagents** pill in the top bar, or run `/subagents`.
- Use the **Team** selector above the chat input to switch collaboration style.
- Manage agents (model, variant, role, rules, capabilities), routing mode, and max parallel runs from the manager.
- Start runs from chat (team flow or `subagents_run`); the manager shows live run/session status.

### TUI (V1)

Open the manager with `/subagents` (alias `/agents`):

```text
/subagents              open the main menu
/subagents status       open the live status panel
/subagents run <task>   start the run flow with a task
/subagents new          create a subagent
/subagents list         list configured subagents
```

If the argument is not a keyword, it is treated as a task.

## Configuration

Default config path: `.opencode/subagents.json` (project directory).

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
      "createdAt": "2026-12-03T00:00:00.000Z",
      "updatedAt": "2026-12-03T00:00:00.000Z"
    }
  ]
}
```

### Key fields

| Field | Meaning |
|---|---|
| `routing.mode` | `off`, `suggest`, or `auto` |
| `routing.routerModel` | Optional model used to break close routing ties |
| `routing.maxParallel` | Max concurrent runs (`1..16`) |
| `routing.sessionReuse` | `off` or `per-agent` |
| `routing.management` | Team style: `off`, `manager`, `cowork`, `split` |
| `routing.runTimeoutMs` | Per-run timeout (`0` disables, default 30 min) |
| `routing.retryTransient` | Retry transient failures once |
| `agents[].id` | Stable slug; registered as `subagent_<id>` |
| `agents[].instructions` | Mandatory rules; wrapped in a `<rules>` block in the subagent's system prompt |
| `agents[].model` | `{ providerID, modelID, variant? }` or `null` for session default |
| `agents[].capabilities` | Denied skills/MCP/plugins for that subagent |

A JSON Schema is included as [`schema.json`](./schema.json).

## Routing

- **`off`** — Manual selection only.
- **`suggest`** — Scores agents and asks for confirmation before dispatch.
- **`auto`** — Dispatches confident matches automatically; falls back when confidence is low.

Scoring is deterministic and local (role match, name/description overlap). If `routing.routerModel` is set, it is only used to break close ties.

## Team styles

`routing.management` controls how the primary assistant works with subagents:

| Style | Behavior |
|---|---|
| `manager` | Plans, delegates, and verifies before reporting |
| `cowork` | Works alongside agents and handles coordination/integration |
| `split` | Gives each agent its own independent subtask |
| `off` | No team policy injected |

Runs started together share a group ID and can leave notes in `.opencode/subagents.team.<groupID>.jsonl`.

## Runs & live status

Runs move through `queued → running → completed | failed | cancelled`.

- Run sessions are titled `[subagent] <name>: <task>`.
- Status updates come from OpenCode execution events (with fallback polling/wait).
- The UI shows phase, activity, queue position, elapsed time, and result summary.
- Transient failures (rate limit/model unavailable) can be retried once when `routing.retryTransient` is enabled.
- Finished sessions can be kept or cleaned up depending on session reuse/keep settings.

## Model-facing tool (`subagents_run`)

The plugin registers a `subagents_run` tool for model-driven delegation.

Shared task:

```json
{
  "task": "Find the current rate limits for the payments API",
  "agents": ["research"],
  "mode": "manual"
}
```

Per-agent assignments:

```json
{
  "assignments": [
    { "agent": "coder", "task": "Implement game.py" },
    { "agent": "artist", "task": "Write sprites.py and a palette" },
    { "agent": "tester", "task": "Review both files and write README.md" }
  ]
}
```

The tool waits for runs and returns a compact report with state and summaries.

## Development

```sh
npm install
npm run typecheck
npm test
npm run build
```

Quality gate before publish:

```sh
npm run prepublishOnly
```

### Project layout

```text
src/
  index.ts        V2 server entry and wiring
  v1.ts           V1 server entry
  gui.tsx         Desktop GUI
  tui.tsx         V2 TUI entry
  v1-tui.tsx      V1 TUI entry
  rpc.ts          Shared RPC contract
  config/         Types, defaults, validation, config store
  core/           Agent registration, routing, runner, summaries
  server/         Model-facing tool/policy
  ui/             TUI menus, pickers, status views
installer/        Local GUI installer (HTML/CSS/JS/server)
scripts/          Build and test scripts
tests/            Unit/integration-style tests
```

## Troubleshooting

- **`/subagents` or the top-bar pill is missing** — Confirm the plugin is listed in `opencode.json` (and `tui.json` for V1 TUI). Reload V1 or restart V2 desktop.
- **Config parse error** — Fix or remove `.opencode/subagents.json`. The plugin does not overwrite invalid config files.
- **A subagent cannot run** — Make sure it is enabled and its configured model/provider is available.
- **No models in picker** — Configure a provider in OpenCode first.
- **Runs stay queued** — Increase `routing.maxParallel` or wait for active runs to finish.

## License

BSD-3-Clause. See [LICENSE](./LICENSE).
