import { createContext } from 'react';

// Where the Settings dialog shows the page header: above the scroll area of the page, so that the
// scrollbar starts below it. Null until that element exists.
export const PageHeaderSlotContext = createContext<HTMLElement | null>(null);
