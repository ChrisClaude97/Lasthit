/** Pictures that somebody is already waiting for. While there is one, the app says that they are on their way. */
import { useSyncExternalStore } from 'react';

const late = new Set<object>(), ears = new Set<() => void>(); let was = false;
const tell = () => { const now = late.size > 0; if (now !== was) { was = now; ears.forEach((f) => f()); } };
/** Counts one picture that takes long. What it gives back takes it away again: when it arrives, when it fails or when its screen goes. */
export function wait(): () => void { const me = {}; late.add(me); tell(); return () => { late.delete(me); tell(); }; }
export const useLate = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => was, () => false);
