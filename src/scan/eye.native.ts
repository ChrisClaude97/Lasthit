/** A phone can't see the computer's screen. */
import type { Eye, Host } from './eye';
export const host: Host | null = null;
export const canShare = false, KEYBOARD = false;
export const share = async (): Promise<Eye | null> => null;
export const onKeys = (_: (e: KeyboardEvent) => void) => () => {};
export const marksFile = async (): Promise<unknown> => null;
