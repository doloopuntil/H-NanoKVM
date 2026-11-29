import { describe, expect, it } from 'vitest';

import { isRole, roleAtLeast } from './role';

describe('roleAtLeast', () => {
  it('orders viewer below operator below admin', () => {
    expect(roleAtLeast('viewer', 'viewer')).toBe(true);
    expect(roleAtLeast('viewer', 'operator')).toBe(false);
    expect(roleAtLeast('operator', 'operator')).toBe(true);
    expect(roleAtLeast('operator', 'admin')).toBe(false);
    expect(roleAtLeast('admin', 'viewer')).toBe(true);
    expect(roleAtLeast('admin', 'admin')).toBe(true);
  });

  it('gives nothing to a role that is not loaded', () => {
    expect(roleAtLeast(null, 'viewer')).toBe(false);
  });
});

describe('isRole', () => {
  it('accepts the three roles and nothing else', () => {
    expect(isRole('viewer')).toBe(true);
    expect(isRole('admin')).toBe(true);
    expect(isRole('root')).toBe(false);
    expect(isRole('toString')).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});
