#!/usr/bin/env bash
# One-click launcher for the opencode-subagents GUI installer.
# Opens a local web page in your browser. No sudo, no telemetry.

set -euo pipefail

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

fail() {
  printf 'error: %s\n' "$1" >&2
  exit 1
}

if ! command -v node >/dev/null 2>&1; then
  fail "Node.js 20+ is required. Install it from https://nodejs.org and try again."
fi

node -e 'const major = Number(process.versions.node.split(".")[0]); if (major < 20) { console.error("error: Node.js 20+ is required, found " + process.version); process.exit(1); }'

exec node "$SCRIPT_DIR/installer/server.mjs" --root "$SCRIPT_DIR" "$@"
