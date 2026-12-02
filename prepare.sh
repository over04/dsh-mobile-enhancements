#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
target="${1:-"$here/upstream"}"
repo="https://github.com/deepseek-ai/deepseek-harness.git"
tag="dsh-v0.2.3-alpha.3"
commit="841f76d3c51966375ebed9b25512ebce4ac02079"
patch="$here/patches/mobile-web.patch"

if [[ $# -gt 1 ]]; then
  echo "Usage: bash prepare.sh [new checkout path]" >&2
  exit 2
fi
if [[ -e "$target" || -L "$target" ]]; then
  printf 'Refusing to modify an existing path: %s\n' "$target" >&2
  exit 1
fi

git clone --depth 1 --branch "$tag" -- "$repo" "$target"
if [[ "$(git -C "$target" rev-parse HEAD)" != "$commit" ]]; then
  echo "The upstream tag no longer matches the verified base. Nothing was patched." >&2
  exit 1
fi

git -C "$target" apply --check "$patch"
git -C "$target" apply "$patch"
git -C "$target" diff --check
printf 'Mobile Web changes applied in: %s\n' "$target"
