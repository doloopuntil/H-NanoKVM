#!/bin/sh
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
DEFCONFIG="$ROOT/buildroot-external/hnanokvm/configs/hnanokvm_defconfig"
PATCH_ROOT="$ROOT/buildroot-external/hnanokvm/board/sg2002/patches"
PREPARE="$ROOT/scripts/prepare-buildroot-source.sh"
PACKAGE_SCRIPT="$ROOT/scripts/package-rust-kvmapp.sh"
AVAHI_CONFIG="$ROOT/buildroot-external/hnanokvm/board/sg2002/overlay/etc/avahi/avahi-daemon.conf"
POST_BUILD="$ROOT/buildroot-external/hnanokvm/board/sg2002/post-build.sh"
NATIVE_CMAKE="$ROOT/support/sg2002/CMakeLists.txt"

require_line() {
	line=$1
	file=$2
	grep -Fqx "$line" "$file" || {
		echo "missing required policy line in $file: $line" >&2
		exit 1
	}
}

reject_text() {
	text=$1
	file=$2
	if grep -Fq "$text" "$file"; then
		echo "forbidden policy text in $file: $text" >&2
		exit 1
	fi
}

verify_prepare_hash() {
	file=$1
	hash="$(sha256sum "$file" | awk '{print $1}')"
	grep -Fq "$hash" "$PREPARE" || {
		echo "prepare script does not pin $file at $hash" >&2
		exit 1
	}
}

require_line 'BR2_REPRODUCIBLE=y' "$DEFCONFIG"
require_line 'BR2_PACKAGE_HNANOKVM_KVMAPP=y' "$DEFCONFIG"
# Links, files and FIFOs in shared directories are protected from the first boot.
SYSCTL_FS="$ROOT/buildroot-external/hnanokvm/board/sg2002/overlay/etc/sysctl.d/10-hardened-fs.conf"
for setting in 'fs.protected_symlinks = 1' 'fs.protected_hardlinks = 1' 'fs.protected_regular = 2' 'fs.protected_fifos = 2'; do
	require_line "$setting" "$SYSCTL_FS"
done
require_line 'BR2_ROOTFS_POST_FAKEROOT_SCRIPT="$(BR2_EXTERNAL_HNANOKVM_PATH)/board/sg2002/post-fakeroot.sh"' "$DEFCONFIG"
require_line 'BR2_STRIP_EXCLUDE_FILES="hnanokvm-server libkvm_mmf.so soph_vcodec.ko soph_jpeg.ko soph_vc_driver.ko"' "$DEFCONFIG"
require_line '# BR2_TARGET_ENABLE_ROOT_LOGIN is not set' "$DEFCONFIG"
reject_text 'BR2_TARGET_GENERIC_ROOT_PASSWD=' "$DEFCONFIG"
require_line 'BR2_ROOTFS_POST_BUILD_SCRIPT="$(BR2_EXTERNAL_HNANOKVM_PATH)/board/sg2002/post-build.sh"' "$DEFCONFIG"
require_line '# BR2_PACKAGE_LIBOPENSSL_ENABLE_QUIC is not set' "$DEFCONFIG"
require_line '# BR2_PACKAGE_LIBOPENSSL_ENABLE_TLS_DEPRECATED_EC is not set' "$DEFCONFIG"
require_line 'BR2_PACKAGE_HOSTAPD_DRIVER_NL80211=y' "$DEFCONFIG"
require_line '# BR2_PACKAGE_HOSTAPD_ACS is not set' "$DEFCONFIG"
require_line '# BR2_PACKAGE_HOSTAPD_VLAN is not set' "$DEFCONFIG"
require_line 'BR2_TARGET_ROOTFS_EXT2_MKFS_OPTIONS="-O ^64bit -U 23df1b1c-cbf0-5e1c-b42b-de68dec5ad95 -E hash_seed=23df1b1c-cbf0-5e1c-b42b-de68dec5ad95"' "$DEFCONFIG"
reject_text 'BR2_PACKAGE_DNSMASQ=' "$DEFCONFIG"
reject_text 'clients-max=' "$AVAHI_CONFIG"
require_line 'rlimit-nofile=256' "$AVAHI_CONFIG"

test ! -e "$ROOT/kvmapp/system/init.d/S80dnsmasq"
test -x "$POST_BUILD"
grep -Fq -- "-name '.files-list*'" "$POST_BUILD"
grep -Fq -- "-name '*-gdb.py'" "$POST_BUILD"
grep -Fq 'EXPECTED_RUST_RUNPATH=' "$POST_BUILD"
grep -Fq 'restore_rust_elf server/hnanokvm-server' "$POST_BUILD"
reject_text '/tmp/server/dl_lib' "$ROOT/server-rust/scripts/build-linked-libkvm.sh"
reject_text '/tmp/server/dl_lib' "$ROOT/kvmapp/system/init.d/S95nanokvm"
require_line 'HNANOKVM_NATIVE_LIBRARY_PATH=/kvmapp/server/dl_lib' \
	"$ROOT/kvmapp/system/init.d/S95nanokvm"
# /tmp and /dev/shm are noexec: nothing may be staged there to run.
FSTAB="$ROOT/buildroot-external/hnanokvm/board/sg2002/overlay/etc/fstab"
require_line 'tmpfs		/tmp		tmpfs	mode=1777,nosuid,nodev,noexec	0	0' "$FSTAB"
require_line 'tmpfs		/dev/shm	tmpfs	mode=1777,nosuid,nodev,noexec	0	0' "$FSTAB"
reject_text 'mktemp -d /tmp/hnanokvm-server' "$ROOT/kvmapp/system/init.d/S95nanokvm"
reject_text 'KVM_SYSTEM_RUNTIME_DIR' "$ROOT/kvmapp/system/init.d/S95nanokvm"
reject_text '"/tmp/hnanokvm-system-raw-update"' "$ROOT/server-rust/src/api/system_update.rs"
test -f "$ROOT/kvmapp/system/keys/update-keys/README.md"
test -f "$ROOT/kvmapp/system/keys/update-keys/hnanokvm-release-001.pub.pem"
test -f "$ROOT/kvmapp/system/keys/update-key-policy"
test "$(openssl pkey -pubin \
	-in "$ROOT/kvmapp/system/keys/update-keys/hnanokvm-release-001.pub.pem" \
	-outform DER | sha256sum | awk '{print $1}')" = \
	d1a65994c27f460155f388d0a20c5d16fb379ee175b1629ae33bd12be96192e4
test "$(grep -v '^#' "$ROOT/kvmapp/system/keys/update-key-policy")" = hnanokvm-release-001
test ! -e "$ROOT/kvmapp/system/keys/system-update-signing.pub.pem"
if find "$ROOT/kvmapp" -type f -exec grep -Il -m 1 -- 'BEGIN .*PRIVATE KEY' {} + | grep -q .; then
	echo "kvmapp holds a private key" >&2
	exit 1
fi
test -f "$PATCH_ROOT/busybox/1.38.0/0012-CVE-2026-38753-fix-awk-sub-use-after-free.patch"
test -f "$PATCH_ROOT/busybox/1.38.0/0013-CVE-2026-38755-limit-ash-function-recursion.patch"
test -f "$PATCH_ROOT/busybox/1.38.0/0014-CVE-2026-38754-clear-stale-ifs-regions.patch"
test -f "$PATCH_ROOT/busybox/1.38.0/0015-CVE-2026-88833-udhcpc-udhcpc6-recheck-the-minimum-length.patch"

for patch in "$ROOT"/buildroot-external/hnanokvm/buildroot-patches/*/*.patch; do
	verify_prepare_hash "$patch"
done

grep -Fq 'patch -d "$SOURCE" -p1 --forward --batch -F 0' "$PREPARE"
grep -Fq 'rm -f "$KVMAPP_STAGE/server/dl_lib/libz.so"' "$PACKAGE_SCRIPT"
grep -Fq 'must not contain a build-host RPATH/RUNPATH' "$PACKAGE_SCRIPT"
grep -Fqx 'set(CMAKE_SKIP_RPATH ON)' "$NATIVE_CMAKE"
grep -Fq 'SYSTEM_UPDATE_KEY_POLICY=/etc/kvm/update-key-policy' \
	"$ROOT/kvmapp/system/init.d/S95nanokvm"

if [ -d "$ROOT/build/kvmapp-rust/kvmapp/server/dl_lib" ]; then
	test ! -e "$ROOT/build/kvmapp-rust/kvmapp/server/dl_lib/libz.so"
	test ! -e "$ROOT/build/kvmapp-rust/kvmapp/server/dl_lib/libz.so.1"
	test ! -e "$ROOT/build/kvmapp-rust/kvmapp/server/dl_lib/libz.so.1.3"
fi

printf 'Buildroot security policy: PASS\n'
