---
status: current
applies-to: system-update metadata format 2
last-checked: 2026-12-06
---

# System-update bundles and channels

H-NanoKVM system updates are published separately from `kvmapp`
application updates. Application updates continue to use signed `latest.json`
metadata from the GitHub latest-release endpoint.
System updates use their own channel metadata so that a kernel/rootfs release
does not become the GitHub `latest` release and break the application updater.

## Release Channels

Use fixed GitHub release tags as update channels:

- `hnanokvm-system-stable`: stable system-update metadata.

Each channel release carries a small metadata file:

- `system-latest.json`

The metadata points to an immutable versioned release tag that carries the real
system-update archive.

Example stable metadata URL:

```text
https://github.com/doloopuntil/H-NanoKVM/releases/download/hnanokvm-system-stable/system-latest.json
```

Do not use `https://github.com/doloopuntil/H-NanoKVM/releases/latest/...` for
system updates while application updates still use that endpoint.

## Versioned Release Assets

A versioned system release tag should be named like:

```text
hnanokvm-system-0.1.0
```

Expected assets:

- `hnanokvm-system-0.1.0.tar.gz`
- `hnanokvm-system-0.1.0.tar.gz.sha256`
- `hnanokvm-system-0.1.0.tar.gz.sha512`

Expected channel asset:

- `system-latest.json`
- `system-latest.json.sha256`
- `system-latest.json.sig`
- `system-latest.json.sig.base64`

The Rust backend verifies trusted GitHub URLs, detached
`system-latest.json.sig` signatures, archive sha256, and archive sha512. The
`signature_key_id` must be listed in `update-key-policy` and have its public key in
`update-keys/<key-id>.pub.pem`, both under `paths.update_trust_dir` (`/etc/kvm`).

The server installs both from `/kvmapp/system/keys/` at every start, before it serves a
request; a missing policy refuses every key. The only trusted key is
`hnanokvm-release-001`. Rotation is described in
`kvmapp/system/keys/update-keys/README.md`.

Unsigned channel metadata is accepted only for explicit development devices with
`security.allow_unsigned_updates: true`. In that case `system-latest.json` must
carry `signature_algorithm: "unsigned"` and `signature_key_id: "unsigned"`.
Production stable/preview channel metadata must use
`signature_algorithm: "sha256-rsa-pkcs1-v1_5"` and a non-`unsigned`
`signature_key_id`.

## Uploaded bundles

`POST /api/system-update/upload` (multipart field `file`) stages a bundle without
the network. The file is a plain or gzip-compressed tar built by
`scripts/create-system-update-bundle.sh` with exactly these regular files:
`system-latest.json`, `system-latest.json.sig` (omitted for unsigned metadata)
and the system archive. Any other entry rejects the upload. The inner archive
stays gzip-compressed, so the wrapper is normally a plain `.tar`. Peak disk use
is about twice the bundle while it is unpacked; the upload is refused up front
when `Content-Length` times two plus 64 MiB exceeds the free space on `/data`. `signature_key_id` selects the
verifier:

- `local`: the key at `paths.system_update_local_public_key`, registered with
  `PUT /api/system-update/local-key`. Version and downgrade checks are skipped.
- any other id: the bundled keyring and policy, as for the online channels.
  The bundle must be newer than the installed system.
- `unsigned`: only with `security.allow_unsigned_updates`.

Target, required application version, archive digests and payload hashes are
checked as for downloads. The staged record keeps the signer, shown in the UI.

## Application bundles

`POST /api/application/upload` takes the same kind of bundle for the application and
stages it; `POST /api/application/install` installs it after the browser confirms:
a plain or gzip-compressed tar with exactly `latest.json`, `latest.json.sig`
(omitted for unsigned metadata) and the kvmapp archive
(`hnanokvm-kvmapp-<version>.tar.gz`), built by
`scripts/create-application-update-bundle.sh` from the output of
`scripts/create-application-update-metadata.sh`. `signature_key_id` selects the verifier as
for system bundles: `local` is the key registered for system updates, any other id
comes from the bundled keyring, and `unsigned` needs
`security.allow_unsigned_updates`. The `url` field is ignored. A bundle whose metadata names
a `required_system_version` newer than the installed system is refused ("system update
required"), whoever signed it. Release-key bundles
must be newer than the installed application; `local` and `unsigned` bundles may
repeat or lower it. The archive size and SHA-512 in `latest.json` are checked
at upload and again before install. The staged archive and its record
(`staged.json`) live in the application update cache until installed, discarded
or replaced by another upload or an online update.

## Channels

The devices read the releases of `doloopuntil/H-NanoKVM`:

- **System:** the release `hnanokvm-system-stable` holds `system-latest.json` and
  `system-latest.json.sig`. The metadata names the archive of one version, which is
  attached to the release `hnanokvm-system-<version>` (with a copy of its metadata). The
  device accepts raw downloads and release-notes links from `hnanokvm-system-*` tags only.
- **Application:** `latest.json` and `latest.json.sig` of the latest release
  (`releases/latest/download/`), naming a `hnanokvm-kvmapp-<version>.tar.gz` attached to the same
  release, `hnanokvm-app-<version>`. It is the one release marked latest; the system releases
  are created with `--latest=false`. The metadata may carry `required_system_version`
  (`x.y.z`): the oldest system the application's native libraries work with.

The workflow `.github/workflows/release.yml` (manual) takes the update artifact of a finished
build run (`hnanokvm-system-update` of an image run, or `hnanokvm-application-update` of an image
run or of an application-only run, for *kind* `application`),
signs the metadata with the `UPDATE_SIGNING_KEY` secret, checks the signature against the public
key in the repository, and with *publish* creates the version's release; for the system, *promote
stable* also points `hnanokvm-system-stable` at it; for a version that is already released it
only promotes it, after checking that the release holds the same archive. Without *publish* it only signs and verifies,
and keeps the files as the `hnanokvm-system-update-signed` or `hnanokvm-application-update-signed`
artifact. The private key is held by the maintainer; the repository never carries it.

Two guards read the latest published application release (`scripts/published-app-version.sh`):
an application release must be newer than it (raise `kvmapp/version`), and a system release is
refused when the application inside its image is older than it, because a system update
replaces `/kvmapp`. The application's `required_system_version` is a floor given as the workflow's input of that
name (default `1.0.0`). The workflow raises it to the first published system with the same
native ABI as the application (`NATIVE_ABI` in the artifact's `update-info.env`, from
`scripts/native-abi.sh`), and refuses the application when no published system has it or the
stable channel is on a system that does not. A system release carries its value as the asset
`native-abi.env` of the versioned release; the stable channel release does not. See
[CI image build](../development/ci-image-build.md#native-abi).

## Bundle Layout

System-update archives are `tar.gz` files with this layout:

```text
manifest.json
payload/
  boot/
    boot.sd
    fip.bin
  rootfs/
    etc/
      ...
  images/
    boot.vfat
    rootfs.sd
    boot.vfat.gz
    rootfs.sd.gz
```

The backend must install only known paths:

- `payload/boot/<file>` maps to `/boot/<file>`.
- `payload/rootfs/<path>` maps to `/<path>`.
- The packager and backend reject installs to runtime, device, cache, and
  application roots: `/proc`, `/sys`, `/dev`, `/run`, `/tmp`, `/data`,
  `/kvmapp`, and `/root/.kvmcache`.
- Experimental raw partition bundles may instead list `raw_images` for exactly
  `payload/images/boot.vfat -> /dev/mmcblk0p1` and
  `payload/images/rootfs.sd -> /dev/mmcblk0p2`, or the gzip-compressed
  equivalents `payload/images/boot.vfat.gz` and
  `payload/images/rootfs.sd.gz`. Current releases use gzip payloads so the
  extracted staging tree does not need to hold a full uncompressed rootfs image.
  Installing it asks for confirmation in the UI.

The archive must not contain arbitrary scripts. Installer behavior is fixed in
the Rust backend: verify, stage, back up, install known paths, mark pending,
reboot, health-check, then mark boot-good or roll back.

Raw partition bundles are different: they write verified block images directly
to the SD-card boot/rootfs partitions, sync, and reboot. For gzip raw payloads,
the updater validates the compressed files with `gzip -t` and streams `gzip -dc`
directly to the block devices. They do not have automatic rollback; failed boots
require manual SD-card recovery.

## Manifest Contract

`manifest.json` is generated by `scripts/create-system-update-bundle.sh` and
contains:

- `format`: currently `hnanokvm-system-update-v2`.
- `version`: system-update version.
- `target`: hardware/build target, currently `sg2002-hnanokvm-sd`.
- `base_version`: base image marker expected before update.
- `kernel_version`: kernel version expected after update.
- `required_app_version`: minimum application version, currently `1.0.0`.
- `required_free_bytes`: required free space on `/data`.
- `requires_reboot`: whether the update must reboot.
- `operations`: fixed backend operation list.
- `files`: payload path, install path, size, and sha256 for every file.
- `raw_images`: optional experimental list of raw partition image payloads,
  target block devices, labels, sizes, and sha256 values.

## Build Commands

Prepare a payload directory:

```sh
mkdir -p build/system-update-payload/boot
mkdir -p build/system-update-payload/rootfs/etc
```

Create the bundle:

```sh
BASE_VERSION=Buildroot-2026.11-port \
KERNEL_VERSION=6.18.66 \
make system-update-bundle SYSTEM_UPDATE_VERSION=0.1.0
```

Create a raw boot/rootfs bundle from an H-NanoKVM SD image (the CI build also makes
one, the `hnanokvm-system-update` artifact):

```sh
scripts/extract-sd-raw-images.sh hnanokvm-system.img.xz build/raw
scripts/create-raw-system-update-bundle.sh 1.0.0 sg2002-hnanokvm-sd \
  build/raw/boot.vfat build/raw/rootfs.sd build/system-updates
```

The default raw inputs are extracted from the patched SD image into:

```text
build/sd-image/raw-system-update/Hardened_NanoKVM_<version>_Rev1_4_2_rust/boot.vfat
build/sd-image/raw-system-update/Hardened_NanoKVM_<version>_Rev1_4_2_rust/rootfs.sd
```

Do not create raw GUI-installable releases directly from
`build/vendor/LicheeRV-Nano-Build/.../rawimages/rootfs.sd`. That file is a
stock SDK rootfs and does not contain `/kvmapp`, `/etc/kvm`, the H-NanoKVM init
script, web assets, or Rust-only backend files. The raw bundle helper validates
the rootfs with `scripts/validate-nanokvm-rootfs.sh` and rejects stock images.

Override `RAW_SYSTEM_UPDATE_BOOT` and `RAW_SYSTEM_UPDATE_ROOTFS` only with
images extracted from a validated H-NanoKVM SD image.

Create channel metadata:

```sh
make system-update-metadata \
  SYSTEM_UPDATE_VERSION=0.1.0 \
  SYSTEM_UPDATE_TAG=hnanokvm-system-0.1.0
```

Without `SYSTEM_UPDATE_SIGNING_KEY`, the helper creates unsigned development
metadata. A production stable/preview channel must be generated with a signing
key.

Create signed channel metadata:

```sh
SYSTEM_UPDATE_SIGNING_KEY=/secure/path/release-key.pem \
SYSTEM_UPDATE_SIGNATURE_KEY_ID=hnanokvm-release-001 \
make system-update-metadata \
  SYSTEM_UPDATE_VERSION=0.1.0 \
  SYSTEM_UPDATE_TAG=hnanokvm-system-0.1.0
```

Verify signed metadata:

```sh
scripts/verify-system-update-metadata.sh \
  build/system-updates/system-latest.json \
  build/system-updates/system-latest.json.sig \
  kvmapp/system/keys/update-keys/hnanokvm-release-001.pub.pem
```

The output defaults to:

```text
build/system-updates/hnanokvm-system-0.1.0.tar.gz
build/system-updates/hnanokvm-system-0.1.0.tar.gz.sha256
build/system-updates/hnanokvm-system-0.1.0.tar.gz.sha512
build/system-updates/system-latest.json
build/system-updates/system-latest.json.sha256
build/system-updates/system-latest.json.sig      # when signing key is set
build/system-updates/system-latest.json.sig.base64
```

## Raw updates built from the wrong rootfs

A raw update must never be built from the vendor SDK stock
rootfs instead of the patched H-NanoKVM SD image rootfs. A device that installs
that raw bundle can boot into plain Buildroot without `/kvmapp`, NanoKVM init,
or the expected network/runtime configuration and therefore may require SD-card
reflash recovery.

A raw release must pass:

```sh
scripts/validate-nanokvm-rootfs.sh <rootfs.sd>
```

## Current Device Baseline

The first tested NanoKVM SG2002 baseline is:

```text
Kernel: 5.10.4-tag- #39 PREEMPT Mon Feb 17 19:04:42 CST 2025
Rootfs: Buildroot 2023.11.2, VERSION=-g3649fe90d
Boot marker: 2025-02-17-19-08-3649fe.img
Boot partition: /dev/mmcblk0p1 vfat, 16 MiB
Rootfs: /dev/mmcblk0p2 ext4
Data: /dev/mmcblk0p3 exfat
```

This baseline is old enough that kernel and rootfs updates should be treated as
high-risk. The first real system-update release should be a small rootfs-only
hardening bundle, followed by a kernel bundle only after a reproducible vendor
SDK image build is established. The selected SDK bootstrap path is documented in
[vendor-sdk-build.md](../archive/vendor-sdk-build.md).

## Device-Side Flow

The Rust backend currently supports manual download, verification, install,
rollback, and boot-watchdog rollback:

System updates stage in `/data/.hnanokvm-cache/system-update`, so large rootfs images and
rollback backups do not consume the root filesystem. That needs `/data` writable: with the virtual
disk on, the server refuses with a message to turn it off. Application updates stage in
`/root/.hnanokvm-cache/application-update` instead (`paths.application_update_cache_dir`), so they
work with the virtual disk on, and the install moves the package into `/kvmapp` on the same filesystem.

- `GET /api/system-update/check` validates `system-latest.json`, rejects
  unsigned metadata by default, downloads `system-latest.json.sig` for signed
  metadata, and verifies the detached signature with OpenSSL.
- `POST /api/system-update/download` downloads the referenced archive into the
  update cache, verifies archive sha256/sha512, extracts it with safe path
  handling, validates `manifest.json`, and verifies every payload file listed in
  the manifest.
- `GET /api/system-update/status` reports the staged bundle from `staged.json`,
  pending update marker, and latest rollback backup.
- `POST /api/system-update/install` re-verifies the staged archive, backs up
  touched files under the update cache, applies payload files atomically, writes
  `/etc/kvm/system-version.json`, and writes pending/backup markers.
- `POST /api/system-update/confirm` marks a pending update as boot-good after
  basic backend/version/boot-marker/web-root checks pass.
- `POST /api/system-update/rollback` restores files from the latest backup
  marker and clears pending/boot-good/rollback markers.

The backend does not reboot automatically. On the next boot, `S95nanokvm`
checks a pending update and runs `/etc/kvm/system-update-rollback.sh` once if
local health checks do not pass.
