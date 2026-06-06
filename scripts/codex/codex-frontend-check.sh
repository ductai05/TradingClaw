#!/usr/bin/env bash
set -euo pipefail

repo_root="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
frontend="$repo_root/src/web"

if [[ ! -f "$frontend/package.json" ]]; then
  echo "Missing src/web/package.json under $repo_root" >&2
  exit 1
fi

cd "$frontend"

echo "Running lint"
npm run lint

echo
echo "Running tests"
npm test

echo
echo "Running build"
npm run build

echo
echo "Frontend checks completed."
