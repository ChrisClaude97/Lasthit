import { createContext, useContext } from 'react';
import type { Page } from './routes';

export * from './routes';

export interface Nav { go: (p: Page) => void; back: () => void; replace: (p: Page) => void; /** Leaves this page for that one, without opening it twice when it is right underneath. */ settle: (p: Page) => void; /** One of the sections of the menu, by its place. */ section: (i: number) => void }
export const NavContext = createContext<Nav>({ go: () => {}, back: () => {}, replace: () => {}, settle: () => {}, section: () => {} });
export const useNav = () => useContext(NavContext);
/** Whether the page is the one on screen. Pages underneath stay mounted. */
export const ShownContext = createContext(true);
export const useShown = () => useContext(ShownContext);
/** Whether the first thing on screen is the way in. Nobody signed in: always, unless they chose to go on without an account on this device. Who was in the last time waits for the server's answer inside the guide, so a slow server never looks like a closed session. */
export const atTheDoor = (x: { inside: boolean; door?: 'in' | 'guest'; server: 'wait' | 'ok' | 'fail' }) => !x.inside && (x.server === 'ok' || x.door !== 'in');
/** What opens without an account: the terms, the privacy and the rules, the two links that arrive by email (confirm it, new password), and telling us about a problem. */
export const OPEN: readonly Page['k'][] = ['legal', 'verify', 'reset', 'feedback'];
