# H-NanoKVM

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/hnanokvm-logo-dark.svg">
    <img src="web/public/hnanokvm-logo.svg" alt="H-NanoKVM logo" width="720">
  </picture>
</p>

H-NanoKVM (Hardened NanoKVM) is a security-focused firmware for the
[Sipeed NanoKVM](https://github.com/sipeed/NanoKVM) (Cube Lite, Cube Full and
PCIe, all SG2002 based). It keeps the NanoKVM hardware support, the native video
pipeline and the familiar web UI, and replaces the rest: a Rust web server
instead of the Go one, a current Buildroot and Linux 6.18 base, signed
updates, and a locked-down default configuration. It builds on
[woffko/Hardened_NanoKVM](https://github.com/woffko/Hardened_NanoKVM),
with several performance improvements ported from 
[dormancygrace/NanoKVM-OS](https://github.com/dormancygrace/NanoKVM-OS).

## Features

- **Security**: first-boot account setup, [two-factor sign-in](docs/guide/sign-in.md),
  session lock, [firewall modes](docs/guide/firewall.md), signed
  [updates](docs/guide/updates.md), audit log entries in syslog.
- **Remote access**: [WireGuard](docs/guide/wireguard.md) and
  [Tailscale](docs/guide/tailscale.md), so the KVM never needs a public port.
- **Video**: H.264 Direct (low CPU, needs HTTPS), H.264 WebRTC and MJPEG.
- **Input**: [HID-only mode, USB wakeup, keyboard lock LEDs](docs/guide/usb-and-input.md),
  paste, shortcuts, mouse jiggler, a mobile view for phones and tablets.
- **Virtual media**: [read-only image mounts, uploads and downloads with
  SHA-256 checks](docs/guide/virtual-media.md).
- **System settings in the UI**: network (DHCP or static, fixed DNS, IPv6),
  time and NTP, remote syslog, firewall.
- **[PicoClaw assistant](docs/guide/picoclaw.md)**: an AI agent that can operate
  the host for you.

## Coming from Sipeed NanoKVM

| | Sipeed NanoKVM | H-NanoKVM |
| --- | --- | --- |
| Web server | Go (`server/`) | Rust (`server-rust/`), same API and UI |
| Base system | Vendor SDK, Buildroot 2023.11, Linux 5.x | Current Buildroot, Linux 6.x with kernel hardening |
| How it is built | Vendor build | Whole SD image rebuilt from source in GitHub Actions |
| Hardware | All NanoKVM models, with their own firmware for the Pro and USB | The SG2002 boards (Cube Lite, Cube Full and PCIe); tested on the Lite only |
| First sign-in | `admin`/`admin` | You create the account on first boot; no default password, no reset |
| Sign-in security | bcrypt passwords, login lockout | Argon2id, CSRF and origin checks, lockout, optional TOTP two-factor |
| User accounts | Several accounts with a catalog of per-account permissions | Several accounts with three fixed roles: viewer (watch only), operator (use the target), admin (everything else) |
| Firewall | A few fixed rules | Managed modes, local-only by default |
| Updates | Application OTA | Signed application and system updates from this repository's releases, one release key |
| Remote access | Tailscale | Tailscale and WireGuard |
| Web terminal | Needs the terminal permission | Off by default and guarded by the session |
| AI | PicoClaw assistant, MCP endpoint | PicoClaw assistant with a pinned installer and a redesigned sidebar; no MCP endpoint |

Everything else you know from NanoKVM is still there: MJPEG and H.264 video,
keyboard and mouse emulation, ISO and disk image mounting, ATX power control,
Wake-on-LAN, the serial terminal, scripts, the OLED and Wi-Fi. Many recent
Sipeed NanoKVM improvements are ported, including zero-copy H.264 capture,
read-only image mounts and HDMI idle handling.

Not carried over: the Go server, Sipeed's per-permission account model (replaced by
the three roles above, see [Accounts and roles](docs/guide/sign-in.md#accounts-and-roles)),
its MCP endpoint, its OTA servers (updates come from GitHub releases), and the factory
default credentials.

Not sure whether this firmware is the right one? See
[Which firmware should you use?](#which-firmware-should-you-use).

## Install and update

1. Download the SD image from a system release (`hnanokvm-system-<version>.img.xz`, with its
   `SHA256SUMS`) in the
   [releases of this repository](https://github.com/doloopuntil/H-NanoKVM/releases), or build
   one with the [CI image build](docs/development/ci-image-build.md).
2. Flash it to a microSD card: [Install](docs/guide/install.md).
3. Open the device in a browser and create the account.

Later, update from **Settings > System > Updates**. Application updates (the server, the web UI,
the scripts) and system updates (kernel and root filesystem) are published as separate
releases of this repository, signed with its release key, and each checks that the other is
recent enough. Offline bundles need a key you register on the device. See
[Updates](docs/guide/updates.md).

A device that runs an older system of this project, or another firmware, cannot update in
place: flash it once with an image you built, and update from the UI after that.

## Which firmware should you use?

Four firmwares run on the same SG2002 NanoKVM hardware (Cube Lite, Cube Full and PCIe):

- **H-NanoKVM**, this project: a hardened KVM firmware on a current Linux kernel.
- **[Sipeed NanoKVM](https://github.com/sipeed/NanoKVM)**: the vendor's own firmware.
- **[Hardened_NanoKVM](https://github.com/woffko/Hardened_NanoKVM)**: the security fork this project grew from.
- **[NanoKVM-OS](https://github.com/dormancygrace/NanoKVM-OS)**: a general-purpose Linux system that is also a KVM.

**TL;DR** – any of the four works for console, keyboard, mouse and ISO mounting on a NanoKVM;
choose by how much install effort you accept. For a minimal, hardened device pick H-NanoKVM, 
or Hardened_NanoKVM if you prefer to stay closer to the original firmware. If you need 4K 
streaming, RustDesk, IPMI or Redfish, choose NanoKVM-OS. 

- **H-NanoKVM** is for a device that should do the KVM job and little else, on a current kernel,
  reachable only locally or over a VPN. Its releases carry the SD image. It has no MCP endpoint for outside AI clients. Note: this firmware has only been tested on
  NanoKVM Lite hardware, not on the Cube Full or the PCIe board.
- **Sipeed NanoKVM** is the vendor's own and the only one that also covers the NanoKVM Pro and
  NanoKVM-USB (the others run only on the SG2002 boards). Pick it if you want the supported
  default, several users or an MCP endpoint, on a network you trust.
- **Hardened_NanoKVM** is the one to take if you want the hardening and a ready SD
  image. It is the project this one forked from. It keeps the vendor's Linux 5.x base and
  native code, and has a single account.
- **NanoKVM-OS** is the one to take if you want more than a KVM: higher resolutions, installable
  software, RustDesk, IPMI/Redfish for existing tooling, notifications or an AI agent. It
  has the widest feature set, is a general Linux install rather than a fixed appliance, and is
  led by one maintainer who releases often.

| | H-NanoKVM (this project) | [Sipeed NanoKVM](https://github.com/sipeed/NanoKVM) | [Hardened_NanoKVM](https://github.com/woffko/Hardened_NanoKVM) | [NanoKVM-OS](https://github.com/dormancygrace/NanoKVM-OS) |
| --- | --- | --- | --- | --- |
| What it is | A fork of Hardened_NanoKVM, rebuilt on a newer base and kept a KVM | The vendor's firmware | Sipeed's firmware with a Rust server and security fixes | A Linux system that is also a KVM |
| System | Buildroot, Linux 6.x, Rust server and Rust ports of the vendor's native code | Vendor SDK, Linux 5.x, Go server | Buildroot, Linux 5.x, Rust server on the vendor's native code | Alpine, Linux 7.x, C++ server |
| Install | SD image in each system release | Official image | Prebuilt SD images | Prebuilt SD images |
| Updates | Signed application and system updates | Application OTA from Sipeed | Signed application and system updates | Signed packages per component, stable and beta channels |
| Accounts | Created on first boot; three roles (viewer, operator, admin); optional two-factor | `admin`/`admin`; admin and user accounts with per-account permissions | One account, created on first boot with a one-time token from the serial console | `admin`/`admin`, changed at once; admin and user roles; two-factor |
| Remote access | Tailscale, WireGuard | Tailscale | Tailscale | WireGuard, OpenVPN, Tailscale, NetBird, ZeroTier |
| AI | PicoClaw agent | PicoClaw agent, MCP endpoint | PicoClaw agent | ZeroClaw agent, MCP endpoint |
| Extras | Managed firewall, system settings in the UI, mobile view | The base set: scripts, serial terminal, Wi-Fi, OLED | Managed firewall, system settings in the UI, mobile view | Package manager, RustDesk, Redfish/IPMI, notifications, network boot, USB networking |
| Video | MJPEG, H.264 | MJPEG, H.264 | MJPEG, H.264 | Adds H.265 and 4K on some receivers |

## Documentation

Start at [docs/README.md](docs/README.md): user guides, reference (API,
configuration, files on the device, security model), development and release
notes. [AGENTS.md](AGENTS.md) is a short guide for coding agents working in this
repository.

## Repository layout

```text
server-rust/        Rust web server; native/ holds the native runtime libraries
web/                React web UI
kvmapp/             The application package installed to /kvmapp: init scripts, keys, PicoClaw files
buildroot-external/ Buildroot external tree for the SG2002 image
support/sg2002/     Native code: kvm_mmf, kernel patches
scripts/            Build, packaging and release scripts
tools/              EDID and logo utilities
docs/               Documentation
.github/workflows/  The SD image build
```

## Building

- Server and package: [Build and deploy the server](docs/development/cross-build.md)
- Web UI: [Web UI](docs/development/web.md)
- Full SD image: [CI image build](docs/development/ci-image-build.md)
- Tests: [Testing](docs/development/testing.md)

## Hardware

H-NanoKVM runs on the SG2002-based NanoKVM Cube Lite, Cube Full and PCIe.
It does not support the NanoKVM Pro or NanoKVM-USB. Hardware documentation,
schematics and the original images are on the
[Sipeed wiki](https://wiki.sipeed.com/hardware/en/kvm/NanoKVM/introduction.html)
and in [sipeed/NanoKVM](https://github.com/sipeed/NanoKVM).

## Support

This firmware is not made or supported by Sipeed. Report problems with it in
this repository's issue tracker, not to Sipeed support.

## Credits and license

Based on [sipeed/NanoKVM](https://github.com/sipeed/NanoKVM) by Sipeed,
[woffko/Hardened_NanoKVM](https://github.com/woffko/Hardened_NanoKVM) by woffko, and
[dormancygrace/NanoKVM-OS](https://github.com/dormancygrace/NanoKVM-OS) by dormancygrace.
Licensed under the GPL-3.0; see [LICENSE](LICENSE). The Poly1305 code in
`server-rust/native/` is from Andy Polyakov's CRYPTOGAMS, under its own licence
([LICENSE.cryptogams](server-rust/native/LICENSE.cryptogams)).
