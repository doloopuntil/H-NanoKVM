#!/bin/sh
# Build bench.c static against each variant's musl (out/<variant>/sysroot from build.sh).
# The bench itself is plain rv64gc for both, so only the libc differs. Output: out/bench-<variant>.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
docker run --rm --platform linux/arm64 -v "$here/out:/out" -v "$here/bench.c:/bench.c:ro" debian:trixie-slim sh -c '
	apt-get update -qq >/dev/null && apt-get install -y -qq gcc-14-riscv64-linux-gnu >/dev/null &&
	for v in thead vanilla; do
		riscv64-linux-gnu-gcc-14 -specs /out/$v/musl.specs -march=rv64imafdc_zicsr_zifencei -mabi=lp64d \
			-O2 -fno-builtin -static -o /out/bench-$v /bench.c || exit 1
	done'
ls -l "$here"/out/bench-*
