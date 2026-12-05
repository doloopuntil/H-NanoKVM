#!/bin/sh
# Each patch directory with a series file lists every *.patch in it once, names no missing file
# and has no commit hash in the patch names: a bump of the pinned source then renames nothing.
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"

fail() {
	echo "patch series: $*" >&2
	exit 1
}

check() {
	dir=$ROOT/$1
	[ -f "$dir/series" ] || fail "$1/series is missing"
	listed=$(grep -Ev '^(#|$)' "$dir/series") || fail "$1/series lists no patch"
	dups=$(printf '%s\n' "$listed" | sort | uniq -d)
	[ -z "$dups" ] || fail "$1/series lists twice: $dups"
	for p in $listed; do
		case $p in
		*.patch) ;;
		*) fail "$1/series: '$p' is not a .patch file name" ;;
		esac
		[ -f "$dir/$p" ] || fail "$1/series names $p, which is not in the directory"
		if printf '%s\n' "$p" | grep -E '(^|-)[0-9a-f]{7,40}(-|\.patch$)' | grep -q '[0-9]'; then
			fail "$1/$p carries a commit hash in its name"
		fi
	done
	for f in "$dir"/*.patch; do
		grep -Fxq "$(basename "$f")" "$dir/series" || fail "$1/$(basename "$f") is not in the series"
	done
}

check buildroot-external/hnanokvm/board/sg2002/kernel/patches
check support/sg2002/middleware-patches/cvi_mpi
check support/sg2002/middleware-patches/osdrv-uapi

echo "patch series: ok"
