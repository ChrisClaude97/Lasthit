import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServer } from '../creators/api';
import type { Live } from './Live';
import { mayTip } from './set';

type Parts = typeof import('./all');
const Context = createContext<{ parts: Parts | null; x: Live | null }>({ parts: null, x: null });
/** Who can't have the live tips yet doesn't even download them: they are a file of their own, brought when the account that has them comes in. */
export function TipsProvider({ children }: { children: ReactNode }) {
  const { me } = useServer(), open = mayTip(me), [parts, setParts] = useState<Parts | null>(null), [x, setX] = useState<Live | null>(null);
  useEffect(() => {
    if (!open) { setX(null); return; } if (parts) return; let live = true, timer: ReturnType<typeof setTimeout>;
    const bring = () => import('./all').then((m) => { if (live) setParts(m); }, () => { if (live) timer = setTimeout(bring, 15_000); });
    bring(); return () => { live = false; clearTimeout(timer); };
  }, [open, parts]);
  return <Context.Provider value={{ parts, x }}>{open && parts ? <parts.Engine give={setX} /> : null}{children}</Context.Provider>;
}
/** Their part of the page of the overlay, only for who has them. */
export function TipsDoor() { const { me } = useServer(), { parts, x } = useContext(Context); return mayTip(me) && parts && x ? <parts.TipsCard x={x} /> : null; }
