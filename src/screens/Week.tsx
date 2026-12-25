import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { CONNECTED, useLoad, type GuideCard } from '../creators/api';
import { Button, GuideRow } from '../creators/parts';
import { LATELY, thinRate, total } from '../stats';
import { heroById, useStore } from '../store';
import { c, Card, Head, num, pct, pts, Section, shortDay, Tx } from '../ui';
import { weekNow } from '../weekly';

function Guides({ hero }: { hero: number }) {
  const { t } = useStore(), { data } = useLoad<{ list: GuideCard[] }>(`/api/guides?hero=${hero}&sort=likes`); if (!data) return null;
  return <View style={{ gap: 10 }}><Tx bold color={c.dim}>{t.gr.weekCreators}</Tx>{data.list.length ? data.list.slice(0, 2).map((g) => <GuideRow key={g.id} g={g} />) : <Tx size={14} color={c.dim}>{t.gr.weekNoGuides}</Tx>}</View>;
}
/** The last seven days of the data and the ones before them in the same sample, each with its own games. They are never added together. Nothing while there are too few days to compare. */
export default function HeroOfTheWeek({ open }: { open: (id: number) => void }) {
  const { t, lang, status, snap, named } = useStore(), w = useMemo(() => weekNow(snap, status.log), [snap, status.log]), hero = w && heroById.get(w.hero);
  if (!w || !hero) return snap.history.filter((d) => d.patch === snap.patch.id).length < 2 * LATELY ? null : <Section title={t.gr.week}><Tx testID="week-none" color={c.dim}>{t.gr.weekNone}</Tx></Section>;
  const { tr } = w, all = total(snap.heroes[w.hero]?.br)[0], used = tr.a[0] + tr.b[0], n = (v: number) => num(v, lang), rate = (x: [number, number]) => x[1] / x[0], at = (d: string) => shortDay(d, lang), line = (when: string, x: [number, number]) => `${t.gr.weekLine(when, pct(rate(x), lang), num(x[0], lang))}.`;
  return (
    <Section title={t.gr.week} note={t.gr.weekNote(named(snap.patch.id))}>
      <View testID="week"><Card style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={() => open(w.hero)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.7 : 1 })}>
          <Portrait hero={hero} w={112} /><View style={{ flex: 1 }}><Head h={3} size={28} numberOfLines={2}>{hero.name}</Head><Head size={34} color={c.good}>{pts(tr.delta, lang)}<Tx bold color={c.good}>{` ${t.gr.points}`}</Tx></Head><Tx testID="week-margin" size={13} color={c.dim}>{t.au.plus(pts(tr.off, lang).slice(1))}</Tx></View>
        </Pressable>
        <View style={{ gap: 4 }}><Tx testID="week-now">{line(t.au.days(at(tr.cut), at(tr.to)), tr.b)}</Tx><Tx testID="week-old" color={c.dim}>{line(t.au.before(at(tr.from), at(tr.end)), tr.a)}</Tx>
          <Tx testID="week-all" size={14} color={c.dim}>{`${t.au.apart}${all > used ? ` ${t.au.whole(n(used), n(all), n(all - used))}` : ''}`}</Tx>
          {thinRate(tr.b[0]) ? <Tx testID="week-thin" size={14} bold color={c.hot}>{t.gr.weekThin(n(tr.b[0]))}</Tx> : null}</View>
        <Button tone="plain" label={t.gr.weekGuide} onPress={() => open(w.hero)} />
        {CONNECTED ? <Guides hero={w.hero} /> : null}
      </Card></View>
    </Section>
  );
}
