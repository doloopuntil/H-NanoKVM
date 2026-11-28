#!/bin/sh
# Build musl 1.2.6 as the image does (Buildroot patches, T-Head -march, GCC 14) and
# cross-build musl's libc-test against it. Output: ./out/{sysroot,tests}.
# Usage: build.sh <libc-test checkout> <buildroot musl package dir> [thead|vanilla]
# Output: ./out/<variant>/
set -eu
here=$(cd "$(dirname "$0")" && pwd)
lct=$(cd "$1" && pwd)
brmusl=$(cd "$2" && pwd)
mkdir -p "$here/out"
docker run --rm -e VARIANT="${3:-thead}" --platform linux/arm64 -v "$here/out:/out" -v "$lct:/lct:ro" -v "$brmusl:/brmusl:ro" \
	-v "$here/inner.sh:/inner.sh:ro" debian:trixie-slim sh /inner.sh
