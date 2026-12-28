import { say } from '../toast';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import type { Hero } from '../types';
import { Portrait, PosChip } from '../art';
import { scopeText } from '../scopeText';
import { c, Chip, day, NoData, num, pct, Row, s, Section, Tx } from '../ui';
import { CONNECTED, useLoad, useServer, type GuideCard } from './api';
import { Deal, Example } from './Welcome';
import { Button, GuideRow, Status } from './parts';

/** The app's own guide on top, then the creators', with their filters. `inside`: already on the hero's page. */
export default function HeroGuides({ hero, inside }: { hero: Hero; /** Already on the hero's page: opens its first tab. */ inside?: () => void }) {
  const { t, lang, snap } = useStore(), { go } = useNav(), { call, me } = useServer(), [pos, setPos] = useState(0), [now, setNow] = useState(false), [show, setShow] = useState(false), [sort, setSort] = useState<'likes' | 'new'>('likes');
  const path = `/api/guides?hero=${hero.id}${pos ? `&pos=${pos}` : ''}${now ? '&now=1' : ''}&sort=${sort}`, { data, error, load } = useLoad<{ list: GuideCard[]; more: boolean }>(path);
  const [rest, setRest] = useState<{ list: GuideCard[]; more: boolean; page: number } | null>(null);
  useEffect(() => setRest(null), [path]);
  const br = snap.heroes[hero.id]?.br, tally = br ? Object.values(br).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]) : [0, 0], pro = snap.heroes[hero.id]?.ban?.[1] ?? 0;
  const list = [...(data?.list ?? []), ...(rest?.list ?? [])], more = rest ? rest.more : data?.more;
  const next = async () => { const page = (rest?.page ?? 0) + 1, x = await call<{ list: GuideCard[]; more: boolean }>('GET', `${path}&page=${page}`).catch(() => { say(t.say.oops, true); return null; }); if (x) setRest({ list: [...(rest?.list ?? []), ...x.list], more: x.more, page }); };
  return (
    <>
      <Section title={t.cr.ours} note={t.cr.oursNote}>
        <Pressable testID="app-guide" accessibilityRole="button" onPress={() => (inside ? inside() : go({ k: 'hero', id: hero.id }))} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, borderLeftColor: c.hot }, pressed && { opacity: 0.75 }]}>
          <Portrait hero={hero} w={96} />
          <View style={{ flex: 1 }}>
            <Tx bold size={18}>{hero.name}</Tx>
            {tally[0] ? <Tx size={14} color={c.dim}>{`${t.cr.oursData(pct(tally[1] / tally[0], lang), num(tally[0], lang), snap.patch.latest)} ${scopeText[lang].trend.dates(scopeText[lang].period(day(snap.sources.ranked.from, lang), day(snap.sources.ranked.to, lang)))}`}</Tx> : <Tx size={14} color={c.dim}>{t.noData}</Tx>}
            <Tx size={14} color={c.dim}>{t.cr.oursPro(num(pro, lang), snap.patch.latest)}</Tx><Tx size={14} bold color={c.hot}>{inside ? t.au.here : t.au.openIt}</Tx>
          </View>
        </Pressable>
      </Section>
      <Section title={t.cr.theirs}>
        {/* With no guide to filter, the filters would only promise something. */}
        {CONNECTED && (list.length || pos || now) ? (
          <View testID="guide-filters" style={{ gap: 8 }}>
            <Row>{[0, 1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={pos === p} onPress={() => setPos(p)} />)}</Row>
            <Row><Chip label={t.cr.byLikes} on={sort === 'likes'} onPress={() => setSort('likes')} /><Chip label={t.cr.byNew} on={sort === 'new'} onPress={() => setSort('new')} /><Chip label={t.cr.nowOnly(snap.patch.latest)} on={now} onPress={() => setNow(!now)} /></Row>
          </View>
        ) : null}
        {!data ? <Status error={error} retry={load} /> : list.length ? <View style={{ gap: 12 }}>{list.map((g) => <GuideRow key={g.id} g={g} />)}</View> : <NoData title={pos || now ? t.cr.none : t.cr.noneOf(hero.name)} why={t.cr.first} />}
        {CONNECTED && data && !list.length ? <Pressable accessibilityRole="button" onPress={() => setShow(!show)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{show ? t.me.less : t.cl.ex.title}</Tx></Pressable> : null}
        {more ? <Button tone="plain" label={t.cr.more} onPress={next} /> : null}
        {CONNECTED ? <Button label={t.cr.publishFor(hero.name)} onPress={() => go({ k: 'write', hero: hero.id })} /> : null}{CONNECTED && !me ? <Tx testID="needs-account" size={14} color={c.dim}>{t.au.maker.needs}</Tx> : null}
      </Section>
      {show ? <Example /> : null}{CONNECTED ? <Deal short /> : null}
    </>
  );
}
