import { atom } from 'jotai';

import { savedKeyboardLanguage, savedKeyboardSystem } from '@/lib/keyboard-layout.ts';

// is the keyboard enabled (Disable keyboard events when input is required)
export const isKeyboardEnableAtom = atom(true);

// is the virtual keyboard opened
export const isKeyboardOpenAtom = atom(false);

// is the mobile browser soft keyboard bridge opened
export const isLocalKeyboardOpenAtom = atom(false);

// leader key code for bypassing browser shortcuts (empty string means none is chosen)
export const leaderKeyAtom = atom('');

// the leader key is switched on in the menu; the chosen key is kept while it is off
export const leaderKeyEnabledAtom = atom(true);

// layout language of the on-screen keyboard, and Windows or Mac keys on its English layout
export const keyboardLanguageAtom = atom(savedKeyboardLanguage() ?? 'en');
export const keyboardSystemAtom = atom(savedKeyboardSystem() ?? 'win');
