#!/usr/bin/env bash
# Fetch and patch the Sophgo middleware source: cvi_mpi, the osdrv uapi headers and the sensor
# list, each at its pinned commit. Patches come from support/sg2002/middleware-patches.
# Usage: SOPHGO_CVI_MPI_SHA=... SOPHGO_OSDRV_SHA=... SOPHGO_SENSOR_LIST_SHA=... \
#          fetch-sophgo-middleware.sh DEST_DIR
# DEST_DIR gets cvi_mpi/, osdrv-uapi/ and sensor-list/.
set -euo pipefail

[ "$#" -eq 1 ] || {
	echo "usage: $0 DEST_DIR" >&2
	exit 2
}
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST=$1
PATCHES="$ROOT/support/sg2002/middleware-patches"

sparse_fetch() {
	dir="$1" url="$2" sha="$3"
	shift 3
	git init -q "$dir"
	git -C "$dir" remote add origin "$url"
	git -C "$dir" sparse-checkout set --no-cone "$@"
	git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
	git -C "$dir" checkout -q FETCH_HEAD
	[ "$(git -C "$dir" rev-parse HEAD)" = "$sha" ]
}

sparse_fetch "$DEST/cvi_mpi" https://github.com/sophgo/cvi_mpi.git \
	"$SOPHGO_CVI_MPI_SHA" \
	/Makefile.param /include/ /sample/common/ /component/panel/cv181x/ \
	/modules/sys/ /modules/venc/ /modules/vdec/ /modules/vi/ /modules/vpss/ /modules/vo/ \
	/modules/gdc/ /modules/rgn/ /modules/bin/include/ \
	/modules/ive/include/ /3rdparty/inih/
sparse_fetch "$DEST/osdrv-uapi" https://github.com/sophgo/osdrv.git \
	"$SOPHGO_OSDRV_SHA" /interdrv/include/
sparse_fetch "$DEST/sensor-list" https://github.com/sophgo/SensorSupportList.git \
	"$SOPHGO_SENSOR_LIST_SHA" /common/

# Each directory's patches apply in the order of its series file.
apply_series() {
	dir=$1
	for patch in $(grep -Ev '^(#|$)' "$PATCHES/$dir/series"); do
		patch -d "$DEST/$dir" -p1 --forward --fuzz=0 <"$PATCHES/$dir/$patch"
	done
}
apply_series cvi_mpi
apply_series osdrv-uapi

# What the patches must have changed (`!` alone would not stop `set -e`).
has() { grep -q "$1" "$2" || { echo "patch check failed: $2 lacks $1" >&2; exit 1; }; }
lacks() { ! grep -q "$1" "$2" || { echo "patch check failed: $2 still has $1" >&2; exit 1; }; }
lacks vi_dbg_handler "$DEST/cvi_mpi/modules/vi/src/cvi_vi.c"
lacks '"/dev/mem"' "$DEST/cvi_mpi/modules/sys/src/devmem.c"
has VENC_MAP_WINDOWS "$DEST/cvi_mpi/modules/venc/src/cvi_venc.c"
lacks 'system("devmem' "$DEST/cvi_mpi/modules/sys/src/cvi_sys.c"
has kvm_read_dimension "$DEST/cvi_mpi/sample/common/sample_common_sensor.c"
has VIDEO_FORMAT_LINEAR_BT709 "$DEST/cvi_mpi/include/linux/cvi_comm_video.h"
has VIDEO_FORMAT_LINEAR_BT709 "$DEST/osdrv-uapi/interdrv/include/common/uapi/linux/cvi_comm_video.h"
