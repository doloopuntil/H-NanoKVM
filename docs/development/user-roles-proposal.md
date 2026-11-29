---
status: proposal
applies-to: app 1.0.0
last-checked: 2026-11-29
---

# Restricted accounts: roles and route access

Nothing here is implemented. The server has one account, and every protected
route sits behind one layer (`protected` in `server-rust/src/http/middleware.rs`)
that only checks for a valid session. This page proposes three fixed roles and
classifies every route in `server-rust/src/http/routes.rs`.

## Why

A second person should be able to use the target machine through the KVM
without being able to change the device. The upstream Go server solves this with
13 grants in five groups. That is more than a single-core device with a handful
of operators needs, so this proposal uses three fixed roles.

## Roles

Each role includes everything the previous one can do.

| | Viewer | Operator | Admin |
|---|---|---|---|
| See the target's screen | yes | yes | yes |
| Keyboard and mouse input, paste | no | yes | yes |
| Power and reset the target, Wake-on-LAN | no | yes | yes |
| Attach or detach an image already in the library | no | yes | yes |
| Upload, delete or download images | no | no | yes |
| Terminal, scripts, autostart | no | no | yes |
| Network, firewall, WireGuard, Tailscale, HTTPS | no | no | yes |
| Updates, SSH keys, AI agent | no | no | yes |
| Own password and two-factor | yes | yes | yes |
| Other accounts, two-factor policy | no | no | yes |

A viewer's console is read-only: the WebSocket stays open and the server drops
input frames.

## Route classification

The role in the second column is the lowest one allowed.

### Public (no session, unchanged)

`/api/health`, `/api/application/current-version`, `/api/auth/login`,
`/api/auth/login/totp`, `/api/auth/setup`, `POST /api/network/wifi` (setup
access point), `/api/network/wifi/verify`.

### Protected

| Routes | Role | Notes |
|---|---|---|
| `/api/auth/logout`, `account`, `password` (own) | Viewer | Every role manages its own login. |
| `/api/auth/totp*` (enroll, confirm, disable, backup codes) | Viewer | Acts on the caller's own account. |
| `/api/auth/totp/required` | Admin | Device-wide policy toggle. |
| `/api/stream/mjpeg`, `h264`, `h264/direct` | Viewer | The picture. |
| `/api/ws` | Viewer | Needs a per-message check, see below. |
| `/api/vm/info`, `hardware`, `monitor`, `reboot-pending`; `GET` of `hostname`, `web-title`, `oled`; `/api/application/version`; `/api/system-update/version` | Viewer | The UI needs these to render. |
| `/api/vm/session-lock/touch` | Viewer | Idle keep-alive. |
| `/api/hid/paste`, `reset`, `mode`, `leds`; `GET /api/hid/shortcuts` | Operator | `reset` clears stuck keys. |
| `/api/vm/mouse-jiggler` (GET, POST, trailing-slash POST) | Operator | Keeps the target awake. |
| `POST /api/vm/screen` | Operator | Picture settings; shared state, a judgement call. |
| `GET /api/vm/hdmi`, `POST /api/vm/hdmi/reset` | Operator | Recovers the picture. |
| `/api/vm/gpio` | Operator | ATX power and reset pulses on the target. |
| `POST /api/network/wol`, `GET /api/network/wol/mac` | Operator | Wake-on-LAN. |
| `GET /api/storage/image`, `image/mounted`, `cdrom` | Operator | Library read. |
| `POST /api/storage/image/mount`, `usb/reconnect` | Operator | Attaching a medium. |
| `/api/stream/mjpeg/detect`, `detect/stop` | Operator | Frame-detection state. |
| `POST` and `DELETE /api/hid/shortcut`, `shortcut/leader-key`, `usb-wakeup` | Admin | Shared, persistent settings. |
| `DELETE /api/network/wol/mac`, `POST wol/mac/name` | Admin | Edits the saved list. |
| `POST /api/storage/image/delete`, `/api/download/image*`, `/api/download/file` | Admin | Library write; can fill the SD card, and downloads fetch from the network. |
| `/api/vm/terminal`, `terminal/unlock`, `terminal/enabled` | Admin | Root shell. |
| `/api/vm/script*` | Admin | Running a script needs the terminal unlock ticket, so it is root code. |
| `/api/vm/autostart*` | Admin | Code that runs at boot. |
| `/api/vm/system/reboot`, `poweroff` | Admin | The device, not the target. |
| `/api/vm/ssh*`, `ssh/keys` | Admin | Remote root access. |
| `/api/vm/cert*`, `tls*`, `trusted-proxies`, `session-lock` (GET, POST) | Admin | Transport and exposure. |
| `/api/vm/hdmi/enable`, `disable`, `timeout` | Admin | Persistent capture settings. |
| `POST` of `hostname`, `web-title`, `oled`, `mdns*`; `device/virtual`, `memory/limit`, `swap`, `overdrive`, `watchdog` | Admin | Device configuration. `device/virtual` changes which USB devices the target sees. |
| `/api/network/dns*`, `ipv6`, `GET wifi`, `wifi/connect`, `wifi/disconnect` | Admin | Network. |
| `/api/system/firewall*`, `wireguard*`, `time*` | Admin | Network, exposure and clock; WireGuard handles a private key. |
| `/api/system-log/*` | Admin | Logs can leak host details. |
| `/api/application/{update,upload,upload-check,staged,install}` | Admin | New code as root. |
| `/api/system-update/*` except `version` | Admin | System image, local key, rollback. |
| `/api/extensions/tailscale/*` | Admin | `status` could be Viewer; the UI shows it only to admins. |
| `/api/picoclaw/*` including `gateway/ws` | Admin | The agent drives input outside the web session. |

### Loopback (`picoclaw_loopback_routes`)

`runtime/session`, `screenshot`, `actions`, `mcp` and `load-image` are
authenticated by `picoclaw_internal`, not by a session, so roles do not apply.
Admin-only access to `gateway/ws` decides who can start the agent.

## Design points

- **Fail closed.** A route added without a role requires Admin.
- **`/api/ws` checks per message.** The socket must stay open for a viewer and
  ignore input.
- **Long-lived transports.** The WebSocket and the streams outlive the request
  that opened them. `TransportSession` and `SessionLifetime` track liveness but
  do not re-read the role, so demoting or disabling an account needs a revoke or
  refresh hook, as in the Go server.
- **Power versus reboot.** `vm/gpio` powers the target (Operator);
  `vm/system/reboot` restarts the KVM (Admin).
- **Judgement calls.** `vm/screen`, `mouse-jiggler` and `usb/reconnect` change
  shared state but are everyday KVM use, so they sit at Operator. Move them to
  Admin for a stricter operator.
- **Mount plus power is strong.** An operator who can mount an image and power
  the target can boot any OS already in the library. That is control of the
  target, not of the device.
- **Keys outlive roles.** Any API key the AI agent holds survives a demotion
  unless it is rotated.
- **Storage.** `Account` becomes a list with a role, and TOTP becomes per
  account. The existing account becomes the first Admin. Sign-in cost stays
  per account: Argon2 takes seconds on this board.

## Tests

For each route group, one test per role asserting 200 or 403, plus a test that
a viewer's input frames on `/api/ws` are dropped and one that demoting an
account closes its open transports.
