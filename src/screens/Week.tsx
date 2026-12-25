import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { CONNECTED, useLoad, type GuideCard } from '../creators/api';
import { Button, GuideRow } from '../creators/parts';
import { heroById, useStore } from '../store';
import { c, Card, day, Head, num, pct, pts, Section, Tx } from '../ui';
import { ends, latestWeek, type Week } from '../weekly';

function Guides({ hero }: { hero: number }) {
  const { t } = useStore(), { data } = useLoad<{ list: GuideCard[] }>(`/api/guides?hero=${hero}&sort=likes`); if (!data) return null;
  return <View style={{ gap: 10 }}><Tx bold color={c.dim}>{t.gr.weekCreators}</Tx>{data.list.length ? data.list.slice(0, 2).map((g) => <GuideRow key={g.id} g={g} />) : <Tx size={14} color={c.dim}>{t.gr.weekNoGuides}</Tx>}</View>;
}
/** The last seven days and the ones before, each with its own games. They are never added together. */
export default function HeroOfTheWeek({ open }: { open: (id: number) => void }) {
  const { t, lang, status, snap, named } = useStore(), w: Week | null = latestWeek(status.log), hero = w && heroById.get(w.hero);
  if (!w || !hero || w.id !== snap.patch.id) return null;
  const end = ends(w, snap), rate = (x: [number, number]) => x[1] / x[0], at = (d: string) => day(Date.parse(`${d}T12:00:00`) / 1000, lang), line = (when: string, x: [number, number]) => `${t.gr.weekLine(when, pct(rate(x), lang), num(x[0], lang))}.`;
  return (
    <Section title={t.gr.week} note={`${t.gr.weekNote(named(w.id))} ${day(w.at, lang)}.`}>
      <View testID="week"><Card style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={() => open(w.hero)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.7 : 1 })}>
          <Portrait hero={hero} w={112} /><View style={{ flex: 1 }}><Head h={3} size={28} numberOfLines={2}>{hero.name}</Head><Head size={34} color={c.good}>{pts(rate(w.b) - rate(w.a), lang)}<Tx bold color={c.good}>{` ${t.gr.points}`}</Tx></Head></View>
        </Pressable>
        <View style={{ gap: 4 }}><Tx testID="week-now">{line(t.au.days(at(w.cut), at(end.last)), w.b)}</Tx><Tx testID="week-old" color={c.dim}>{line(t.au.before(at(w.from), at(end.before)), w.a)}</Tx><Tx size={14} color={c.dim}>{t.au.apart}</Tx></View>
        <Button tone="plain" label={t.gr.weekGuide} onPress={() => open(w.hero)} />
        {CONNECTED ? <Guides hero={w.hero} /> : null}
      </Card></View>
    </Section>
  );
}
