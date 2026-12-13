import { createContext } from 'react';

// Where the Settings dialog shows the page header: above the scroll area of the page, so that the
// scrollbar starts below it. Null until that element exists.
export const PageHeaderSlotContext = createContext<HTMLElement | null>(null);

// Where the Settings dialog shows the SaveBar of a page: under the scroll area, so that the bar
// stays at the bottom of the dialog and the page ends above it. Null until that element exists.
export const PageFooterSlotContext = createContext<HTMLElement | null>(null);
