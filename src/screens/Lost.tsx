import { useMemo } from 'react';
import { View } from 'react-native';
import { Button, Page } from '../creators/parts';
import { DidYouMean, HeroLine, Results, search, SearchBox, useQuery } from '../heroList';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Section, Tx } from '../ui';
import LangSwitch from '../LangSwitch';
import { useWide } from '../wide';

/** An address that leads nowhere: it says so, with the closest heroes to what they wrote and the ways out. The address stays as they opened it. */
export default function Lost({ at, hero }: { at: string; hero?: string }) {
  const { t } = useStore(), { go, section } = useNav(), wide = useWide(), [q, setQ] = useQuery(), x = t.cl.lost, open = (id: number) => go({ k: 'hero', id });
  const word = (hero ?? '').replace(/[_-]+/g, ' ').trim(), near = useMemo(() => (word ? search(word).list.slice(0, 4) : []), [word]);
  return (
    <Page wide="read" title={hero ? x.hero : x.page} right={wide ? null : <LangSwitch />}>
      <View testID="lost" style={{ gap: 8 }}><Tx size={20}>{hero ? x.noHero(word || hero) : x.noPage}</Tx><Tx size={14} color={c.dim}>{x.asked(at.length > 80 ? `${at.slice(0, 80)}…` : at)}</Tx></View>
      {near.length ? <View style={{ gap: 8 }}><DidYouMean list={near.map((h) => h.name)} /><Card style={{ gap: 0, paddingVertical: 6 }}>{near.map((h) => <HeroLine key={h.id} hero={h} onPress={() => open(h.id)} />)}</Card></View> : null}
      <Section title={x.find}><SearchBox id="lost-search" value={q} onChange={setQ} placeholder={t.search} />{q ? <Results q={q} onOpen={open} clear={() => setQ('')} /> : null}</Section>
      <View style={{ gap: 10 }}><Button label={x.all} onPress={() => section(1)} /><Button tone="plain" label={x.home} onPress={() => section(0)} /></View>
    </Page>
  );
}
