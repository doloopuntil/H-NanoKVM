#!/bin/sh
# Prints the lowest published system version (release hnanokvm-system-<x.y.z>) that carries the
# native ABI $1 in its native-abi.env asset, or nothing when none does. Needs gh and GH_TOKEN.
# Systems published before the asset existed have no ABI and never match.
set -eu

[ "$#" -eq 1 ] && [ -n "$1" ] || { echo "usage: $0 <native-abi>" >&2; exit 1; }
REPO="${GITHUB_REPOSITORY:-doloopuntil/H-NanoKVM}"

tags=$(gh release list -R "$REPO" --limit 200 --json tagName --jq '.[].tagName') ||
  { echo "cannot list the releases of $REPO" >&2; exit 1; }
found=""
for tag in $(printf '%s\n' "$tags" | sed -n 's/^hnanokvm-system-\([0-9][0-9.]*\)$/\1/p'); do
  abi=$(gh release download "hnanokvm-system-$tag" -R "$REPO" -p native-abi.env -O - 2>/dev/null |
    sed -n 's/^NATIVE_ABI=//p' | head -n 1) || abi=""
  [ "$abi" = "$1" ] || continue
  found=$(printf '%s\n%s\n' "$found" "$tag" | sed '/^$/d' | sort -V | head -n 1)
done
printf '%s\n' "$found" | sed '/^$/d'
