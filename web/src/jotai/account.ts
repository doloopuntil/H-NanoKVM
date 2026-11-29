import { atom } from 'jotai';

import type { Role } from '@/lib/role.ts';

// The signed-in account's role; null until the desktop has asked the server.
export const roleAtom = atom<Role | null>(null);

// The signed-in account's name, for marking it in the account list.
export const usernameAtom = atom('');
