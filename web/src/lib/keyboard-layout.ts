import * as ls from '@/lib/localstorage.ts';

// The on-screen keyboard's layout languages, and whether the English one has Windows or Mac keys.
export const KEYBOARD_LANGUAGES = ['en', 'fr', 'de', 'es', 'it', 'ru', 'ko', 'ja'];
export const KEYBOARD_SYSTEMS = ['win', 'mac'];

// What this browser holds, or nothing when it holds something else.
export function savedKeyboardLanguage() {
  const language = ls.getKeyboardLanguage();
  return language && KEYBOARD_LANGUAGES.includes(language) ? language : undefined;
}

export function savedKeyboardSystem() {
  const system = ls.getKeyboardSystem();
  return system && KEYBOARD_SYSTEMS.includes(system) ? system : undefined;
}
