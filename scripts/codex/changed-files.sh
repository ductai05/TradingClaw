#!/usr/bin/env bash
set -euo pipefail

repo_root="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"

echo "Git status:"
git -C "$repo_root" status --short --branch

echo
echo "Unstaged changes:"
git -C "$repo_root" diff --name-status

echo
echo "Staged changes:"
git -C "$repo_root" diff --cached --name-status
