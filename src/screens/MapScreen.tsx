import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { MIN } from '../config';
import { useStore } from '../store';
import { c, Card, Chip, clock, day, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { Farm } from '../map/Farm';
import { Goals } from '../map/Goals';
import type { Side } from '../map/places';
import { maps } from '../map/text';
import { Blocks, Vision, type See } from '../map/Vision';
import { useTitle, useView, viewAt } from '../address';
import { CONNECTED, site } from '../creators/api';
import { Copied, Icon, PATHS, useLink } from '../creators/parts';
import { asQuery, fromQuery } from '../nav';
import { Cols, useWide } from '../wide';

/** Pages of the map. `plan`: 2 comes from a draft that has to press, 0 from one that has to hold. */
export type MapView = { tab?: number; plan?: 0 | 2; /** 1: sentries. */ kind?: 0 | 1 };
const PARTS = ['', 'blocks', 'farm', 'objectives'];
/** `inside`: opened from another page, which already has its title. */
export default function MapScreen({ inside, tab: first = 0, plan = 0, kind: ward = 0 }: { inside?: boolean } & MapView) {
  const [was] = useState(() => fromQuery(viewAt('/map'))), from = PARTS.indexOf(was('part')), pick = (k: string, all: number, or: number) => { const n = was(k) === '' ? NaN : Number(was(k)); return Number.isInteger(n) && n >= 0 && n < all ? n : or; };
  const wide = useWide(), { snap, t, lang } = useStore(), w = maps[lang], [tab, setTab] = useState(from > 0 ? from : first), [side, setSide] = useState<Side>(was('side') === 'dire' ? 'd' : 'r'), g = snap.game, link = useLink();
  /** What of the wards is on screen: observers or sentries, moment and plan. It is in the address, so a link opens the same map. */
  const [see, setSee] = useState<See>(() => ({ kind: pick('ward', 2, ward), ph: pick('moment', 5, plan === 2 ? 1 : 2), zone: pick('plan', 3, plan) }));
  const view = asQuery({ part: PARTS[tab], side: side === 'd' && 'dire', ...(tab ? {} : { ward: see.kind || '', moment: see.ph === 2 ? '' : see.ph, plan: see.zone || '' }) }); useView('/map', view); useTitle(inside ? t.map : tab ? `${t.map}: ${w.tabs[tab]}` : t.map); // Inside another page its title already says Mapa, once: this only keeps the browser tab saying the same.
  const rows = (Object.keys(t.first) as (keyof typeof t.first)[]).filter((k) => (g?.first[k]?.[0] ?? 0) >= MIN.proGames);
  return (
    <ScrollView contentContainerStyle={wide ? { padding: 28, paddingBottom: 48, gap: 20 } : { padding: 16, paddingBottom: 32, gap: 18 }}>
      {inside && !CONNECTED ? null : <View style={[s.between, { minHeight: inside ? 0 : 44 }]}>{inside ? <View style={{ flex: 1 }} /> : <Head h={1} size={36} style={{ flex: 1 }}>{t.map}</Head>}{CONNECTED ? <Chip label={t.cl.shareView} icon={<Icon d={PATHS.share} size={17} />} onPress={() => link.give(t.cl.shareMap, `${site()}/map${view}`)} /> : null}</View>}
      {link.done ? <Copied url={`${site()}/map${view}`} /> : null}
      <View role="tablist" style={{ flexDirection: 'row', gap: 4, borderRadius: 14, padding: 4, backgroundColor: c.card, maxWidth: 560 }}>{w.tabs.map((x, i) => <Pressable key={x} role="tab" aria-selected={tab === i} onPress={() => setTab(i)} style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === i ? c.raised : 'transparent' }}><Tx size={15} bold color={tab === i ? c.ink : c.dim}>{x}</Tx></Pressable>)}</View>
      {g ? <Tx testID="tab-sample" size={14} color={c.dim}>{w.tabSample[tab](num(g.n, lang), snap.patch.latest, t.stampDays(day(snap.sources.pro.from, lang), day(snap.sources.pro.to, lang)), num(snap.sources.parsed?.matches ?? 0, lang))}</Tx> : null}
      {tab === 0 ? <Vision side={side} setSide={setSide} see={see} setSee={setSee} /> : null}
      {tab === 1 ? <Blocks side={side} setSide={setSide} /> : null}
      {tab === 2 ? <Farm side={side} setSide={setSide} plan={plan ? 1 : 0} toGoals={() => setTab(3)} /> : null}
      {tab === 3 ? <Goals /> : null}
      {tab === 3 ? <Cols>
        <Section title={t.clockTitle} note={g ? t.clockNote(num(g.n, lang), snap.patch.latest) : undefined}>
          {g && rows.length ? (
            <>
              {rows.sort((a, b) => g.first[a][2] - g.first[b][2]).map((k) => {
                const [n, lo, mid, hi, w] = g.first[k];
                return (
                  <Card key={k} style={{ gap: 4 }}>
                    <View style={s.between}><Tx bold size={17} style={{ flex: 1 }}>{t.first[k]}</Tx><Head size={28}>{t.minute(clock(mid))}</Head></View>
                    <Tx size={14}>{`${t.clockRow(clock(lo), clock(hi))}.`}</Tx>
                    <Tx size={14}>{`${t.winsAfter(pct(w / n, lang, 0))}.`}</Tx>
                    <Tx size={13} color={c.dim}>{t.sample(num(n, lang))}</Tx>
                  </Card>
                );
              })}
              <Tx size={13} color={c.dim}>{t.cause}</Tx>
            </>
          ) : <NoData title={t.noData} why={t.notYet} />}
        </Section>
      </Cols> : null}
    </ScrollView>
  );
}
