#!/usr/bin/env bash
# macOS double-click launcher for the opencode-subagents GUI installer.

set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
cd "$SCRIPT_DIR"

if ! command -v node >/dev/null 2>&1; then
  for candidate in /opt/homebrew/bin/node /usr/local/bin/node "$HOME/.volta/bin/node"; do
    if [ -x "$candidate" ]; then
      export PATH="$(dirname "$candidate"):$PATH"
      break
    fi
  done
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 20+ is required. Install it from https://nodejs.org and try again."
  echo
  read -r -p "Press Enter to close..."
  exit 1
fi

node "$SCRIPT_DIR/installer/server.mjs" --root "$SCRIPT_DIR" "$@"
