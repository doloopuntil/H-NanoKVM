---
status: Phases 0 to 7 done and on main (the 6.18 line). Open, in this order: the 24 h soak, the power-cut durability test
applies-to: the last 5.10 system -> system 1.0.0 on Linux 6.18
last-checked: 2026-12-04
---

# Plan: migrate from the vendor 5.10 kernel to mainline 6.18

This is a hand-off document. A new session should be able to start work from it
without the conversation that produced it. Read sections 1 to 3 first, then pick
a phase in section 7.

Evidence tags used throughout:

- **[V]** verified by reading source or by a trial build during the analysis.
- **[I]** inferred from names, docs or behaviour; plausible but not proven.
- **[U]** unverified; needs the device (the Lite) or more reading.

Sections 1 to 6 were written before the hardware work; the notes under each phase in section 7 record what was run on the Lite.

## 1. Decisions already made

| Topic | Decision |
| --- | --- |
| Target kernel | Mainline **6.18 LTS**. The licheerv tree pins 6.18.29; we build the newest 6.18.x (6.18.65 on 2026-11-25), from our fork of the licheerv tree, whose patches also apply to the newer stable series (`1e7b8dd2`). 5.10 LTS ends in December 2026. |
| Hardware to support | NanoKVM **Lite**, **Cube (Full)** and **PCIe**. **Not alpha** (early access, no longer sold). |
| Hardware available | **Lite only.** Cube and PCIe work is done by review and by testers. |
| Mailbox | Keep the **mainline `cv1800` mailbox driver**. Drop the vendor `soph_rtos_cmdqu`. |
| Allocator | Keep the **carveout allocator** in `soph_sys` (your `sys-carveout-allocator` patch). Do not switch to the CMA dma-heap design. |
| Goal | No new closed binaries; keep building everything possible from source (see section 4.4). |
| Integration shape | **Two `BR2_EXTERNAL` trees** in one build (section 1.1). |
| Boot payload | **FIT** (kernel + DTBs in one file, the successor of today's `boot.sd`). The FIPs are separate and unchanged in role (section 6.5). |
| libc | **musl 1.2.6 built for the T-Head extensions**, already on `main` (`MUSL_EXTRA_CFLAGS` in `external.mk`, commit `aebe6ec`); the vendor loader is gone. Kept after the A/B (section 6.6); remaining: the 24 h soak. |
| T-Head ISA extensions | Enable them across the userland where the risk is manageable (section 6.7); **not** in the kernel or boot firmware. One feature set, one switch. |
| Framebuffer | **None.** No `cvifb` boot-logo reservation (7.8 MiB) and no `soph_fb`: the NanoKVM has no display output, and the OLED is an I2C device driven from user space by `kvm_system`. |
| Kernel optimisation | **`CONFIG_CC_OPTIMIZE_FOR_PERFORMANCE` (`-O2`)**, not the vendor 5.10's `-Os`. The out-of-tree media modules inherit it. Measured cost in section 6.4.1. |
| FIP contents | **Built from source**: FSBL (from the pinned SDK), OpenSBI, U-Boot. `ddr_param.bin` has no source anywhere and comes from the pinned SDK's FSBL tree (section 6.5). No C906L image for now. Nothing from the licheerv/varyhin firmware packages. |
| 5.10 compatibility | **None where it costs anything.** Devices move to 6.x by a full reflash, so scripts and the server may drop 5.10-only paths (`/proc/cviusb/otg_role`, the 5.10 module list) as they are touched. Until the 6.x workflow exists, the 5.10 CI image is only a source of rootfs for test cards. |

### 1.1 The two external trees

```sh
make BR2_EXTERNAL=<repo>/buildroot-external/hardened-sg2002:<path>/buildroot-external-licheervnano \
     <defconfig>
```

| Tree | Path | `external.desc` name | Supplies |
| --- | --- | --- | --- |
| Hardened | `buildroot-external/hardened-sg2002` (a **subdirectory** of this repo, not the repo root) | `HARDENED_SG2002` | musl userland, `kvmapp`, vendor-runtime and firmware packages, BusyBox/OpenSSL CVE patches, NanoKVM genimage layout, the top-level defconfig, and the new media-module package |
| licheerv | root of `buildroot-external-licheervnano` | `SIPEED_LICHEERV_NANO` | Linux 6.18 patch series, U-Boot 2025.10, OpenSBI 1.8.1, FSBL and FIP packages, `soph-tpu` and `aic8800-modules` as module-package templates |

Base: Buildroot 2026.05.1. The defconfig lives in Hardened's `configs/` and sets
`BR2_GLOBAL_PATCH_DIR` to both `board/sg2002/patches` (Hardened) and
`board/licheervnano` (licheerv).

Collision check, 2026-10-29 [V]: no collisions.

- Package directories: Hardened has `hardened-aic8800-sdio-firmware`,
  `hardened-cvitek-riscv64-musl-sysroot`, `hardened-nanokvm-kvmapp`,
  `hardened-sg2002-codec-firmware`, `hardened-sg2002-vendor-runtime`. licheerv has
  `aic8800-modules`, `cv1800-mbox-demo`, `sg2002-8051-demo`, `soph-tpu`, and under
  `boot/` `fip-sg200x`, `fsbl-sg200x`, `licheervnano-firmware`. No shared names.
- Kconfig symbols (6 and 7) are all distinct; no make variable is assigned by both
  trees' `.mk` files.
- None of the 12 names matches a directory under `package/` or `boot/` in Buildroot
  2026.05.1 (compared against all 2,987).
- Global patch directories cover different packages: Hardened `busybox` and
  `libopenssl`; licheerv `linux`, `uboot` and `opensbi`.

Handle these in the combined defconfig (not name collisions):

- **AIC8800 firmware:** Hardened's package installs the lxowalle repo to
  `/usr/lib/firmware/aic8800_sdio/`; licheerv's `licheervnano-firmware` installs
  varyhin's copy to `/lib/firmware/aic8800_sdio/aic8800_and_aic8800D80/`. With a
  merged `/usr` these share one directory tree. Select **one** source (Hardened's
  fits the source-only goal). The `aic8800-modules` kernel package is still taken
  from licheerv.
- **Root filesystem overlays:** both trees ship `/etc/ssh/sshd_config`. Use
  Hardened's overlay only, or order them deliberately. licheerv's overlay also
  carries the AIC8800 `modprobe.d` and `modules-load.d` snippets
  (`options aic8800_fdrv aicwf_dbg_level=1 ps_on=0`; load `aic8800_bsp`,
  `aic8800_fdrv`, `aic8800_btlpm`, `i2c-dev`); copy them across if Wi-Fi is enabled
  (PCIe).
- **Prebuilt boot blobs:** selecting `BR2_TARGET_FIP_SG200X` depends on
  `licheervnano-firmware`, which installs prebuilt `ddr_param.bin` and
  `cvirtos.bin` from varyhin's repo. See open question Q3.
- `board/licheervnano/` also contains a `rootfs-overlay` directory; as a patch
  directory it is treated as a package name with no matching package, which is
  harmless.

Alternatives considered and not chosen: add NanoKVM as a board inside the licheerv
tree (B); copy licheerv's patches into this repo (C).

## 2. What the hardware is

Sources: the Sipeed wiki (NanoKVM Cube and PCIe pages), `S15kvmhwd`, the vendor
SDK DTS and U-Boot board init.

### 2.1 Product relationships [V]

- NanoKVM is "built on the LicheeRV Nano core board" and the image is "built on
  the LicheeRV Nano SDK and MaixCDK". LicheeRV materials apply to it; the KVM
  software does not run on a plain LicheeRV Nano.
- **Lite** = LicheeRV Nano **E** (100M Ethernet, no Wi-Fi) + an HDMI-to-CSI board.
  Ports: USB-C (HID/PC-USB), HDMI, Ethernet. No OLED, no ATX board.
- **Full** adds the NanoKVM-A/B boards and a shell: 128x64 0.96" OLED, ATX
  control and auxiliary power over USB-C.
- **PCIe**: "same SoC", not necessarily the Sipeed module. 64x32 0.49" OLED, ATX
  through a 9-pin header (no HDD LED), optional Wi-Fi, optional PoE, powered from
  the PCIe slot, BOOT button on the bracket.
- Cube and PCIe "share the same image and applications, automatically adapting
  to different hardware versions".
- The Cube wiki still describes camera/touch/mic/amp circuits kept on the PCB;
  application 2.2.6 and firmware 1.4.1 removed those drivers. The touchscreen
  modules (`gt9xx`, `hynitron`, `ts_gslX680`) in the 5.10 manifest need **not**
  be ported.

### 2.2 `/etc/kvm/hw` values [V]

| Value | Meaning | Status |
| --- | --- | --- |
| `alpha` | early access Full (OLED at `0x3d` on hardware I2C1) | **dropped** |
| `beta` | official Full and Lite | supported |
| `pcie` | NanoKVM PCIe (OLED at `0x3c` on bit-bang I2C bus 5) | supported |

Detection in `S15kvmhwd` today: probe `0x3d` on bus 1 (alpha); otherwise probe
`0x3c` on bus 5 (pcie); otherwise beta. Lite vs Full is **not** decided here: the
app uses `oled_exist` and `wifi_exist` (a Lite is "a `beta` board with no OLED
and no Wi-Fi"; see `docs/guide/power-and-hardware.md`).

### 2.3 Pin and GPIO facts for beta and pcie [V unless noted]

The device tree used today is the **unmodified Sipeed LicheeRV Nano DTS**
(`sg2002_licheervnano_sd.dtb`) plus `hardened-overrides.dtsi`. All NanoKVM
specific pin setup is done at boot by `devmem` pokes in `S15kvmhwd`, on top of
what the vendor U-Boot (`cvi_board_init.c`) already set. Pad names come from the
vendor `pinctrl-mars.h`; the table lists what survives after dropping alpha.

| FMUX reg (base `0x03001000`) | Pad | Vendor U-Boot default | `S15kvmhwd` (beta/pcie) | Use |
| --- | --- | --- | --- | --- |
| `0x3C 0x50 0x54 0x58 0x5C 0x60` | A15 A22 A25 A27 A23 A24 | GPIO (3) | GPIO (3), same | ATX power/reset/LEDs, OLED reset, bit-bang I2C (A15 SCL, A27 SDA) |
| `0x4C` | A26 | GPIO (3) | GPIO (3) | Wi-Fi enable (driven 1 after detection) |
| `0xD0..0xE4` | SD1 D3..CLK | SDIO (0) | SDIO (0), same | Wi-Fi SDIO (pcie optional) |
| `0x68` `0x64` | A18 A19 (JTAG pads) | UART1 CTS/RTS (4) | UART1 RX/TX (6) | serial port 1 |
| `0x70` `0x74` | A28 A29 | UART1 TX/RX (1) | UART2 TX/RX (2) | serial port 2 |

Only the two UART rows actually change anything. Everything else repeats the
default and can become pinctrl states in the DT.

GPIO numbers hard-coded in `S15kvmhwd` and `server-rust/src/api/vm.rs`:

- beta: reset key 505 (A25), power key 503 (A23), power LED 504 (A24), OLED reset 502 (A22).
- pcie adds HDMI-chip reset **451**.
- Wi-Fi enable 506 (A26).
- These are vendor-kernel sysfs numbers (port A base 480, B 448, C 416, D 384, PWR
  352; 451 is port B pin 3 [V, Phase 0]). **They will not be stable under 6.18**
  (section 6.4).

HDMI bridge variant, probed on **I2C bus 4** (the camera I2C, pads
`PWR_GPIO6/8` = `IIC4`): `0x2c` = `c`, `0x2b` without `0x44` = `d`, `0x2b` with
`0x44` = `ux`, none = `ue`. Written to `/etc/kvm/hdmi_version`. The Lite used for
testing has `ux` [V, Phase 0].

Vendor DTS facts worth keeping [V]: `mipi_rx { snsr-reset = <&porte 1 ...> }`;
bit-bang `i2c5@gpio` on A15/A27; `spi4@gpio` on A22/A23/A24/A25 (these pads are
ATX lines on NanoKVM); user key on A30; user LED on A14; `4340000.usb` is the USB
device controller (UDC name used by scripts and by `kvm_system`).

## 3. Current system (what we are migrating from)

### 3.1 Boot chain [V]

BootROM -> **vendor FSBL** (with `fsbl-boot-guard.patch` and
`fsbl-overdrive-clocks.patch`; produces `fip.od.bin` and `fip.std.bin`, with
`fip.bin` a copy of one of them) -> OpenSBI -> **vendor U-Boot 2021.10** ->
`boot.sd` (FIT with kernel, initramfs and DTB). The Hardened FIPs carry **no**
C906L image (`BLCP_2ND` size and run address are 0 in both `fip.std.bin` and
`fip.od.bin` [V, Phase 1]), so the FSBL leaves the C906L idle; the vendor memmap
still sets aside `0x8fe00000` (2 MiB) for one.

Vendor memory map (`reference/cvi_board_memmap.h`, `memmap.py`) [V]:
DRAM `0x80000000`, 256 MiB. FreeRTOS `0x8fe00000` (2 MiB). ION/media region
**75 MiB at `0x8b300000`** (just below FreeRTOS). Boot logo 7.8 MiB below that.
Kernel RAM is 254 MiB; the media region lies inside it and is a reserved node. On
the running Lite the kernel actually placed the media region at
**`0x85178000-0x89c77fff`**, not at `0x8b300000` [V, Phase 0]; the boot-logo
region is at `0x8ab30000` as listed.

### 3.2 Kernel and modules [V]

- Vendor 5.10 kernel merged with stable 5.10.265 by patches `0001`-`0009`
  (about 6k lines: SG2002 port, CVITEK USB gadget stack, net/ioctl, stmmac, I2C
  numbering, module validation). Hardening fragments in
  `support/sg2002/kernel/5.10.265/configs/` (dmesg restrict, user namespaces off,
  SLUB freelist random on / hardened off, init-on-alloc on, ION off).
- Out-of-tree media modules from `sophgo/osdrv` at
  `1b3a49649d18488ecf54fb4fcb6c27599e433fdc` with 8 local patches (order is in
  `scripts/rebuild-vendor-external-modules-5.10-baseline.sh`). Loaded by
  `kvmapp/system/init.d/S00kmod` in this order: `soph_sys`, `soph_base`,
  `soph_rtos_cmdqu`, `soph_fast_image`, `soph_mipi_rx`, `soph_snsr_i2c`,
  `soph_vi`, `soph_vpss`, `soph_dwa`, `soph_vo`, `soph_rgn`, `soph_wdt`,
  `soph_clock_cooling`, `soph_vcodec`, `soph_jpeg`, `soph_vc_driver`, `soph_rtc`,
  `soph_ive`, `soph_mon`, `soph_pwm`, `soph_wiegand`.
- The ION removal is already done: `soph_sys` allocates from the reserved region
  (gen_pool, best fit) and exports `sys_ion_alloc[_nofd]` / `sys_ion_free[_nofd]`.

### 3.3 Userland [V]

Buildroot 2026.05.1, **musl**, SysV init, eudev, BusyBox 1.38 with CVE patches,
Rust server, React UI, `kvmapp`. The server, `nanokvm-hwmon` and `kvm_system` run
on Buildroot's musl 1.2.6 loader (`/lib/ld-musl-riscv64.so.1`); the vendor T-Head
loader and `libc.so` are no longer shipped (section 6.6). Image: 32 MiB VFAT `/boot` (FIPs, `boot.sd`,
flag files), 1.5 GiB ext4 root, exFAT `/data` taking the rest. System updates
write whole raw images (`boot.vfat`, `rootfs.sd`) to partitions 1 and 2
(`system_update.rs`); the format is kernel-agnostic.

### 3.4 What is built from source in CI [V per `ci-image-build.md`; not re-run]

Source-built: kernel, osdrv modules, `libkvm`, `libkvm_mmf`, `kvm_system`, the
cvi_mpi libraries (`libsys libvenc libvdec libvi libvpss libvo libgdc librgn
libini`, release `693a72a1d52f2e08ea767e0a72905e81f10572a5`, plus the
`no-vi-dbg-thread` patch), the LT6911 sensor (compiled into `libkvm_mmf`), FSBL,
OpenSBI, U-Boot, FIP, and (on this branch) the musl loader/runtime from
`vendor-sdk-stock`. On `main` the vendor loader and `dl_lib/libc.so` are no longer
extracted or shipped; the workflow still extracts `libc.so` and `libgcc_s.so.1` as a
link-time sysroot for the server, and the vendor `libstdc++.so.6.0.28` and friends
stay in `dl_lib`.

Still binary or unlicensed: the video **codec firmware** (`sg2002_codec_fw`, unlicensed,
installed to `/usr/share/fw_vcodec`) and the AIC8800 firmware. (Later: the audio
and helper libraries in `dl_lib/` and OpenCV are gone; `dl_lib` ships only what CI
builds from source, see `server-rust/native/README.md`.)

## 4. The licheerv tree (what it gives us)

`buildroot-external-licheervnano`
(<https://github.com/lone0/buildroot-external-licheervnano>), 4 commits, MIT.
Mainline stack for the LicheeRV Nano B/E/W/WE. [V]

### 4.1 Provides

- Linux **6.18.29** with 20 patches (`board/licheervnano/linux/0001..0023`):
  DTS for B/E/W/WE, Ethernet PHY (`0002`, `0003`), I2C, UART, **USB dwc2
  `usb@4340000`** (`0007`), audio, DMAC, user LED, TPU node (`0017`), watchdog
  (`0019`), thermal (`0020`), pinmux (`0021`), RTC (`0022`), **mailbox node**
  (`0023`, `sophgo,cv1800b-mailbox` at `0x1900000`, IRQ 101).
- U-Boot 2025.10 (4 patches; `kernel_addr_r=0x80200000` so a large Image does not
  overlap the FDT, eFuse MAC, sysreset), OpenSBI 1.8.1 (1 patch).
- FSBL package (`boot/fsbl-sg200x`, Sipeed commit `d4003f1`, 5 patches for
  mainline toolchains, built with `OD_CLK_SEL=y TPU_PERF_MODE=y`), FIP assembly
  (`boot/fip-sg200x`, uses varyhin's `fiptool`).
- `soph-tpu` and `aic8800-modules` as 6.18 out-of-tree module packages: the
  template for the osdrv package (`soph-tpu.mk` uses `$(eval $(kernel-module))`,
  a post-extract patch hook, `LINUX_MAKE_FLAGS`, `depmod`).
- Boot via extlinux; a single image with four DTBs and a variant menu.

### 4.2 Lacks

Anything for media or KVM; musl (it uses glibc); your partition layout, update
flow and boot guard; hardware validation beyond the TPU (the TPU module patch
records a hardware run on 2026-06-02; the TPU DT patch still says unverified).

### 4.3 Things to watch in it

- `board/licheervnano/linux/0001` adds `reserved-memory` for **its own**
  `cvirtos.bin` at `0x83f40000` (768 KiB, no-map). That differs from the vendor
  RTOS at `0x8fe00000`. Which RTOS image is used decides which region is reserved.
- `licheervnano-firmware.mk` installs **prebuilt `ddr_param.bin` and
  `cvirtos.bin`** (varyhin's `cvirtos.bin` is only 13,480 bytes, a minimal blob,
  not the vendor FreeRTOS image, and his notes call both "closed vendor blobs") from varyhin's repo at `3bf6e4d`. Adopting that package as-is
  adds binaries that the vendor-SDK build currently produces from source [I:
  verify the SDK build really produces both from source].
- `linux.fragment` enables CMA 64 MiB, dma-heaps, mailbox, LEDs and audio; it
  does **not** enable the USB gadget functions NanoKVM needs, the netfilter and
  WireGuard options, exFAT, or the NanoKVM hardening settings.
- Buildroot config differences: glibc vs musl, 256 MiB root vs 1.5 GiB, no
  BR2_REPRODUCIBLE/force-hash settings.

### 4.4 Source pins to keep consistent

| Item | Pin |
| --- | --- |
| osdrv | `e3622ff59a71faf2c43c390921fb5544303111d1` (2026.10.28 weekly release) |
| cvi_mpi | `923e41a3e1801573c74c27d9717f7eaf24babfa2` (2026.10.28 weekly release) |
| Sensor list | `b77f304241ed7ec920eeca3fe9a3c0ffd59009a0` (sg200x-dev, 2026.10.28 weekly release) |
| Vendor SDK (Hardened) | `d88d58feca49ef15f4cc7bd1f27dbf17dc25f85e` (sipeed/LicheeRV-Nano-Build) |
| FSBL (licheerv) | `d4003f15b35d43ad4842f427050ab2bba0114fa5` (same repo, different commit; re-check the two Hardened FSBL patches apply) |
| Linux | 6.18.29 |
| U-Boot / OpenSBI | 2025.10 / 1.8.1 |
| varyhin/licheervnano | `3bf6e4d22956d8d36644abac4b514d68ef8f0e81` |
| doloopuntil/buildroot-external-licheervnano (fork of lone0's) | `4e845728b275a0ed96d1b720219db6149194468c` (branch `opensbi-1.9`, on top of `1e7b8dd2` from `dmac-compatible-in-board-dts`; lone0's `019ffc86` was HEAD on 2026-11-05) |

osdrv and cvi_mpi must stay on the same Sophgo release; the ioctl ABI between
them is what keeps the prebuilt closed libraries working.

## 5. Trial-build evidence (osdrv against 6.18) [V]

Method (Appendix A), re-run 2026-11-05: the pinned osdrv with the 8 local patches
applied, built out of tree against Linux **6.18.29 with licheerv's 20 patches**,
riscv `defconfig` plus licheerv's `linux.fragment`, with **both** clang 18.1 and
GCC 14.2 (Buildroot's compiler family). Module `-Werror` removed; the
`.remove`-signature error downgraded to a warning (see below). Each module is
built and linked on its own (`KBUILD_MODPOST_WARN=1`), so cross-module symbols
show as warnings. Compile and link only; nothing was loaded or run.

With the compat header (Appendix B) plus `DEFINE_SEMAPHORE(x)` -> `(x, 1)`, GCC
and clang agree except where noted:

| Module | Result |
| --- | --- |
| `vi` `vpss` `vcodec` `jpeg` `rtos_cmdqu` `fast_image` `ive` | build a `.ko` with both compilers |
| `sys` | builds with GCC; clang rejects two `()` prototypes (`common/sys.c:269,278`, `-Werror=strict-prototypes`): write `(void)` |
| `base` | needs vendor header `tee_cv_private.h` |
| `cif` (soph_mipi_rx) | needs vendor header `pinctrl-mars.h` (FMUX offsets) |
| `snsr_i2c` | `struct i2c_adapter.i2c_idx` (4 uses) and `I2C_M_WRSTOP` (vendor I2C core extensions; the shim's `0` only hides the latter) |
| `vo` | legacy GPIO API (`of_get_named_gpio_flags`, `OF_GPIO_ACTIVE_LOW`, `GPIOF_*`), `pinctrl-mars.h` |
| `dwa` | missing `of_device_id` include; `chip/cv181x/ldc_test.c` includes `ion/ion.h` (test code: drop it from the build) |
| `rgn` | `<stdbool.h>` include (kernel builds with `-nostdinc`) |
| `mon` | `hrtimer_init` removed -> `hrtimer_setup` (manual) |
| `fb` | `FBINFO_DEFAULT` removed (it was `0`; delete it) |
| `cvi_vc_drv` | missing `of_device_id` include; `set_fs/get_fs/mm_segment_t` in `vdi_osal.c`; clang only: a `()` prototype in `jpeg/jdi/linux/jdi.c:425`. `cvi_soft_float.c` defines its own `do_div()`, which clashes with the kernel macro once the force-included shim pulls in `asm-generic/div64.h`; the file compiles without the shim with both compilers, so rename the function or keep the shim off that file (R7 is not clang-specific) |

`.remove` returning `int`: all 15 platform drivers still have the 5.10 signature.
GCC 14 (`-Wincompatible-pointer-types`) and clang 18
(`-Wincompatible-function-pointer-types`) reject this by default; the trial only
gets past it by downgrading the diagnostic. Every driver needs the one-line change.

Kernel symbols the modules need that 6.18.29 does not export [V by `nm` and modpost]:
`arch_sync_dma_for_device` (`sys`, the carveout allocator) and `sched_setscheduler`
(`vi`, `vpss`, `dwa`, `vo`, `cvi_vc_drv`; use the exported `sched_set_fifo` /
`sched_set_fifo_low`). `do_exit` **is** exported (`kernel/exit.c`, `EXPORT_SYMBOL`);
the earlier v6.18 trial was wrong about it. Everything else unresolved is
intra-osdrv; a full check needs `base`, `vo`, `rgn` and `cvi_vc_drv` to compile.

Headers that live only in the vendor kernel tree: `pinctrl-mars.h`
(`pinctrl-cv181x.h` in the SDK), `tee_cv_private.h`, `linux/streamline_annotate.h`.
Copy the first two from the vendor SDK (they are constants/macros); stub the
third (4 no-op macros).

Mechanical changes seen across the modules: `PDE_DATA`->`pde_data`,
`class_create` 2->1 args, `platform_driver.remove` returns `void`,
`del_timer_sync`->`timer_delete_sync`, `from_timer`->`timer_container_of`,
`MAX_USER_RT_PRIO`->`MAX_RT_PRIO`, `UTS_VERSION` needs `generated/utsversion.h`,
`DEFINE_SEMAPHORE` takes a count, `dma_buf_*` symbols are in namespace `DMA_BUF`
(`MODULE_IMPORT_NS("DMA_BUF")`) and have `*_unlocked` variants.

Clocks and resets [V by name match; vendor DTS not diffed]: every clock-name
literal found in osdrv has a mainline `CLK_*` ID (VC source/APB/AXI, VIP sys/ISP/
CSI/DISP/DSI, CAM0/1, `CLK_MIPIMPLL`, `CLK_DISPPLL`, `CLK_FPLL`, SC/IMG, DWA).
The `vi` name arrays were not enumerated. `clk_cpu` (clock cooling) has no match;
drop that module. Reset names used by the video modules: `phy0 phy-apb0 phy1
phy-apb1` (CIF); mainline has `RST_COMBO_PHY0` only, so check `phy-apb*` and
`phy1`.

Direct register access in the modules [V]: hard-coded `ioremap` of `0x03002xxx`
(clock/reset top), `0x0A0880F8`/`0x0A0C8018` (DDR PHY), `0x03000100`, and
FMUX writes in `cif`/`vo`. These bypass the mainline clk/pinctrl drivers and their
locking; see risk R3.

## 6. Gap analysis and decisions per area

### 6.1 Memory: carveout allocator and `/dev/mem`

What happens today [V]: `CVI_SYS_IonAlloc` -> `SYS_ION_ALLOC` ioctl on
`/dev/cvi-sys` (returns a physical address) -> libsys `mmap`s `/dev/mem`
(`O_SYNC` = uncached, plain = cached; cached mappings are followed by a
`SYS_CACHE_INVLD` ioctl). Kernel modules (`base/vb.c`, `vi`, `vpss`, `rgn`, `ive`,
codec `vdi`/`jdi`) allocate through the exported `sys_ion_alloc[_nofd]`.

Changes needed:

1. Replace `arch_sync_dma_for_device` with `dma_sync_single_for_device` /
   `_for_cpu` (the licheerv `soph-tpu` port did the same and was validated on
   hardware, on CMA memory). T-Head cache operations in 6.18 work on **physical**
   addresses (`th.dcache.cpa/ipa/cipa`) [V], so this should also work on a
   `no-map` region; **untested** [U].
2. Vendor reality check [V]: the vendor `ion_reserved` node (`ion-region`,
   `size` only, no `reg`, no `no-map`) is an ordinary **reserved RAM** region that
   the kernel places wherever its allocator finds room (`0x85178000` on the Lite,
   [V, Phase 0]; the memmap's `0x8b300000` is not what 5.10 uses). It stays in the linear map, so the 5.10 allocator's
   `memremap(MEMREMAP_WB)` simply returned the cached linear address. The RTOS
   region (`0x8fe00000`, 2 MiB) is **outside** the vendor memory node, so the
   vendor DT needs no reservation for it. Two ways to reproduce this in 6.18:
   - **(a) reserved, mapped RAM** (no `no-map`): `memremap(WB)` returns the cached
     linear address, the same case licheerv's `soph-tpu` port validated on
     hardware. Cost: `/dev/mem` counts it as System RAM, so `STRICT_DEVMEM` must be
     off. This is the lowest-risk match to 5.10 behaviour.
   - **(b) `no-map`**: `/dev/mem` works with `STRICT_DEVMEM`, but `memremap(WB)` on
     non-RAM falls back to `arch_memremap_wb` (device attributes on riscv; `kernel/
     iomem.c` [V by reading, I for the riscv outcome]), so the kernel-side
     "cached" pointer would not be cached. User mappings come from `/dev/mem` and
     are separate.
   Prefer (a) for Phase 2 and revisit (b) only if you want `STRICT_DEVMEM`.
3. `/dev/mem`: riscv uses the generic `STRICT_DEVMEM` check, which blocks System
   RAM [I]. The 5.10 system already needs `/dev/mem`; record this in
   `docs/reference/security-model.md`.
4. DT: add a size-only `reserved-memory` node for the media region (75 MiB, as
   the vendor `ion_reserved` node; a fixed `reg` at `0x8b300000` held the DTB that
   U-Boot relocates near the top of RAM, and `soph_sys` zeroes the region at probe) and either shrink the memory node to 254 MiB like the vendor DT or
   keep 256 MiB and reserve the RTOS region `0x8fe00000` (2 MiB, `no-map`). Give
   `soph_sys` a `memory-region`. Omit the `cvitek,rtos_image` node so
   `sys_mem_rtos_size()` skips nothing. Do not carry over the vendor `cvifb`
   node (the vendor U-Boot's boot-logo buffer, `CVIMMAP_BOOTLOGO_ADDR`
   `0x8ab30000`, 7.8 MiB): nothing uses it (no `/dev/fb*`, `soph_fb` not loaded,
   `S95nanokvm` deletes `/boot/logo.jpeg`), so the RAM goes back to the kernel.
5. Drop licheerv's 64 MiB CMA and dma-heaps (they compete for the same RAM) or
   shrink them; keep `ERRATA_THEAD_MAE` and `ERRATA_THEAD_CMO` on (verify in the
   final `.config`).
6. Process death leaks buffers (`cvi_sys_close` only releases bindings). The
   vendor ioctl path had the same behaviour; do not treat as a regression, but
   consider tracking allocations per `struct file`.

First hardware test (Phase 2): allocate one cached and one uncached buffer through
libsys, write a pattern, flush, read it back through the other mapping, then DMA a
VPSS frame into it and read it from user space.

### 6.2 Media modules

Phase 0 data ([baseline](kernel-6x-phase0-baseline.md): module use counts and the
server's open files at idle, MJPEG and H.264) decides the list.

Keep: `sys base mipi_rx(cif) vi vpss vcodec jpeg vc_driver`.
Keep for now: `dwa vo rgn`. The middleware opens `/dev/cvi-dwa`, `/dev/cvi-vo`
and `/dev/cvi-rgn` at start-up but never uses them for KVM; drop each one only
after the server starts and streams without it.
Drop: `snsr_i2c` (use count 0, no device node; the LT6911 is reached through
`/dev/i2c-4`), `ive` and `mon` (use count 0, never opened), `fb` (no display;
section 1), `rtos_cmdqu` and `fast_image` (the cmdqu's only shipped-middleware user is
the ISP library, which is not shipped; `fast_image` and `rgn` reference it from
the kernel side, so check `rgn` for a hard dependency), `clock_cooling`, `wdt` (use mainline `dw_wdt`),
`rtc` (mainline `rtc-cv1800`), `pwm`, `wiegand`, `saradc`.

For each kept module: apply the compat header, fix the items in section 5, add its
DT node. Reuse the licheerv method for nodes: build the DTB and compare reg, IRQ,
clock and reset cells byte-for-byte against the vendor node. IRQ rule:
`SOC_PERIPHERAL_IRQ(n) = n + 16` (calibrated by licheerv against vendor
`saradc`). The vendor node values are in the Sipeed SDK
(`linux_5.10/arch/riscv/boot/dts/cvitek/`, `build/boards/sg200x/`).

DT nodes to write (compatibles from osdrv): `cvitek,sys`, `cvitek,base`,
`cvitek,cif`, `cvitek,vi`, `cvitek,vpss`, `cvitek,cvi_vc_drv`,
`cvitek,asic-vcodec`, `cvitek,asic-jpeg`, plus whichever of `cvitek,vo`,
`cvitek,dwa`, `cvitek,rgn`, `cvitek,ive`, `cvitek,mon` survive.

### 6.3 Second CPU, mailbox, RTOS

[V] The ISP library sends events (`INIT`, `PRE_SOF`..`POST_EOF`, `DEINIT`,
`SWITCH_TO_MASTER`) to the C906L over 8-byte mailbox messages (`ip_id`, `cmd_id`,
`block`, timeout, 32-bit physical `param_ptr`) with software cache flushes on both
sides. The only user of `/dev/cvi-rtos-cmdqu` in the shipped middleware is the ISP
library (`isp_mailbox.c`), which this project does not ship. `fast_image` waits for
`RTOS_INIT_DONE`; nothing on the capture path does.

On the 5.10 Lite the C906L does not answer at all: `soph_rtos_cmdqu` waits 210 ms
at load and logs `communicate with rtos fail` [V, Phase 0]. Nothing in the KVM
path depends on the RTOS today.

Decisions: use the mainline mailbox driver (`CONFIG_CV1800_MBOX`, node `0023`);
keep the C906L region `0x8fe00000` (2 MiB) `no-map` in the DT; do not load
`soph_rtos_cmdqu`. The FIP carries no C906L image, as on 5.10 (the FSBL logs
`No C906L image.`); `BR2_PACKAGE_HARDENED_SG2002_FIP_C906L_IMAGE` adds one.

When the C906L gets a job, the firmware needs a bare-metal newlib toolchain: the
SDK FreeRTOS links `-lm -lc -lgcc -lsim`. Buildroot 2026.05.1 has one
(`toolchain-bare-metal-buildroot`). Two sources: the SDK `freertos/` tree, or the
`xrobot-org/bsp-lichee-rvnano-c906l` BSP (same vendor FreeRTOS port from Milk-V's
`duo-buildroot-sdk-v2`, LicheeRV Nano memmap at `0x8fe00000`, an ELF for Linux
remoteproc and a `.bin` for the FIP; it has no license file). Loading through
remoteproc would need Sophgo's `cvitek_remoteproc` driver, which mainline lacks.
Future use (video-stream encryption on the C906L): messages must use
`ip_id < IP_LIMIT` and `cmd_id < SYS_CMD_INFO_LIMIT` if the vendor protocol is
kept, shared buffers must be below 4 GiB, and cache maintenance is manual on both
cores. Parked; see
[Offloading work to the C906L](c906l-offload.md).

### 6.4 Userland-visible kernel interfaces (ABI inventory)

| Interface | Used by | 5.10 | 6.18 action |
| --- | --- | --- | --- |
| `/sys/class/gpio/gpioNNN` (503-507, 451, 502, 506) | `S15kvmhwd` (35 refs), `vm.rs` (11), `kvm_vision.cpp` (HDMI reset 451); `kvm_system` only has comments | fixed bases (A 480, B 448, C 416, D 384, PWR 352 [V]) | bases are dynamic in 6.18 (start at 512, count down; `dwapb` passes base -1) and sysfs GPIO needs `EXPERT` + `GPIO_SYSFS`. Stopgap: enable it and check the numbers. Target: `gpio-line-names` in the DT, char-device access by name, `gpio-hog` for lines that must stay at a fixed level (OLED reset, HDMI reset, Wi-Fi enable). Test what a released output line does (keeps its level or not) [U]. Also drop the alpha entry in `vm.rs`. Done in Phase 4 (see its state) |
| `/sys/class/cvi-base/base_uid` | `S03usbdev` MACs/serial | osdrv `soph_base` | unchanged (comes from the module) |
| `/proc/cvitek/*` (`vb`, `sys_mem`, `vi_dbg`) | diagnostics | osdrv | unchanged |
| `/dev/cvi-*` | middleware | osdrv | unchanged; the server opens `base sys vi vpss mipi-rx dwa vo rgn` and `cvi_vc_enc0/1` [V, Phase 0] |
| `rmmod`/`insmod` of `soph_*` from `/mnt/system/ko/` | `libkvm_mmf` `reinit_soph_vb()` (stale VB pools) | 5.10 module names and paths | update the list and path to the 6.18 package |
| `/proc/cviusb/otg_role` | `S03usbdev`, `S03usbhid` | vendor dwc2 (also sets a TOP register to force the ID pin: bits `0xC0` device / `0x40` host) | not in mainline; set `dr_mode = "peripheral"` in the DT and remove the writes (mainline `sophgo,cv1800b-usb` compat exists in `params.c`) |
| `/sys/bus/platform/drivers/dwc2/{bind,unbind}` with `4340000.usb` | USB scripts | works | keep node name `usb@4340000` |
| `/sys/class/udc/4340000.usb/state` | hwmon, `kvm_system`, UI | works | same node name |
| configfs gadget: ECM/NCM/RNDIS/HID/mass storage | `S03usbdev` | built in | enable `USB_CONFIGFS_{ECM,NCM,RNDIS,HID,MASS_STORAGE}` and the `USB_F_*` functions |
| `/dev/input/event0` (user key A30) | `kvm_system` | first input device | look up by name; keep `gpio-keys` from the licheerv DTS |
| `/dev/watchdog` | `S02watchdog`, `watchdog.rs` | `soph_wdt` | `dw_wdt` (licheerv `0019`); must adopt the FSBL-armed watchdog |
| `/sys/class/thermal/thermal_zone0/temp` | monitor, update script | vendor | licheerv `0020` provides a zone; check the path |
| `/dev/i2c-1`, `-4`, `-5` | OLED, HDMI probe | numbered by probe order | DT `aliases` so bus numbers stay 1, 4, 5 (or probe by name) |
| `/dev/mem` + `devmem` | libsys, `S15kvmhwd`, boot-guard register `0x05026020` | on | `DEVMEM` off since Phase 6; users moved to `/dev/cvi-sys` and nvmem |
| exFAT `/data` | `S01fs` | vendor `exfat` | mainline `EXFAT_FS` |
| `wlan0/eth0` carrier | `kvm_system`, hwmon | fine | unchanged names |

Kernel configuration to carry over from the vendor defconfig
(`sg2002_licheervnano_sd_defconfig`): `WIREGUARD`, `NETFILTER`/`NF_TABLES`/
`NFT_*`/`NF_CONNTRACK`/`NF_NAT`, `TUN`, `VETH`, `EXFAT_FS`, `VFAT_FS`, `EXT4_FS`,
`SQUASHFS`, `USB_CONFIGFS` + functions above, `GPIO_SYSFS`, `I2C_CHARDEV`,
`I2C_GPIO` (module), `CFG80211`/`MAC80211` + AIC8800, `BT`, `RFKILL`, `IPV6`,
`SERIAL_8250_DW` (5 UARTs), `LEDS_GPIO`, `INPUT_EVDEV`, `MAGIC_SYSRQ`. Hardening:
`SECURITY_DMESG_RESTRICT=y`, `USER_NS=n`, `SLAB_FREELIST_RANDOM=y`,
`INIT_ON_ALLOC_DEFAULT_ON=y` (no ION line), `CC_OPTIMIZE_FOR_PERFORMANCE=y`
(6.4.1). Start from a lean config; licheerv's Image is about 27 MiB with the arch
default config.

#### 6.4.1 Optimising for speed (`-O2`) and what it costs

The vendor 5.10 kernel is built `-Os` (`CC_OPTIMIZE_FOR_SIZE=y` in
`support/sg2002/kernel/5.10.265/reference/vendor-sdk-build.config`). The 6.18
kernel uses `-O2`, the mainline default. The osdrv modules are built with the
kernel's flags, so the IRQ handlers and buffer management on the capture and
encode path get `-O2` too.

Measured 2026-11-05 [V]: 6.18.29 + licheerv patches, riscv `defconfig` +
licheerv `linux.fragment`, GCC 14.2, the same `.config` except the optimisation
choice:

| | `-O2` | `-Os` | Difference |
| --- | --- | --- | --- |
| vmlinux `text` | 12.92 MB | 10.30 MB | +2.62 MB (+25%) |
| vmlinux `data` + `bss` | 6.67 MB | 6.68 MB | none |
| `Image` | 27.40 MB | 25.28 MB | +2.12 MB |
| `Image`, `xz -6` | 7.33 MB | 5.97 MB | +1.37 MB |

RAM: kernel text is resident, so expect roughly **+2.6 MB** of the 256 MiB with
this fat config, less with the lean NanoKVM config (the ratio should hold, the
absolute number shrinks with it). Data and bss do not change. `/boot`: about
+1.4 MB in a compressed FIT. Neither cost blocks anything; record the lean-config
numbers in Phase 1 and the boot-time and streaming CPU difference in Phase 3. If
RAM gets tight, `-Os` is a one-line revert.

### 6.5 Boot chain, image size and updates

Naming: a **FIP** (Firmware Image Package) is the BootROM/FSBL container with the
FSBL, DDR parameters, RTOS, OpenSBI and U-Boot (`fip.bin`, `fip.od.bin`,
`fip.std.bin`). A **FIT** (Flattened Image Tree) is U-Boot's container for kernel
and DTBs (`boot.sd` today). They are separate files; the overdrive/standard FIP
pair is unaffected by the FIT decision.

Decision: use a **FIT** for the kernel payload. Remaining work: `mkimage` and an
`.its` in the build (Buildroot host `uboot-tools` with FIT support), U-Boot FIT
and compression support, and a boot script or extlinux entry that boots it
[U: confirm licheerv's U-Boot config]. Keep the load and decompression addresses
apart (licheerv's overlap bug). Pick the compression by measuring boot time.

- **Size constraint** (a FIT with compression eases this). `/boot` is 32 MiB on current images (16 MiB on old cards;
  "a card keeps the boot size it was flashed with"). The 5.10 kernel package was
  11.7 MB. A 6.18 Image of about 27 MiB plus three FIPs (about 3.6 MB in the old
  budget) does not leave room. Trim the config first; if still large, use a
  compressed FIT (kernel + DTB) instead of a raw `Image` and boot it from
  extlinux or a boot script. Measure before choosing [U].
- **U-Boot.** Mainline 2025.10 uses extlinux; the vendor U-Boot 2021.10 provides
  things you will lose: `cvi_update` and the vendor USB download magic. Its boot
  logo (`/boot/logo.jpeg` on a MIPI panel) is not a loss: there is no panel,
  `S95nanokvm` already deletes the file, and the OLED logo is `/boot/logo.bin`,
  drawn by `kvm_system`. Stop shipping `logo.jpeg` in the 6.18 `genimage.cfg`.
- **BOOT-button USB reflash** [V, Phase 0]: it lives in the vendor **initramfs**
  (`ramdisk-1` in `boot.sd`), not in U-Boot. Its `/init` exports `/dev/mmcblk0` as
  USB mass storage through configfs and `/proc/cviusb/otg_role` when `/boot/rec`
  exists, when the User Key (A30) is held at power-on, or when the root partition
  does not mount after `e2fsck`; otherwise it mounts `mmcblk0p2` and runs
  `switch_root`. For 6.18, either rebuild it as a small source-built initramfs in
  the FIT (`USB_CONFIGFS_MASS_STORAGE` built in, no `otg_role`), or do it in U-Boot
  with `ums` and a GPIO check in the boot script, and boot without an initramfs.
  There is no password-reset BOOT-button hold: upstream of woffko's tree has one, and
  woffko's removed it on purpose. We follow that; lost credentials mean reflashing
  (`docs/guide/install.md`).
- **FSBL.** Port `fsbl-boot-guard.patch` and `fsbl-overdrive-clocks.patch` to the
  licheerv FSBL commit. licheerv hard-codes `OD_CLK_SEL=y`; keep the standard and
  overdrive FIP pair and the existing `cpu.overdrive` flow. The boot guard uses
  `RTC_INFO1` (`0x05026020`) and arms a watchdog at `0x03010000`; check `dw_wdt`
  and `rtc-cv1800` coexist with that and with `devmem` writes.
- **FIP contents.** Prefer building `ddr_param.bin` and `cvirtos.bin` from the
  vendor SDK instead of licheerv's prebuilt copies, if the SDK build yields them
  from source [U]. The RTOS region in the DT must match the image used.
- **Kernel cmdline.** None is set in the vendor DTS (comes from the vendor U-Boot
  environment). Set `root=/dev/mmcblk0p2 rootwait` (+ the current options) in
  extlinux `append`.
- **Updates.** The raw updater writes whole partition images, so the bundle format
  can stay, but `/boot` contents change (extlinux, `Image`/FIT, DTB instead of
  `boot.sd`; verify nothing else reads `boot.sd`: `system_update.rs`,
  `create-*-system-update-bundle.sh`, `docs/reference/system-update-bundles.md`).
  There is no A/B slot; a 6.18 image that does not boot cannot roll itself back.
  Ship the first 6.18 images as **fresh-flash only** (preview), and move to OTA
  after soak testing, with documented SD recovery.

### 6.6 Toolchain and userland

`BR2_KERNEL_HEADERS_5_10` becomes `_6_18` (or a
custom header version matching the kernel). Kernel and modules are built with the
Buildroot toolchain; the media modules must be built with the same compiler as the
kernel. `BR2_DOWNLOAD_FORCE_CHECK_HASHES=y` requires a hash file for the custom
kernel version (global patch dir `linux/linux.hash`).

#### musl: required version and the T-Head question

**Why >= 1.2.6 [V, from `rust-dependency-updates`:
`docs/development/riscv-musl-stack-alignment.md`].** musl's riscv64 `__clone` did
not round a new thread's stack pointer down to 16 bytes (fixed upstream by commit
`5e03c03f`, in 1.2.6). Threads start at `sp` 8 mod 16, which the psABI forbids and
LLVM relies on. Symptoms were silent: corrupted AES-GCM output and an overrun
AES-CTR loop on a tokio worker (webrtc 0.21), reported by `libkvm`'s signal
handler as a native-vision crash. The vendor T-Head loader
(`ld-musl-riscv64xthead.so.1`), the vendor `libc.so` and the Rust 1.99 self-
contained musl (1.2.5) all have the bug; Buildroot 2026.05.1's musl is 1.2.6.

**State on `main` [V]** (commits `0a8281e` and `2db2d56`, first developed on
`rust-dependency-updates`):
`hnanokvm-server`, `nanokvm-hwmon` and `kvm_system` run on
`/lib/ld-musl-riscv64.so.1` (Buildroot musl 1.2.6); `kvm_system`'s interpreter is
set with `patchelf` in CI; the vendor loader and `dl_lib/libc.so` are no longer
shipped. The vendor-built native libraries (`libkvm`, `libkvm_mmf`, cvi_mpi, closed
`dl_lib` files) run unchanged on it (the vendor loader's only extra exports are
legacy `*64` aliases nothing imports). Tested on the device: Direct, MJPEG and WebRTC.
This is the **vanilla 1.2.6** option and it already works. Statically linked Rust
binaries would still carry musl 1.2.5 (R8), so keep everything dynamic.

**Implemented on `main`: musl 1.2.6 rebuilt with the T-Head ISA extensions** (commit
`aebe6ec`) [V]. The fix comes from 1.2.6's source, so the rebuild keeps it.

- `external.mk`: `MUSL_EXTRA_CFLAGS += -march=$(GCC_TARGET_ARCH)_xtheadba_xtheadbb_xtheadbs_xtheadcondmov_xtheadmemidx_xtheadmempair_xtheadmac`.
  Buildroot's toolchain wrapper **drops its own `-march` when a package passes one**,
  so the flag must carry `$(GCC_TARGET_ARCH)`, and it changes musl only; the rest of
  userspace stays `rv64gc`. This matters for any per-package T-Head flag in Phase T.
- The server's C code (`ring`, built by `cc`) gets the same set through
  `CFLAGS_riscv64gc_unknown_linux_musl` in `build-linked-libkvm.sh`; that needs clang
  17 or newer (CI has 18).
- `validate-rootfs.sh` (before 2026-11-13 the 5.10 rootfs validator) checks that
  `/usr/lib/libc.so` carries `xtheadmempair` in its architecture tag.
- Evidence recorded in the commit: under QEMU's `thead-c906` model, musl built by GCC
  14 runs 25-36% fewer instructions in `memcpy`/`memmove`/`memset` on buffers of 4 KB
  and up and 5-15% fewer in `malloc`, `qsort`, `strcmp`, `strlen`; `__clone` keeps its
  stack alignment. These are **instruction counts under emulation, not device timings**.
  They also confirm that QEMU has the `thead-c906` model and that GCC 14 accepts the
  string.
- The loader keeps the name `ld-musl-riscv64.so.1`; do not reintroduce the `xthead`
  suffix.

Gates still open: the 24 h soak (item 4). The rest is done (below), and the T-Head musl is kept.
- Whole system (not preferred): `BR2_riscv_custom` with `BR2_RISCV_ISA_EXTRA`
  applies the string to every package.
- GCC must accept the extensions: Buildroot offers GCC 13, 14 and 15; mainline GCC
  gained the `xthead*` sub-extensions in 13 [I]. The Xuantie GCC 10.2 spelling
  `xthead` is a bundle; the sub-extension list in 6.7 is the one the Rust server
  already runs on the device. Confirm the chosen GCC accepts the string with
  `gcc -march=... -c` [U].

Gates (all must pass before shipping the T-Head build; otherwise stay vanilla):

1. The loader still contains the alignment fix: bytes `c1 99 c1 15` before
   `88 e1 94 e5` in `__clone` (method in the stack-alignment page).
2. The documented reproduction (webrtc-rs answerer) connects and streams; run it
   under `qemu-riscv64 -cpu thead-c906` [I: QEMU has this CPU model; verify the
   version in use] and on the Lite.
3. musl's `libc-test` passes on the device or under that QEMU model.
   Done (2026-11-28, `scripts/libc-test`, libc-test `63e36e93` from repo.or.cz since
   musl's git host returned 502): musl 1.2.6 with Buildroot's patches built twice with GCC 14,
   with and without the T-Head `-march`, and the tests cross-built against each. On the Lite,
   the dynamic tests against the image's own `libc.so`: 333 pass, 10 fail. The static tests
   (each variant's own libc) fail the same 9 in both builds, and all 199 math tests run
   through each variant's loader fail only `powf` in both. So no failure comes from the T-Head
   flags. The 10: `ipc_msg/sem/shm` (System V IPC is off in the kernel), `pthread_atfork-errno-clobber`
   (root ignores `RLIMIT_NPROC`), `wordexp` (the runner passes stray arguments), `powf` (FP
   exception flags, also on vanilla), and `regexec-backref`, `regex-backref-oob`, `strptime`,
   `strtold`, which probably test fixes newer than 1.2.6 (also on vanilla). Run from `/run`.
4. No illegal-instruction faults across a 24 h soak; all supported xthead
   sub-extensions verified on the Lite, because the Cube and PCIe cannot be tested.
   Second half done (2026-11-28): `scripts/thead-probe` runs 27 checks, one per instruction
   family of the seven extensions, each in its own process, and compares the result. All
   pass on the Lite and under QEMU `thead-c906`; a generic CPU gets SIGILL. Run it from
   `/run` (`/tmp` is `noexec`): `ssh root@<host> 'cat > /run/thead-probe && chmod +x
   /run/thead-probe && /run/thead-probe; rm -f /run/thead-probe' < thead-probe`. The soak
   is still open.
5. A/B measurement against vanilla 1.2.6 (libc microbenchmarks, then end-to-end FPS
   and CPU at 1080p). Ship only if the gain justifies the extra variant to maintain.
   Microbenchmarks done (2026-11-28, `scripts/libc-test/bench.c`, static against each
   variant's musl built with GCC 14, best of 2-4 alternating runs on the Lite): `memcpy`,
   `memset`, `memchr`, `memcmp`, `strlen`, `strcmp`, `qsort` and `malloc`/`free` are within
   +-5% of vanilla at every size (`memcpy` 0.96-1.03, `memcmp` 0.97-1.00; musl's `memcmp` and
   `memchr` are byte loops, 140 and 640 MB/s). Only `memmove` differs: 1.23-1.29 for the
   forward copy and 1.34-1.43 for the overlapping backward one, both byte loops. `snprintf`
   scattered from 1.05 to 0.83 between runs, which is layout noise. The QEMU instruction counts
   (25-36% fewer in `memcpy`) do not show up as time on the C906.
   End-to-end done (2026-11-28): the baseline image (run 46171903643, `827c45d1`) against the
   vanilla one (run 46175040956, `exp/vanilla-musl`, the same commit with the musl `-march` line
   removed), both at the overdrive clock (1050 MHz; a first vanilla run at the standard 850 MHz
   was discarded, since a fresh flash drops the setting and everything CPU-bound read 20% slower,
   including the plain-built OpenSSL). MJPEG 1080p over HTTPS at 12.2 MB/s, `notes/cpu-per-mb.sh`,
   3 runs of 30 s: T-Head 62.2, 61.9, 59.6 (mean 61.2) ms of CPU per MB, vanilla 62.2, 59.5, 57.3
   (mean 59.7). Both fall over a session, so the 2% difference is inside the spread; there is
   no measurable gain. A second T-Head session on the same image, five runs: 60.8, 60.7, 57.9,
   57.2, 56.9, settling near 57 as the device warms up, where vanilla's last run was 57.3; the
   send rate dipped to 8.8 MB/s in the first two runs (scene or client), with the same cost per MB. `gunzip | sha256sum` of 40.8 MB: 6.28 s against 6.29 s. TLS handshake
   median 10.8 ms in both, ChaCha20-Poly1305 22.0 and 22.1 MB/s. Login timing at the same
   clock was not taken (the Rust server is the same binary in both). The rule above would send
   us back to vanilla, but decided 2026-11-28: **keep the T-Head musl**. It costs one line in
   `external.mk` and one check, nothing fails that passes on vanilla, `memmove` is 25-43% faster
   and the library is 0.9% smaller (5,274 of 106,634 instructions are T-Head ones: paired and
   indexed loads and stores, zero-extends, conditional moves).

Other userland pieces keep their toolchains: the Rust server targets generic
`riscv64gc-unknown-linux-musl` (no T-Head code); the native C/C++ libraries stay
built by MaixCDK's Xuantie GCC 10.2 with `-march=rv64imafdcxthead` against the
vendor sysroot headers. Linux headers 6.18 are only an input to building musl.

**Branch state.** `main` (checked at `21c22f2`) now contains both former lines under
rewritten commits: the musl 1.2.6 loader, webrtc 0.21 and UI work, and the Sophgo
Stage B/C middleware, no-ION kernel, carveout allocator, `soph_tpu` removal and encoder
fixes. A diff of the kernel patches, `support/sg2002` and the middleware script
between `encoder-fixes` and `main` shows only `kvm_system` clean-ups and one sample
file. All 6.x work starts from `main`; the plan now lives on branch
`kernel-6x-migration`, on top of `origin/main`.

### 6.7 T-Head extensions across the stack

Goal: use the C906's T-Head instructions wherever the risk is manageable. "Manageable"
means: we build the component from source; a wrong instruction fails loudly (SIGILL),
not silently; a test suite or soak exercises it; it can be switched off by changing
one variable; and it is not in the boot path.

**Feature set (single source of truth).** The set the Rust server is already built
with and has run on the device [V: `server-rust/scripts/build-linked-libkvm.sh`
`THEAD_FEATURES`, documented in `docs/development/cross-build.md`]:
`xtheadba xtheadbb xtheadbs xtheadcondmov xtheadmemidx xtheadmempair xtheadmac`.
Define it once (an ISA string for GCC and a `+feature` list for `rustc`/LLVM) and
reuse it everywhere. Deliberately **not** included:

- `xtheadvector` (0.7.1): not used by this project; needs kernel support and a
  different toolchain; out of scope.
- `xtheadcmo`, `xtheadsync`: privileged or intrinsic-only; compilers do not emit
  them for general code. The kernel uses cache-maintenance through its errata
  alternatives (`ERRATA_THEAD_CMO`), unrelated to compiler flags.
- `xtheadfmemidx`: optional; add only if a benchmark shows a gain (the Rust build
  omits it today).

**Inventory.**

| Layer | State today | Plan | Risk |
| --- | --- | --- | --- |
| Native C/C++ (`libkvm`, `libkvm_mmf`, `kvm_system`, cvi_mpi libs) | Already built with `-mcpu=c906fd -march=rv64imafdcxthead` by MaixCDK's Xuantie GCC 10.2 (scalar multilib, no `v0p7`) [V: `ci-image-build.md`, `build-sdk-middleware.sh`] | Keep as is | none |
| Rust server, `nanokvm-hwmon` | The 7 features above via `-C target-feature`; `rustc` warns they are unstable [V] | Keep; make the feature list come from the shared definition; check every Rust binary in the image uses it | low |
| musl 1.2.6 | **Built with the feature set on `main`** (`aebe6ec`) | Run the device gates in 6.6; keep or revert on measurements | low to medium |
| C code in the server (`ring`) | **Built with the feature set on `main`** (clang >= 17) | Same gates | low |
| Buildroot userland (BusyBox, OpenSSL, curl, ssh, nft/iptables, wireguard-tools, avahi, ntp, hostapd, wpa_supplicant) | Plain `rv64imafdc` | Per package, chosen by measurement (see below); a global ISA string only after musl is proven | low per package, medium globally |
| Go binaries (`tailscaled`) and anything prebuilt | Not buildable with T-Head features (Go's RISC-V profiles use the standard Zb* extensions, which the C906 lacks) | Exclude | n/a |
| Closed `dl_lib` blobs | As shipped | Cannot change | n/a |
| Linux 6.18 and the out-of-tree media modules | The vendor 5.10 kernel is built plain (`rv64ima` + `fd`/`c`) [V: vendor `arch/riscv/Makefile`]; mainline derives `-march` from Kconfig | **Exclude.** The kernel gets T-Head behaviour at runtime via errata alternatives (`MAE`, `CMO`). Revisit only if profiling shows meaningful kernel CPU time in the streaming path; `memcpy` there is hand-written assembly and would not change | not worth it |
| FSBL, OpenSBI, U-Boot, RTOS | Plain or SDK flags | **Exclude.** Boot path; a fault here bricks the device and there is no measurable gain | n/a |

**Where it should pay off (hypotheses to measure, not claims).** Existing device
numbers: ChaCha20-Poly1305 22.6 MB/s and AES-128-GCM 5.1 MB/s at `-O3` with the
extensions (3.3 and 9.3 MB/s at `"z"` for AES and ChaCha) [V: `cross-build.md`];
the cost of opt level and extensions is mixed in those figures. Candidates in the
Buildroot userland: BusyBox `gzip` and `sha256sum` (system updates stream a
gzip image and hash it, on one core), OpenSSL (TLS for `curl`, SSH), and the login
password hash (argon2 in the Rust server; time a login).

**Method.**

1. One definition of the feature set, consumed by: `external.mk`
   (`MUSL_EXTRA_CFLAGS`, optional per-package `<PKG>_CFLAGS`), the Rust build script,
   and any MaixCDK flag override. Setting it empty yields the vanilla build.
2. CI builds both variants; the vanilla variant keeps the generic-CPU QEMU test
   (the stack-alignment page already reproduces under `qemu-riscv64`), the T-Head
   variant runs the same tests under `-cpu thead-c906` [I: QEMU has this model]
   and, for the Rust crates, `cargo test` cross-built and run on the Lite.
3. Instruction probe: a small program per extension (one instruction each) run on
   the Lite, catching SIGILL, so a silicon or revision surprise is known before
   shipping. Repeat on a Cube or PCIe through a tester if one is available (same
   SoC and core, so no difference is expected).
4. Per component: benchmark before and after (microbenchmark, then the end-to-end
   metric), 24 h soak, and compare outputs against known-good vectors (SRTP, TLS,
   gzip/sha256 of a fixed image).
5. Ship a component's T-Head build only if the gain is measurable; keep the
   others vanilla. The rollback is changing the variable and rebuilding.

Known risks: a compiler or assembler defect in `xthead` code generation (silent
miscompile; caught by tests and vector comparison), misaligned access from
`xtheadmempair` (compilers pair only aligned accesses; verify in the disassembly of
hot paths), larger code under `-Os`, and a mixed GCC 10 / GCC 15 / LLVM toolchain
where all three must agree on the instruction encodings. They do for the 7 features
today, because Rust/LLVM output already runs beside Xuantie GCC 10 libraries on the
device [V by operation, I as proof].

## 7. Phased plan

Keep the 5.10 pipeline untouched until a 6.18 image captures video on the Lite.
Add a new workflow (`system-image-6x.yml`, `workflow_dispatch`) rather than editing
`system-image.yml`; per `AGENTS.md`, change CI only with a real run to prove it.
When the system version changes, update the three version places listed in
`AGENTS.md`.

### Phase 0: baselines from a working 5.10 Lite (no code changes)

Step 0 (repository, before touching hardware): start from `main` (it already holds
the musl 1.2.6 loader, the T-Head musl, webrtc 0.21 and the Sophgo Stage B/C
middleware with the no-ION kernel). Build `main` with CI and flash it to the Lite;
that image is the Phase 0 baseline. Re-check the plan's pins against `main` first:
the osdrv, cvi_mpi and sensor-list SHAs, the eight osdrv patch names and `S00kmod`'s
module list matched on 2026-11-05.

On a running device, save to the repo or release notes:

1. `strace -f -e trace=openat,open -o ... ` of the server and `kvm_system` for 2
   minutes of capture + encode: the list of `/dev/cvi-*`, `/dev/mem`, `/dev/ion`
   opens. This decides section 6.2's keep/drop list.
2. Module dependency graph: `modinfo -F depends` for each `.ko`, and
   `cat /proc/cvitek/*`, `cat /proc/iomem`, `/proc/interrupts`,
   `cat /sys/kernel/debug/clk/clk_summary`.
3. `devmem` dump of the FMUX range `0x03001000-0x03001200` after boot, and the
   current `/etc/kvm/{hw,hdmi_version,oled_exist,wifi_exist}`.
4. HDMI bridge variant (the bus 4 probes in `kvm_hdmi_version_detect`).
5. Performance baseline: FPS, latency, CPU use for MJPEG and H.264 at 1080p, boot
   time, idle RAM, `sys_mem` peak.
6. Boot partition free space (`df /boot`) and the sizes of `fip.*`, `boot.sd`.
7. Dump the vendor DTB (`dtc -I dtb`) for the 14 or so media nodes.

Exit: a `docs/development/` note or release artifact holding these captures.

**Done 2026-11-05** on system 0.4.34: [Phase 0 baseline](kernel-6x-phase0-baseline.md).
`strace` is not in the image; open files and module use counts replaced it, and
item 4 came from `/etc/kvm/hdmi_version` without probing. Not measured: latency
and a clean-boot time (needs a reboot).

### Phase T: T-Head userland on the 5.10 baseline (before the kernel move)

Userland work is independent of the kernel, so do it on the known-good merged 5.10
image: a failure then points at the toolchain, not at the new kernel.

1. T0: measure the Phase 0 userland metrics (server CPU at 1080p in Direct, MJPEG
   and WebRTC; login time; update gunzip + sha256 time; TLS handshake; boot time).
2. T1: **done on `main`** (shared feature set; musl 1.2.6 and `ring`'s C code built
   with it). Remaining: the device-side section 6.6 gates and a measured A/B against a
   vanilla build.
3. T2: apply to the Buildroot packages that measurement points at (BusyBox,
   OpenSSL first); same tests. A per-package `-march` must start with
   `$(GCC_TARGET_ARCH)`, because the toolchain wrapper drops its own.
4. T3: only if T1 and T2 are clean, evaluate a global ISA string
   (`BR2_riscv_custom` + `BR2_RISCV_ISA_EXTRA`) against per-package flags.
5. T4: align every Rust binary with the shared list; optionally test `xtheadfmemidx`.

Exit: a recorded decision per component (T-Head or vanilla) with its numbers, one
switch that reverts all of it, and a soak-tested image.

### Phase 1: 6.18 boots on the Lite, no video

1. Create the multi-external build: `BR2_EXTERNAL=<hardened>:<licheerv>`, a new
   defconfig (musl, `BR2_KERNEL_HEADERS_6_18`, custom kernel 6.18.29,
   `BR2_GLOBAL_PATCH_DIR` listing both patch dirs), hashes for the kernel tarball.
2. Add a NanoKVM Lite DTS based on `sg2002-licheerv-nano-e`: no audio, `usb` in
   `peripheral` mode, `gpio-keys`, `gpio-line-names` for the ATX/OLED/Wi-Fi/HDMI
   lines, I2C aliases, UART1/UART2 pinctrl, reserved-memory (media + RTOS),
   mailbox. Prepare beta-only first.
3. Kernel fragment (section 6.4); trim licheerv's audio/TPU patches from the Lite
   build if they bloat the Image.
4. FIP: licheerv packages, with the two Hardened FSBL patches; keep std/od pair.
5. Boot layout: extlinux (or FIT) in `/boot` alongside the FIPs and flag files.
6. Boot the Hardened rootfs on 6.18 without loading any `soph_*` modules.

Exit criteria on the Lite: boots to login on UART; Ethernet and DHCP; web UI
reachable; USB gadget enumerates on a host with HID, mass storage and RNDIS;
`S15kvmhwd` runs without errors (ignoring GPIO numbering for now); exFAT `/data`
mounts; WireGuard and nftables load; watchdog adopts the FSBL-armed timer; boot
guard counter resets; `dmesg` clean of unexpected warnings.

**State 2026-11-05** (built locally, not yet booted):

- `configs/hardened_sg2002_nanokvm_6x_defconfig`: the 5.10 defconfig plus Linux
  6.18.29 (headers from the kernel, `BR2_KERNEL_HEADERS_AS_KERNEL`), OpenSBI 1.8.1
  and U-Boot 2025.10 as licheerv configures them. Global patch dirs: licheerv's
  first, then Hardened's. Hashes for the three custom versions are in
  `board/sg2002/patches/{linux,linux-headers,uboot,opensbi}/<version>/`.
  `ftp.denx.de` was unreachable during the build; Buildroot fell back to
  `sources.buildroot.net` (contents checked against the GitHub `v2025.10` tag).
- `package/hardened-sg2002-fip`: builds the FSBL from a sparse checkout of the
  pinned SDK (`scripts/fetch-sg2002-boot-source.sh`, `fsbl/` + board memmap,
  34 MB) with licheerv's toolchain patches 0001/0004/0005 and the boot guard,
  twice (standard, `OD_CLK_SEL=y`), and packs `fip.std.bin`/`fip.od.bin` with the
  SDK's `fiptool.py` (U-Boot wrapped by the package's `pack-bl33.py`). The SDK's
  `fsbl/` is identical at our pin and at licheerv's `d4003f1`. Not used:
  licheerv's `fsbl-sg200x`, `fip-sg200x`, `licheervnano-firmware` (varyhin).
- `board/sg2002/linux-6.18/`: `nanokvm.fragment` (everything built in; the test
  rootfs has no 6.18 modules), `sg2002-nanokvm.dts` (written on
  `sg2002.dtsi`, not on licheerv's E board: their audio, SD1 I2C muxing and RTOS
  region do not fit), `extlinux.conf`, `genimage-boot.cfg`, `post-image.sh`.
  I2C4 (HDMI bridge) is on `PIN_PWR_WAKEUP0`/`PIN_PWR_BUTTON1` function 5 (vendor
  `PWR_GPIO6/8`, FMUX `0x090`/`0x098`, from the vendor U-Boot `cvi_board_init.c`);
  the vendor DT's `0xf0`/`0xf4` pinmux entries are generic leftovers.
- Sizes: `Image` 25.2 MB raw at `-O2`; boot partition 27.0 MB used of 32 MiB;
  FIPs 602 KB each (U-Boot lzma-compressed). FIT compression is still to do.
- Boot path for the first test: FSBL -> OpenSBI -> U-Boot -> extlinux ->
  `Image` + DTB, no initramfs (`DEVTMPFS_MOUNT=y`), so the BOOT-button reflash
  mode is absent on the test card.
- Firewall: the 0.4.x rootfs uses **legacy** `iptables`/`ip6tables`
  (`xtables-legacy-multi`, filter table, `-m state`), so the first boot built
  `IP_NF_IPTABLES_LEGACY` and `IP6_NF_IPTABLES_LEGACY` in (since replaced by
  nftables, see below).
- Without `soph_base` there is no `/sys/class/cvi-base/base_uid`, so `S30eth`
  and `S03usbdev` keep U-Boot's Ethernet MAC and fall back for the USB MACs and
  serial. Phase 2 restores it; a mainline efuse/nvmem reader would remove the
  dependency.

**State 2026-11-06** (booted on the Lite from a test card: 6.18 boot partition,
0.4.x rootfs, no UART; checked over SSH):

Fixes needed to get there:

- **BL33 run address.** The FSBL copies the 32-byte BL33 header to `runaddr` and
  enters at `runaddr + 0x20`. licheerv's `pack-uboot.py` (unused by their own
  build) sets `runaddr = 0x80200000`, so U-Boot ran 32 bytes off its link address
  and died before its console. `pack-bl33.py` sets `CONFIG_TEXT_BASE - 0x20`, as
  varyhin's fiptool does.
- **U-Boot SD PHY.** Mainline U-Boot's `cv1800b_sdhci` resets the controller and
  never sets the vendor PHY registers, so the card does not initialise (card
  detect and pad supply were fine). `patches/uboot/2025.10/0001` sets
  `MSHC_CTRL` bits 1/8/9, `PHY_TX_RX_DLY = 0x01000100` and `PHY_TX_BPS` after
  probe, as the vendor U-Boot does, and sets `clk_sd0` to 375 MHz (it resets to
  `fpll/15`). Found by bisecting the vendor setup with LED codes from the preboot.
- **Ethernet.** The CV1800B MAC binds through `dwmac-generic`
  (`snps,dwmac-3.70a`); `dwmac-sophgo` only matches SG2042/SG2044. Both
  `DWMAC_GENERIC` and the MDIO mux are built in.
- U-Boot's `CONFIG_SYS_CBSIZE` is 512: a longer extlinux `append` line makes the
  label fail silently.

Exit criteria:

| Criterion | Result |
|---|---|
| Boots to login | Yes over SSH (no UART on the test unit) |
| Ethernet and DHCP | Yes; MAC from licheerv's U-Boot eFuse patch, stable across boots |
| Web UI | Yes, without video. libkvm built the camera in a static initialiser whose failed `mmf_init()` threw before `main`, so the server died every 10 s on a kernel without `/dev/cvi-sys`; `kvmv_init` now opens it and runs on without it |
| USB gadget | UDC `configured` with HID x3, mass storage, RNDIS. **Mass storage fails on a Linux host**: the first `READ(10)` (sector 0, 4 KiB) never completes, so every ~30 s the host aborts it and resets the whole device (RNDIS and HID drop too). Cause: mainline forces PIO on this SoC (`g_dma = false`), and in PIO mode `dwc2_hsotg_write_fifo()` reads `DTXFSTS` by FIFO number instead of endpoint number (`ep6in` sits on FIFO 2), so it never fills the FIFO and re-arms the FIFO-empty interrupt (~46000/s). Kernel patch `0001` fixes the index (test 12: one enumeration, no resets); `0002` restores DMA with descriptors as on the vendor 5.10 kernel (test 13: one enumeration, under 1 USB interrupt/s, the first 256 MiB read by the host hash the same as on the device) |
| nftables firewall (test 11, CI rootfs) | `S40firewall` loads `table inet kvm_firewall` with the `nft` binary; the kernel has no xtables |
| Virtual disk toggle | Works from the web UI once `S03usbdev` no longer writes `/proc/cviusb/otg_role` |
| `S15kvmhwd` | Runs; its sysfs GPIO numbers are the 5.10 ones (bank A is 512 on 6.18, 480 on 5.10), deferred to Phase 4 |
| exFAT `/data` | Mounts (read-only by design while the USB disk shares it) |
| WireGuard, nftables | Built in; the 0.4.x rootfs loads legacy `iptables`/`ip6tables` rules (it has no `nft` binary). The nftables firewall below was checked with `nft` copied to `/tmp` |
| Watchdog | `dw_wdt` adopts the FSBL timer; the feeder's 60 s request becomes 85 s (next TOP) |
| Boot guard reset | Yes, once the server is up (`RTC_INFO1` back to `0xDEADBEEF`) |
| `dmesg` | Clean apart from DMI absent, `dwc2 g_dma_desc`, and the RTC having no time yet |

Also noted: mainline's DT has no node for the PWR-domain GPIO bank (only four
chips register); nothing in user space uses it. The debug pieces used for the
bring-up (ramoops at `0x8e000000`, heartbeat LED trigger, `loglevel=8`, U-Boot
preboot LED codes) are not in the committed configuration.

**Firewall on nftables (2026-11-06).** `S40firewall` builds one `inet
kvm_firewall` table and loads it with a single `nft -f`; the ACME window is the
`acme` set. Without `nft` (older system images taking an app update) it applies
the previous rules through `iptables-nft`, and either way it resets the legacy
tables first. The IPv6-off drop from `S30eth` is its own `ip6 kvm_ipv6_off`
table. `S45wireguard` never wrote rules. The 6.x defconfig ships `nftables`
instead of `iptables`, and the fragment turns off xtables and everything that
selects it (the arch defconfig's bridge netfilter, IPVS and `ip(6)_tables`
modules). Checked on the Lite: all four modes validate with `nft -c` against
the 6.18 kernel, and moderate ran live (SSH, web UI, ACME open/close, restart).
5.10 has the full nf_tables stack built in (`NF_TABLES_INET`, `NFT_CT`,
`NFT_COMPAT`), and its defconfig now ships `nftables` beside `iptables`, so the
5.10 image takes the same nftables path.

### Phase 2: media modules and the first frames

Order: `soph_sys` -> `soph_base` -> `soph_mipi_rx` + `soph_snsr_i2c` -> `soph_vi`
-> `soph_vpss` -> `soph_vcodec`/`soph_jpeg`/`soph_vc_driver` -> optional modules.

1. New Buildroot package `soph-media` modelled on `soph-tpu.mk` (`kernel-module`
   infra, osdrv fetched at the pinned SHA, patches from the Hardened patch dir,
   `M=` build per module directory, `depmod`). Re-base the 8 osdrv patches onto the
   compat header approach; add `compat618.h` (Appendix B) with `-include`.
2. Copy `pinctrl-mars.h` and `tee_cv_private.h`; stub `streamline_annotate.h`;
   fix the per-module items in section 5; replace the two unexported symbols.
3. `snsr_i2c`: replace `i2c_idx` and `I2C_M_WRSTOP` with an in-tree mechanism
   (the LT6911 bus is I2C4; the module probably only needs to bind the right
   adapter by name or DT phandle) [U: read `snsr_i2c.c` closely].
4. Write DT nodes; verify with a DTB diff against the vendor nodes.
5. Run the cache test (6.1), then module load order from `S00kmod` minus dropped
   modules.
6. Bring up the capture path with `libkvm_mmf` unchanged: `VI_IOCTL_SET_SNR_INFO`,
   LT6911 over I2C4, MIPI RX, `CAM_MCLK1` pad (RX0N, function 5) as the vendor
   U-Boot sets it ("for beta").

Exit: `soph_*` modules load with no unresolved symbols; `/dev/cvi-*` nodes appear;
`/proc/cvitek/sys_mem` reports the carveout; the cache test passes; a single HDMI
frame reaches user space.

**State 2026-11-06** (built, not yet loaded on hardware):

- `package/hardened-soph-media` builds the 11 kept modules (`sys base cif vcodec
  jpeg cvi_vc_drv vi vpss dwa rgn vo`) with the `kernel-module` infrastructure into
  `/lib/modules/<version>/extra`. It applies the eight 5.10 osdrv patches in their
  order, then `sophgo-osdrv-1b3a496-linux-6.18.patch`, and copies `include/`
  (the CV181X pinmux headers from the vendor kernel, a no-op
  `streamline_annotate.h`) into the tree. GCC 14 builds every module with the
  vendor `-Werror` and no warnings; modpost resolves every symbol. Not built:
  `snsr_i2c ive mon fb rtos_cmdqu fast_image` (dropped, section 6.2) and
  `soph_mipi_tx` (MIPI panels; never loaded on 5.10).
- The 6.18 patch, beyond the renames in section 5: the carveout's cache
  maintenance goes through `dma_sync_single_for_device/_for_cpu` on the `sys`
  device instead of `arch_sync_dma_for_device`. `sched_setscheduler` becomes
  `sched_setattr_nocheck` with the vendor policies and priorities (RR 95/99 in
  the codec, FIFO `MAX_RT_PRIO - 10` in VI/VPSS/VO, 50 in DWA). `cif` takes the
  sensor reset as a gpiod line from the DT (`snsr-reset-gpios`), refuses
  `CVI_MIPI_GPIO_INIT` (it took a global GPIO number from user space; nothing
  calls it), and uses the clk API path (`CONFIG_CLK_SOPHGO_CV1800`) instead of raw
  PLL register writes. `lt_int` reads an optional `lt-int-gpios` line. PWR_GPIO1,
  which the vendor DT gave `cif` as the sensor reset, is the LT6911 interrupt (it
  reaches the core board over the MIPI cable; no bridge reset is wired), so the
  Lite DT gives it to `lt_int` and `cif` gets no reset. On 5.10 `cif` held the
  line and `/proc/lt_int` stayed 0, so `libkvm` never saw a host mode change. `base`
  reads `base_uid` once at probe from the eFuse shadow registers (with the
  node's eFuse clocks), and the eFuse dump and programming attributes are gone.
  `vo` ignores display GPIO numbers. Unchecked `mutex_lock_interruptible` calls
  (which went on without the lock after a signal) are now `mutex_lock`. The
  ION-based `dwa` self-test is not built.
- DT (`sg2002-nanokvm.dts`): the RTC-domain GPIO bank (`gpio@5021000`,
  `porte`, IRQ 70), the carveout as a mapped, size-only `reserved-memory`
  node (75 MiB, option (a) of 6.1; the kernel picks the address), and the media nodes with mainline
  clock IDs. The CSI PHY resets are local defines (bits 70 to 73; mainline's
  `cv18xx-reset.h` does not name them). A pinctrl state sets RX0N to CAM_MCLK1
  (`sensor_cfg.ini.beta` enables MCLK 1) and PWR_GPIO1 to GPIO.
- `S00kmod` loads the 6.18 set from `/lib/modules/$(uname -r)/extra`; the 5.10 list
  from `/mnt/system/ko` is gone (section 1, 5.10 compatibility).
- First load (test 11 DTB, fixed `reg` at `0x8b300000`): `soph_sys` probed and
  zeroed the carveout, which held the boot DTB, so every `/proc/device-tree`
  property read as zeros and `soph_base` matched no node. U-Boot leaves the DTB at
  `0x8e712000`, and since 6.4 (`ef69d2559fe9`) RISC-V `setup_bootmem()` places
  reserved-memory before it reserves the DTB, so a size-only node landed on it too.
  Kernel patch `0003` restores the 5.10 order (DTB first); the node stays size-only.
- Second load (test 15): `soph_base` hung the bus and the watchdog reset the board.
  Mainline gates every unused clock, and `base_probe()` writes `vip_sys` (`0x0a0c8000`)
  with `clk_cfg_reg_vip` off; the vendor `clk-cv181x.c` marks the VIP bus, register
  and CSI clocks `CLK_IS_CRITICAL`. The `base` node now lists those clocks (and the
  eFuse pair), and `soph_base` enables them before any register access and keeps them
  on while loaded (`devm_clk_bulk_get_all_enabled`).
- Test 16: `soph_sys` and `soph_base` load; the carveout is at `0x89c00000`, the DTB
  stays intact, `/dev/cvi-sys`, `/dev/cvi-base` and `/proc/cvitek/{sys_mem,vb,log,sys,power}`
  exist, `sys_mem` reports the 78643200-byte heap, and `base_uid` reads a UID (not yet
  compared with 5.10's).
- Test 16, rest: `mipi_rx`, `vi`, `vpss`, `dwa`, `vo`, `rgn`, `vcodec`, `jpeg` and
  `vc_driver` (`MaxVencChnNum=9 MaxVdecChnNum=9`) load in that order without hangs; all
  `/dev/cvi-*` nodes and `cvi_vc_{enc,dec}0..8` exist, and the VI, VPSS, DWA, H.264 and
  H.265 IRQs register. `jpu_probe` logs `irq = 0`: it looks the IRQ up as an
  `IORESOURCE_IRQ`, which DT no longer provides, but its `request_irq` is compiled out.
- Server restart with HDMI connected: `kvmv_init` sets up VI for the LT6911
  (1920x1080 UYVY over MIPI, 4 lanes); the VB pools come from the carveout
  (`VbPool0` at `0x89c00000`, 18.9 MB used); `/proc/cvitek/vi` reports about 53 fps
  with no lost frames. `family ID request : receive error` comes from the
  middleware's thermal thread (`cvi_thermal.c`, started by `CVI_SYS_Init`): it looks up
  the `thermal` generic-netlink family, which needs `CONFIG_THERMAL_NETLINK` (off), and
  the thread then exits. It would only act at a trip point by writing
  `cooling_device0`, which 6.18 lacks (5.10's `soph_clock_cooling` is not ported;
  5.10 trips were 110/120 °C passive, 130 °C critical, mainline's are 85/95/110 °C). The web UI shows the host's picture in MJPEG
  and WebRTC (H.264), and Direct H.264 works over HTTPS. Section 6.1 defines no separate cache
  test: correct frames through VI, VPSS and both encoders stand in for it here, and
  R1 stays open for the soak at the end of the migration.
- Load average about 4.4 while streaming H.264 at 30 fps, with the CPU 81% idle over
  5 s (4% user, 12% system, 2% softirq): the `vi` threads `vi_event_handler` and
  `cvitask_isp_{pre,err,blank}` wait in `D` state, as on 5.10 (Phase 0 baseline).
  Not a regression; a CPU comparison with 5.10 belongs to Phase 3 with matched
  measurements (Phase 0 used single `top` snapshots).
- `libkvm_mmf`'s `reinit_soph_vb()`: ported in Phase 3 (below).

### Phase 3: capture and encode end to end on the Lite

MJPEG and H.264 streams through the Rust server in a browser; HDMI hot-plug,
resolution changes, EDID flow, idle timeout, HID-only mode; 24 h soak; compare with
Phase 0 numbers (FPS, latency, CPU, RAM, sys_mem peak). Watch for stale or corrupt
frames (cache bug signature), IRQ storms, clock rate differences (check
`clk_summary` against Phase 0; the mainline clk driver and the modules' direct
register writes can disagree).

Exit: parity or better on the Phase 0 numbers; no crashes in the soak.

The 24 h soak moves to the end of the migration, after Phase 7 and before the first-setup
step (decided 2026-11-11): later work (the C906L RTOS, kernel settings, the naming sweep)
can change what it measures, so an earlier soak would have to be repeated. The rest of the
Phase 3 checks are done on the Lite.

**State 2026-11-06** (test 16 on the Lite):

- Clocks: every media and CPU rate difference against Phase 0 comes from the FIP,
  not from 6.18. Phase 0 ran `fip.od.bin`; the test card boots `fip.std.bin`. The
  6.18 rates are exactly the FSBL's standard-mode values (`sys_pll_nd`): CPU 850 MHz,
  `clk_axi_video_codec`/`h264c`/`h265c`/`jpeg` 360 MHz (CAM1PLL/3), `vc_src0` 396,
  `src_vip_sys_0` 198, `_1` and `_3` 300. Phase 0 shows the overdrive values (CPU
  1050, codec 450, `vc_src0` 515, `vip_sys_0/1/3` 250/396/450). The mainline clk
  driver keeps what the FSBL set, so it and the modules agree. CPU and FPS
  comparisons need the overdrive FIP on the test card.
- `soph_jpeg` no longer looks up its unused IRQ (no `irq = 0` error; `jpu_irq` stays 0
  so remove does not `free_irq` an IRQ it never requested).
- `libkvm_mmf`'s `reinit_soph_vb()` reloads the 6.18 set from
  `/lib/modules/<release>/extra` with `S00kmod`'s order and `vc_driver` parameters.
  The 5.10 version never removed `soph_vo`, so `rmmod soph_base` failed and the stale
  pools survived. Not yet run (needs a CI `libkvm_mmf.so` and a 6.x image).
- MJPEG, overdrive FIP, one client (`notes/6x-test-17/mjpeg-od.txt`,
  `notes/6x-test-18-boot/mjpeg-preempt.txt`), against Phase 0:

  | | Phase 0 (5.10) | 6.18 `PREEMPT_NONE` | 6.18 `PREEMPT` |
  | --- | --- | --- | --- |
  | Capture (VI) | 61 fps, 0 lost | 43 to 46 fps, 0 lost | 60 fps, 0 lost |
  | Encoded | 12 fps (q99) | 11 fps (q99) | 11 fps (q99) |
  | JPEG hardware time | 7.4 ms (max 11.7) | 13.3 ms (max 34.9) | 4.4 ms (max 11.2) |
  | CPU busy | 100% (server 67%) | 99% (server 79%): 42% user, 44% system, 13% softirq | 99% (server 86%): 43% user, 43% system, 13% softirq |
  | Carveout | 43.8 MB (H.264 and MJPEG) | 31.4 MB (MJPEG only, `jpeg_ion` 9 MiB) | 43.8 MB (H.264 and MJPEG) |
  | `MemTotal` / available | 158 MiB / 103 MiB idle | 134 MiB / 84 MiB streaming | 134 MiB / 80 MiB streaming |

  MJPEG stays CPU-bound in the server on every kernel: the encoder is idle most of
  each frame, and eth0 runs at about 660 IRQ/s.

  The 5.10 kernel is `CONFIG_PREEMPT=y` (vendor defconfig); 6.18 gets the riscv
  default `PREEMPT_NONE`, both at `HZ=250`. With the server at 100% CPU on one core,
  the VI threads and the polling JPEG driver wait for a voluntary schedule point,
  which fits the lower VI rate and the longer JPEG times. `nanokvm.fragment` now sets
  `CONFIG_PREEMPT=y` (test 18), which restores the VI rate and JPEG times. RAM: 6.18 reserved 127 MB at
  boot against 101 MB: a 24 MB kernel (`-O2`, everything built in) against 9 MB, plus
  a 16 MiB memblock allocation at `0x8ede1600`. That is `SPARSEMEM_EXTREME`'s section
  root table, sized for riscv's 56-bit `MAX_PHYSMEM_BITS` (2^29 sections / 256 per
  root x 8 bytes). `nanokvm.fragment` now selects `FLATMEM` (test 19): reserved drops
  to 111 MB and `MemTotal` rises from 134 to 150 MiB (5.10: 158); VI, MJPEG and WebRTC
  work as before. The rest is the
  kernel size: the riscv `defconfig` builds in EFI, ACPI, NFS, 9P, virtio, SCSI/ATA,
  the USB host controllers, SELinux, AppArmor, audit, kexec and ftrace; the config
  trim in section 6.5 covers it.
- H.264 WebRTC, overdrive FIP, one client, JPEG channel idle
  (`notes/6x-test-17/h264-webrtc-od.txt`, `notes/6x-test-18-boot/h264-webrtc-preempt.txt`):

  | | Phase 0 (5.10) | 6.18 `PREEMPT_NONE` | 6.18 `PREEMPT` |
  | --- | --- | --- | --- |
  | Capture (VI) | 60 fps, 0 lost | 47 fps, 0 lost | 60 fps, 0 lost |
  | Encoded | 53 fps (57 sent) | 40 to 48 fps, the VI rate (`SrcFr 60`) | 59 fps (59 sent) |
  | H.264 hardware time | 9.1 ms (max 9.7) | 9.1 ms (max 9.3) | 9.1 ms (max 9.2) |
  | CPU busy | 59% (server 39%; a second client pulled MJPEG) | 42% (server 30%): 22% user, 19% system | 57% (server 44%): 29% user, 28% system |
  | Carveout peak | 43.8 MB | 43.8 MB | 31.3 MB (no JPEG buffer since boot) |

  On `PREEMPT_NONE` VI delivered 45 to 55 fps in every mode, idle included, with the
  CPU 58% idle. `CONFIG_PREEMPT=y` (test 18) restores 60 fps idle and while
  streaming; the extra CPU is the extra frames.
- HDMI hot-plug (test 18, MJPEG streaming): on unplug `/kvmapp/kvm/state` goes to 0,
  the VI IRQ stops, the CPU goes 90% idle, and VPSS logs a `base_get_chn_buffer`
  timeout every 6 s. On replug `state` returns to 1 and MJPEG resumes at 11 fps with
  VI at 61 fps, without a server restart; the timeouts stop.
- First image built in CI (run 42375107010): `S00kmod` loads all 11 modules, the
  server holds the ATX lines by name, system 1.0.0 and app 3.0.0.
- Host HDMI mode changes (CI image, phone as host, 1080p -> 720p -> 1080p): VI
  followed only after two fixes (fe24ae70): `lt-int-gpios` on PWR_GPIO1, and
  `kvm_mmf` sending VI the bridge's current size. `LT-INT` fires on each change,
  VI runs at 60 fps at each size with no lost frames. A Mac is no use for this
  test: its scaled modes keep a 1080p signal. A black stream seen after a change
  was the phone putting its external display to sleep, not a capture fault.
- Auto stream size follows the input (9d9b1322 and the next commit): a 4:3 host mode
  is shown whole. `kvm_mmf` rounds the VPSS output width up to 64 and crops to
  fill, so Auto picked a 64-aligned width and kept the aspect (800x600 -> 768x576). With
  the exact-width fix, Auto rounds only to a multiple of 8 (800x600 stays 800x600).
  The fixed 800x600 menu size cropped (top, bottom and right): the 832-wide channel
  scaled the input and the camera kept 800 columns. Fix, not yet built: `kvm_mmf`
  keeps the exact channel width (VPSS pads only the stride to 64), the camera copies
  rows by the padded pitch, and `mmf_vi_frame_pop` refuses any other layout. Once
  built, Auto could use the input size directly. Phone as host: 800x600,
  1024x768, 1280x720, 1280x1024 and 1920x1080 work; at 640x480 the LT6911 raises
  its interrupt but sends nothing on MIPI. A 5.10 Lite fails the same way at 640x480
  60 Hz, so it is the bridge (or its firmware), not the port. Its 25.175 MHz pixel clock
  sits just above the 25 MHz minimum both open LT6911 drivers accept (below), so the
  bridge's clock detection at the bottom of its range is the first suspect. To do: read the
  frequency meter (UXC `0x8540`, `0x8548`-`0x854A`) at 640x480 to see what it measures.
- Slow mode changes (about 20 s, "no HDMI signal" and "adjusting resolution"
  alternating): `/etc/kvm/hdmi_mode` was 1. libkvm drops from bridge mode (0: read
  the size over I2C on `LT-INT`) to scan mode (1: restart the camera at each size in
  a list, about 1.25 s each) when the bridge reports a size in neither list, and it
  left scan mode only if the scan failed; the file kept it there across reboots.
  Writing 0 restored fast changes. Fix, not yet built: retry the size read five
  times over 1 s before falling back, return to bridge mode after a successful scan,
  reset the file at start on every bridge but `ue`, and name the modes
  (`HDMI_MODE_BRIDGE`, `HDMI_MODE_SCAN`, `HDMI_MODE_MANUAL`). The server logs an `h264 capture failure` per
  frame while libkvm reports a change (about 60 lines a second); now at most one
  line every 5 s, with the number held back (not yet on the device).
- EDID flow: nothing to test. libkvm has `lt6911_read_edid`/`lt6911_write_edid`,
  but nothing calls them and neither the server nor the UI exposes EDID.
  To do: publish our own EDID to the LT6911, so the host offers the modes we
  capture well. dormancygrace/NanoKVM-OS (GPL-3.0, like this repo) does it in
  `support/nanokvm_update_edid` (flash write for C, UXC and D, header and checksum
  checks, a receiver lock against the capture code) with profile generators in
  `scripts/build-*-edid.py`. It notes that a Cube or Lite applies a new EDID only
  after a power cycle (except with an LT6911D), which fits the missing reset line
  above; the UI must say so.
  - RGB range declaration (looked at 2026-11-29, not ported). NanoKVM-OS (`28d0796b`,
    `9d8aefbf`) appends a CTA Video Capability Data Block with QS=1, QY=0 to every profile but
    the stock one (`scripts/edid-rgb-range.py`) and programs it once at first start. Without it
    a source must send limited-range RGB in CE modes such as 1080p60, and the receiver reads
    that as full range: black arrives as 16 in every codec. The Lite's receiver (LT6911UXC,
    `/etc/kvm/hdmi_version` `ux`) serves the factory EDID: 256 bytes, one CTA extension, no
    such block (read from the host with `edid-decode`). The test host (a Linux PC) still
    sends full range: its H.264 background is exactly 0, so it is not affected. Hosts that
    follow the EDID strictly (NVIDIA on Windows, in NanoKVM-OS's case) would be. Worth doing
    with the rest of the EDID flow, not alone: it needs the profiles, a write path that
    locks out the capture code, and the power-cycle notice. Until then, a host with gray
    blacks in every codec is set to full output range. The tool in `tools/nanokvm_update_edid`
    only writes; reading the receiver's EDID on the device writes its flash-access
    registers, so it is not a harmless read while capture runs.
  - The MJPEG-only gray (black at 16, H.264 black) was the JPEG range, a different problem,
    fixed by the VPSS BT.709 output from NanoKVM-OS (osdrv `vpss-bt709-channel-output`, cvi_mpi
    and uapi `video-format-bt709`, `mmf_vi_chn_set_jfif`).
- Idle timeout: PCIe only. The setting is hidden on other boards, and without a
  bridge reset libkvm only clears a flag. The Lite's 22-pin CSI connector has no
  free line for one (LicheeRV Nano schematics 70405/70415/70418): CAM_IO0 is
  PWR_GPIO1 (`LT-INT`), and CAM_IO1 joins `MIPIRX0N` through R72 (0 R), a live data
  lane (`/proc/mipi-rx` link IDs `2, 4, 3, 1, 0`). PCIe's reset (XGPIOB3) is not on
  the connector. To do: find the LT6911UXC datasheet and check for a soft reset or
  power-down over I2C, which would let the Lite stop the bridge without a pin.
- LT6911 control without a reset pin (research 2026-11-11, not tried on the device).
  Sources: InES-HPMM/Lontium_lt6911uxc (GPL-2.0, the UXC, our chip), MediaTek's
  lontium-lt6911-driver on GitLab (GPL-2.0, derived from it, for the UXE) and
  dormancygrace/NanoKVM-OS (GPL-3.0). The GPL-2.0-only drivers give register facts; no code
  from them goes into this tree.
  - Neither driver resets the bridge over I2C: the UXE driver drives a reset GPIO, and the
    InES driver reads one but never uses it. Lontium's register-level documentation is not
    public.
  - UXC registers (InES): writing `0x80EE` enables external I2C control and `0x8010`
    disables the bridge's watchdog; `0x811D` switches the MIPI output (`0xFB` on, `0x00`
    off); `0x86A3` reports the HDMI state (`0x55` stable, `0x88` disconnected); timing in
    bank `0x86` (`0x8670`-`0x8680`). The UXE uses another bank (`0xE0EE`, MIPI on/off at
    `0xE0B0`, status at `0xE084`), so its addresses do not apply here.
  - Idle on the Lite, first step: park capture instead of stopping the bridge. NanoKVM-OS
    disables the VPSS outputs 20 s after the last viewer leaves
    (`server/service/vm/hdmi.go` `hdmiCaptureParkDelay`,
    `support/additional/kvm/include/capture_park.hpp`, `kvmv_set_capture_parked`); its idle
    timeout is PCIe-only as well. Portable (GPL-3.0).
  - Second step, to try on the Lite: `0x811D` = `0x00` under external I2C control stops the
    MIPI output without a pin; check that `0xFB` brings it back at the same size and that
    `LT-INT` still fires.
  - `0x86A3` would let libkvm tell a mode change from a disconnect, instead of inferring it
    from a failed size read.
  - NanoKVM-OS replugs an LT6911D in software (HPD at `0xE808` bit 6, termination at
    `0xE29D`: `0xA4` off, `0x04` on); the UXC and C need a power cycle for a new EDID (EDID
    item above).
- HID-only mode (Lite, phone as host): switching it on writes `/boot/usb.hidonly`
  and reboots; the gadget then binds only `hid.GS0`-`GS2` (no mass storage, no
  `usb0`), the host configures it, and keyboard and mouse work. Switching it off
  restores HID, mass storage and RNDIS.

### Phase 4: platform integration

Port the GPIO handling (section 6.4), finalise the boot payload format, rebuild the
USB reflash and logo features (or document their removal), port the update bundle
and `system_update.rs`/scripts to the new `/boot` contents, add the new CI
workflow (kernel + module package + FIP in `build-image`; keep `vendor-sdk-source`
slim for the LT6911 sensor source, the RTOS source and the FSBL patch base; drop
the 95-minute `vendor-sdk-stock` build if the FIP no longer needs it), update docs
(`ci-image-build.md`, `device-files.md`, `init-scripts.md`, `security-model.md`
for `/dev/mem` and the 6.18 hardening settings).

Docs (done 2026-11-11): `ci-image-build.md` describes `system-image-6x.yml` (five jobs,
artifacts, checks) and keeps the 5.10 pipeline history apart;
`device-files.md` has the FIT boot files, `rec`, `hdmi_version`/`hdmi_mode` and the named
GPIO lines; `init-scripts.md` has the initramfs, `S00kmod`'s 11 modules and the reduced
`S15kvmhwd`; `security-model.md` has the 6.18 kernel settings (read from `/proc/config.gz`
on the Lite) and `/dev/mem` without `STRICT_DEVMEM`.

Vendor SDK jobs (dropped 2026-11-11, not yet through CI): the 6.18 image took only five
files from the stock vendor image. The four GCC runtime libraries are the MaixCDK musl
toolchain's plain `lib64/lp64d` build, stripped with `.comment` removed: byte-identical to
the copies on the Lite. `scripts/stage-maixcdk-runtime.sh` stages them and the link-time
`libc.so` in `build-native-libkvm`, pinned by hash. `libsns_lt6911.so` is dropped: no process
on the Lite maps it (`libkvm_mmf.so` compiles in its own LT6911 driver). `vendor-sdk-source`
and `vendor-sdk` are gone from `system-image-6x.yml`; `system-image.yml` keeps them.

Exit: a CI-built image flashes, boots and passes the Phase 1-3 checks unattended.

**Added step: first setup approved by the user key** (decided 2026-11-08; built 2026-12-08 on `feat/first-setup-user-key`, device check pending; the front-panel thread's own button reader serves it, so there is no second `/dev/input` reader;
the last step of the whole migration, after Phase 7).
Until the first account exists, anyone who can reach the device can create it, and the
account is root-equivalent. woffko's claim token (`b50fefe5`) was not taken because it is
readable only on the serial console, so a unit without a UART could not finish setup;
HTTP stays the first-boot protocol. Physical presence can come from the user key instead,
which every unit has (the Lite has Reset and a user button):

- While no account exists, the first-setup form says to press the user button briefly.
  The backend opens `/dev/input` read-only (an input device allows several readers, so
  `kvm_system` is untouched), and a short press opens a five-minute approval window that
  the next account creation consumes. Without it the request is refused.
- A press of 1.5 s or longer starts the Wi-Fi setup page in `kvm_system`
  (`thread_key_handle`, `KEY_LONG_PRESS`). Raise that to 3 s (3000 ms) so that any press
  under 3 s is the first-setup approval and the prompt needs no "press briefly" caveat.
  Update the Wi-Fi page text and guide wherever the hold time is stated.
- Find the device by name (section 6.4 already says to look it up, not to assume
  `event0`) and share that lookup with `kvm_system`. If the unit has no such device,
  skip the requirement: hardware decides that, so a remote caller cannot trigger it.
- Needs an API route and status, a first-setup form change, strings in all 26 locales,
  and tests. Check on the Lite that the key thread runs without an OLED, whether the
  PCIe board has a user key, and that `gpio-keys` stays in the 6.18 DTS.
- The Reset button was considered and rejected: on the LicheeRV Nano core it is the SoC reset
  line [U, no schematic in hand], so software sees no key event, only a reboot. The user key
  (A30, the BOOT button) is the one `gpio-keys` reports. Holding it at power-on already
  exports the whole SD card in `initramfs-init`, so anyone who can press it holds more
  access than first setup grants.
- Own design, not a port. Land it last, after Phase 7: until then test cards are
  reflashed often, and each fresh card would need a button press before the first login.
  It gets its own CI image and a device check.

**State 2026-11-07** (test 20 on the Lite):

- Kernel config: `board/sg2002/linux-6.18/nanokvm_defconfig` (a `savedefconfig`)
  replaces the riscv arch defconfig and licheerv's `linux.fragment`;
  `nanokvm.fragment` stays on top for the deliberate choices. Dropped: EFI, ACPI,
  suspend, cpufreq/cpuidle, kexec, compat, hugetlb, KVM, other SoCs' drivers
  (SG2042, SiFive, Cadence, Goldfish, AXP20x, RISC-V IOMMU/APLIC/IMSIC), virtio,
  ATA/SCSI/MD/DM/NVMe/MTD/SPI, USB host and dwc2 dual role (now
  `USB_DWC2_PERIPHERAL`), HID host drivers, NFS/9P/Btrfs/XFS/overlay/FUSE/ISO
  9660/SquashFS, SELinux, AppArmor, audit, ftrace, kprobes/uprobes, BPF, perf,
  cgroups, namespaces, io_uring, tc, IPsec, bridge/VLAN, IP autoconfig, other
  Ethernet/PHY/Wi-Fi vendors. Kept: `DEBUG_FS` (the server reads `clk_summary`),
  swap, loop, initrd, nftables, WireGuard, TUN, and cfg80211/mac80211/BT as
  modules for the Wi-Fi boards. 1381 built-in options and 135 modules become 945
  and 45.
- Sizes: `Image` 25.2 MB to 17.6 MB; the kernel image in RAM 26 MiB to 17 MiB, of
  which about 3.7 MB is 2 MiB section padding from `STRICT_KERNEL_RWX` (kept).
  `MemTotal` 150 MiB to 158 MiB, the same as 5.10. A raw `Image` plus three FIPs
  fits a 32 MiB `/boot`, not a 16 MiB one.
- On the Lite: boots, reboots through SBI, adopts the watchdog, Ethernet, USB
  gadget (HID, mass storage, RNDIS) and nftables work, the media modules load,
  VI captures 60 fps, and MJPEG and WebRTC stream.
- GPIO: lines are claimed by DT name through the character device; `GPIO_SYSFS` is
  off. The server (`system/gpio.rs`, GPIO v2 ioctls through `nix`) claims
  `atx-power` and `atx-reset` as outputs driven low and `atx-power-led` as an input
  at startup and holds them. libkvm claims `hdmi-reset` (PCIe) high on first use and
  toggles it. `oled-reset` is a DT hog (output high). `S15kvmhwd` keeps only board
  detection (`pcie` if an OLED answers at `0x3c` on i2c5, else `beta`), the HDMI
  bridge probe and the SDIO pinmux; the DT muxes the GPIO and UART pins. Alpha is
  gone from `S15kvmhwd` and `vm.rs`. `wifi-enable` is no longer driven: the old
  script only pulsed it during first-boot detection, next to the alpha probe on the
  SDIO pads, and left it undriven on every later boot. `device-files.md` and
  `init-scripts.md` change with the Phase 4 docs.
  On the Lite (test 21): `/sys/class/gpio` is gone, the hog holds `oled-reset` high,
  the server holds the ATX lines (power and reset `out lo`), detection rewrites
  `beta`/`ux`, and libkvm's helper (built standalone) claims `hdmi-reset` by name.
  A released output line keeps its level and direction on dwapb [V] (data and
  direction bits read back 1 after the claiming process exits). The WebUI power and
  reset buttons pulse `atx-power` and `atx-reset` high for about a second each (no
  ATX board attached; seen in `/sys/kernel/debug/gpio`).
- Boot payload: `boot.scr` (from `boot.cmd`) loads `boot.itb` at `0x84000000` and
  `bootm`s it; U-Boot checks the sha256 hash of each part. The FIT (`boot.its`) holds
  the LZ4 kernel (load `0x80200000`), the DTB and a 2.5 MB uncompressed initramfs
  (busybox, e2fsck and their libraries, `initramfs-init`). `post-image.sh` builds it
  with the kernel's `gen_init_cpio` and host `mkimage`; `extlinux.conf` is gone. The
  board U-Boot has no `ramdisk_addr_r`, so extlinux could not load an initrd. Linux
  reserves the initrd before it scans reserved-memory, so the size-only media
  carveout cannot land on it.
- Boot time on the Lite (time counter since reset minus uptime, then the kernel's
  root mount; U-Boot's 2 s `bootdelay` included):

  | Payload | `/boot` | Before the kernel | Reset to root mounted |
  | --- | --- | --- | --- |
  | raw `Image` + initramfs (`booti`, test only) | 20.2 MB | 5.52 s | 6.96 s |
  | FIT, LZ4 (chosen, two runs) | 8.4 MB | 5.92 s | 7.36 s |
  | FIT, LZMA | 6.8 MB | 6.74 s | 8.18 s |
  | FIT, uncompressed | 20.2 MB | 6.90 s | 8.34 s |

  The kernel reaches the root mount at 1.44 s in every case; the initramfs adds about
  0.3 s of that. `CONFIG_BOOTDELAY=0` in U-Boot saves 2 s more: set 2026-11-11 in
  `linux-6.18/uboot.fragment`, and the build checks U-Boot's `.config` (not yet on the device).
- USB reflash: `initramfs-init` exports `/dev/mmcblk0` as USB mass storage
  (configfs, `0x3346:0x1009`, product "NanoKVM recovery") when `/boot/rec` exists,
  the User Key is held at power-on (read from `/sys/kernel/debug/gpio`, as the vendor
  initramfs did), or the root partition does not mount after `e2fsck -fp`;
  otherwise it moves `/dev` and `switch_root`s. The kernel keeps feeding the
  FSBL-armed watchdog (`WATCHDOG_OPEN_TIMEOUT=0`). On the Lite the User Key path
  shows the card on the host. A first try failed: `/init` was `#!/bin/sh` with no
  `/bin/sh` in the archive, and without `rootwait` the kernel's fallback root mount
  panicked; the archive now links `/bin/sh` and `boot.cmd` passes `rootwait`.
- Updates: the device side needs no change. The raw updater writes `boot.vfat` and the
  rootfs to partitions 1 and 2 whatever their contents, refuses an image larger than
  its partition (a 16 MiB `/boot` rejects the 32 MiB `boot.vfat`), restores the flag
  files and the chosen FIP, and disarms the watchdog by a clean close (6.18's node has
  `RST_WDT`, so `dw_wdt` really stops). Nothing reads `boot.sd`. `post-image.sh` now
  also writes `hardened-sg2002-6x.img` (`genimage.cfg`: the 5.10 partition layout,
  32 MiB FAT32 boot at sector 1, 1536 MiB rootfs), which
  `package-local-system-update.sh` splits as it does the 5.10 image; checked with a
  stand-in rootfs. The update target is now `sg2002-hnanokvm-sd` (server fallback,
  rootfs `system-version.json`, bundle scripts), so 5.10 devices refuse 6.x bundles.
  The CI step passes `KERNEL_VERSION=6.18.29`. An OTA install is proven on the first
  CI-built image. `scripts/test-system-update-v2.sh` was broken by `facc301d`
  (`create-system-update-bundle.sh` now wraps an archive into an upload bundle); rewritten
  2026-11-11 around a stand-in archive: format 2 metadata, signature, tampering, the v1/v2
  rejections and the upload bundle's entries. The raw archive builder needs a real rootfs, so
  the image build is its test.
- CI: `.github/workflows/system-image-6x.yml` reused `vendor-sdk-source`, `vendor-sdk`
  (stock image, for the GCC runtime libraries and `libsns_lt6911.so`; both dropped since) and
  `build-native-libkvm` from `system-image.yml`, then one `build-image` job:
  `scripts/fetch-licheerv-external.sh` (pinned `019ffc86`) and
  `fetch-sg2002-boot-source.sh`, the kvmapp bridge, and
  `scripts/build-buildroot-image.sh`, which configures Buildroot with both external
  trees, builds kernel, media modules, FIPs, U-Boot and rootfs, and checks the result
  (kernel release and patches 0001-0003, boot partition files, the FIT parts, the 11
  modules, `libsns_lt6911.so` (now the GCC runtime), `system-version.json`,
  `validate-nanokvm-rootfs.sh`).
  Artifacts: `hardened-sg2002-6x.img.xz` and the unsigned update archive. A clean
  Buildroot extract applies licheerv's patches and then 0001-0003 (24 in all) [V].
  The first run built everything and failed in `post-image.sh`: Buildroot has no
  `BR2_PACKAGE_HOST_LZ4`, so `external.mk` now adds `host-lz4` to the kernel's
  dependencies. To keep a late failure from costing the hour again, the job is split:
  `build-buildroot` runs Buildroot with `BR2_ROOTFS_POST_IMAGE_SCRIPT=` and uploads a
  handoff (images, host tools without the cross toolchain, `gen_init_cpio`, the
  initramfs binaries, `SOURCE_DATE_EPOCH`); `assemble-image` runs `post-image.sh`,
  the boot checks and packaging from it and can be rerun alone. ccache (2 GB) and the
  download cache are saved even when the build fails. The assemble stage was checked
  locally against a stand-in handoff. (Removed 2026-11-29: CI builds and assembles in one job,
  `build-image`, with no handoff or native-build artifact.)

### Phase 5: Cube (Full) and PCIe by review

Cube/Full = beta hardware plus OLED and ATX: validate what the Lite cannot:
OLED on bus 5 (bit-bang `i2c-gpio`, A15/A27), ATX GPIOs, auxiliary power. PCIe adds:
OLED at `0x3c`, HDMI-chip reset (451), Wi-Fi (AIC8800 via the licheerv 6.18
package, SDIO pads at default), 9-pin ATX.

Without the hardware: keep the runtime detection and `hw` file semantics from
`S15kvmhwd` (minus alpha), express every difference as DT `gpio-line-names` / pinctrl
states selected at runtime or as overlays, write a short tester checklist (boot,
OLED text, power/reset buttons, Wi-Fi association, HDMI capture, USB gadget), and
publish a preview image for testers. Treat PCIe `wifi`, `poe` and the `reboot` after
first PCIe detection as the riskiest paths.

**Decided 2026-11-12: no Full or PCIe testing.** Only a Lite is at hand, and no testers are
lined up, so Phase 5 ends with the review below: no preview image and no tester round.
dormancygrace/NanoKVM-OS, which runs on all three boards, is the reference for what the
Lite cannot show; where it already solved a Full or PCIe problem, follow it. Work that
only a Full or PCIe board could verify is skipped, not left open. The checklist stays for
anyone who has such a board.

**Review 2026-11-11** (code and DTS read against the 5.10 scripts; no Full or PCIe board in
hand). Tester checklist: [board-test-checklist.md](board-test-checklist.md).

- Detection: unchanged from 5.10 minus alpha. `S15kvmhwd` writes `pcie` if `0x3c` answers
  on i2c5 (then reboots once, as before), else `beta`. `kvm_system` reads `/etc/kvm/hw`
  and drives the OLED on i2c5 at `0x3D` (Full) or `0x3C` (PCIe); the bit-bang `i2c5` node
  (A15/A27) and the `oled-reset` hog (A22 high) are in the DTS.
- ATX: the server claims `atx-power`, `atx-reset` (outputs) and `atx-power-led` (input)
  by name on every board; the PCIe 9-pin header uses the same lines. Verified as pulses
  on the Lite without an ATX board.
- `hdmi-reset` (PCIe, port B pin 3): 5.10 drove it high at boot. On 6.18 libkvm claims it
  when the server starts (`initialize_hdmi` calls `kvmv_hdmi_control(0)` then `(1)`), so
  the bridge leaves reset before capture starts; the idle timeout toggles it after that.
  The bridge sits in reset from power-on until the server starts, as it did before
  `S15kvmhwd` ran on 5.10.
- UART1 and UART2 are muxed by the DTS, as `S15kvmhwd` did by `devmem`.
- PoE needs no software.
- **Gap: Wi-Fi cannot work on 6.18.** Three pieces are missing. (1) The SDIO host:
  Linux 6.18 defines `sdhci1` (`mmc@4320000`) disabled, and our DTS never enables it;
  `S15kvmhwd` still muxes the SD1 pads by `devmem`, which only sets pins. (2) The driver:
  the image ships the AIC8800 firmware but not `aic8800_bsp`/`aic8800_fdrv`, and `S00kmod`
  loads only the 11 media modules. (3) Power and reset: licheerv's W board drives the
  AIC8800 reset from A26 (our `wifi-enable`) through `mmc-pwrseq-simple`; 6.18 leaves A26
  undriven. Fix, from licheerv's W DTS and package (pinned `019ffc86`): enable `sdhci1`
  with an SD1 pinctrl group (4-bit, 25 MHz, non-removable, `no-1-8-v`, `no-mmc`,
  `no-sd`), add a `mmc-pwrseq-simple` on A26 (active low, 50 ms), drop the SDIO `devmem`
  lines from `S15kvmhwd`, select licheerv's `aic8800-modules` (already patched for 6.18;
  its firmware path must point at our `/usr/lib/firmware/aic8800_sdio`), and load the
  modules before `kvm_system` checks for `wlan0` (it looks once at start, then writes
  `/etc/kvm/wifi_exist`), with `options aic8800_fdrv aicwf_dbg_level=1 ps_on=0`. This
  affects the PCIe board and any Full with Wi-Fi. Check on the Lite that an enabled
  `sdhci1` with no card stays quiet.
  Fixed 2026-11-11, not yet built, revised with what dormancygrace/NanoKVM-OS learned:
  - DTS: `sdhci1` with an SD1 pinctrl group and a `wifi-pwrseq` on A26 with NanoKVM-OS's
    200 ms post-power-on delay (checked with `dtc` against 6.18 plus licheerv's DT patches).
  - Driver: licheerv's `aic8800-modules`; its `/lib/firmware/aic8800_sdio/...` path reaches
    our firmware through the merged `/usr`. Both modules carry SDIO ID tables, so
    `S10udevd`'s coldplug loads them when the card appears, with no race against the SDIO
    scan; options in `/etc/modprobe.d/aic8800.conf`. NanoKVM-OS later moved the load out
    of boot, since the firmware upload takes about 1.5 s of the core; worth doing once
    measured here.
  - Regulatory: the vendor driver defaults to `custregd=true`, a self-managed permissive
    table (2.4 GHz 1-14, 5 GHz 36-165 at 20 dBm, no NO_IR or DFS) that ignores the country.
    `board/sg2002/patches/aic8800-modules/0001-regulatory-from-cfg80211.patch` (NanoKVM-OS's
    0017, ported onto licheerv's source) defaults it to false and removes a NULL
    `wiphy->regd` dereference; `wireless-regdb` ships the signed `regulatory.db`. A private
    ioctl path (`aic_priv_cmd.c`) still dereferences `wiphy->regd`; NanoKVM-OS removes the
    private ioctls (its 0008).
  - `S15kvmhwd` writes no registers; the image build checks the modules, the pwrseq node,
    the modprobe file and `regulatory.db`.
  - Only the AIC8800 is supported. NanoKVM-OS also builds the Realtek RTL8733BS driver
    (`024C:B733/B73A`), but there is no evidence Sipeed fits that chip, so it is left out.
  - Chip: a photo of a board shows "Wifi6-8800D" (and lot code C43CB0667D2C), so an AIC8800D
    (Wi-Fi 6); whether it reports itself as the original AIC8800 (`5449:0145`, "AIC8801" in
    the driver) or the D80 (`C8A1:0082`) only a running board can say (`dmesg` prints
    "USE AIC8801" or "USE AIC8800D80"). Both load from our `aic8800_and_aic8800D80`
    firmware directory, so the image covers either.
  - Skipped (no Wi-Fi board): NanoKVM-OS's SDIO high-speed (50 MHz) and hardening patches
    (bounded frame and message lengths, no private ioctls), and moving the firmware upload
    out of boot. Take them from NanoKVM-OS if a Wi-Fi board turns up.
- SD clocks: `cv180x.dtsi` names the clocks the wrong way round, so `sdhci-of-dwcmshc`
  takes the 300 MHz AXI clock as its base while the divider runs from `CLK_SD0/1`. On the
  Lite `clk_sd0` runs at 375 MHz, so the "50 MHz" SD card clock is 62.5 MHz: a raw read
  gives 28 MB/s, above the 25 MB/s a 50 MHz 4-bit bus can carry. NanoKVM-OS saw the
  opposite (16.7 MHz, its issue #247) with `CLK_SD0` at 100 MHz. The DTS now names the
  clocks correctly on both hosts: the SD card should drop to 375/8 = 46.9 MHz (in spec,
  about 23 MB/s at most) and the Wi-Fi bus rise from 16.7 to 50 MHz. To check on the Lite
  (`/sys/kernel/debug/mmc0/ios`, the same `dd`).

### Phase 6: hardening and cleanup

Confirm hardening parity in the final `.config`; remove the 5.10 kernel patches,
configs and scripts; update `CHANGELOG.md`, `docs/releases/`, and record the dropped
hardware (alpha) in the install docs. The stable update channel for 6.x is decided last,
after everything else in this plan (decided 2026-11-13); nothing waits for it.

**Hardening parity** (checked 2026-11-12). The 5.10 config, resolved from the vendor
`sg2002_licheervnano_sd_defconfig` plus `phase4-01-no-ion.config` against 5.10.265's
Kconfig, against the 6.18 config on the Lite. Same on both: strong stack protector,
seccomp, root-only `dmesg`, randomised slab freelists (pointer hardening off, rejected on
5.10), zeroing on allocation (not on free), zeroed stack variables, no `/proc/kcore`, no
bpf, no userfaultfd, no ftrace or perf. Only on 6.18: virtually mapped stacks,
`STRICT_KERNEL_RWX` and `STRICT_MODULE_RWX`, stack offset randomisation (built, off by
default), no namespaces, no io_uring (on in 5.10), no 32-bit compat, no kexec, signed
modules, lockdown, no `/dev/mem`. Weaker on 6.18 and now off in `nanokvm.fragment`: BSD
ptys (`LEGACY_PTYS`, 432 unused `/dev/ptyXX`/`ttyXX` nodes; `sshd` uses `/dev/ptmx`),
`PROC_PAGE_MONITOR` (`pagemap`, `smaps`; nothing reads them) and `/dev/port` (not in the
5.10 riscv build). The image build checks all four absent options. Checked on the Lite
with a local build: none of the three exist, an SSH session gets `/dev/pts/0`, all media
modules load, 60 fps capture.

**Memory-safety hardening** (measured 2026-11-13). Off on both kernels before, now on in
`nanokvm.fragment` and checked by the image build: `HARDENED_USERCOPY`, `FORTIFY_SOURCE`,
`SLAB_FREELIST_HARDENED`, `SLAB_BUCKETS`, `INIT_ON_FREE_DEFAULT_ON`, `LIST_HARDENED` with
`BUG_ON_DATA_CORRUPTION`, `RANDOMIZE_KSTACK_OFFSET_DEFAULT` (built in, now on) and
`SCHED_STACK_END_CHECK`. On the Lite with local builds, idle, a worst case of 500 MB
through a pipe in 64 KB writes took 3.46 s without them and 5.75 s with all nine (the slab
pair alone 4.47 s, fortify, list and stack-end 4.73 s; turning off usercopy, zeroing on free
or stack offset at boot saved 0.3-0.5 s each); fork and exec, memory, module load and boot
times did not move. MJPEG streaming, which keeps the core about 95% busy with half of it in
the kernel, sent 6.54 MB/s without and 6.46 MB/s with them, within the run-to-run spread.
No hardening report in the kernel log across MJPEG, H.264 and WebRTC. Left off: KASLR
(`RANDOMIZE_BASE`): nothing passes a seed (no RNG driver or node, no `kaslr-seed` from
U-Boot), so the kernel would load at the same address every boot; `RANDOM_KMALLOC_CACHES`
(16 copies of every kmalloc cache, too much for 161 MB); `ZERO_CALL_USED_REGS` (not measured).

**Remove 5.10** (done 2026-11-13, not yet through CI). Gone: `system-image.yml`, the
`hardened_sg2002_licheervnano_defconfig`, the 5.10 kernel, module, recovery-SD and raw-update
scripts, `support/sg2002/kernel/5.10.265`. Kept because 6.x uses them: the osdrv patch named
`build-fixes` (formerly `linux-5.10.265-compat`; the 6.18 patch builds on it), `post-fakeroot.sh`,
the shared overlay, `post-build.sh` and BusyBox fragment, and the SDK's `linux_5.10` ION
headers the middleware build reads. Found on the way: the 6.x defconfig never ran
`post-fakeroot.sh`, so the 6.x images so far had a setuid BusyBox and the system accounts
unlocked (`*`, not `!`) while root has a hash, the condition for CVE-2026-123158. The 6.x
defconfig now runs it, and `scripts/validate-rootfs.sh` keeps the 5.10 validator's checks
that still apply (BusyBox mode, account locking, empty SSH passwords, the pinned filesystem
UUID, required and forbidden packages, Avahi limits, T-Head builds without vector, packaged
and installed init scripts); on the ce85d2b8 image everything passes but BusyBox mode and the
account locking. `test-latest-buildroot-security-policy.sh` now checks the 6.x defconfig.
Then (also 2026-11-13): `S40firewall` and `S30eth` lost their iptables fallbacks (nftables
only; the generated rules, ACME commands and status line are byte-identical to before for every
mode, HTTPS and USB-management combination, checked with a recording fake `nft`; on the Lite
the new script reloads the same ruleset and opens and closes the ACME port), and the
vendor-SDK stock build, the vendor upgrade and config probes, the pre-Buildroot
`build-rust-sd-image.sh` path and the 5.10 hardening-batch device scripts went with their
`Makefile` targets. The server's and web UI's iptables tool status and rule views went too
(2026-11-28): the firewall status reports the `nft` tool and the `nft list ruleset` text.

**Remove `/dev/mem`** (added 2026-11-12). Root can read and write all physical memory,
kernel included, through `/dev/mem`. That matters once root can no longer load unsigned
modules, so measure module signing and lockdown alongside. Remaining users, in order:

1. Done 2026-11-12, not yet built: `libkvm_mmf.so`'s LT6911 probe ran ten `devmem` writes,
   `0x0300116C`-`0x03001190` = 3, putting the MIPI RX pads (MIPIRX4N-0P) on GPIO
   (`XGPIOC`) so the receiver has them. Our DTS meanwhile set MIPIRX0N to `CAM_MCLK1`
   (copied from the vendor U-Boot), a clock output on a live data lane until the server
   started; on the Lite all ten read 3 and pinctrl showed RX0N claimed as `cam-mclk1-pins`.
   The DTS now sets all ten to function 3 (`mipi-rx-pins`), and
   `lt6911-sensor-id-probe-removed.patch` drops the writes. The first image with this
   (03cb2e06) had no video: the 6.18 pinctrl driver accepts only function 0 on the four pads
   with a second mux register (MIPIRX4N/4P/3N/3P; `mux2.pfunc` is never set), so it rejected
   the whole group (`group mipi-rx-cfg.mipi-rx-pins pin 0 is invalid`) and `a0c2000.cif`
   never bound. Still so in mainline and linux-next; NanoKVM-OS patches the check. Kernel
   patch `0004` checks the second mux only when the pad selects the function that feeds it.
   The pads also reset with an 87 kOhm pull-down on the lanes, which the vendor code left
   on; like NanoKVM-OS the DTS now sets `bias-disable`, which the driver did not accept
   until kernel patch `0005`. Checked on the Lite with a local kernel build: no pinctrl
   error, cif bound, the ten mux registers read 3, the pad registers
   (`0x03001C38`-`0x03001C5C`) read `0x40` (pull-down off, was `0x48`), capture at 60 fps,
   all three stream modes work. Still to check: the first CI image with both patches.
2. Done 2026-11-12: RTC registers. `S01fs` (rootfs-check flag, `RTC_INFO2` `0x05026024`)
   and `S95nanokvm` (boot confirmation, `RTC_INFO1` `0x05026020`) wrote them with `devmem`,
   `S02watchdog` read the power-on reason (`RTC_ST_ON_REASON` `0x050260F8`). Kernel patch
   `0006` registers two nvmem devices in `rtc-cv1800`: `cv1800-rtc-info` (`RTC_INFO0`-`3`,
   read-write) and `cv1800-rtc-reason` (on and off reason, read-only), both root only; the
   scripts read and write 4-byte words with `dd` and `od`. Checked on the Lite with a local
   kernel build: both devices match `devmem`, the boot was confirmed through the new path
   (`RTC_INFO1` back to `0xDEADBEEF`), and a test value written to `RTC_INFO2` through
   nvmem was set back to the default by `S01fs` at the next boot. Found on the way: a plain
   `reboot` is reported as `watchdog` (`RTC_ST_ON_REASON` `0x08090003`), so a restart and
   a real watchdog reset look the same (input bit 11, `REQ_WDG_RST`). The restart goes
   through SBI SRST to licheerv's OpenSBI patch `0001-cv1800b-rtcsys-sysreset` (applied
   through `BR2_GLOBAL_PATCH_DIR`, matched by the `sophgo,cv1800b-sysreset` node in the FDT
   embedded in `fip.bin`), which copies the FSBL's `__system_reset()`: it arms the watchdog
   and lets it bite. The 5.10 vendor kernel asked the RTC for a warm reset (`cvi-reboot`).
   The licheerv tree's OpenSBI patch `0002-cv1800b-sysreset-request-the-rtc-warm-reset` makes licheerv's
   driver request that warm reset first and bite the watchdog only if the chip is still
   running 100 ms later. Kernel patch `0007` adds the same sequence as a restart handler
   in `cv1800-rtcsys`, for firmware without SBI system reset; with ours, SRST has the
   higher priority and the handler does not run. Both write `RTC_CTRL0` as named bits:
   the write mask in bits 31:16 (not in the TRM, which lists them as reserved; every
   vendor and licheerv write uses them so), the 32 kHz clock switch (bit 11) and
   `req_warm_rst` (bit 4). Checked on the Lite with a local `fip.bin` that differs from
   the installed one only in OpenSBI: it boots, a `reboot` reads `restart`
   (`0x04090003`, input bit 10, `REQ_WARM_RST`), the boot is confirmed through nvmem.
3. Done 2026-11-12: libsys. It mapped every media buffer by physical address through
   `/dev/mem` (`O_SYNC` for uncached). osdrv patch `sys-mmap` gives `/dev/cvi-sys` an `mmap`
   (offset = physical address) that accepts only ranges inside a buffer the carveout
   allocator handed out, uncached with `O_SYNC` as `/dev/mem`; the cvi_mpi patch
   `map-through-cvi-sys` makes libsys's `devmem.c` open `/dev/cvi-sys`, which covers every
   `CVI_SYS_Mmap` user (libkvm_mmf, libvi, libvpss, librgn) and libvenc's stream mapping.
   libsys's `regInit` (ISP registers) now fails; nothing calls it. First test: MJPEG worked,
   H.264 showed no image, because `cvi_vc_drv` put SPS/PPS (and SEI, copied P frames, the
   JPEG overflow stream) in `kmalloc` memory and gave userspace `virt_to_phys()` of it, so
   the server mapped kernel heap pages through `/dev/mem`. osdrv patch
   `vc-packets-in-carveout` allocates every such packet with `osal_ion_alloc` and frees it
   with `osal_ion_free` (the vendor freed `vzalloc`'d `NAL_NONE` copies with `kfree`).
   Checked on the Lite with local builds: the server holds no `/dev/mem`, its frame mappings
   go through `/dev/cvi-sys`, mapping kernel RAM, a register block or free carveout fails
   with `EPERM`, MJPEG, H.264 and WebRTC all stream, no `mmap failed` in the log. The image
   build checks that `libsys.so` names `/dev/cvi-sys` and not `/dev/mem`.
   Later (2026-11-16), osdrv patch `sys-cache-ops-in-buffers`: the `SYS_CACHE_INVLD` and
   `SYS_CACHE_FLUSH` ioctls took any physical range, and an invalidate drops dirty lines, so
   they could corrupt kernel memory. They now take the `mmap` check, under the allocator lock,
   and refuse other ranges with `EPERM` (logged, rate-limited).
4. Done 2026-11-12: `DEVMEM` off, with module signing and lockdown. `nanokvm.fragment`
   turns `DEVMEM` off (`STRICT_DEVMEM` alone would not have done: the carveout is reserved
   RAM, section 6.1 option a), enforces signed modules (`MODULE_SIG_FORCE`, `MODULE_SIG_ALL`,
   SHA-256, the key the kernel build generates; the private half stays in the build tree,
   which no CI cache or artifact keeps) and forces lockdown in integrity mode.
   `linux-6.18/busybox.fragment` drops BusyBox's `devmem` (the 5.10 test rootfs keeps it).
   `post-build.sh` signs modules a package copies in without `modules_install`
   (licheerv's `aic8800-modules`), and the image build fails on an unsigned module, on
   `DEVMEM`, and on a BusyBox with `devmem`. The bundled 5.10 `soph_mipi_rx.ko` and the
   `S95nanokvm` code that copied it to `/mnt/system/ko` are gone: on 6.x every module comes
   with the system image, so a per-build key is enough. Checked on the Lite with a local
   build (kernel, 50 in-tree and media modules signed by `modules_install`, the three
   AIC8800 ones by the post-build step): locked down, no `/dev/mem`, all media modules load,
   an unsigned module is refused (`Key was rejected by service`), a signed one loads,
   debugfs reads still work, 60 fps capture. The media modules finish loading 0.4 s later
   (3.14 s against 2.72 s); the video pipeline opens 0.2 s later (18.26 s against 18.03 s).
5. Done (2026-11-26): `S95nanokvm` no longer puts `/mnt/system/usr/lib` and
   `/mnt/system/usr/lib/3rd` on `HNANOKVM_NATIVE_LIBRARY_PATH`; the 6.18 image installs
   nothing there (`/mnt/system` does not exist on the Lite). Only `dl_lib` and the loader's
   defaults remain, and `test-buildroot-security-policy.sh` requires that line.

### Open before Phase 7 (2026-11-25)

The build fetches nothing from Sipeed's SDK any more: the FSBL comes from `sophgo/fsbl`, the
middleware builds without the SDK's ION headers, and `libkvm_mmf` has no vendor LT6911 driver
(`kvm_mmf_noisp.c` holds the receiver settings). All of it is tested on the Lite: both FIPs
boot, reboot restarts on both clock profiles, MJPEG and H.264 show a picture. Left:

1. Done (2026-11-28): the image with `c056f623` (`sample_common_sensor.c` as a `cvi_mpi` patch
   instead of a copy) was flashed from CI (the commit is in run 46066877886) and checked on
   the Lite (MJPEG, H.264 and `reboot` as for the earlier images). A local build had matched the copy's library.
2. LT6911C address (checked against Sipeed's `NanoKVM` and `NanoKVM-OS`, 2026-11-25):
   `S15kvmhwd` calls an answer at `0x2c` an LT6911C, while the server, like libkvm before it,
   always talks to the bridge at `0x2b`. Sipeed's and NanoKVM-OS's own code do the same:
   both probe `0x2c` first and hard-code `0x2b` for every register access, the LT6911C
   included. Sipeed's `S95nanokvm` (`0e5bb59`) settles the apparent contradiction: it
   classifies the receiver by which of `0x2b`, `0x2c`, `0x44` and `0x41` answer, and
   `2b 2c -- --` is the LT6911C, `2b -- 44 --` the UXC and `2b -- -- --` the D. So an
   LT6911C also answers at `0x2b`, and `0x2c` only tells it apart. This is Sipeed's own
   reading, not a measurement of ours: NanoKVM-OS lists its C boards as untested. Our Lite
   measured `2b -- 44 --` (2026-11-26, `i2cdetect -ry 4`), so it carries an LT6911UXC and
   cannot settle the C. Left to confirm on a Full or PCIe board with a C: `i2cdetect -ry 4`
   shows `2b` and `2c`.
   A chip-ID check would also need the UXC's and D's IDs: the vendor probe knew only
   `0x1605` (LT6911C).
3. Update channels: decided 2026-11-28. The server reads the releases of
   `doloopuntil/H-NanoKVM` and trusts only `hnanokvm-release-001` (woffko's keys are gone);
   `release.yml` signs and publishes system and application updates (an application update may
   require a minimum system version). Done: application 1.0.0 to 1.0.4 (2026-11-29 to
   2026-12-04; updates installed on the Lite with the virtual disk on and off) and system
   1.0.16 with the `hnanokvm-system-stable` channel (2026-12-04). Open: a system update installed
   from the channel on a device.
4. Done: the work is on `main`, which is the 6.18 line since 2026-11-27 (no pull request was
   needed).

Never build the FSBL with `SWITCH_32K_XTAL`: with the RTC on XTAL32K (`RTC_CTRL0` bit 10) a
reboot powers the Lite off (`a23f4ca4`).

### Phase 7: naming sweep

Last, once 5.10 is gone: one sweep that renames symbols, files and identifiers to a
single convention. Today the product appears as Hardened NanoKVM, H-NanoKVM,
`hnanokvm`, `hardened-nanokvm`, `h-nanokvm` (host name) and `NanoKVM-Server`; the
board as `sg2002`, `licheervnano`, `cv181x`/`cv18xx`, `soph_`/`cvi_`/`cvitek`; and
the build as `hardened-sg2002-*` packages and images, `HARDENED_SG2002_`, `NANOKVM_`,
`LATEST_BUILDROOT_` and `KERNEL_5_10_265_` variables and the old run-directory path.
The convention (decided 2026-11-07), capitalised as the context needs:

| Thing | Name |
| --- | --- |
| Board, every variant (Lite, Full, PCIe) | `licheervnano` |
| SoC, and only the SoC | `sg2002` |
| Product in code (identifiers, files, packages, variables) | `hnanokvm` (`HNANOKVM_`, `HNanoKvm`) |
| Product in text a user sees | H-NanoKVM |

So `hardened-sg2002-*` packages and `HARDENED_SG2002_` variables become
`hnanokvm-*`/`HNANOKVM_` (or `licheervnano` where they mean the board), and
`sg2002` stays only where the SoC is meant (FSBL, clocks, the update target's SoC
part). Rename in one change per area (Buildroot packages
and externals, scripts and variables, CI, image and archive names, server constants,
docs), keeping anything a deployed device reads (update target, `/kvmapp`, `/etc/kvm`
files) stable or migrated on purpose.

MaixCDK left the build on 2026-11-15; the last `maix` names in `libkvm_mmf` are gone too
(2026-11-25): the log messages say `kvm_mmf`, and `mmf_invert_format_to_mmf()` takes an
`input_format`. `scripts/build-sg2002-native.sh` still greps the build's dependency files for
`maix`, and no source of ours matches it any more, so a MaixCDK header in the build would
still fail the check.

`buildroot-external/hardened-sg2002/board/sg2002/vendor-sdk-patches/` now holds only
`fsbl-boot-guard.patch`, our patch against `sophgo/fsbl`: no vendor SDK is patched any more
(2026-11-24). Rename the directory to what it holds (FSBL patches) in the same sweep, with the
`hardened-sg2002-fip` package that applies it and the docs that name the path.

Decided 2026-11-25: the update target stays `sg2002-hnanokvm-sd` (SoC plus product already
follows the convention, and a rename would strand installed systems), and the `sg2002`
directories (`board/sg2002/`, `support/sg2002/`) stay. The server binary is now
`hnanokvm-server` (branch `phase7/hnanokvm-server`), with the Go backend and backend-switch
leftovers removed; its log and pid file are `/tmp/hnanokvm-server.log` and `.pid`.

The Buildroot external is renamed too (2026-11-25): `buildroot-external/hnanokvm` with
external name `HNANOKVM` (`BR2_EXTERNAL_HNANOKVM_PATH`), the defconfig `hnanokvm_defconfig`,
the packages `hnanokvm-*` (`hnanokvm-sg2002-fip`, `hnanokvm-sg2002-codec-firmware`,
`hnanokvm-soph-media`, `hnanokvm-kvmapp`, ...) with their `HNANOKVM_*` variables, the script
variables `HNANOKVM_6X_*` and `fsbl-patches/` for the FSBL patch. The sections above that
describe the 5.10 work keep the names of their time.

The CI and image step (same day): the image is `hnanokvm-system.img` (`genimage.cfg`,
`post-image.sh`, which also writes it to `/boot/ver`; the workflow, scripts and docs), the run
path is `build/image-run`, and the "latest Buildroot" scripts, Make targets and variables lose
the word: `bootstrap-buildroot.sh`, `configure-buildroot.sh`, `build-buildroot-rootfs.sh`,
`test-buildroot-security-policy.sh`, `make buildroot-bootstrap` and friends,
`HNANOKVM_BUILDROOT_ROOT`, `HNANOKVM_BUILDROOT_SOURCE_DIR`, `build/buildroot`. Renamed with the update channels (2026-11-29), which have no deployed devices to keep: the
release tags (`hnanokvm-system-<version>`, `hnanokvm-system-stable`), the archives
(`hnanokvm-system-<version>.tar.gz`, `hnanokvm-kvmapp-<version>.tar.gz`) and the manifest kinds
(`hnanokvm-system-update`, `-v1`, `-v2`).
The `6x` suffix is gone from the build (2026-11-29), since the 6.x kernel is the only one:
`build-buildroot-image.sh`, `build-native.sh`, `validate-rootfs.sh`, `hnanokvm_defconfig`, the image
`hnanokvm-system.img`, the `HNANOKVM_IMAGE_*` variables, the cache keys and the diagnostics artifact. The
sections above keep the names of their time.

Later the same day: the `/data` and `/tmp` names lost `hardened-` as well (no compatibility
with the old ones), and the `NANOKVM_*` environment variables became `HNANOKVM_*` (build
paths, the `HNANOKVM_CONFIG` server override, the picoclaw bridge settings). The include guard
of `nanokvm_update_edid.h` is `UPDATE_EDID_H`, the picoclaw MCP server is `hnanokvm`
(`HNANOKVM_MCP_SERVER`), and the Cargo crate is `hnanokvm-server`; no `NANOKVM_` name is left.

## 8. File-level work list

This repo (`Hardened_NanoKVM`):

- `buildroot-external/hardened-sg2002/configs/`: new 6.18 defconfig; kernel
  fragment; hashes.
- `buildroot-external/hardened-sg2002/board/sg2002/kernel/patches/`: re-base the 8
  osdrv patches; add 6.18 compat; new DT files.
- `buildroot-external/hardened-sg2002/package/`: new `hardened-soph-media`
  (modelled on licheerv's `soph-tpu`); update `hardened-nanokvm-kvmapp` boot file
  list if init scripts change.
- `buildroot-external/hardened-sg2002/board/sg2002/genimage.cfg`, `post-build.sh`:
  new `/boot` contents.
- `buildroot-external/hardened-sg2002/board/sg2002/vendor-sdk-patches/`: re-check
  the two FSBL patches against the licheerv FSBL commit.
- `kvmapp/system/init.d/`: `S00kmod` (module list), `S03usbdev`, `S03usbhid` (`otg_role`
  writes dropped), `S15kvmhwd` (drop alpha; name-based GPIO), `S95nanokvm` (boot-guard
  write stays; module and path checks).
- `server-rust/src/api/vm.rs` and other GPIO users (`rg 'sys/class/gpio'`): GPIO
  lookup by name; `support/sg2002/kvm_system` for `/dev/input/event0` and any GPIO.
- `support/sg2002/kernel/`: new `6.18/` directory for configs and DT; leave 5.10
  until Phase 6.
- `.github/workflows/`: new `system-image-6x.yml`.
- `docs/`: this plan, `ci-image-build.md`, `device-files.md`, `init-scripts.md`,
  `security-model.md`, `guide/install.md` (flash only for the first 6.18 images).

licheerv tree (`buildroot-external-licheervnano`): consumed as a second external.
Prefer not to modify it; if a change is needed (for example making the FIP package
accept a locally built `cvirtos.bin`), keep it as a small separable patch and
consider upstreaming it.

## 9. Open questions and risks

| ID | Item | How to resolve |
| --- | --- | --- |
| Q1 | ~~Integration shape~~ | **Decided:** two externals (section 1.1). |
| Q2 | ~~Boot payload~~ | **Decided:** FIT (section 6.5). Still measure `/boot` headroom and boot time. |
| Q3 | ~~FIP blobs~~ | **Answered** (Phase 1): `ddr_param.bin` is the same vendor blob (sha256 `5b7d4472...`) in the Hardened SDK pin, the licheerv FSBL commit and varyhin's repo; nobody builds it. The FSBL, OpenSBI and U-Boot are built from source. |
| Q4 | RTOS image and its address | No image for now (5.10 has none either). If one is added: the FSBL `BLCP_2ND_RUNADDR` (`CVIMMAP_FSBL_C906L_START_ADDR`), the RTOS linker origin (`CVIMMAP_FREERTOS_ADDR`) and the DT must agree; all derive from the board `memmap.py`. licheerv's `0x83f40000` region is dropped. |
| Q5 | ~~Where the BOOT-button USB reflash mode lives~~ | **Answered** (Phase 0): the vendor initramfs `/init`. Rebuild it in a source-built initramfs or in U-Boot (section 6.5). |
| Q6 | ~~Which optional media modules to keep~~ | **Answered** (Phase 0): drop `ive mon fb snsr_i2c`; keep `dwa vo rgn` until the server is shown to start without them (section 6.2). |
| Q7 | GPIO strategy | Phase 1: sysfs stopgap (needs `EXPERT` + `GPIO_SYSFS`) and `gpio-line-names` in the DT from day one. Phase 4: char-device access by line name; `gpio-hog` for static lines. See section 6.4. |
| Q8 | `STRICT_DEVMEM` and the carveout region type | Closed 2026-11-12: moot, `DEVMEM` is off (Phase 6, "Remove `/dev/mem`"). |
| R1 | Cache coherency and memory attributes on the carveout (stale/corrupt frames) | Phase 2 cache test; the soak at the end of the migration. |
| R2 | ~~`snsr_i2c` vendor I2C extensions (LT6911 path)~~ | **Gone** if `snsr_i2c` is dropped (Phase 0: unused; the LT6911 goes through `/dev/i2c-4`). |
| R10 | The 5.10 codec driver leaves `clk_h264c` enabled (enable count about 432,000 after 1.5 h) | Check enable/disable balance in the 6.18 port; mainline clk warns on unbalanced disables. |
| R3 | Modules poke clock/reset/FMUX registers directly beside the mainline clk and pinctrl drivers | Compare `clk_summary` before and after; convert hot spots to the clk/reset API. |
| R4 | No A/B slots; a bad 6.18 image cannot roll back | Fresh-flash-only preview first; document SD recovery. |
| R5 | Cube/PCIe untested | Tester checklist; keep detection logic close to the 5.10 behaviour. |
| R6 | licheerv's repo is young (4 commits) and only partly hardware-verified | Treat its patches as inputs, not as proof. |
| R7 | ~~Two clang-only errors in `cvi_soft_float.c`~~ | **Resolved** (2026-11-05 trial): not clang-specific; its local `do_div()` clashes with the kernel macro pulled in by the force-included shim. Rename it or keep the shim off that file. |
| R9 | T-Head code generation defect or an extension missing on some silicon revision | Instruction probe on the Lite, QEMU `thead-c906`, vector comparisons, soak; one-variable rollback (section 6.7). |
| R8 | A statically linked Rust musl binary carries musl 1.2.5 (stack-alignment bug) | The server build now links dynamically (`--dynamic-linker=/lib/ld-musl-riscv64.so.1` in `build-linked-libkvm.sh`). Keep it so; check new binaries with the byte pattern in the stack-alignment page. |
| Q10 | Which Buildroot packages get T-Head builds, and globally or per package | Phase T measurements (section 6.7). |
| Q9 | T-Head-flagged musl 1.2.6 | **Built on `main`** (GCC 14 accepts the string; QEMU `thead-c906` runs it). **Kept** (2026-11-28): gates 1, 3 and 5 are done and the instruction probe half of 4; only the 24 h soak is open. |
| Q11 | User-key approval for first setup (Phase 4) | Does the Lite's key thread run without an OLED; does PCIe have a user key; is the input device found by name on 6.18; the Wi-Fi hold moves from 1.5 s to 3 s. |

## Appendix A: trial-build recipe

Last run 2026-11-05 in an `ubuntu:24.04` container (arm64 host) with clang 18,
`lld-18`, `llvm-18`, `gcc-14-riscv64-linux-gnu`, `flex`, `bison`, `bc`,
`libssl-dev`, `libelf-dev`. There is no host `gcc` in that image, so GCC builds
pass `HOSTCC=clang`.

```sh
# kernel at the target release, with the licheerv patches; osdrv at the pin
curl -fLO https://cdn.kernel.org/pub/linux/kernel/v6.x/linux-6.18.29.tar.xz
mkdir linux && tar -xf linux-6.18.29.tar.xz -C linux --strip-components=1
for p in <licheerv>/board/licheervnano/linux/*.patch; do
  patch -d linux -p1 --forward --fuzz=0 < "$p"
done
git init osdrv && git -C osdrv remote add origin https://github.com/sophgo/osdrv.git
git -C osdrv fetch --depth 1 origin 1b3a49649d18488ecf54fb4fcb6c27599e433fdc
git -C osdrv checkout FETCH_HEAD

# TC is LLVM=1, or CROSS_COMPILE=riscv64-linux-gnu- HOSTCC=clang
make -C linux O=$PWD/kbuild $TC ARCH=riscv defconfig
(cd linux && ARCH=riscv scripts/kconfig/merge_config.sh -m -O ../kbuild \
   ../kbuild/.config <licheerv>/board/licheervnano/linux.fragment)
make -C linux O=$PWD/kbuild $TC ARCH=riscv olddefconfig
make -C linux O=$PWD/kbuild $TC ARCH=riscv -j"$(nproc)" modules_prepare vmlinux
# external modules read Module.symvers; without `make modules` only vmlinux.symvers exists
cp kbuild/vmlinux.symvers kbuild/Module.symvers

# apply the patches in the order of rebuild-vendor-external-modules-5.10-baseline.sh
P=buildroot-external/hardened-sg2002/board/sg2002/kernel/patches
for p in soph-module-names build-fixes pwm-from-28215f2 lt-int \
         vi-log-level vi-dci-yuv-bypass sys-carveout-allocator venc-fixes; do
  patch -d osdrv -p1 --forward --fuzz=0 < $P/sophgo-osdrv-1b3a496-$p.patch
done
# DEFINE_SEMAPHORE(x) -> (x, 1)
grep -rlE 'DEFINE_SEMAPHORE\(' osdrv --include=*.c --include=*.h |
  xargs sed -i -E 's/DEFINE_SEMAPHORE\((\w+)\)/DEFINE_SEMAPHORE(\1, 1)/'
# module Makefiles add -Werror after KCFLAGS; drop it
find osdrv -name Makefile | xargs sed -i -E 's/-Werror( |$)/\1/g'
# modules pull each other's symbols through KBUILD_EXTRA_SYMBOLS; seed empty files
for d in osdrv/interdrv/ osdrv/interdrv/*/; do : > $d/Module.symvers; done
```

Build one module directory (repeat for `sys base rtos_cmdqu fast_image cif
snsr_i2c vi vpss dwa vo rgn mon ive fb vcodec jpeg cvi_vc_drv`). `EXTRA` is
`-ferror-limit=0 -Wno-error=incompatible-function-pointer-types` for clang and
`-fmax-errors=0 -Wno-error=incompatible-pointer-types` for GCC (this only gets
past the `.remove` signature; see section 5):

```sh
cd osdrv/interdrv/<dir>
make -k -C <linux> O=<kbuild> $TC ARCH=riscv M=$PWD PWD=$PWD \
  CVIARCH=CV181X CHIP_ARCH=CV181X CVIARCH_L=cv181x CHIP_ARCH_L=cv181x \
  SDK_VER=musl_riscv64 MW_VER=v2 BUILD_PATH=/nonexistent KERNEL_DIR=<linux> \
  KBUILD_MODPOST_WARN=1 \
  KCFLAGS="$EXTRA -Wno-error -include <stubs>/compat618.h -I<stubs>" modules
```

`<stubs>` also holds a `linux/streamline_annotate.h` with no-op macros
(`ANNOTATE_GREEN`, `ANNOTATE_NAME_CHANNEL`, `ANNOTATE_CHANNEL_COLOR`,
`ANNOTATE_CHANNEL_END`). Building `vmlinux` generates `generated/utsversion.h`,
so no stub is needed for it. modpost prints at most 10 unresolved symbols per
module; for the full list compare `llvm-nm -u` of the objects against
`llvm-nm --defined-only` of all osdrv objects and `vmlinux.symvers`.

## Appendix B: compat shim used in the trial

```c
/* compat618.h: force-included with -include. Trial only; port properly. */
#include <linux/version.h>
#include <linux/types.h>
#include <linux/platform_device.h>
#include <linux/of_device.h>
#include <linux/proc_fs.h>
#include <linux/timer.h>
#include <linux/hrtimer.h>
#include <linux/semaphore.h>
#include <linux/vmalloc.h>
#include <linux/sched/prio.h>
#include <linux/time64.h>
#include <linux/device/class.h>
#include <generated/utsversion.h>
#define PDE_DATA(i) pde_data(i)
#define MAX_USER_RT_PRIO MAX_RT_PRIO
#define del_timer_sync(t) timer_delete_sync(t)
#define from_timer(v, cb, f) timer_container_of(v, cb, f)
#define class_create(o, n) class_create(n)
#define I2C_M_WRSTOP 0   /* placeholder: snsr_i2c needs a real answer (R2) */
```

Not covered by the shim, to be done in the sources: `.remove` returning `void`
(one-line signature change per driver), `hrtimer_init` -> `hrtimer_setup`
(different signature), `set_fs/get_fs` in `vdi_osal.c` (use `kernel_read`),
the legacy GPIO calls in `vo_mipi_tx.c` (gpiod), `of_device_id` includes
(`<linux/mod_devicetable.h>`), `<stdbool.h>` -> `<linux/types.h>`,
`MODULE_IMPORT_NS("DMA_BUF")` where `dma_buf_*` is used, `FBINFO_DEFAULT`
(delete), `()` prototypes -> `(void)`, `sched_setscheduler` -> `sched_set_fifo*`.
Do not force-include the shim into `cvi_soft_float.c` (its `do_div()` clashes
with the kernel macro).

## Appendix C: session start checklist

1. Read sections 1-3 and the phase you are starting.
2. Clone this repo and `buildroot-external-licheervnano`. For the evidence, also
   fetch (read-only) `sophgo/osdrv` and `sophgo/cvi_mpi` at the pins in 4.4, the
   Sipeed `LicheeRV-Nano-Build` SDK at `d88d58f` (sparse: `build/boards/sg200x`,
   `linux_5.10/arch/riscv/boot/dts`, `linux_5.10/drivers/{pinctrl/cvitek,usb/dwc2}`,
   `freertos`, `u-boot-2021.10/{board/cvitek,include/configs}`) and Linux v6.18.
3. The Sipeed wiki pages used: `wiki.sipeed.com/hardware/en/kvm/NanoKVM/`
   (`introduction`, `quick_start`, `system/introduction`, `system/flashing`,
   `development`, `faq`) and `.../NanoKVM_PCIe/` (`introduction`, `quick_start`).
   The sandbox needs `wiki.sipeed.com` allowed under the environment's network
   access.
4. The Appendix A trial was last re-run against `6.18.29` on 2026-11-05 (section
   5). Re-run it after bumping the kernel or osdrv pin.
