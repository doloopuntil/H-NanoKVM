#!/bin/sh
# Prints the application version of the latest GitHub release, the one the application channel
# serves, or nothing when there is no release yet. Needs gh and GH_TOKEN.
set -eu

REPO="${GITHUB_REPOSITORY:-doloopuntil/H-NanoKVM}"
if ! tag=$(gh api "repos/$REPO/releases/latest" --jq .tag_name 2>&1); then
  case "$tag" in
    *"Not Found"* | *"404"*) exit 0 ;;
  esac
  echo "cannot read the latest release of $REPO: $tag" >&2
  exit 1
fi
[ -n "$tag" ] || exit 0

if ! metadata=$(gh release download "$tag" -R "$REPO" -p latest.json -O - 2>&1); then
  echo "the latest release $tag has no latest.json: $metadata" >&2
  exit 1
fi
version=$(printf '%s' "$metadata" | sed -n 's/.*"version": *"\([0-9][0-9.]*\)".*/\1/p' | head -n 1)
[ -n "$version" ] || { echo "no version in latest.json of $tag" >&2; exit 1; }
printf '%s\n' "$version"
