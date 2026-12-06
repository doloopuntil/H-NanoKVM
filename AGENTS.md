# AGENTS.md

Guide for coding agents working in this repository. People should start with
[README.md](README.md) and [docs/README.md](docs/README.md).

## What this is

Firmware for the SG2002 NanoKVM: a Rust web server (`server-rust/`) that
replaces upstream's Go server, the React UI (`web/`), the application package
installed to `/kvmapp` (`kvmapp/`), a Buildroot external tree
(`buildroot-external/`), and native video code (`support/sg2002/`). The whole SD
image is built by `.github/workflows/build-system.yml` (Linux 6.18); `build-app.yml` builds the
application update alone.

## Commands

```sh
cargo test --manifest-path server-rust/Cargo.toml
cargo clippy --manifest-path server-rust/Cargo.toml --all-targets -- -D warnings
cargo fmt --manifest-path server-rust/Cargo.toml
corepack pnpm --dir web install --frozen-lockfile
corepack pnpm --dir web test
corepack pnpm --dir web lint
corepack pnpm --dir web build
sh -n kvmapp/system/init.d/<script>
scripts/build-sg2002-native.sh <cross-prefix> <sdk-dir> <out>   # libkvm_mmf
gh workflow run build-system.yml --ref <branch>   # full SD image build
gh workflow run build-app.yml --ref <branch>      # application update only
```

Details and known failures: [docs/development/testing.md](docs/development/testing.md).

## Rules that are easy to break

- **Versions.** The application version is `kvmapp/version` alone (plain `x.y.z`); the kvmapp
  package and the build workflow read it. The system version of a build is `SYSTEM_VERSION_BASE`, the
  run number and `SYSTEM_VERSION_RUN_OFFSET` in `build-system.yml`; the image and the update
  archive carry it. Raise `kvmapp/version` for every
  application release: `release.yml` refuses one that is not newer than the published one.
- **Boot scripts** are listed in `kvmapp/system/init.d/S95nanokvm`, the kvmapp
  `.mk` and `server-rust/src/main.rs`. A new init script goes into all three.
- **One CPU core.** The server's Tokio runtime has one worker thread (input WebSockets
  move to a small runtime of their own, `ws/input.rs`). Never block in an async handler;
  use `spawn_blocking` for HID writes, slow file I/O and anything that waits on the host.
- **Commands** run only through `system::command::run_allowed` with an
  `AllowedCommand` variant: argv only, no shell strings.
- **Secrets and config** are written with `fsutil::write_0600_atomic`. Files that
  init scripts read with `sed` (`/etc/kvm/wireguard/kvm.conf` and similar) hold
  only validated values, one `Key=value` per line.
- **UI strings**: every new or changed English string in
  `web/src/i18n/locales/en.ts` goes into every other language file too;
  `translations.test.ts` enforces keys and copy rules. Follow
  [docs/development/web-ui-layout-rules.md](docs/development/web-ui-layout-rules.md).
- **Tailwind 4 and antd share cascade layers**
  (`@layer theme, base, antd, components, utilities` in `web/src/assets/styles/index.css`;
  antd joins through `StyleProvider layer` in `main.tsx`, and the static `message`, `notification` and
  `Modal.confirm` through `holderRender` there; one outside the layer beats every utility). Preflight is on and
  cannot restyle antd; utilities override antd without `!`, which only beats inline
  styles. Keep that order. Style antd's inner parts through its `styles` prop where antd names them.
- **Source pins** (Sophgo, licheerv, Rust) are in `scripts/source-pins.sh` alone; the scripts, both
  build workflows and two Buildroot packages read it. The shared steps of `build-system.yml` and
  `build-app.yml` change together.
- **Native ABI.** `scripts/native-abi.sh` lists what an application's native code depends on in the
  system; `release.yml` refuses an application unless the stable system has the same value. Add a
  path there when the application starts to depend on it.
- **Image workflow**: do not reintroduce downloads of published Hardened
  artifacts (earlier system images, application archives); `libkvm_mmf` and
  the middleware are built from source. Change the workflow
  only with a real CI run to prove it
  ([docs/development/ci-image-build.md](docs/development/ci-image-build.md)).
- **Patches** for pinned sources (osdrv, cvi_mpi, uapi headers) carry no commit hash in their
  names; each directory's `series` file gives the order. `scripts/test-patch-series.sh` checks them.
- **Update channels** are the releases of `doloopuntil/H-NanoKVM`, signed with
  `hnanokvm-release-001`, the only key in `kvmapp/system/keys/`. Never commit a private key;
  `.github/workflows/release.yml` signs with the `UPDATE_SIGNING_KEY` secret.

## Style

- Keep source comments short, one or two lines. Reasoning goes in commit
  messages and docs.
- Match the surrounding code; the repository has no global formatter config
  beyond `cargo fmt` and the web Prettier setup.
- Shell scripts target BusyBox `ash`, not bash.

## Documentation

- User guides go in `docs/guide/`, facts to look up in `docs/reference/`,
  contributor material in `docs/development/`, release notes in `docs/releases/`.
- `CHANGELOG.md` only lists the release pages. Write notes for a change in the release's
  page (unreleased work: `docs/releases/1.0.0.md`), not in `CHANGELOG.md`.
- Current pages start with front matter: `status`, `applies-to`, `last-checked`.
  Update `last-checked` when you verify a page against the code.
- `docs/archive/` holds historical records. Do not update them; link to them.
- No lab IP addresses or personal paths outside the archive.
