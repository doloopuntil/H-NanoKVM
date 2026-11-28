#!/bin/sh
# Build the static probe for the Lite in a Debian container (clang, no libc); output: ./thead-probe
set -eu
cd "$(dirname "$0")"
docker run --rm --platform linux/arm64 -v "$PWD:/w" -w /w debian:trixie-slim sh -c '
	apt-get update -qq && apt-get install -y -qq clang lld >/dev/null &&
	clang --target=riscv64-unknown-linux-gnu -march=rv64gc -mabi=lp64d -O1 -mno-relax \
		-ffreestanding -fno-stack-protector -static -nostdlib -fuse-ld=lld \
		-Wall -o thead-probe thead-probe.c'
file thead-probe 2>/dev/null || ls -l thead-probe
