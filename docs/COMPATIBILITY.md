# Compatibility & Relicensing Report (MIT to BSD-3-Clause)

## 1. OpenCode Plugin Loading (V1 1.19.x & V2 2.4.x)
- **Mechanism**: Plugins are loaded via the `"plugin"` array in `~/.config/opencode/opencode.json` (and `tui.json`).
- **Paths**: Absolute local paths (e.g., `/absolute/path/to/opencode-subagents`) are fully supported and resolve directly as ESM imports/plugins.
- **Features**: Registers server-side tools, RPC handlers, status footer/panel TUI components, and GUI extensions (`dist/gui.cjs`).

## 2. Prerequisites for One-Command Installer
- **Node/npm**: Node.js >= 20 (enforced by `install.sh`), npm, and TypeScript >= 5.9.0.
- **Dependencies**: `@opencode/plugin` 2.4.x, `solid-js` >= 1.9.0 (peer dependency).
- **Build**: `npm run build:gui` compiles Solid/TS components into the bundled desktop GUI path `dist/gui.cjs`.

## 3. License Compatibility (MIT -> BSD-3-Clause)
- **Status**: **GO**.
- **Analysis**: Moving from MIT to BSD-3-Clause is fully compatible. BSD-3-Clause is a permissive open-source license very similar to MIT, adding only a non-endorsement clause.
- **Dependencies**: `@opencode/plugin` and peer dependencies (`solid-js`, `@opentui/*`) use MIT/permissive licenses. The bundle `dist/gui.cjs` contains compiled source code and bundled dependencies that comply with MIT/BSD terms.
- **Notices**: Retain original copyright notices and license text in `LICENSE`.

## 4. Risks for `install.sh`
- **Paths with spaces**: Must wrap plugin paths in quotes when writing JSON.
- **Config Merge/Backups**: Must safely read/update `~/.config/opencode/opencode.json` without overwriting unrelated user settings; backup existing config before writing.
- **Idempotency**: Check if the plugin path is already present in the `"plugin"` array before adding it.
- **Config Versions**: Handle differences between V1 (`opencode.json`) and V2 (`tui.json` / `opencode.json`) paths.
- **GUI Cache/Reload**: OpenCode desktop/TUI may require a restart or cache clear to reload `dist/gui.cjs`.

---
## GO / NO-GO Summary
- **BSD-3-Clause Relicensing**: **GO**
- **Installer Approach**: **GO** (with safe JSON merging, quoting, and backups)
