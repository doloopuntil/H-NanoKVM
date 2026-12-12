---
status: current
applies-to: system 1.0.0 / app 1.0.0 (Linux 6.18)
last-checked: 2026-12-08
source: .github/workflows/build-system.yml, .github/workflows/build-app.yml
---

# CI image build

## Run it

```sh
gh workflow run build-system.yml --ref <branch>
```

The run takes about 30 minutes with warm caches and about an hour from cold. When it finishes:

- `hnanokvm-system-image` (kept 14 days) holds `sd-image/hnanokvm-system.img.xz` with its
  `SHA256SUMS`, and `_reports/` with the boot-partition listing, the FIT summary, the module
  list, the hashes and `summary.md`.
- `hnanokvm-system-update` (14 days) holds the unsigned system-update archive made from the
  same image.
- `hnanokvm-application-update` (14 days) holds `hnanokvm-kvmapp-<version>.tar.gz`, the
  application alone, the version in `update-info.env`, and the signing helper
  `sign-local-application-update.sh` with its README, as the system artifact does
  (`scripts/package-local-application-update.sh`). `build-app.yml` makes the same
  artifact without the image ([below](#application-only-build)).

Flash the `.img.xz` as described in [Install](../guide/install.md).

`release.yml` with kind `system` attaches this image to the release
`hnanokvm-system-<version>` as `hnanokvm-system-<version>.img.xz`, with a `SHA256SUMS` made after
the rename. It first checks the image against the run's own `SHA256SUMS`, tests the archive
with `xz -t` and refuses one over the 2 GiB asset limit, also with *publish* off. The image is
not signed: only the update archive and its metadata are.

The application version is `kvmapp/version`: the kvmapp package and the workflow read it, and
the build checks the staged package and the installed `/kvmapp/version` against it. The system
version of a build is `SYSTEM_VERSION_BASE` (`build-system.yml`, `1.0`) with the run number as its
last part (run 5 is `1.0.5`), so each build is newer than the one before. It is computed first
and is the version of the SD image (`/etc/kvm/system-version.json`, which the build checks) and
of the update archive alike. The run number counts per workflow file: renaming the workflow
restarts it, so a later rename needs a higher base or published releases to be removed.

## What it builds

`.github/workflows/build-system.yml` builds the SD image from source on
`ubuntu-26.04`, `workflow_dispatch` only. One Buildroot tree, configured from
`hnanokvm_defconfig` with two external trees (this repository's
`buildroot-external/hnanokvm` and the pinned licheerv tree fetched by
`scripts/fetch-licheerv-external.sh`), builds:

- the musl toolchain and the userland;
- Linux 6.18.66 with licheerv's patch series and our board patches, configured from
  `board/sg2002/linux-6.18/nanokvm_defconfig` plus `nanokvm.fragment`, and the
  `sg2002-nanokvm.dts` device tree;
  Moving to a newer 6.18.x means the version in the defconfig, the two hash directories under
  `board/sg2002/patches`, `EXPECTED_KERNEL_RELEASE` in the workflow and the build script, and a
  check that every patch still applies, including licheerv's, which come from our fork;
- the 11 Sophgo media modules (`hnanokvm-soph-media`, `sophgo/osdrv` at `SOPHGO_OSDRV_SHA`);
- OpenSBI 1.9 (licheerv's reset driver with our warm-reset patch), U-Boot 2026.10, and the
  FSBL from `sophgo/fsbl` (branch `sg200x-dev`, pinned as `SOPHGO_FSBL_SHA` in `scripts/source-pins.sh`), packed into
  `fip.std.bin` and `fip.od.bin` (`hnanokvm-sg2002-fip`; `fip.bin` is a copy of the standard
  one);
- the root filesystem with the `kvmapp` package.

`board/sg2002/linux-6.18/post-image.sh` then packs the boot FIT (`boot.itb`: LZ4 kernel,
DTB and the recovery initramfs, each with a SHA-256 hash U-Boot checks), `boot.scr`, the
32 MiB boot partition and `hnanokvm-system.img` (`genimage.cfg`: a FAT boot partition and
an ext4 root partition).

## Buildroot version

`scripts/buildroot-pin.sh` is the one place of the Buildroot release: its version, the SHA-256 of
the tarball (buildroot.org publishes it in the `.sign` file) and the SHA-256 of the one recipe
we patch. The workflow, `make buildroot-bootstrap` and the build scripts read it. `make
buildroot-source` unpacks the tarball, applies `buildroot-external/hnanokvm/buildroot-patches/<series>/*.patch`
and writes `build/buildroot/buildroot-<version>-patched`. The series is the release without
`-rcN` or a point release, so `2026.11-rc3`, `2026.11` and `2026.11.1` share
`buildroot-patches/2026.11`. The only patch is `0001-hostapd-disable-11be.patch`: upstream builds
802.11be, which the access point does not use. Per-package patches for versions Buildroot
builds (BusyBox, Linux, U-Boot, OpenSBI) are under `board/sg2002/patches` and are not part of
this.

To move to another release:

1. Set `BUILDROOT_VERSION` and `BUILDROOT_ARCHIVE_SHA256` in `scripts/buildroot-pin.sh`.
2. Run `make buildroot-source`. It stops if `package/hostapd/hostapd.mk` changed: read
   Buildroot's change, rebase the patch if needed, and set `BUILDROOT_HOSTAPD_MK_SHA256` and the
   patch hash in `scripts/prepare-buildroot-source.sh`.
3. Configure with `hnanokvm_defconfig` and compare package versions and legacy options
   (`make show-info`, the migration chapter of the Buildroot manual). A release that changes the
   version of BusyBox, OpenSSL, Linux headers or musl needs the matching directory under
   `board/sg2002/patches` (or none, if upstream now carries the fix).
4. Dispatch the workflow. A release with a different `package/musl` still has to pass the
   musl checks of `scripts/validate-rootfs.sh` and keep the stack alignment fix of
   [riscv64 thread stack alignment](riscv-musl-stack-alignment.md).

## Pipeline shape

One job, `build-image`, with the compiler and download caches saved even when it fails, so a
rerun mostly compiles from cache. The vendor SDK is not built: nothing in the 6.18 image
comes from its stock image.

- **`build-image`**: runs `scripts/build-buildroot-image.sh toolchain` first, which
  configures Buildroot and builds only its cross-compiler (GCC 15.3, Buildroot's default) and musl 1.2.6. That one
  toolchain then builds the Sophgo middleware (`scripts/build-sdk-middleware.sh`), and, after
  `scripts/stage-sg2002-sdk.sh` has staged its headers and sample code, `libkvm_mmf.so` with
  plain CMake
  (`support/sg2002/CMakeLists.txt`, `scripts/build-sg2002-native.sh`). That script checks the
  stack protector, full RELRO, no RPATH, the T-Head scalar extensions and no vector code, and
  that `libkvm_mmf.so` exports exactly its map, which covers what the server binds. The Rust
  server links against the fresh `libkvm_mmf` and against `libc.so` and the
  headers from the sysroot of Buildroot's compiler, the same musl it runs on. The job then runs
  `scripts/build-buildroot-image.sh build` in the same output directory: Buildroot without
  the post-image step, followed by checks on the result (the kernel
  release string and that every board patch was applied, `DEVMEM` off, signed modules only, lockdown and the memory-safety
  options in the kernel `.config`, a signature on every `.ko`, no `devmem` in BusyBox, U-Boot's `BOOTDELAY=0` and its TRNG seed options,
  the 11 modules in
  `/lib/modules/6.18.66/extra`, Buildroot's `libstdc++` and `libgcc_s` in `/usr/lib` and no
  GCC runtime, OpenCV or `libgomp` in `dl_lib`, a `libsys.so` that maps through
  `/dev/cvi-sys` and not `/dev/mem`, the `sg2002-hnanokvm-sd` target and
  kernel version in `system-version.json`, `scripts/validate-nanokvm-rootfs.sh`, and
  `scripts/validate-rootfs.sh`: BusyBox not setuid, every account but root locked and root
  locked until the first setup, no empty SSH passwords, the pinned filesystem UUID, required and
  forbidden packages, the Avahi limits, musl built for the T-Head extensions, and the installed init scripts matching the packaged ones). It
  then, in the same job, a further step runs `post-image.sh`
  (`build-buildroot-image.sh assemble`), checks the boot partition (three FIPs,
  `boot.scr`, `boot.itb`, `ver`) and the FIT (LZ4 kernel, DTB, initramfs), packages the
  system-update archive with `scripts/package-local-system-update.sh`, and compresses the
  image.

The workflow runs in the `hnanokvm-image-build` concurrency group
(`cancel-in-progress: false`): dispatches queue rather than race.

### What the 6.18 build sources differently from the removed 5.10 pipeline

| Content | 5.10 pipeline | 6.18 pipeline |
| --- | --- | --- |
| Toolchain for kernel and modules | `sophgo/host-tools` GCC | Buildroot's own musl GCC |
| Kernel | vendor 5.10 rehydrated to 5.10.265 from `git.kernel.org` stable | Linux 6.18.66 from kernel.org through Buildroot, licheerv patches plus ours |
| Kernel modules | 57 in-tree, external and media modules into the `/mnt/system/ko` skeleton | built in except the 11 media modules (`hnanokvm-soph-media`) and the Wi-Fi/BT modules |
| FSBL, OpenSBI, U-Boot | vendor SDK stock build (U-Boot 2021.10) | FSBL from `sophgo/fsbl`, OpenSBI 1.9 and U-Boot 2026.10 from Buildroot |
| Boot payload | `boot.sd` | `boot.scr` and the verified FIT `boot.itb` |
| Media middleware and `libkvm` | `build-native-libkvm`, T-Head GCC 10.2 | Buildroot's GCC 15.3, in the `build-image` job |
| GCC runtime | `vendor-sdk-stock` | Buildroot's, in `/usr/lib` |
| `libsns_lt6911.so` | `vendor-sdk-stock` | not shipped: nothing loads it |

The FIPs hold no vendor blob: Sophgo's FSBL sets up the DDR from its own source and no
longer packs `ddr_param.bin`. The board's memory map, `cvi_board_memmap.h` in the
`hnanokvm-sg2002-fip` package, holds the seven addresses our BL2 build reads, taken from the
LicheeRV Nano SDK's `memmap.py`; the 5.10 carveouts (ION, ISP, boot logo) are left out.

## Application-only build

`.github/workflows/build-app.yml` (`gh workflow run build-app.yml --ref <branch>`) builds the
application update without the kernel, FIPs and rootfs, for an application release on a system
that did not change. It runs the same steps as `build-system.yml` up to the application package:
Buildroot's toolchain (the same defconfig, so the same GCC and musl), `scripts/build-native.sh`,
`cargo test`, the web build, the server and `scripts/package-rust-kvmapp.sh`. It uploads
`hnanokvm-application-update` under the same name, so `release.yml` takes its run id with kind
`application`:

1. Raise `kvmapp/version` and push.
2. Run `build-app.yml`.
3. Run `release.yml` with kind `application`, that run id and *publish* off; check the signed
   `latest.json`, then run it again with *publish* on.

The workflow only restores the Buildroot download and compiler caches that `build-system.yml`
saves; it saves none of its own. It does not fetch the FSBL. It has its own concurrency group and
does not queue behind an image build.

The source pins (Sophgo, licheerv, Rust) are in `scripts/source-pins.sh`, which both workflows,
the fetch scripts and two Buildroot packages read.

### Native ABI

The application ships the Sophgo middleware libraries and links against the system's musl, and
the libraries talk to the media kernel modules, so an application works only on a system built
with the same native inputs. `scripts/native-abi.sh` hashes them: the Buildroot pin and patches,
the toolchain and kernel-header options of the defconfig, how musl is built, the Sophgo and
licheerv pins, the middleware and osdrv patches, and the kernel's patches, configuration and
device tree. Package choices, init scripts and the rest of the root filesystem are not part of
it. `scripts/test-native-abi.sh` checks what changes the value and what does not.

Both workflows write the value as `NATIVE_ABI` in `update-info.env`, and `release.yml` keeps
it:

- a system release carries it as the asset `native-abi.env` of `hnanokvm-system-<version>`;
- an application release is refused unless a published system has the same value and the
  stable channel is on a system with it, and its `required_system_version` is raised to the
  first published system that has it (the input is only a floor). An application built from a
  commit that changes a native input therefore waits for its system: build and release the
  system, promote it to stable, then release the application.

## The 5.10 pipeline (removed)

The 5.10 workflow and its build were removed on 2026-11-13; git history keeps them. How that
pipeline stopped depending on published artifacts is recorded in
[the archive](../archive/ci-image-build-5.10-history.md).

## External dependency audit

Every external source the 6.18 build fetches, all pinned to a commit or a release:

| External source | What it provides |
| --- | --- |
| `buildroot.org` | The Buildroot release, and through it the cross-compiler (GCC 15.3, musl 1.2.6) that builds the whole image, native code included, and the Linux 6.18 source from kernel.org |
| `doloopuntil/buildroot-external-licheervnano` | The licheerv patch series and board files for Linux 6.18: a fork of `lone0/buildroot-external-licheervnano` whose patches apply to 6.18.29, 6.18.65 and 6.18.66 |
| `sophgo/fsbl` | The FSBL source |
| `sophgo/osdrv` and `sophgo/cvi_mpi` (one dated release) | The media kernel modules and the middleware libraries; one release for both keeps the user/kernel structs consistent |
| `sophgo/SensorSupportList` | The sensor list the middleware build needs |

No toolchain is downloaded on its own: `sophgo/host-tools`, MaixCDK and the T-Head GCC are
gone (2026-11-15). The 5.10 pipeline's audit, with `host-tools` and the `git.kernel.org` 5.10
rehydration, is in git history.

## Related documents

- [`server-rust/native/README.md`](../../server-rust/native/README.md) -- the
  detailed per-file evidence this document summarizes.
- [`vendor-sdk-build.md`](../archive/vendor-sdk-build.md) -- how `make vendor-sdk-stock`
  itself works and what it produces.
- [`latest-buildroot-port.md`](../archive/latest-buildroot-port.md) -- a separate,
  earlier effort: the historical hardware-acceptance log for porting the 5.10 system to
  official Buildroot, with physical device testing.
