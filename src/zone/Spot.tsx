/** Where each thing comes out over the game: a small screen with what Dota always has in the same place, and a box that is dragged with the mouse, the finger or the arrows. */
import { useRef, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { Button } from '../creators/parts';
import { BOX as ROW, FADES, PLACE, settle, SIZES, wide } from '../overlay/cells';
import { useOver } from '../overlay/Over';
import { host } from '../scan/eye';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { boxOf, fit, TIP } from '../tips/card';
import { useTips } from '../tips/door';
import { moveTip, tidyTips, TIPS, type Group } from '../tips/set';
import { say } from '../toast';
import { c, Card, Chip, Head, Row, Tx } from '../ui';
import { zoneText } from './text';

type What = Group | 'row';
/** `children`: the switch of the minimap's side, in one card only; every picture reads it. `list`: what this card puts over the game. With two, a tap chooses which one the size is for. */
export function Spot({ list, children }: { list: What[]; children?: ReactNode }) {
  const { t, lang } = useStore(), z = zoneText[lang].spot, { keys, setKeys } = useScan(), { o, put, game, test, moving, setMoving } = useOver(), x = useTips(), set = keys.tips ?? TIPS, [on, setOn] = useState<What>(list[0]), [px, setPx] = useState(0), [drag, setDrag] = useState<{ k: What; x: number; y: number } | null>(null), from = useRef({ px: 0, py: 0, x: 0, y: 0 }), last = useRef<typeof drag>(null);
  const W = game?.h ? Math.min(2600, Math.max(1300, (game.w / game.h) * 1080)) : 1920, u = px / W, name = (k: What) => (k === 'row' ? z.row : k === 'picks' ? z.pick : list.length > 1 ? z.live : z.tip);
  const at = (k: What) => { const b = k === 'row' ? { x: o.x, y: o.y, w: (wide(4) * o.size) / 100, h: (ROW.tall * o.size) / 100 } : boxOf(k, set.look?.[k], set.right, W); return drag?.k === k ? { ...b, x: drag.x, y: drag.y } : b; };
  const inside = (k: What, X: number, Y: number) => { const b = at(k); return k === 'row' ? settle(X, Y, b.w, b.h, W) : fit(X, Y, b.w, b.h, W); }, leave = (k: What, p: { x: number; y: number }) => (k === 'row' ? put(p) : setKeys({ ...keys, tips: moveTip(set, k, { at: p }) }));
  const to = (k: What, X: number, Y: number) => { const p = inside(k, X, Y); last.current = { k, ...p }; setDrag(last.current); }, end = () => { const d = last.current; last.current = null; setDrag(null); if (d) leave(d.k, d); };
  const hand = (k: What) => ({
    onPointerDown: (e: any) => { const n = e.nativeEvent ?? e, b = at(k); setOn(k); from.current = { px: n.clientX, py: n.clientY, x: b.x, y: b.y }; last.current = { k, x: b.x, y: b.y }; try { e.currentTarget.setPointerCapture(n.pointerId); } catch { /* The mouse alone does. */ } },
    onPointerMove: (e: any) => { const n = e.nativeEvent ?? e; if (last.current?.k !== k || !u) return; const a = (n.clientX - from.current.px) / u, b = (n.clientY - from.current.py) / u; if (drag || Math.abs(a) + Math.abs(b) > 6 / u) to(k, from.current.x + a, from.current.y + b); },
    onPointerUp: () => { if (drag) end(); else last.current = null; }, onPointerCancel: () => { last.current = null; setDrag(null); },
    onKeyDown: (e: any) => { const s = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[(e.nativeEvent ?? e).key as string]; if (!s) return; e.preventDefault?.(); const b = at(k); setOn(k); leave(k, inside(k, b.x + s[0], b.y + s[1])); },
    tabIndex: 0, onFocus: () => setOn(k),
  });
  const still = { position: 'absolute', backgroundColor: 'rgba(201,213,242,0.16)', borderRadius: 3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' } as const, tag = (s: string) => <Tx fixed size={10} color="#C9D5F2" numberOfLines={1}>{s}</Tx>;
  const look = on === 'row' ? undefined : set.look?.[on], moved = on === 'row' ? o.x !== PLACE.x || o.y !== PLACE.y : !!look?.at, tip = (w: Parameters<typeof moveTip>[2]) => on !== 'row' && setKeys({ ...keys, tips: moveTip(set, on, w) });
  return (
    <Card testID="spot" style={{ gap: 12 }}>
      <View style={{ gap: 2 }}><Head h={2} size={22}>{z.title}</Head><Tx size={14} color={c.dim}>{z.note}</Tx></View>
      <View testID="spot-screen" onLayout={(e: LayoutChangeEvent) => setPx(e.nativeEvent.layout.width)} style={{ width: '100%', maxWidth: 720, aspectRatio: W / 1080, backgroundColor: '#12305E', borderRadius: 10, overflow: 'hidden' }}>
        {px ? <>
          <View aria-hidden style={[still, { left: (W / 2 - 440) * u, top: 0, width: 880 * u, height: 84 * u }]}>{tag(z.bar)}</View>
          <View aria-hidden style={[still, { [set.right ? 'right' : 'left']: 0, bottom: 0, width: TIP.map * u, height: TIP.map * u }]}>{tag(z.map)}</View>
          <View aria-hidden style={[still, { left: (W / 2 - 420) * u, bottom: 0, width: 960 * u, height: 170 * u }]}>{tag(z.items)}</View>
          {list.map((k) => { const b = at(k), w = b.w * u, h = b.h * u, tall = Math.max(h, 26); return (
            <View key={k} testID={`spot-${k}`} accessibilityRole="button" accessibilityLabel={z.drag(name(k))} {...(hand(k) as object)} style={[{ position: 'absolute', left: (W / 2 + b.x) * u - w / 2, top: b.y * u - (tall - h) / 2, width: w, height: tall, justifyContent: 'center', zIndex: k === on ? 2 : 1 }, { touchAction: 'none', cursor: drag ? 'grabbing' : 'grab', userSelect: 'none' } as object]}>
              <View pointerEvents="none" style={{ height: h, borderRadius: 4, borderWidth: k === on ? 2 : 1, borderColor: k === on ? '#3CCBFF' : '#C9D5F2', backgroundColor: 'rgba(8,14,38,0.94)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}><Tx fixed bold size={Math.max(9, Math.min(13, h * 0.7))} color="#F7F9FF" numberOfLines={1} style={{ lineHeight: Math.max(11, Math.min(17, h * 0.9)) }}>{name(k)}</Tx></View>
            </View>
          ); })}
        </> : null}
      </View>
      {children}
      {list.length > 1 ? <Row>{list.map((k) => <Chip key={k} label={name(k)} on={on === k} onPress={() => setOn(k)} />)}</Row> : null}
      <View style={{ gap: 8 }}><Tx bold>{z.size}</Tx><Row>{on === 'row' ? SIZES.map((n) => <Chip key={n} label={t.ov.sizes[n]} on={o.size === n} onPress={() => put({ size: n })} />) : (['s', 'm', 'l'] as const).map((k) => <Chip key={k} label={t.ov.sizes[{ s: 80, m: 100, l: 125 }[k]]} on={(look?.big ?? 'm') === k} onPress={() => setKeys({ ...keys, tips: tidyTips({ ...set, look: { ...set.look, [on]: { ...look, big: k } } }) })} />)}</Row></View>
      <View style={{ gap: 8 }}><Tx bold>{z.fade}</Tx><Row>{FADES.map((n) => <Chip key={n} label={t.ov.fades[n]} on={((on === 'row' ? o.fade : look?.fade) ?? 100) === n} onPress={() => (on === 'row' ? put({ fade: n === 100 ? undefined : n }) : tip({ fade: n === 100 ? undefined : n }))} />)}</Row></View>
      {moved || (host?.tips && x) || (host?.over && on === 'row') ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {moved ? <Button tone="plain" label={z.back} onPress={() => (on === 'row' ? put(PLACE) : tip({ at: undefined }))} /> : null}
        {host?.over && on === 'row' ? <Button tone="plain" label={moving ? t.ov.moving : t.ov.move} onPress={() => setMoving(!moving)} /> : null}
        {host?.tips && x ? <Button tone="plain" label={z.try} onPress={() => { if (!game?.on) say(x.w.noGame); else if (on === 'row') { test(); say(t.ov.works.tried); } else { x.test(on); say(x.w.tried); } }} /> : null}
      </View> : null}
      {host?.over && on === 'row' ? <Tx size={14} color={c.dim}>{t.ov.moveNote}</Tx> : null}
    </Card>
  );
}
