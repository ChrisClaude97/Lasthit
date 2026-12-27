import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bones, Portrait, Role } from '../art';
import { doorText } from '../doorText';
import { linkTo } from '../link';
import { useNav, useShown, type Page } from '../nav';
import { heroById, heroes, items, useStore } from '../store';
import { gamesOf, opens } from '../pick';
import { c, Card, num, s, Section, Tx } from '../ui';
import { Full, useWide } from '../wide';
import { AghsView } from './Aghs';
import { NeutralView } from './Neutral';
import { site } from './api';
import BuildView from './BuildView';
import { EXAMPLE, exampleGuide } from './example';
import { Button, Copied, Icon, INK, Mark, PATHS, useLink } from './parts';
import Report from './Report';
import { SwapsView } from './Swaps';

const Line = ({ icon, title, text }: { icon: string; title: string; text: string }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}><View style={{ width: 26, alignItems: 'center', paddingTop: 1 }}><Icon d={icon} size={22} color={c.hot} /></View><View style={{ flex: 1, gap: 1 }}><Tx bold>{title}</Tx><Tx size={14} color={c.dim}>{text}</Tx></View></View>
);
/** The three buttons of a real guide, working: like and follow change here and say that nothing is saved, and sharing shares the creators page. */
function Try() {
  const { t } = useStore(), w = t.cl.ex, x = t.pl.ex, [liked, setLiked] = useState(false), [followed, setFollowed] = useState(false), [said, setSaid] = useState(''), link = useLink(), url = `${site()}/creators`;
  const tap = (on: boolean, set: (x: boolean) => void, text: string) => { set(!on); setSaid(on ? '' : text); };
  return (
    <View testID="example-buttons" style={{ gap: 10 }}>
      <View style={{ gap: 3 }}><Tx testID="example-note" bold>{x.note}</Tx><Tx size={14} color={c.dim}>{x.needs}</Tx></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button tone={liked ? 'plain' : 'main'} icon={<Icon d={PATHS.heart} size={20} color={liked ? c.hot : INK} fill={liked} />} label={liked ? `${t.cr.liked} ${x.off}` : t.cr.like} onPress={() => tap(liked, setLiked, w.liked)} />
        <Button tone="plain" icon={<Icon d={PATHS.bell} size={18} />} label={followed ? `${t.cr.unfollow} ${x.off}` : t.cr.follow} onPress={() => tap(followed, setFollowed, w.followed)} />
        <Button tone="plain" icon={<Icon d={PATHS.share} size={18} />} label={t.cr.share} onPress={() => { setSaid(w.shared); link.give(w.shareText, url); }} />
      </View>
      {link.done ? <Copied url={url} /> : null}
      {said ? <Tx testID="example-said" size={14} accessibilityLiveRegion="polite">{said}</Tx> : null}
      <View testID="example-report" style={{ alignItems: 'flex-start' }}><Report kind="guide" id="" example={x.reported} /></View>
    </View>
  );
}
/** What a published guide looks like, whole, and what can be done with it. It says it is an example, and it has no made-up author, likes or comments. */
export function Example() {
  const { t, lang, snap, notes, full, stuck, needAll } = useStore(), shown = useShown(), w = t.cl.ex, m = t.au.maker, h = heroById.get(EXAMPLE.hero)!, pos = EXAMPLE.pos, x = useMemo(() => exampleGuide(snap, notes, h, items, lang), [snap, notes, h, lang]), [all, setAll] = useState(false);
  // Its text needs the hero's numbers, which come after the first part of the page. It asks for them at once instead of waiting its turn.
  useEffect(() => { if (shown && !full) needAll(); }, [shown, full, needAll]);
  return (
    <Section title={w.title} note={w.note}>
      <Card testID="example-guide" style={{ gap: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.all }}>
        <View style={{ flexDirection: 'row' }}><Mark warn label={w.tag} /></View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Portrait hero={h} w={112} />
          <View style={{ flex: 1, gap: 2 }}><Tx bold size={17} color={x ? c.ink : c.dim}>{x?.title ?? w.name}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Role of={pos} size={14} /><Tx size={14} color={c.dim}>{`${h.name}, ${t.posName[pos]}`}</Tx></View><Tx size={14} color={c.dim}>{w.by}</Tx></View>
        </View>
        {x ? <View testID="example-body" style={{ gap: 12 }}><Tx bold color={c.dim}>{m.text}</Tx>{x.body.split('\n\n').map((p, i) => <Tx key={i} size={16} style={{ lineHeight: 25 }}>{p}</Tx>)}<Tx size={14} color={c.dim}>{m.long(num(x.letters, lang), num(x.words, lang))}</Tx></View> : full || stuck ? null : <View testID="example-wait" role="status" style={{ gap: 10 }}><Tx size={14} color={c.dim}>{t.say.loadingAll}</Tx><Bones n={2} /></View>}
        {x ? <Pressable testID="example-more" accessibilityRole="button" aria-expanded={all} onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{all ? m.less : m.more}</Tx></Pressable> : null}
        {x && all ? <View testID="example-whole" style={{ gap: 22 }}><Tx size={14} color={c.dim}>{m.source}</Tx><BuildView hero={h} build={x.build} /><AghsView hero={h} build={x.build} />{x.build.neu ? <NeutralView build={x.build} /> : null}<SwapsView hero={h} build={x.build} onHero={() => {}} /></View> : null}
        <View testID="example-comments" style={{ gap: 3 }}><Tx bold>{t.cs.example.none}</Tx><Tx size={14} color={c.dim}>{t.cs.example.noneWhy}</Tx></View>
        <View testID="good-guide" style={{ gap: 5 }}><Tx bold>{m.good}</Tx>{m.goodList.map((y) => <View key={y} style={{ flexDirection: 'row', gap: 9 }}><Tx size={15} color={c.dim}>{'\u2022'}</Tx><Tx size={15} style={{ flex: 1 }}>{y}</Tx></View>)}</View>
        <Try />
        <Line icon={PATHS.heart} title={t.cr.like} text={w.like} /><Line icon={PATHS.bell} title={t.cr.follow} text={w.follow} /><Line icon={PATHS.share} title={t.cr.share} text={w.share} /><Line icon={PATHS.say} title={t.cr.comments} text={w.talk} /><Line icon={PATHS.flag} title={t.cr.report.guide} text={w.report} />
      </Card>
    </Section>
  );
}
/** While nobody has published there is still something to read: the guides made from matches, said to be that and not somebody's. */
export function DataGuides() {
  const { t, lang, snap } = useStore(), w = t.cl.meanwhile, { go, section } = useNav(), wide = useWide();
  const top = heroes.map((h) => { const side = opens(snap, h.id); return { h, side, n: gamesOf(snap, h.id, side) }; }).sort((a, b) => b.n - a.n).slice(0, 6);
  return (
    <Full><Section title={w.title} note={w.note(num(heroes.length, lang))}>
      <View testID="data-guides" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{top.map(({ h, n, side }) => (
        <Pressable key={h.id} {...linkTo({ k: 'hero', id: h.id }, go)} style={({ pressed }) => [s.card, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, width: wide ? '31.8%' : '100%' }, pressed && { opacity: 0.75 }]}>
          <Portrait hero={h} w={84} /><View style={{ flex: 1 }}><Tx bold size={17}>{h.name}</Tx><Tx size={14} color={c.dim}>{w.games(num(n, lang), t.who[side])}</Tx></View>
        </Pressable>))}
      </View>
      <Button tone="plain" label={w.all} onPress={() => section(1)} />
    </Section></Full>
  );
}
/** The rest of LastHit, for who comes here to write or to read guides: each one opens its own place. */
export function Tools() {
  const { lang } = useStore(), w = doorText[lang].tools, { go } = useNav(), wide = useWide(), list: [string, [string, string], Page][] = [['panel', w.panel, { k: 'panel' }], ['over', w.over, { k: 'panel', tab: 'over' }], ['voice', w.voice, { k: 'panel', tab: 'alerts' }], ['steam', w.steam, { k: 'summary' }]];
  return (
    <Full><Section title={w.title} note={w.note}><View testID="tools" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{list.map(([k, [a, b], to]) => (
      <Pressable key={k} testID={`tool-${k}`} {...linkTo(to, go)} style={({ pressed }) => [s.card, { gap: 3, padding: 14, width: wide ? '48.8%' : '100%' }, pressed && { opacity: 0.75 }]}><View style={s.between}><Tx bold size={17} style={{ flex: 1 }}>{a}</Tx><Tx bold size={20} color={c.hot} aria-hidden>{'\u203A'}</Tx></View><Tx size={14} color={c.dim}>{b}</Tx></Pressable>))}</View></Section></Full>
  );
}
/** Before anybody is asked for an account: what a creator gets, and how what is published is looked after. `short`: folded, once there are guides to read. */
export function Deal({ short }: { short?: boolean }) {
  const { t } = useStore(), w = t.cl.deal, { go } = useNav(), wide = useWide(), [open, setOpen] = useState(!short);
  if (!open) return <Pressable testID="deal-open" accessibilityRole="button" onPress={() => setOpen(true)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{w.open}</Tx></Pressable>;
  const list = (l: [string, string][]) => l.map(([a, b]) => <View key={a} style={{ gap: 1 }}><Tx bold>{a}</Tx><Tx size={14} color={c.dim}>{b}</Tx></View>);
  return (
    <Full><View testID="deal" style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
      <View style={wide ? { flex: 1 } : null}><Section title={w.gets}><Card style={{ gap: 12 }}>{list(w.getsList)}<Tx size={14} color={c.dim}>{w.money}</Tx></Card></Section></View>
      <View style={wide ? { flex: 1 } : null}><Section title={w.care}><Card style={{ gap: 12 }}>{list(w.careList)}
        <Pressable accessibilityRole="button" onPress={() => go({ k: 'legal', doc: 'rules' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{t.gr.readRules}</Tx></Pressable></Card></Section></View>
    </View></Full>
  );
}
