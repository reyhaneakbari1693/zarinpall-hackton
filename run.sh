#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

COMMAND="${1:-start}"
if [ "$#" -gt 0 ]; then shift; fi
exec node scripts/project.mjs "$COMMAND" "$@"
