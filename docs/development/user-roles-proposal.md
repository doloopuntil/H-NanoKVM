---
status: current, implemented (open items at the end)
applies-to: app 1.0.0
last-checked: 2026-12-12
---

# Restricted accounts: roles and route access

Roles are implemented on the server and in the web UI and are on `main`. This page
records the design: three fixed roles and the role every route in
`server-rust/src/http/routes.rs` needs. What an end user needs to know is in
[Sign-in and two-factor](../guide/sign-in.md#accounts-and-roles); the code, `http/access.rs`,
is the authority when the two differ.

Where it lives:

- `auth/role.rs`: the `Role` type, ordered Viewer < Operator < Admin.
- `auth/password.rs`: the account file holds a list of accounts, each with a
  role. A file from before roles, with one bare account, loads as one Admin.
- `http/access.rs`: `required_role(method, path)`, checked by `protected` for
  every session. It lists only what a Viewer or an Operator may reach, so a new
  route needs an Admin until someone opens it there.
- `api/users.rs`: the Admin-only account endpoints.
- `ws/hid.rs`: a Viewer's input frames are dropped.
- Web UI: `roleAtom` (`web/src/jotai/account.ts`) is filled by the desktop page
  from `GET /api/auth/account`; the menu, the input handlers and the Settings
  pages follow it (`web/src/lib/role.ts`). A Viewer gets only Settings (About and
  User) and Fullscreen; an Operator adds Screen, Keyboard, Mouse, Image, Wake-on-LAN
  and Power; an Administrator adds Terminal, Script, PicoClaw and the other Settings
  pages. The Accounts page is `settings/users/`. The page only hides what the server
  would refuse; the server decides.

## Why

A second person should be able to use the target machine through the KVM
without being able to change the device. The upstream Go server solves this with
13 grants in five groups. That is more than a single-core device with a handful
of operators needs, so the device has three fixed roles.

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
| `GET` and `POST /api/auth/preferences` | Viewer | The account's display preferences. |
| `/api/auth/totp*` (enroll, confirm, disable, backup codes) | Viewer | Acts on the caller's own account. |
| `/api/auth/totp/required` | Admin | Device-wide policy toggle. |
| `GET` and `POST /api/auth/users`, `DELETE /api/auth/users/{username}`, `POST .../role`, `POST .../password` | Admin | Account management. |
| `/api/stream/mjpeg`, `h264`, `h264/direct` | Viewer | The picture. |
| `/api/ws` | Viewer | Needs a per-message check, see below. |
| `/api/vm/info`, `hardware`, `monitor`, `reboot-pending`; `GET` of `hostname`, `mdns`, `web-title`, `oled`; `/api/application/version`; `/api/system-update/version` | Viewer | The UI needs these to render. |
| `/api/vm/session-lock/touch` | Viewer | Idle keep-alive. |
| `POST /api/hid/paste`, `reset`, `mode`; `GET /api/hid/mode`, `leds`, `shortcuts` | Operator | `reset` clears stuck keys. |
| `/api/vm/mouse-jiggler` (GET, POST, trailing-slash POST) | Operator | Keeps the target awake. |
| `POST /api/vm/screen` | Operator | Picture settings; shared state, a judgement call. |
| `GET /api/vm/hdmi`, `POST /api/vm/hdmi/reset` | Operator | Recovers the picture. |
| `GET /api/vm/gpio` | Viewer | The power and disk LEDs. |
| `POST /api/vm/gpio` | Operator | ATX power and reset pulses on the target. |
| `POST /api/network/wol`, `GET /api/network/wol/mac` | Operator | Wake-on-LAN. |
| `GET /api/storage/image`, `image/mounted`, `cdrom` | Operator | Library read. |
| `POST /api/storage/image/mount`, `usb/reconnect` | Operator | Attaching a medium. |
| `/api/stream/mjpeg/detect`, `detect/stop` | Operator | Frame-detection state. |
| `POST` and `DELETE /api/hid/shortcut`, `usb-wakeup` | Admin | Shared, persistent settings. |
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
- **Roles are fixed at login.** A session carries the role it was issued with.
  Changing a role, deleting an account or resetting its password revokes that
  account's sessions, which also ends its WebSocket, streams and terminal. The
  user signs in again under the new role.
- **Display preferences belong to the account.** Language, layout, menu mode, the
  keyboard indicators and the menu icons are kept in the account file
  (`GET`/`POST /api/auth/preferences`, any role) and applied after sign-in, so they
  follow the account to any browser. A new account starts from the browser's values.
  The page title, the terminal and remote download stay device-wide.
- **A reset asks for the admin's own password.** `POST /api/auth/users/{name}/password`
  takes `adminPassword`, checked with the same rate limit as a password change, so a
  stolen admin session alone cannot take over another account.
- **The root password belongs to Admins.** Changing your own password changes
  the root password only for an Admin. A reset by another Admin never does.
  SSH keeps accepting passwords unless some Admin has two-factor auth or a key
  is registered; a Viewer's or an Operator's two-factor auth does not count
  (`admin_totp_enabled`, `only_an_admins_enrolment_counts_for_ssh`).
- **Power versus reboot.** `vm/gpio` powers the target (Operator);
  `vm/system/reboot` restarts the KVM (Admin).
- **Judgement calls.** `vm/screen`, `mouse-jiggler` and `usb/reconnect` change
  shared state but are everyday KVM use, so they sit at Operator. Move them to
  Admin for a stricter operator.
- **Mount plus power is strong.** An operator who can mount an image and power
  the target can boot any OS already in the library. That is control of the
  target, not of the device.
- **Keys outlive roles.** The model API key PicoClaw stores
  (`/root/.picoclaw/.security.yml`) is not tied to an account, so it survives a
  demotion or deletion unless it is rotated.
- **Last Admin.** The last Admin cannot be demoted or deleted, and nobody can
  delete their own account.
- **Sign-in cost.** Argon2 takes seconds on this board. An unknown username is
  hashed against a stand-in, so it costs the same as a wrong password.

## Tests

- `http/access.rs`: the table, including that an unknown route needs an Admin
  and that opening one method leaves the others closed.
- `http/middleware.rs`: a Viewer and an Operator get a 403 on the routes above
  them; an Admin lists, promotes and resets accounts; the last Admin is kept.
- `auth/password.rs`: independent accounts, last-Admin rule, role kept across
  a password change, a file from before roles, and that only an Admin's
  two-factor enrolment turns SSH passwords off.

- `web/src/lib/role.test.ts`: role order and parsing. The translation tests
  cover the new strings in every language.

Not covered by a test: the Viewer's dropped input frames on `/api/ws`
(`ws/hid.rs`), and the Accounts page itself (checked by hand against a mock API
in the browser pane, as admin, operator and viewer).

## Open

- The Image menu still offers upload and delete to an Operator; the server
  answers 403. Hide them, or split the menu. (Every Screen menu entry is
  open to an Operator.)
- A Viewer has no Screen menu, so cannot change the video mode, which is a
  setting of the page, not of the device.
- The mock API of `web/scripts/ui-check` answers as an Admin only; the role is fixed
  in its `/api/auth/account` answer.
