// macOS ignores a Caps Lock press that is too short. NanoKVM-OS measured that a 145 ms hold
// toggled the host's LED in both directions.
export const MAC_CAPS_LOCK_HOLD_MS = 145;

// How long to wait before releasing Caps Lock, which was pressed at pressedAt (ms).
export function capsLockReleaseDelay(system: string, pressedAt: number, now: number): number {
  if (system !== 'mac') return 0;
  return Math.max(0, MAC_CAPS_LOCK_HOLD_MS - (now - pressedAt));
}

// The clock of the press and release times, for event handlers without an event time stamp.
export function pressClock(): number {
  return performance.now();
}
