#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
. "$ROOT/scripts/buildroot-pin.sh"
VERSION=$BUILDROOT_VERSION
# 2026.11-rc3, 2026.11 and 2026.11.1 share one patch series
SERIES="$(printf '%s' "$VERSION" | sed -E 's/-rc[0-9]+$//; s/^([0-9]+\.[0-9]+)\..*/\1/')"
ARCHIVE="${BUILDROOT_ARCHIVE:-$ROOT/build/downloads/buildroot-${VERSION}.tar.xz}"
PROBE_ROOT="${HNANOKVM_BUILDROOT_ROOT:-$ROOT/build/buildroot}"
OUTPUT_DIR="${HNANOKVM_BUILDROOT_SOURCE_DIR:-$PROBE_ROOT/buildroot-${VERSION}-patched}"
PATCH_DIR="$ROOT/buildroot-external/hnanokvm/buildroot-patches/${SERIES}"
SHARED_DL_DIR="${HNANOKVM_BUILDROOT_DL_DIR:-$PROBE_ROOT/buildroot-${VERSION}/dl}"
EXPECTED_ARCHIVE_SHA256=$BUILDROOT_ARCHIVE_SHA256

verify_sha256() {
	path=$1
	expected=$2
	label=$3
	[ -f "$path" ] || {
		echo "missing $label: $path" >&2
		exit 1
	}
	actual="$(sha256sum "$path" | awk '{print $1}')"
	[ "$actual" = "$expected" ] || {
		echo "$label sha256 mismatch: expected $expected, got $actual" >&2
		exit 1
	}
}

verify_sha256 "$ARCHIVE" "$EXPECTED_ARCHIVE_SHA256" "Buildroot archive"
verify_sha256 "$PATCH_DIR/0001-hostapd-disable-11be.patch" \
	66e43b78d82b158a782bd7a0b436c68a09f0102e4013571eabb4cf590da82848 \
	"hostapd 11be removal patch"

if [ -e "$OUTPUT_DIR" ]; then
	[ -f "$OUTPUT_DIR/.hnanokvm-buildroot-patches" ] || {
		echo "refusing unknown existing security source: $OUTPUT_DIR" >&2
		exit 1
	}
	grep -qx "buildroot=$VERSION" "$OUTPUT_DIR/.hnanokvm-buildroot-patches"
	grep -qx 'hostapd=2.12-no-11be' "$OUTPUT_DIR/.hnanokvm-buildroot-patches"
	for patch_file in "$PATCH_DIR"/*.patch; do
		grep -Fqx "$(sha256sum "$patch_file")" "$OUTPUT_DIR/.hnanokvm-buildroot-patches" || {
			echo "existing security source was prepared with a different patch series" >&2
			exit 1
		}
	done
	printf 'Buildroot security source already prepared: %s\n' "$OUTPUT_DIR"
	exit 0
fi

mkdir -p "$PROBE_ROOT"
WORK="$(mktemp -d "$PROBE_ROOT/.buildroot-${VERSION}-security.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT INT TERM
tar -C "$WORK" -xf "$ARCHIVE"
SOURCE="$WORK/buildroot-${VERSION}"

verify_sha256 "$SOURCE/package/hostapd/hostapd.mk" "$BUILDROOT_HOSTAPD_MK_SHA256" \
	"upstream hostapd recipe"

for patch_file in "$PATCH_DIR"/*.patch; do
	patch -d "$SOURCE" -p1 --forward --batch -F 0 -i "$patch_file"
done

# Upstream carries these fixed releases itself.
grep -q '^OPENSSH_VERSION_MAJOR = 10.6$' "$SOURCE/package/openssh/openssh.mk"
grep -q '^HOSTAPD_VERSION = 2.12$' "$SOURCE/package/hostapd/hostapd.mk"
if grep -q 'CONFIG_IEEE80211BE' "$SOURCE/package/hostapd/hostapd.mk"; then
	echo "hostapd still builds 802.11be" >&2
	exit 1
fi

if [ -e "$SOURCE/dl" ]; then
	echo "unexpected dl entry in pristine Buildroot source" >&2
	exit 1
fi
[ -d "$SHARED_DL_DIR" ] || {
	echo "shared Buildroot download directory is missing: $SHARED_DL_DIR" >&2
	exit 1
}
ln -s "$SHARED_DL_DIR" "$SOURCE/dl"

{
	printf 'buildroot=%s\n' "$VERSION"
	printf 'archive_sha256=%s\n' "$EXPECTED_ARCHIVE_SHA256"
	printf 'hostapd=2.12-no-11be\n'
	sha256sum "$PATCH_DIR"/*.patch
} > "$SOURCE/.hnanokvm-buildroot-patches"

mv "$SOURCE" "$OUTPUT_DIR"
printf 'Prepared the patched Buildroot source: %s\n' "$OUTPUT_DIR"
