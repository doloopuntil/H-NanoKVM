import { describe, expect, it } from 'vitest';

import { isEmpty } from './preferences-model.ts';

describe('isEmpty', () => {
  it('is true when nothing was ever chosen', () => {
    expect(isEmpty({})).toBe(true);
    expect(isEmpty({ language: undefined, menuDisabledItems: undefined })).toBe(true);
  });

  it('is false for any saved choice, even a false or an empty list', () => {
    expect(isEmpty({ language: 'de' })).toBe(false);
    expect(isEmpty({ keyboardLedStatus: false })).toBe(false);
    expect(isEmpty({ menuDisabledItems: [] })).toBe(false);
  });
});
