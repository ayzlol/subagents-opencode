#!/usr/bin/env bash
# Install or remove the opencode-subagents plugin.
#
#   ./install.sh
#   ./install.sh --from /path/to/checkout
#   ./install.sh --repo https://github.com/user/opencode-subagents.git
#   ./install.sh --prefix "$HOME/.local/share/opencode-subagents"
#   ./install.sh --dry-run
#   ./install.sh --uninstall
#
# The script never uses sudo and only edits the OpenCode plugin arrays.

set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SOURCE_DIR=$SCRIPT_DIR
REPO_URL=""
PREFIX_DIR="${HOME}/.local/share/opencode-subagents"
CONFIG_DIR="${OPENCODE_CONFIG_DIR:-${HOME}/.config/opencode}"
FROM_SET=0
DRY_RUN=0
NO_BUILD=0
UNINSTALL=0

usage() {
  cat <<'EOF'
Usage: ./install.sh [options]

Installs opencode-subagents and registers it in the OpenCode config files.

Options:
  --from DIR        Install from a local checkout (default: this script's directory)
  --repo GIT_URL    Clone GIT_URL instead of copying a local checkout
  --prefix DIR      Install location (default: $HOME/.local/share/opencode-subagents)
  --dry-run         Print the planned actions without changing anything
  --no-build        Skip npm install and the GUI bundle build
  --uninstall       Remove the plugin from the config files and delete the prefix
  -h, --help        Show this help

Environment:
  OPENCODE_CONFIG_DIR   Config directory (default: $HOME/.config/opencode)

After installing, reload the desktop window and run /subagents.
EOF
}

fail() {
  printf 'error: %s\n' "$1" >&2
  exit 1
}

note() {
  printf '%s\n' "$1"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --from)
      [ $# -ge 2 ] || fail "--from needs a directory"
      SOURCE_DIR=$2
      FROM_SET=1
      shift 2
      ;;
    --repo)
      [ $# -ge 2 ] || fail "--repo needs a git URL"
      REPO_URL=$2
      shift 2
      ;;
    --prefix)
      [ $# -ge 2 ] || fail "--prefix needs a directory"
      PREFIX_DIR=$2
      shift 2
      ;;
    --dry-run)
      DRY_RUN=1
      shift
      ;;
    --no-build)
      NO_BUILD=1
      shift
      ;;
    --uninstall)
      UNINSTALL=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      fail "unknown option: $1 (try --help)"
      ;;
  esac
done

if [ "$FROM_SET" -eq 1 ] && [ -n "$REPO_URL" ]; then
  fail "--from and --repo cannot be used together"
fi
if [ "$UNINSTALL" -eq 1 ] && [ -n "$REPO_URL" ]; then
  fail "--uninstall does not accept --repo"
fi

# Resolve the prefix to an absolute path without requiring it to exist.
case "$PREFIX_DIR" in
  /*) ;;
  *) PREFIX_DIR="$(pwd)/${PREFIX_DIR}" ;;
esac
while [ "${PREFIX_DIR%/}" != "$PREFIX_DIR" ]; do
  PREFIX_DIR=${PREFIX_DIR%/}
done

CONFIG_JSON="${CONFIG_DIR}/opencode.json"
CONFIG_TUI="${CONFIG_DIR}/tui.json"

check_runtime() {
  command -v node >/dev/null 2>&1 || fail "node is required (>= 20)"
  node -e 'const major = Number(process.versions.node.split(".")[0]); if (major < 20) { console.error("error: Node 20 or newer is required, found " + process.version); process.exit(1); }'
  command -v npm >/dev/null 2>&1 || fail "npm is required"
  if [ -n "$REPO_URL" ]; then
    command -v git >/dev/null 2>&1 || fail "git is required for --repo"
  fi
  if ! command -v opencode >/dev/null 2>&1; then
    note "warning: opencode is not on PATH; install OpenCode, then reload the desktop window"
  fi
}

looks_installed() {
  [ -f "$1/package.json" ] || return 1
  node -e 'const p = require(process.argv[1]); process.exit(p && p.name === "opencode-subagents" ? 0 : 1)' "$1/package.json" 2>/dev/null
}

# Update one OpenCode config. Keeps every other key and adds the plugin path once.
update_config() {
  local file=$1
  local action=$2
  node - "$file" "$PREFIX_DIR" "$action" "$DRY_RUN" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");

const [file, pluginPath, action, dryRun] = process.argv.slice(2);
const dry = dryRun === "1";
let data = {};
let existed = false;

try {
  const raw = fs.readFileSync(file, "utf8");
  existed = true;
  data = raw.trim() === "" ? {} : JSON.parse(raw);
} catch (error) {
  if (error.code !== "ENOENT") {
    console.error("error: cannot read " + file + ": " + error.message);
    process.exit(1);
  }
}

if (data === null || typeof data !== "object" || Array.isArray(data)) {
  console.error("error: " + file + " must contain a JSON object");
  process.exit(1);
}

const current = Array.isArray(data.plugin) ? data.plugin : [];
const without = current.filter((entry) => entry !== pluginPath);
let next;

if (action === "add") {
  if (current.includes(pluginPath)) {
    // Keep the first occurrence, drop any duplicates.
    let kept = false;
    next = [];
    for (const entry of current) {
      if (entry === pluginPath) {
        if (kept) continue;
        kept = true;
      }
      next.push(entry);
    }
  } else {
    next = [...without, pluginPath];
  }
  data.plugin = next;
} else if (action === "remove") {
  next = without;
  if (next.length > 0) data.plugin = next;
  else delete data.plugin;
} else {
  console.error("error: unknown config action " + action);
  process.exit(1);
}

const changed = JSON.stringify(current) !== JSON.stringify(data.plugin || []);
if (!changed) {
  console.log("unchanged: " + file);
  process.exit(0);
}

if (dry) {
  console.log("would update: " + file + " (plugin " + action + " " + pluginPath + ")");
  process.exit(0);
}

fs.mkdirSync(path.dirname(file), { recursive: true });
if (existed) {
  const backup = file + ".bak-subagents-installer-" + Date.now();
  fs.copyFileSync(file, backup);
  console.log("backup: " + backup);
}
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log("updated: " + file);
NODE
}

copy_source() {
  local src=$1
  local dest=$2
  rm -rf "$dest"
  mkdir -p "$dest"
  if command -v rsync >/dev/null 2>&1; then
    rsync -a --exclude node_modules --exclude .git "${src}/" "${dest}/"
  else
    (cd "$src" && tar -cf - --exclude=node_modules --exclude=.git .) | (cd "$dest" && tar -xf -)
  fi
}

install_plugin() {
  note "Installing opencode-subagents into ${PREFIX_DIR}"

  if [ -n "$REPO_URL" ]; then
    if [ -e "$PREFIX_DIR" ] && ! looks_installed "$PREFIX_DIR"; then
      fail "${PREFIX_DIR} exists and does not look like an opencode-subagents install; choose another --prefix"
    fi
    if [ "$DRY_RUN" -eq 1 ]; then
      note "would clone ${REPO_URL} into ${PREFIX_DIR}"
    else
      rm -rf "$PREFIX_DIR"
      mkdir -p "$(dirname "$PREFIX_DIR")"
      git clone --depth 1 "$REPO_URL" "$PREFIX_DIR"
    fi
  else
    [ -f "${SOURCE_DIR}/package.json" ] || fail "${SOURCE_DIR} does not look like the plugin source (no package.json)"
    SOURCE_DIR=$(cd "$SOURCE_DIR" && pwd -P)
    if [ "$SOURCE_DIR" = "$PREFIX_DIR" ]; then
      note "Source is already at the install location; skipping copy"
    else
      if [ -e "$PREFIX_DIR" ] && ! looks_installed "$PREFIX_DIR"; then
        fail "${PREFIX_DIR} exists and does not look like an opencode-subagents install; choose another --prefix"
      fi
      if [ "$DRY_RUN" -eq 1 ]; then
        note "would copy ${SOURCE_DIR} into ${PREFIX_DIR}"
      else
        copy_source "$SOURCE_DIR" "$PREFIX_DIR"
      fi
    fi
  fi

  if [ "$NO_BUILD" -eq 0 ]; then
    if [ "$DRY_RUN" -eq 1 ]; then
      note "would run npm install --include=dev --no-audit --no-fund in ${PREFIX_DIR}"
      note "would run npm run build:gui in ${PREFIX_DIR}"
      note "would verify ${PREFIX_DIR}/dist/gui.cjs"
    else
      (cd "$PREFIX_DIR" && npm install --include=dev --no-audit --no-fund)
      (cd "$PREFIX_DIR" && npm run build:gui)
      [ -f "${PREFIX_DIR}/dist/gui.cjs" ] || fail "dist/gui.cjs was not produced"
    fi
  else
    note "Skipping npm install and build (--no-build)"
  fi

  update_config "$CONFIG_JSON" add
  update_config "$CONFIG_TUI" add

  if [ "$DRY_RUN" -eq 0 ]; then
    note ""
    note "Installed. Next steps:"
    note "  1. Reload the OpenCode desktop window."
    note "  2. Run /subagents (or click the Subagents pill)."
  fi
}

uninstall_plugin() {
  note "Uninstalling opencode-subagents from ${CONFIG_DIR}"
  update_config "$CONFIG_JSON" remove
  update_config "$CONFIG_TUI" remove

  if [ -e "$PREFIX_DIR" ]; then
    if looks_installed "$PREFIX_DIR"; then
      if [ "$DRY_RUN" -eq 1 ]; then
        note "would delete ${PREFIX_DIR}"
      else
        rm -rf "$PREFIX_DIR"
        note "deleted: ${PREFIX_DIR}"
      fi
    else
      note "warning: ${PREFIX_DIR} does not look like an opencode-subagents install; leaving it alone"
    fi
  fi

  if [ "$DRY_RUN" -eq 0 ]; then
    note ""
    note "Uninstalled. Reload the OpenCode desktop window to apply."
  fi
}

check_runtime

if [ "$UNINSTALL" -eq 1 ]; then
  uninstall_plugin
  exit 0
fi

install_plugin
