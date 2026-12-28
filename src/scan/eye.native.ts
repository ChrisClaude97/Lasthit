/** A phone can't see the computer's screen. */
import type { Eye, Host, No } from './eye';
export const host: Host | null = null;
export const TOP = { half: 500, y: 0, h: 90 };
export const canShare = false, KEYBOARD = false;
export const share = async (): Promise<Eye | No> => 'failed';
export const show = () => '';
export const onKeys = (_: (e: KeyboardEvent) => void) => () => {};
export const marksFile = async (_?: string): Promise<unknown> => null;
