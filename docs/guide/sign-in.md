---
status: current
applies-to: system 1.0.0 / app 1.0.0
last-checked: 2026-12-14
---

# Sign-in and two-factor

## Accounts and roles

A freshly flashed card asks you to create the first account on first visit; there is
no default `admin/admin`. That account is an Administrator. Its password is also set
as the `root` password, which SSH accepts until an SSH key is registered or two-factor
sign-in is on ([SSH keys](#ssh-keys)).

Change your password in **Settings > User > Profile**. You need the current password,
and every other session of the account is signed out.

An Administrator can add more accounts in **Settings > User > Accounts**. Each account
has one role, and each role includes what the one before it can do:

| | Viewer | Operator | Administrator |
|---|---|---|---|
| See the target's screen | yes | yes | yes |
| Keyboard, mouse and paste | no | yes | yes |
| Power and reset the target, Wake-on-LAN | no | yes | yes |
| Attach or detach an image already in the library | no | yes | yes |
| Upload, delete or download images | no | no | yes |
| Terminal, scripts, autostart | no | no | yes |
| Network, firewall, WireGuard, Tailscale, HTTPS | no | no | yes |
| Updates, SSH keys, PicoClaw | no | no | yes |
| Other accounts, the two-factor policy | no | no | yes |
| Own password and two-factor sign-in | yes | yes | yes |

Details the table leaves out:

- A Viewer sees the screen and the power and disk lights, and gets only the Settings and
  Fullscreen buttons in the menu. The console stays connected but is read-only: the
  server drops the input.
- An Operator also gets the Screen, Keyboard, Mouse, Image, Wake-on-LAN and Power menus.
  That includes the picture settings, the mouse jiggler and resetting the HDMI capture.
  An Operator cannot upload or delete images, change the saved shortcuts or the saved
  Wake-on-LAN list, or read the system log.
- An Administrator alone sees the Terminal, Script and PicoClaw menus, and the Settings
  pages beyond About and User.
- The Image menu still offers an Operator uploading and deleting images, which only an
  Administrator may do; the device then refuses it.
- Changing a role, deleting an account or resetting its password signs that account
  out everywhere; it signs in again under the new role.
- Resetting another account's password asks for your own password. It never changes
  the `root` password; only an Administrator changing their own password does.
- The last Administrator cannot be demoted or deleted, and nobody can delete their own
  account.
- The language, layout and menu settings belong to the account and follow it to any
  browser.
- An Operator who can attach an image and power the target can boot any system in the
  library. That is control of the target, not of the device.

### Managing accounts

Only an Administrator sees **Settings > User > Accounts**.

- **Add account**: enter a user name (up to 64 characters, without quotes, slashes or
  control characters), a password of 8 to 256 characters and a role.
- **Change a role** from the list next to the account. The account has to sign in again.
- **Reset password** asks for your own password and a new one for that account. The
  account is signed out.
- **Delete** removes the account and signs it out. You cannot delete your own account.
- Each account has its own password and its own authenticator
  ([two-factor](#two-factor-sign-in-totp)). Only an Administrator can switch
  **Mandatory second factor** on or off for the device.

If the only Administrator loses the password, reflash the SD card
([Install](install.md)). Another Administrator can reset any other account.

## What protects a session

- Passwords are stored with Argon2id.
- Sessions are bound to a CSRF token and checked against the request's
  `Origin`. WebSockets check their `Origin` too.
- Five wrong passwords from one address lock that address out for ten minutes.
- **Settings > User > Profile > Session > Logout on browser close**, on by
  default, keeps the sign-in out of the browser's saved cookies, so it ends when
  you quit the browser; a browser set to restore its last session may keep it.
  **Session lock** is separate and also applies: it signs you out
  after 5, 15, 30 or 60 minutes without activity, even in an open browser.
- Sign-ins and sign-in failures go to the system log, so remote logging
  (**Settings > System > Logging**) can keep them off the device.

## Two-factor sign-in (TOTP)

An authenticator app can add a six-digit code to the web sign-in. SSH does not ask
for the code; instead, while two-factor sign-in is on, SSH accepts keys only
([SSH keys](#ssh-keys)). Register a key before you turn it on if you use SSH.

1. Open **Settings > User > Profile > Two-factor authentication** and turn it on.
2. Enter your password, scan the QR code with the authenticator app and enter a
   code to confirm. The second factor becomes active only after that code is
   accepted, so a wrongly set up app cannot lock you out.
3. Save the nine backup codes shown. Each works once, and they are not shown
   again.

Turning the second factor off and issuing new backup codes also ask for your
password.

**Mandatory second factor** requires it of every account. It can only be
turned on once the account has a confirmed authenticator.

### The device clock

The NanoKVM has no battery-backed clock, so until NTP has set the time after a
boot, authenticator codes are refused with a "clock not synchronized" message.
Backup codes still work then: they are the way in on a device that booted
without network time.

### Lost authenticator and backup codes

Sign in over SSH with a registered key and remove the `totp` object from
`/etc/kvm/pwd`, then restart the server or reboot. Without a registered key, or with
SSH off, reflash the card.

## SSH keys

**Settings > Network > Services > Secure shell** lists the public keys that can log in
over SSH as `root`, with their fingerprints, and adds and removes them.

- **Add key** takes one public key, such as the contents of `~/.ssh/id_ed25519.pub`
  on the computer that will connect, and an optional label. It asks for your
  password, and for a code when two-factor sign-in is on, because a key is a lasting
  way in. Ed25519, ECDSA, RSA of 3072 bits or more and security-key (`sk-`) keys
  are accepted; `authorized_keys` options are not.
- Removing a key takes effect at once; sessions it already opened stay open.
- **Password login** turns off as soon as one key is registered, and while
  two-factor sign-in is on. SSH then accepts keys only. Removing the last key with
  two-factor sign-in off turns password login back on.
- The keys live in `/root/.ssh/authorized_keys`. Keys added there by hand, for
  example with `ssh-copy-id`, are listed too and count the same way; the server
  notices them within a few seconds and turns password login off then, without
  ending SSH sessions that are already open. Lines the web UI cannot read are kept
  as they are.
- SSH logs in as `root`, which is the Administrators' password. Password login
  therefore turns off when any Administrator has two-factor sign-in on, not when a
  Viewer or an Operator does.
- With two-factor sign-in on and no key registered, nobody can log in over SSH. The
  Services page warns about it.

## For developers

How the pending sign-in ticket, replay protection and the enforced policy work is
in [Rust backend: two-factor authentication](../development/backend.md#two-factor-authentication).
