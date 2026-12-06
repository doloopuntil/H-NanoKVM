import type { LayoutMode } from '@/lib/localstorage.ts';

// The display preferences an account keeps on the device. The browser's own copy is what the
// page reads; the device's copy follows the account to other browsers.
export type Preferences = {
  language?: string;
  layoutMode?: LayoutMode;
  menuDisplayMode?: string;
  keyboardLedStatus?: boolean;
  menuDisabledItems?: string[];
  leaderKey?: string;
  leaderKeyEnabled?: boolean;
  keyboardLanguage?: string;
  keyboardSystem?: string;
};

export function isEmpty(prefs: Preferences) {
  return Object.values(prefs).every((value) => value === undefined);
}
