import { useLayoutEffect, useRef, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { Dimensions, Platform, View, type ViewProps, type ViewStyle } from 'react-native';

const hear = (tell: () => void) => { const x = Dimensions.addEventListener('change', tell); return () => x.remove(); };
/** Something about the window's width. The keyboard of a phone changes the height, and that alone never draws a page again: a button drawn again in the middle of a tap loses it. */
export function useWidth<T extends number | boolean>(of: (width: number) => T): T { const now = () => of(Dimensions.get('window').width); return useSyncExternalStore(hear, now, now); }
/** From this width on it is a computer's screen: a menu on the left and the page in several columns. */
export const WIDE = 1000;
export const useWide = () => useWidth((w) => w >= WIDE && Platform.OS === 'web');
/** How many columns fit: one on phones. */
export const useCount = () => useWidth((w) => (Platform.OS !== 'web' || w < WIDE ? 1 : w < 1750 ? 2 : 3));
const ROW = 4, GAP = 26;
/** Takes the whole width inside `Cols`. */
export const Full = (p: ViewProps) => <View {...p} {...({ dataSet: { span: 'all' } } as object)} />;
/** One column on phones. On a wide screen every direct child goes to the shortest column, in order. Nothing is taken apart when something opens: only the space it uses changes. */
export function Cols({ gap = 24, whole, children }: { gap?: number; /** All the width, even with a single column. */ whole?: boolean; children: ReactNode }) {
  const most = useCount(), box = useRef<ComponentRef<typeof View>>(null);
  useLayoutEffect(() => {
    if (most === 1) return;
    const el = box.current as unknown as HTMLElement, all = (x: HTMLElement) => x.dataset.span === 'all' || x.dir === 'auto'; // A line of text on its own (the browser gets it with `dir`) is about everything below it.
    const fit = (x: HTMLElement) => { const h = x.offsetHeight; if (h) x.style.gridRowEnd = `span ${Math.ceil((h + GAP) / ROW)}`; };
    const size = new ResizeObserver((list) => list.forEach((e) => fit(e.target as HTMLElement)));
    const read = () => {
      const kids = Array.from(el.children) as HTMLElement[], n = Math.max(1, Math.min(most, kids.filter((x) => !all(x)).length));
      el.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; el.style.maxWidth = n === 1 && !whole ? '900px' : 'none';
      kids.forEach((x) => { if (all(x)) x.style.gridColumn = '1 / -1'; fit(x); size.observe(x); });
    };
    read(); const list = new MutationObserver(read); list.observe(el, { childList: true });
    return () => { size.disconnect(); list.disconnect(); el.style.maxWidth = 'none'; };
  }, [most, whole]);
  return <View ref={box} style={most === 1 ? { gap } : GRID}>{children}</View>;
}
const GRID = { display: 'grid', gridAutoRows: `${ROW}px`, columnGap: 36, alignItems: 'start' } as unknown as ViewStyle;
