---
status: current
applies-to: system 1.0.0 / app 1.0.0
last-checked: 2026-12-08
---

# Updates

H-NanoKVM has two kinds of update, and they are kept apart on purpose:
replacing the application is safe to retry, while a system update rewrites SD-card
partitions and can leave a device that does not boot.

> [!NOTE]
> The update channels are the releases of
> [doloopuntil/H-NanoKVM](https://github.com/doloopuntil/H-NanoKVM/releases), signed with
> this project's release key; the devices trust no other key (woffko's channels and keys
> are not read any more). Application 1.0.5 and system 1.0.5 are published. Releases hold
> update archives; a system release also holds the SD image of its build, the first ones did
> not. Install by flashing a card ([Install](install.md)) or
> by uploading a bundle (**Local updates**, below). A device still on woffko's
> firmware or on a system before this one cannot read these channels and has to be flashed
> ([System-update bundles](../reference/system-update-bundles.md#channels) has the publishing side).

## Application updates

An application update replaces only `/kvmapp`: the Rust server, the web UI, the
init scripts and helpers shipped with it, the update keys and the version file. It
does not touch the boot partition, the root filesystem or the kernel. Backend and
web UI fixes ship this way.

In **Settings > System > Updates**:

- **Application** checks the online channel and stages the archive on the root filesystem, so it
  works with the virtual disk on. The device accepts an update only
  when its `latest.json` carries a valid signature and the downloaded archive
  matches the SHA-512 in it.
- **Application bundle** (under **Local updates**, at the bottom of the page) takes one
  signed bundle from this computer through its **Upload** button and shows the upload
  progress. It stays disabled until you set a key on the **Public key** row of the same
  section (the local update key). The device checks the signature with the same keys as the
  system bundle, including the local update key, then runs the package checks. A bundle signed by a release key must be
  newer than the installed application. Nothing is installed yet: the verified
  bundle appears as the latest version with an amber **Local bundle** badge, next to
  **Discard** and **Install**, and stays staged across restarts. Discarding checks
  the online channel again. Build one with
  `scripts/create-application-update-bundle.sh`.

Installing an application update closes the Settings window and shows a waiting
screen with an elapsed timer; the page reloads when the server is back, and sign in
again afterwards if asked. The previous application stays in `/root/old`. After the
restart the device waits up to about two and a half minutes for the new server to answer its health check. If it
does not, the previous application is put back, the failed one is kept in
`/root/failed-app`, and the server restarts again. This happens once per update;
it is logged in the system log as `nanokvm-runtime`. A new version that answers the
health check but misbehaves is not caught, and has to be rolled back by hand: stop
the server, swap `/kvmapp` and `/root/old`, and start it again.

## System updates

A system update writes new images to the boot and root partitions
(`/dev/mmcblk0p1` and `/dev/mmcblk0p2`). It is the only way to change the kernel,
the Buildroot userspace or the init scripts installed in the root filesystem.

- A system update writes the boot and root partitions as they are, so it never changes the
  partition layout. An image whose boot filesystem is larger than the card's boot partition,
  such as the 32 MiB `/boot` that replaced the old 16 MiB one, is refused with a size error;
  the card has to be flashed once with the new image.
- **Download** fetches the system bundle into
  `/data/.hnanokvm-cache`, checks its signed metadata, the archive digest and
  every payload hash, and stages it.
- **Swap** is turned off for the write and made again afterwards: the chosen size is kept in
  `/boot/swap.size`, and the swap file is recreated at the first boot of the new system.
- **Install** re-checks the staged bundle, backs up the configuration it needs,
  streams the compressed images onto the partitions and reboots. The Settings
  window closes and the web UI shows a waiting screen with an elapsed timer; the page
  reloads itself when the device is back. Writing takes about three minutes and the
  restart about 20 seconds more; wait at least ten minutes before cutting power, because the web UI and SSH are
  unavailable while the partitions are written.
- A system update returns the device to the standard clocks. Turn on **Overdrive after
  updates** in Settings > System to carry the overdrive choice over.
- On the first boot of the new system, the saved configuration in `/etc/kvm` is
  restored before SSH and the server start. Once the server reports healthy, the
  boot watchdog confirms the update. If health checks fail after boot, it rolls
  back.
- An installed update that replaces files and does not reboot by itself shows a
  **Reboot required** badge next to **Pending version** until the device has booted
  into it. After that, **Boot health** shows the checks, and the boot watchdog
  confirms the update by itself within about two minutes of a healthy boot; if the
  checks keep failing it rolls the update back once.

### Updating from a CI build

An application update needs less. Each application build, and each image build,
publishes the unsigned application as the `hnanokvm-application-update` artifact of
the workflow run. With a local update key set (steps 1 and 2 below), unpack it, run
`sh sign-local-application-update.sh /path/to/local.pem` in the folder, and upload the
`hnanokvm-application-<version>.bundle.tar` it writes on **Application bundle** under **Local updates**.
The `.tar.gz` inside the artifact is not an upload bundle: the device refuses it.

Each image build also publishes an unsigned system-update archive, as the
`hnanokvm-system-update` artifact of the workflow run. Its version is the base
system version with the run number as the last part, such as `0.4.57`, so each
build is newer than the one before. To install it without an SD-card reflash:

1. Create a key pair and set the public half as the local update key, as in
   steps 1 and 2 below.
2. Download the `hnanokvm-system-update` artifact and unpack it.
3. In the unpacked folder, run `sh sign-local-system-update.sh /path/to/local.pem`.
   It needs only `sh`, `openssl` and `tar`, so it works on macOS without Docker,
   and writes `hnanokvm-system-<version>.bundle.tar` next to the script.
4. Under **Local updates**, choose **Upload** on **System bundle** and select that file. Install it as usual.

The archive holds raw boot and rootfs images, which have no automatic rollback.
Keep a way to reflash the SD card.

### Updating from a bundle you built

To update without the release channel or an SD-card reflash, sign the bundle
with a key of your own and upload it.

1. Create a key pair on your computer and keep the private half there:
   `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out local.pem`, then
   `openssl pkey -in local.pem -pubout -out local.pub.pem`.
2. In **Settings > System > Updates**, choose **Set key** on the **Public key** row under
   **Local updates**, paste `local.pub.pem` and enter your password. The device now trusts that key
   for uploaded bundles only; the online channels never use it. Wrong passwords
   count against the same lockout as the terminal unlock, and an account with
   two-factor also enters a fresh code (one that just signed you in cannot be
   used again, so wait for the next). Without a key, the
   device refuses every bundle upload and every install of an uploaded bundle,
   whoever signed it. While a key is set the row shows **Remove** instead of **Set key**;
   remove the key to set another.
3. Build the metadata with
   `SYSTEM_UPDATE_SIGNING_KEY=local.pem SYSTEM_UPDATE_SIGNATURE_KEY_ID=local CHANNEL=dev scripts/create-system-update-metadata.sh <version> hnanokvm-system-<version> <archive> system-latest.json`.
   This also writes `system-latest.json.sig`.
4. Wrap the three files into one bundle with
   `scripts/create-system-update-bundle.sh <archive> system-latest.json system-latest.json.sig hnanokvm-system-<version>.bundle.tar`.
5. Under **Local updates**, choose **Upload** on **System bundle** and select the `.bundle.tar`. The device
   verifies the signature, the archive digests and every payload hash, then
   stages the bundle. Install it as usual.

Bundles signed by the local key may repeat or lower the installed version, so a
development build can be reinstalled. Bundles signed by a release key must still
be newer. Choose **Remove** to withdraw the key. Registering and removing it
needs your password and is written to the system log.

Keep a recovery card ready and the power connected. A system update does not
recover by itself from a device that cannot boot at all; reflash the card then.

## Which one to use

Use an application update for anything inside `/kvmapp`: the server, the web UI, the init
scripts and the native libraries. Use a system update, or a fresh SD card, only when the base
system changes (kernel, media drivers, rootfs).

The two check each other:

- A system bundle can require a minimum application version, because the running application
  performs the update. The **System** section shows it as **Required application version**,
  and under **Latest version** when an update is available. Install the application update
  first when both are offered.
- An application update can require a minimum system version, because its native libraries
  talk to the kernel media drivers. The device refuses it with "system update required" and the
  system has to be updated first.
- A system update replaces `/kvmapp` with the copy in its image, so an application update
  installed before it is lost unless the image carries that application or a newer one. Releases
  are cut so that this does not happen.

## For maintainers

The bundle layout, metadata format and signing are in
[System-update bundles](../reference/system-update-bundles.md).
