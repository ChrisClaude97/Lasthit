import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Banner, Role } from '../art';
import { blankSwap, hasBuild } from '../creators';
import { useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, Head, Section, Tx } from '../ui';
import { useServer } from './api';
import { AghsView } from './Aghs';
import { NeutralView } from './Neutral';
import BuildView from './BuildView';
import type { Draft } from './draft';
import { Button, Mark, Page } from './parts';
import { SwapsView } from './Swaps';

/** The guide being written, with the same pieces everybody will see. What is missing says so: nothing is filled in. */
export default function Preview({ hero, d, back, children }: { hero: Hero; d: Omit<Draft, 'at'>; back: () => void; children: ReactNode }) {
  const { t, status } = useStore(), { me } = useServer(), links = d.videos.map((v) => v.trim()).filter(Boolean), swaps = (d.build.swaps ?? []).filter((x) => !blankSwap(x)), build = { ...d.build, swaps }, full = hasBuild(build);
  return (
    <Page key="look" wide="read" title={t.cr.look} onBack={back}>
      <Card testID="preview" style={{ gap: 10, borderLeftWidth: 4, borderLeftColor: c.hot }}><Tx bold>{t.cr.lookNote}</Tx><Tx size={14} color={c.dim}>{t.cl.lookSocial}</Tx><Button tone="plain" label={t.cr.lookBack} onPress={back} /></Card>
      <View style={{ gap: 12 }}>
        <Banner hero={hero} /><View style={{ flexDirection: 'row' }}><Mark label={t.cr.maker} /></View>
        <Head h={2} size={34} color={d.title.trim() ? c.ink : c.dim}>{d.title.trim() || t.cr.noTitle}</Head>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{d.pos ? <Role of={d.pos} size={22} color={c.ink} /> : null}<Tx bold>{`${hero.name}${d.pos ? `, ${t.posName[d.pos]}` : ''}`}</Tx></View>
        <Tx size={14} color={c.dim}>{`${t.cr.by(me?.name ?? t.cr.you)}. ${t.cr.forPatch(status.live.latest)}. ${t.cr.inLang[d.lang]}.`}</Tx>
      </View>
      {links.length ? <Section title={t.cr.videos} note={t.cr.lookVideos}><View style={{ gap: 6 }}>{links.map((v, i) => <Tx key={i} size={15}>{v}</Tx>)}</View></Section> : null}
      <Section title={t.cr.explain}>{d.body.trim() ? <View style={{ gap: 12 }}>{d.body.trim().split(/\n{2,}/).map((p, i) => <Tx key={i} size={17} style={{ lineHeight: 26 }}>{p}</Tx>)}</View> : <Tx color={c.dim}>{t.cr.noBody}</Tx>}</Section>
      {full ? <BuildView hero={hero} build={build} /> : <Section title={t.cr.build}><Tx color={c.dim}>{t.cr.noBuild}</Tx></Section>}
      {build.aghs ? <AghsView hero={hero} build={build} /> : <Tx testID="no-aghs" size={14} color={c.dim}>{t.fx.mine.empty}</Tx>}
      {build.neu ? <NeutralView build={build} /> : <Tx testID="no-neutral" size={14} color={c.dim}>{t.ne.mine.empty}</Tx>}
      {swaps.length ? <SwapsView hero={hero} build={build} onHero={() => {}} /> : null}
      <View style={{ gap: 10 }}><Button tone="plain" label={t.cr.lookBack} onPress={back} />{children}</View>
    </Page>
  );
}
