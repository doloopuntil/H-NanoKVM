#!/bin/sh
# Prints the native ABI of this tree: a SHA-256 over what the application's native code is built
# against and what the system must therefore carry: the Buildroot toolchain and its kernel
# headers, the Sophgo media sources and patches, and the kernel the media modules load into.
# An application and a system with the same value work together. Build and release workflows
# record it as NATIVE_ABI; release.yml refuses an application whose value no published system has.
# Changing any input below changes the value, so list a file here only when the application
# depends on it; the init scripts and the rest of the root filesystem are not part of it.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
. scripts/source-pins.sh

BOARD=buildroot-external/hnanokvm/board/sg2002
INPUTS="scripts/buildroot-pin.sh
buildroot-external/hnanokvm/buildroot-patches
$BOARD/patches/linux
$BOARD/patches/linux-headers
$BOARD/kernel/patches
$BOARD/linux-6.18/nanokvm_defconfig
$BOARD/linux-6.18/nanokvm.fragment
$BOARD/linux-6.18/sg2002-nanokvm.dts
buildroot-external/hnanokvm/package/hnanokvm-soph-media
support/sg2002/middleware-patches"

if command -v sha256sum >/dev/null 2>&1; then
  sha256() { sha256sum; }
else
  sha256() { shasum -a 256; }
fi

{
  # The toolchain and kernel-header options of the defconfig, not its package list.
  grep -E '^(# )?BR2_(riscv|RISCV|ARCH|TOOLCHAIN|KERNEL_HEADERS|PACKAGE_HOST_LINUX_HEADERS|GCC|BINUTILS|TARGET_OPTIMIZATION|EXTRA_GCC)' \
    buildroot-external/hnanokvm/configs/hnanokvm_defconfig
  # How musl is built, in external.mk.
  grep -E '^MUSL_' buildroot-external/hnanokvm/external.mk
  printf 'SOPHGO_OSDRV_SHA=%s\nSOPHGO_CVI_MPI_SHA=%s\nSOPHGO_SENSOR_LIST_SHA=%s\nLICHEERV_EXTERNAL_SHA=%s\n' \
    "$SOPHGO_OSDRV_SHA" "$SOPHGO_CVI_MPI_SHA" "$SOPHGO_SENSOR_LIST_SHA" "$LICHEERV_EXTERNAL_SHA"
  for input in $INPUTS; do
    [ -e "$input" ] || { echo "native-abi: missing input $input" >&2; exit 1; }
    find "$input" -type f | LC_ALL=C sort | while IFS= read -r file; do
      printf '%s %s\n' "$file" "$(sha256 < "$file" | cut -d ' ' -f 1)"
    done
  done
} | sha256 | cut -d ' ' -f 1
