import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServer } from '../creators/api';
import type { Live } from './Live';
import { mayTip } from './set';

type Parts = typeof import('./all');
const Context = createContext<{ parts: Parts | null; x: Live | null }>({ parts: null, x: null });
/** Without an account there are no live tips, and nobody downloads them for nothing: they are a file of their own, brought when somebody signs in. */
export function TipsProvider({ children }: { children: ReactNode }) {
  const { me, plan } = useServer(), open = mayTip(me, plan), [parts, setParts] = useState<Parts | null>(null), [x, setX] = useState<Live | null>(null);
  useEffect(() => {
    if (!open) { setX(null); return; } if (parts) return; let live = true, timer: ReturnType<typeof setTimeout>;
    const bring = () => import('./all').then((m) => { if (live) setParts(m); }, () => { if (live) timer = setTimeout(bring, 15_000); });
    bring(); return () => { live = false; clearTimeout(timer); };
  }, [open, parts]);
  return <Context.Provider value={{ parts, x }}>{open && parts ? <parts.Engine give={setX} /> : null}{children}</Context.Provider>;
}
/** What they are reading and the ones that came out, for whoever is signed in. */
export function TipsDoor() { const { me, plan } = useServer(), { parts, x } = useContext(Context); return mayTip(me, plan) && parts && x ? <parts.TipsCard x={x} /> : null; }
/** The live tips, once they are here: to show an example over the game. */
export const useTips = () => useContext(Context).x;
