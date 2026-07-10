#!/usr/bin/env bash
set -euo pipefail

repo_root="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
frontend="$repo_root/src/web"

echo "Codex preflight for $repo_root"
echo "Secret-like files are not read by this script."

echo
echo "Git status:"
git -C "$repo_root" status --short --branch

echo
echo "Worktrees:"
git -C "$repo_root" worktree list

echo
echo "Frontend package:"
if [[ -f "$frontend/package.json" ]]; then
  echo "Found src/web/package.json"
else
  echo "WARNING: Missing src/web/package.json"
fi

echo
echo "npm:"
if command -v npm >/dev/null 2>&1; then
  command -v npm
else
  echo "WARNING: npm was not found"
fi

config="$HOME/.codex/config.toml"
echo
echo "Codex config compatibility:"
if [[ -f "$config" ]]; then
  tier_line="$(grep -E '^[[:space:]]*service_tier[[:space:]]*=' "$config" || true)"
  if [[ "$tier_line" == *'"default"'* ]]; then
    echo 'WARNING: service_tier is "default"; Codex CLI 0.130.0 expects "fast" or "flex".'
  elif [[ -n "$tier_line" ]]; then
    echo "$tier_line"
  else
    echo "No service_tier line found."
  fi
else
  echo "WARNING: No Codex config found at $config"
fi

echo
echo "Next steps:"
echo "1. Use scripts/codex/codex-frontend-check.sh for frontend checks."
echo "2. Use docs/codex/frontend-ui-workflow.md for Spec Kit and browser QA flow."
