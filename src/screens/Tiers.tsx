/** The tier list of one position: every hero in the group its games allow, and no grade anywhere. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait, PosPick } from '../art';
import { MIN, THIN } from '../config';
import { Page } from '../creators/parts';
import { useView, viewAt } from '../address';
import { TIERS, tiersOf, type Tier } from '../draft/five';
import { pickPos } from '../pick';
import { asQuery, fromQuery, useNav } from '../nav';
import { pickText } from '../pickText';
import { RoleStamp } from '../Stamp';
import { heroById, heroes, useStore } from '../store';
import { c, Head, num, pct, Tx } from '../ui';

/** How many of the small samples show before asking for the rest. */
const FIRST = 12;
export default function Tiers({ pos: asked }: { pos?: number }) {
  const { snap, t, lang, roles } = useStore(), w = pickText[lang].tier, { go } = useNav(), [pos, setPos] = useState(() => { const n = asked ?? Number(fromQuery(viewAt('/tiers'))('pos')); return n >= 1 && n <= 5 ? n : roles[0] || 1; }), [all, setAll] = useState(false);
  useView('/tiers', asQuery({ pos }));
  const groups = useMemo(() => tiersOf(snap, pos), [snap, pos]), few = useMemo(() => [...groups.few].sort((a, b) => b.n - a.n), [groups]), color: Record<Tier, string> = { up: c.good, even: c.ink, down: c.bad, few: c.warn };
  /** Played in that position, but with too few games for a win rate: they are counted out loud, not left out in silence. */
  const out = useMemo(() => { const on = new Set(TIERS.flatMap((k) => groups[k].map((x) => x.id))); return heroes.filter((h) => !on.has(h.id) && pickPos(snap, h.id)?.v.some((p) => p.pos === pos)).length; }, [groups, snap, pos]);
  return (
    <Page wide="own" title={`${w.title}: ${t.posName[pos]}`}>
      <View style={{ gap: 12, maxWidth: 1100 }}>
        <PosPick value={pos} onPick={(p) => { setPos(p); setAll(false); }} />
        <Tx size={15}>{w.note(snap.patch.latest)}</Tx>
        {TIERS.map((k) => { const l = k === 'few' ? (all ? few : few.slice(0, FIRST)) : groups[k], n = groups[k].length; return (
          <View key={k} testID={`tier-${k}`} style={{ backgroundColor: c.card, borderRadius: 16, borderLeftWidth: 6, borderLeftColor: color[k], padding: 14, gap: 10 }}>
            <View style={{ gap: 2 }}><Head h={2} size={26} color={color[k]}>{`${w[k]} (${n})`}</Head><Tx size={14} color={c.dim}>{k === 'few' ? w.why.few(num(THIN.draft, lang)) : w.why[k]}</Tx></View>
            {n ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{l.map((x) => { const h = heroById.get(x.id)!; return (
              <Pressable key={x.id} testID="tier-hero" accessibilityRole="button" accessibilityLabel={`${h.name}, ${pct(x.wr, lang)}, ${num(x.n, lang)} ${t.games}`} onPress={() => go({ k: 'hero', id: h.id, pos })} style={({ pressed }) => ({ width: 92, gap: 2, opacity: pressed ? 0.6 : 1 })}>
                <Portrait hero={h} w={92} /><Tx size={14} bold numberOfLines={2}>{h.name}</Tx><Tx size={16} bold color={k === 'few' ? c.ink : color[k]}>{pct(x.wr, lang)}</Tx><Tx size={13} color={c.dim}>{w.games(num(x.n, lang))}</Tx>
              </Pressable>); })}</View> : <Tx color={c.dim}>{w.none}</Tx>}
            {k === 'few' && n > FIRST ? <Pressable testID="tier-all" accessibilityRole="button" aria-expanded={all} onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Tx bold color={c.hot}>{all ? w.less : w.all(n)}</Tx></Pressable> : null}
          </View>); })}
        {out ? <Tx size={14} color={c.dim}>{w.out(out, MIN.bracket)}</Tx> : null}
        <RoleStamp pos={pos} list />
      </View>
    </Page>
  );
}
