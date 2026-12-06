import * as api from '@/api/auth.ts';
import { getCsrfToken } from '@/lib/cookie.ts';
import { savedKeyboardLanguage, savedKeyboardSystem } from '@/lib/keyboard-layout.ts';
import * as ls from '@/lib/localstorage.ts';
import { isEmpty, type Preferences } from '@/lib/preferences-model.ts';
import { getBaseUrl } from '@/lib/service.ts';

// What this browser has now. Choices never made stay out, so they do not become the account's.
export function readLocal(): Preferences {
  return {
    language: ls.getLanguage() ?? undefined,
    layoutMode: ls.getLayoutMode(),
    menuDisplayMode: ls.getMenuDisplayMode(),
    keyboardLedStatus: ls.getKeyboardLedStatusVisible(),
    menuDisabledItems: ls.hasMenuDisabledItems() ? ls.getMenuDisabledItems() : undefined,
    leaderKey: ls.getLeaderKey() || undefined,
    leaderKeyEnabled: ls.getLeaderKeyEnabled(),
    keyboardLanguage: savedKeyboardLanguage(),
    keyboardSystem: savedKeyboardSystem()
  };
}

export function writeLocal(prefs: Preferences) {
  if (prefs.language) ls.setLanguage(prefs.language);
  if (prefs.layoutMode) ls.setLayoutMode(prefs.layoutMode);
  if (prefs.menuDisplayMode) ls.setMenuDisplayMode(prefs.menuDisplayMode);
  if (prefs.keyboardLedStatus !== undefined)
    ls.setKeyboardLedStatusVisible(prefs.keyboardLedStatus);
  if (prefs.menuDisabledItems) ls.setMenuDisabledItems(prefs.menuDisabledItems);
  // the account decides: no saved key means none chosen
  ls.setLeaderKey(prefs.leaderKey ?? '');
  if (prefs.leaderKeyEnabled !== undefined) ls.setLeaderKeyEnabled(prefs.leaderKeyEnabled);
  if (prefs.keyboardLanguage) ls.setKeyboardLanguage(prefs.keyboardLanguage);
  if (prefs.keyboardSystem) ls.setKeyboardSystem(prefs.keyboardSystem);
}

// After sign-in: the account's saved preferences win. An account with none yet takes this
// browser's, so nobody starts over.
export async function loadForAccount(): Promise<Preferences | null> {
  try {
    const rsp = await api.getPreferences();
    if (rsp.code !== 0) return null;

    const saved = (rsp.data ?? {}) as Preferences;
    if (isEmpty(saved)) {
      await api.setPreferences(readLocal());
      return null;
    }

    writeLocal(saved);
    return saved;
  } catch (err) {
    console.log(err);
    return null;
  }
}

const DELAY_MS = 500;

let timer: ReturnType<typeof setTimeout> | undefined;
let pending = false;

// Call after a preference changed in this browser. A burst of changes becomes one request.
export function savePreferences() {
  clearTimeout(timer);
  pending = true;
  timer = setTimeout(() => {
    pending = false;
    api.setPreferences(readLocal()).catch((err) => console.log(err));
  }, DELAY_MS);
}

// A page that is closing cannot wait for the timer, and an axios request would be cut off.
// `keepalive` lets the browser finish a fetch after the page is gone.
function flush() {
  if (!pending) return;
  clearTimeout(timer);
  pending = false;

  const csrfToken = getCsrfToken();
  fetch(`${getBaseUrl('http')}/api/auth/preferences`, {
    method: 'POST',
    keepalive: true,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'x-csrf-token': csrfToken } : {})
    },
    body: JSON.stringify(readLocal())
  }).catch((err) => console.log(err));
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
