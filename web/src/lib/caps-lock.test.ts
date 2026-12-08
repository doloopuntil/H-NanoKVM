import { describe, expect, it } from 'vitest';

import { capsLockReleaseDelay, MAC_CAPS_LOCK_HOLD_MS } from './caps-lock.ts';

describe('capsLockReleaseDelay', () => {
  it('holds a brief press on a Mac host until it has lasted long enough', () => {
    expect(capsLockReleaseDelay('mac', 1000, 1000)).toBe(MAC_CAPS_LOCK_HOLD_MS);
    expect(capsLockReleaseDelay('mac', 1000, 1100)).toBe(MAC_CAPS_LOCK_HOLD_MS - 100);
  });

  it('releases a long press at once', () => {
    expect(capsLockReleaseDelay('mac', 1000, 1000 + MAC_CAPS_LOCK_HOLD_MS)).toBe(0);
    expect(capsLockReleaseDelay('mac', 1000, 5000)).toBe(0);
  });

  it('does not delay other hosts', () => {
    expect(capsLockReleaseDelay('win', 1000, 1000)).toBe(0);
  });
});
