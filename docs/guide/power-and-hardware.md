---
status: current
applies-to: system 1.0.0 / app 1.0.0
last-checked: 2026-10-24
---

# Power control and hardware

## Power menu

On a NanoKVM Full or PCIe, the ATX board connects to the host's power and reset
pins. The **Power** menu sends a short or long click of the power button, or a
reset. Its **Confirmation** switch makes each of them ask first.

Operators and Administrators see the Power menu; Viewers do not
([roles](sign-in.md#accounts-and-roles)). Changing device settings on this page, such
as capture, the OLED and swap, needs an Administrator.

A NanoKVM Lite has no ATX board, so the buttons would do nothing. When the device
looks like a Lite (a `beta` board with no OLED and no Wi-Fi), the Power menu is
hidden by default. That detection is a guess: if you have customised the menu bar
icons in **Settings > User > Preferences > Menu bar**, your choice decides instead.

## Video capture

- **Settings > Device > HDMI** turns HDMI capture on or off. It appears on PCIe
  boards only: it works by holding the HDMI receiver chip in reset (GPIO 451),
  and the Lite, which was tested, does not connect that pin to the chip. The
  Cube and Lite show no HDMI controls.
- **Capture idle timeout** stops HDMI capture after a set time without viewers
  and starts it again when someone connects, which saves power and heat. It uses
  the same reset line, so it is also PCIe only.
- Video modes: **H.264 Direct** has the lowest CPU load and needs HTTPS and a
  browser with WebCodecs. **H.264 WebRTC** works over HTTP but is blocked by the
  Restricted and Paranoid firewall modes. **MJPEG** works everywhere.

## OLED and swap

- **OLED timeout** turns the screen off after a set time, or never.
- **Swap** (**Settings > System > Performance**) adds a swap file when memory runs
  low; it wears the SD card faster.

## Monitor and CPU load

**Settings > System > Monitor** shows the CPU load, temperature, RAM, swap and disk
use once a second, with five minutes of history kept on the device. The CPU load
bar splits user time from system time; interrupt handling counts as system time.
The figure comes from `/proc/stat`, not from `/proc/loadavg`: the load average
stays near 7 on an idle device, because the vendor video and ISP kernel threads
(`vi_event_handle`, `cvitask_isp_*`, `cvitask_vc_*`) wait in uninterruptible sleep
and each adds 1.0. Read the Monitor, not `uptime`.

## Crash recovery

The first-stage boot loader (FSBL) arms the SoC's hardware watchdog at power-up, so a
hang in U-Boot or early Linux resets the chip after about 43 seconds. Linux keeps feeding
the timer until `S02watchdog` takes over: if nothing feeds it for 60 seconds the chip
resets itself, and a kernel panic or oops restarts the device after 10 seconds. The
reason for the last restart (`power-on`, `restart`, `watchdog` or `overheat`) is read
from the RTC and written to `/tmp/boot-reason` and the system log.

**Settings > System > Performance > Recovery** switches the watchdog on or off at
once and shows the reason for the last restart. The switch creates or removes an
empty `/boot/disable_watchdog` file, which you can also create from the SD card on
another computer. With the watchdog off, Linux disarms it as soon as it starts.

The FSBL also counts boots that never reached a healthy server, in the RTC register
`RTC_INFO1`. `S95nanokvm` sets the count back once the server answers. After 2 such boots
in a row the FSBL starts with the standard clocks, whatever the clock overdrive setting
says; after 4 it leaves the watchdog off so a boot loop cannot lock you out. A power
loss clears the count.

## Device name

The device name is the host name of the NanoKVM itself, `h-nanokvm` on a new image.
Change it in **Settings > Device > General**; **Settings > About** shows it. It may
be fully qualified (`kvm.example.net`). The mDNS name is its first label plus
`.local` (`h-nanokvm.local`). The new name applies after a reboot, and a
**Reboot required** badge stays next to the name until the device has rebooted.

## Changes that wait for a reboot

The device name, the clock overdrive setting and an installed system update only
take effect after a reboot. Each keeps its **Reboot required** badge until the
device has booted with it, and the bar at the bottom of **Settings > Device** lists
what is waiting, next to the **Reboot** button. Switching a setting back to what
the device booted with clears its badge. HID-only mode reboots the device straight
away instead. The HTTP/HTTPS switch restarts only the server, so the device keeps
running and the browser moves to the new address after a few seconds. Sign in
there and choose **Keep** within three minutes; otherwise, or with **Go back**, the
server returns to the previous protocol and firewall mode.
