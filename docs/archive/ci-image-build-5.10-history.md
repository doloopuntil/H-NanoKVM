# CI image build: the 5.10 pipeline's history

> **Archived record.** Kept for provenance and not maintained; facts here describe the
> time it was written. For the current documentation, start at [docs/README.md](../README.md).

Moved out of [CI image build](../development/ci-image-build.md). It records how the removed
5.10 pipeline stopped depending on published artifacts.

## The pipeline

The 5.10 workflow, `.github/workflows/system-image.yml`, was removed on 2026-11-13 with the
rest of the 5.10 build (its defconfig, scripts and `support/sg2002/kernel/5.10.265`); git
history keeps them. It had six jobs: `vendor-sdk-source`, `vendor-sdk`,
`build-native-libkvm`, `build-kernel` (the rehydrated 5.10.265 kernel), `build-modules`
(57 modules checked against the kernel's vermagic and `System.map` with `depmod -e`) and
`build-image` (Buildroot, the `kvmapp` bridge, rootfs, boot FIT and recovery-SD image).
Its artifact was `sg2002-recovery-sd-image` with `hardened-sg2002-port.img.xz`. The rest of
this page records how that pipeline stopped depending on published artifacts; the 6.18
pipeline inherits the result. Files it names that only the 5.10 build used are gone.

## Why this exists

The originally published `hardened-system-0.3.0-raw.12` release (and the
system-image releases before it) were built locally by the maintainer and
never had a CI job behind them -- `woffko/Hardened_NanoKVM` ships the build
scripts but no workflow invokes them (confirmed: its only workflow is an
unrelated issue-tracker webhook). Fixing the two missing CLI tools
(`nano`, `wg`) that started this work could have meant just patching the
published image. Instead, the goal became rebuilding the whole system from
source in CI so a result can be checked, not just claimed -- if this project
ever proposes an upstream PR, a maintainer should be able to see the
rebuild run clean rather than trust it blindly.

That goal only has teeth if the CI rebuild doesn't quietly lean on the
thing it's supposed to replace. The sections below track how the 5.10
pipeline stopped depending on the published raw.12 archive, and what closed
each dependency.

## raw.12 dependency status

Everything below refers to the *published* `hardened-nanokvm-system-0.3.0-raw.12.tar.gz`
system archive specifically -- not the separate `kvmapp` app-package
archive, which retains one deliberate exception (see "Explicitly out of
scope" below). **The pipeline no longer fetches this archive at all.**

### Closed

| Content | How it's sourced now | Evidence |
| --- | --- | --- |
| All kernel modules (in-tree, external and media; the manifests list them and `scripts/expected-module-count.sh` adds them up) | Rebuilt from source: in-tree modules from this pipeline's own kernel build; the video, codec and other `interdrv` modules (including the media modules) from public `sophgo/osdrv` at `SOPHGO_OSDRV_SHA` with the `sophgo-osdrv-1b3a496-*.patch` set; WiFi/BT/touch (`3rd/`) from the vendor SDK's `osdrv/extdrv` | `support/sg2002/kernel/5.10.265/manifests/external-modules.txt`; workflow steps "Fetch public sophgo/osdrv source" through "Substitute freshly-built modules into the runtime staging dir" |
| `libkvm_mmf.so` | Built from source in the `build-image` job: `support/sg2002` with plain CMake and Buildroot's own GCC 14.4 (the toolchain that builds the rootfs), at `-O2`. `libkvm_mmf.so` compiles in the vendor SDK's LT6911 driver with the chip-ID probe removed, starts capture without the ISP and links no ISP/3A library. MaixCDK's camera, image and I2C layers are gone, and so is `libkvm.so`: the Rust backend links `libkvm_mmf.so` directly. Never depended on raw.12 either way | `scripts/build-sg2002-native.sh`; `server-rust/scripts/build-linked-libkvm.sh` |
| OpenCV (`core`/`highgui`/`imgcodecs`/`imgproc`, and `video`/`dnn`/`calib3d`/`features2d`/`flann`/`protobuf` before them) | No longer shipped: only MaixCDK's image class used OpenCV, and nothing links it any more. `libgomp` went with them (only `opencv_core` needed it) | `support/sg2002/CMakeLists.txt` |
| `/mnt/system/usr/bin` (49 CVITEK sample/test binaries) | Deleted entirely -- no static or `dlopen()` reference anywhere in tracked source | `server-rust/native/README.md` ("/mnt/system/usr") |
| `/mnt/system/usr/lib` minus one file (32 files incl. `3rd/`) | Deleted entirely -- proven redundant against `dl_lib`'s search-path priority | same |
| `libsys.so`, `libvenc.so`, `libvdec.so`, `libvi.so`, `libvpss.so`, `libvo.so`, `libgdc.so`, `librgn.so`, `libini.so` | Built from source in the `build-image` job with Buildroot's GCC: public `sophgo/cvi_mpi` at `SOPHGO_CVI_MPI_SHA` (the same Sophgo release as the kernel modules), with its own flags but `-O2` instead of `-Os` and the T-Head scalar extensions and `support/sg2002/middleware-patches/`, by `scripts/build-sdk-middleware.sh`. The old `libvpu.so` is split into `libvi`/`libvpss`/`libvo`/`libgdc`/`librgn` and no longer ships. The sensor enum and names come from `sophgo/SensorSupportList` at `SOPHGO_SENSOR_LIST_SHA`. `libkvm_mmf.so` links against them, compiles against the same release's headers and sample code, and the image ships them | workflow steps "Fetch the sources" (`scripts/fetch-sophgo-middleware.sh`) and "Build the native libraries" (`scripts/build-native.sh`) |
| The ~19 other CVI/audio middleware libraries `dl_lib` carried (`libcvi_*`, `libaac*`, `libcli.so`, etc.) and the 8 closed ISP/3A libraries (`libisp*`, `libae`/`af`/`awb`, `libcvi_bin*`, `libcvi_ispd2`) | Removed: nothing loads them. The image build fails unless `dl_lib` holds exactly `libkvm`, `libkvm_mmf` and the nine source-built middleware libraries | `scripts/build-buildroot-image.sh`; `server-rust/native/README.md` ("dl_lib's prebuilt middleware") |
| GCC runtime libs (`libstdc++`, `libgcc_s`) | Buildroot installs its own into `/usr/lib`, from the GCC that builds `libkvm` and the middleware. The T-Head GCC 10.2 copies (`libstdc++.so.6.0.28`, `libgcc_s.so.1`, `libatomic.so.1.2.0`) that `dl_lib` carried are gone, and the build fails if `dl_lib` ships any GCC runtime library. The vendor `libc.so` is no longer shipped: musl's loader serves `libc.so` itself | `scripts/build-buildroot-image.sh` |
| T-Head musl loader (`ld-musl-riscv64xthead.so.1`) | No longer shipped: its riscv64 `__clone` misaligns thread stacks, so everything runs on Buildroot's musl 1.2.6 loader ([riscv64 thread stack alignment](riscv-musl-stack-alignment.md)) | same |
| `libsns_lt6911.so` (LT6911 HDMI sensor plugin) | Sourced from `vendor-sdk-stock` too, from real checked-in C source in the pinned vendor SDK commit (`middleware/v2/component/isp/sensor/cv182x/lontium_lt6911/`, `sg200x` symlinked to `cv182x`). No longer byte-identical to an unmodified vendor build, deliberately: `fsbl-patches/lt6911-sensor-id-probe-removed.patch` removes the chip-ID probe, which never succeeds on this board while HDMI capture works without it. The other files `vendor-sdk-stock` produces are untouched, except `fip.bin` (next row) | `server-rust/native/README.md` ("libc.so, GCC runtime, loaders, and libsns_lt6911.so"); `buildroot-external/hnanokvm/board/sg2002/fsbl-patches/lt6911-sensor-id-probe-removed.patch` |
| `fip.bin`, `fip.std.bin`, `fip.od.bin` (FSBL, OpenSBI, U-Boot) | `vendor-sdk-stock` builds with `fsbl-patches/fsbl-overdrive-clocks.patch`, which sets `CONFIG_OD_CLK_SEL=y` in the board defconfig: the FSBL's overdrive table runs the C906 at 1050 MHz instead of 850 MHz, the video encoder at 515 MHz instead of 396 MHz, and raises VDDC from 0.96 V to 1.00 V. That build is kept as `fip.od.bin`; `build-vendor-sdk-stock.sh` then rebuilds only the FSBL with `CONFIG_OD_CLK_SEL=n` for the standard-clock `fip.bin`. The boot partition carries both, plus `fip.std.bin` as the standard copy; the server copies one over `fip.bin` (Settings > System > Performance). New images boot with standard clocks. System updates ship all three | `fsbl/plat/cv181x/platform.c` (`sys_pll_od`) in the pinned vendor SDK; `scripts/build-vendor-sdk-stock.sh`; `buildroot-external/hnanokvm/board/sg2002/fsbl-patches/fsbl-overdrive-clocks.patch` |

**No file shipped in the final image still comes from raw.12.** The
kernel/rootfs closure work, the `dl_lib` middleware closure, and this last
round together account for every file the pipeline ever pulled from it.

### `kvm_system`: replaced by the server's front panel

`kvm_system` used to be the one exception: it was taken from the published
`kvmapp` app-package archive (`hardened-nanokvm-kvmapp-2.0.42.tar.gz`), because
the maintainer's build carried the 26 native-audit fixes and rebuilding it
needed MaixCDK, which the pipeline did not have. It was then built from source,
first with MaixCDK, later as a plain CMake target. Now it is gone: the OLED, the
button and the Wi-Fi setup are a thread of the Rust server (`server-rust/src/front_panel`),
checked against goldens recorded from the C++ program.

Nothing we build uses the vector extension (XTheadVector). The native code
and the middleware are compiled by Buildroot's GCC 14.4 with the same
`-march` as musl (`rv64gc` plus `xtheadba`, `xtheadbb`, `xtheadbs`,
`xtheadcondmov`, `xtheadmemidx`, `xtheadmempair`, `xtheadmac`) and
`-mtune=thead-c906`. Buildroot builds musl with the same T-Head scalar extensions as the
Rust server (`MUSL_EXTRA_CFLAGS` in `buildroot-external/hnanokvm/external.mk`),
and the rootfs validator checks `/usr/lib/libc.so`'s architecture tag; the rest of
Buildroot's userspace is plain `rv64gc`. Under QEMU's C906 model this musl runs
25–36% fewer instructions in `memcpy`, `memmove` and `memset` on 4 KB and larger
buffers, and 5–15% fewer in `malloc`, `qsort`, `strcmp` and `strlen`.
An audit of the image before this change found vector instructions
only in the vector loader's `memcpy`, used by `kvm_system` alone; on the scalar
loader `kvm_system` used the same CPU (7 vs 8 ticks per minute).

The pipeline downloads no published Hardened artifact at all.

### The module-tree structure: closed too, no image needed at all

The kernel module *paths* (some nest under `3rd/`) used to come from
raw.12's own `system/ko/` tree, purely so the pipeline knew where each
freshly-rebuilt `.ko` belonged -- module content itself was never sourced
from raw.12 once the kernel-module rebuild work closed that gap. This
turned out not to need any image at all:
`support/sg2002/kernel/5.10.265/manifests/external-modules.txt` already
encodes the full destination path for every external module (`3rd/`
included), `in-tree-modules.txt` gives the in-tree ones, and
`media-modules.txt` the media ones -- the complete structure,
entirely from files already tracked in this repo. `system-image.yml`
now builds this as an empty-file skeleton straight from the manifests, no
network fetch involved; `hardened-source-media-provenance.txt` is
regenerated from already-pinned values the same way.

**raw.12 is no longer fetched anywhere in this pipeline.** One
diagnostic, not a structural or content dependency worth keeping, was
removed while closing this: the old local `soph_vc_driver.ko` build script
(since retired with the rest of the mixed codec chain) used to diff `soph_vc_driver.ko`'s module parameters against an "old"
reference copy pulled from raw.12 -- a real comparison, since `modinfo`
needs an actual valid module, not something a placeholder could satisfy.
That comparison is gone rather than kept as a narrower exception.

## Verification methodology

Every claim above is backed by one of:

- **Byte-for-byte comparison** (`cmp`/`sha256sum`) between a candidate
  source and raw.12's shipped copy, not just matching filenames/sizes.
- **Exhaustive symbol-table analysis** (`readelf --dyn-syms`) for the
  `libkvm.so` OpenCV dependency removal, checking every undefined symbol
  against every candidate export set.
- **`dlopen()` reference search** across every native binary and every
  tracked script, for content removed on the basis of "nothing references
  it."
- **SHA-256 pinning** throughout the workflow and in the 5.10 rootfs
  validator (`scripts/validate-buildroot-rootfs.sh`, removed with
  the 5.10 build), which re-checked final image content against pinned hashes
  regardless of which step produced it.

Dead ends are documented, not silently dropped: the public
`sophgo/host-tools` cross-toolchain repo was tried for both the loaders and
`libc.so` before `vendor-sdk-stock` was tried -- it's a generic
cross-toolchain build (unstripped, wrong size), not the vendor's on-device
runtime build, and that negative result is recorded in
`server-rust/native/README.md` alongside the positive ones so it isn't
re-attempted.

