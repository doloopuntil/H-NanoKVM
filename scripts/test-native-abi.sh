#!/bin/sh
# native-abi.sh: stable for one tree, changed by the inputs the application depends on, and
# unchanged by ones it does not.
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT INT TERM
fail() { echo "native-abi test: $*" >&2; exit 1; }

mkdir "$T/scripts"
cp "$ROOT/scripts/native-abi.sh" "$ROOT/scripts/source-pins.sh" "$ROOT/scripts/buildroot-pin.sh" "$T/scripts/"
for path in buildroot-external/hnanokvm support/sg2002/middleware-patches; do
  mkdir -p "$T/$(dirname "$path")"
  cp -R "$ROOT/$path" "$T/$path"
done

abi() { sh "$T/scripts/native-abi.sh"; }
BASE=$(abi)
[ "${#BASE}" -eq 64 ] || fail "not a SHA-256: $BASE"
[ "$(abi)" = "$BASE" ] || fail "not stable"
[ "$(sh "$ROOT/scripts/native-abi.sh")" = "$BASE" ] || fail "a copy of the tree differs from the tree"

changes() {
  [ "$(abi)" != "$BASE" ] || fail "$1 does not change the value"
}
unchanged() {
  [ "$(abi)" = "$BASE" ] || fail "$1 changes the value"
}

# Inputs.
sed -i.bak 's/^SOPHGO_OSDRV_SHA=.*/SOPHGO_OSDRV_SHA=0000000000000000000000000000000000000000/' "$T/scripts/source-pins.sh"
changes "the osdrv pin"
cp "$ROOT/scripts/source-pins.sh" "$T/scripts/source-pins.sh"
unchanged "restoring the pins"
echo '# x' >> "$T/support/sg2002/middleware-patches/cvi_mpi/series"
changes "a middleware patch series"
cp "$ROOT/support/sg2002/middleware-patches/cvi_mpi/series" "$T/support/sg2002/middleware-patches/cvi_mpi/series"
echo 'BR2_TOOLCHAIN_X=y' >> "$T/buildroot-external/hnanokvm/configs/hnanokvm_defconfig"
changes "a toolchain option"
cp "$ROOT/buildroot-external/hnanokvm/configs/hnanokvm_defconfig" "$T/buildroot-external/hnanokvm/configs/hnanokvm_defconfig"
echo 'BR2_PACKAGE_X=y' >> "$T/buildroot-external/hnanokvm/configs/hnanokvm_defconfig"
unchanged "a package option"
cp "$ROOT/buildroot-external/hnanokvm/configs/hnanokvm_defconfig" "$T/buildroot-external/hnanokvm/configs/hnanokvm_defconfig"

# Not inputs.
sed -i.bak 's/^RUST_VERSION=.*/RUST_VERSION=9.9.9/;s/^SOPHGO_FSBL_SHA=.*/SOPHGO_FSBL_SHA=1111111111111111111111111111111111111111/' "$T/scripts/source-pins.sh"
unchanged "the Rust and FSBL pins"

echo "native-abi test: ok"
