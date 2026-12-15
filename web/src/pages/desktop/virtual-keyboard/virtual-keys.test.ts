import { describe, expect, it } from 'vitest';

import { getKeycode } from '@/lib/keymap.ts';

import { keyboardOptions, russianKeyName } from './virtual-keys.ts';

describe('russianKeyName', () => {
  it('names the key a letter sits on', () => {
    expect(russianKeyName('RusQ')).toBe('KeyQ');
    expect(russianKeyName('RusM')).toBe('KeyM');
  });

  it('keeps the name of a punctuation key', () => {
    expect(russianKeyName('RusBracketLeft')).toBe('BracketLeft');
    expect(russianKeyName('RusSlash')).toBe('Slash');
  });

  it('leaves other keys alone', () => {
    expect(russianKeyName('KeyQ')).toBeUndefined();
    expect(russianKeyName('{enter}')).toBeUndefined();
  });

  it('gives every key of the Russian layout a key code', () => {
    const keys = keyboardOptions.layout.rus
      .join(' ')
      .split(' ')
      .filter((k) => k.startsWith('Rus'));
    expect(keys.length).toBeGreaterThan(30);
    for (const key of keys) {
      expect(getKeycode(russianKeyName(key)!), key).toBeDefined();
    }
  });
});
