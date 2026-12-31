import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { ChooseHero } from '../ChooseHero';
import { CONNECTED, site } from '../creators/api';
import { Button, Copied, Icon, PATHS, useLink } from '../creators/parts';
import { MOST, options, shown, strong } from '../draft/options';
import { Crosses, Higher, Rest, Sum, Why } from '../draft/Sum';
import { TopPick } from '../draft/Top';
import { Danger, FivePicks, TeamHas } from '../draft/Before';
import { OneOnOne } from '../draft/OneOnOne';
import { fastText } from '../fastText';
import { Builds, Goal, useSeats } from '../draft/Plan';
import { drafts } from '../draftText';
import { MIN, THIN } from '../config';
import { foesAt, opens, pickPos, rolesIn, wonAt } from '../pick';
import { against, answers, goldOff, margin, perHero, readTeam, spread, thin, type Suggestion } from '../stats';
import { General } from '../General';
import { HeroLine } from '../heroList';
import { useTitle, useView, viewAt } from '../address';
import { asQuery, fromQuery, useShown } from '../nav';
import { heroAt, slugOf } from '../routes';
import { draftIsNew, heroById, heroes, inDraft, items, NOBODY, purposes, useStore, type Picks } from '../store';
import { useMatch } from '../timer';
import type { Ability, Hero } from '../types';
import { HeroName, ItemName, Portrait, PosPick, Positions, Skill, Wrap } from '../art';
import { c, Card, Chip, chosen, Fact, gap, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';
import { RoleStamp, Stamp } from '../Stamp';
import { Cols, Full, useWide } from '../wide';

type Side = 'foes' | 'mates' | 'me';
const LIMIT = { foes: 5, mates: 4, me: 1 };
/** The enemy skill that makes an item worth it. */
const Cause = ({ h, a }: { h: Hero; a: Ability }) => { const { lang } = useStore(); return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Portrait hero={h} w={40} r={5} /><Skill a={a} size={24} /><Tx size={14} color={c.dim} style={{ flex: 1 }}>{`${a[lang]} (${h.name})`}</Tx></View>; };
/** What there is of the lane against these enemies: it is not part of the points, so it goes in its own words. */
function LaneOf({ hero, pos, foes }: { hero: Hero; pos: number; foes: number[] }) {
  const { t, lang, snap } = useStore(), w = t.tc.draft, rows = useMemo(() => foesAt(snap, hero.id, opens(snap, hero.id), pos).filter((x) => foes.includes(x.id)), [hero, pos, foes, snap]);
  return <View testID="lane-of" style={{ gap: 2, paddingTop: 4 }}>{rows.length ? rows.map((x) => <Tx key={x.id} size={14}>{w.laneIs(heroById.get(x.id)!.name, t.ex.lane.pm(gap(x.gold, lang), num(goldOff(x.n, pos), lang)), num(x.n, lang))}</Tx>) : <Tx size={13} color={c.dim}>{w.laneNone(MIN.laneVs)}</Tx>}{rows.length ? <Tx testID="lane-min" size={13} color={c.dim}>{t.cs.draft.lane(MIN.laneVs, MIN.matchup)}</Tx> : null}</View>;
}
/** What a link brought that has no place in the draft: said on the page, because it goes away from the address too. */
interface Cut { lost: string[]; twice: string[]; over: string[]; pos: string }
const clean = (x: string) => x.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 24);
/** What the page opens with. A link opens its draft. Without one, a draft of another day is put aside and the page starts empty: it says so and brings it back with a tap, so nothing is lost and nothing comes back by surprise. */
export type ComparePreset = { a?: number; b?: number; pos?: number; list?: number[] };
export default function Draft({ open, compare }: { open: (id: number) => void; compare?: ComparePreset }) {
  const { foes, mates, me, pos, rival, seat, was, setDraft } = useStore(), { match } = useMatch(), [ready, setReady] = useState(false), [came] = useState(() => viewAt('/draft')), [cut, setCut] = useState<Cut | null>(null), aside = useRef(false), saved: Picks = { foes, mates, pos, me, rival, seat };
  const [preset] = useState<ComparePreset | undefined>(() => { if (compare?.a) return compare; const q = fromQuery(came), [a, b] = q('compare').split(',').map((x) => heroAt(x, heroes)?.id), p = Number(q('pos')); return a ? { a, ...(b && b !== a ? { b } : {}), ...(p >= 1 && p <= 5 ? { pos: p } : {}) } : undefined; });
  useEffect(() => {
    const q = fromQuery(came), used = new Set<number>(), bad: Cut = { lost: [], twice: [], over: [], pos: '' }, p = Number(q('pos'));
    const ids = (k: string, most: number) => { const got: number[] = []; for (const x of q(k).split(',').filter((y) => y.trim())) { const h = heroAt(x, heroes); if (!h) bad.lost.push(clean(x) || '?'); else if (used.has(h.id)) bad.twice.push(h.name); else if (got.length >= most) bad.over.push(h.name); else { used.add(h.id); got.push(h.id); } } return got; };
    const f = ids('foes', 5), m = ids('mates', 4), [mine] = ids('me', 1), old = !draftIsNew() && inDraft(saved) ? { was: saved } : {};
    if (q('pos') && !(Number.isInteger(p) && p >= 1 && p <= 5)) bad.pos = clean(q('pos')) || '?';
    if (bad.lost.length || bad.twice.length || bad.over.length || bad.pos) setCut(bad);
    // The same draft that was here, as after a reload: nothing to put aside.
    if (f.length || m.length || mine) { const same = JSON.stringify([f, m, mine]) === JSON.stringify([foes, mates, me]); setDraft({ foes: f, mates: m, me: mine, ...(same ? {} : { rival: [], ...old }), ...(p >= 1 && p <= 5 ? { pos: p } : {}) }); }
    else if ('was' in old) { aside.current = true; setDraft({ ...NOBODY, ...old }); }
    setReady(true);
  }, []);
  // The clock of a match going on is read a moment later. Its draft is the one being played: it comes back by itself.
  useEffect(() => { if (match && aside.current && was && !inDraft(saved)) { aside.current = false; setDraft({ ...was, was: undefined }); } }, [match, was]);
  return ready ? <Board open={open} cut={cut} seen={() => setCut(null)} compare={preset} /> : null;
}
function CutNote({ cut, seen }: { cut: Cut; seen: () => void }) {
  const { t } = useStore(), w = t.cs.draft, say = (l: string[], f: (x: string, one: boolean) => string) => { const u = [...new Set(l)], k = u.slice(0, 5), all = u.length > 5 ? [...k, t.ck.draft.more(u.length - 5)] : k; return u.length ? [f(all.map((x) => `«${x}»`).join(', '), u.length === 1)] : []; };
  return (
    <View testID="link-cut" accessibilityLiveRegion="polite" style={{ backgroundColor: c.raised, borderRadius: 14, padding: 14, gap: 8, maxWidth: 900 }}>
      <Tx bold>{w.cut}</Tx>
      {[...say(cut.lost, w.lost), ...say(cut.twice, w.twice), ...say(cut.over, w.over), ...(cut.pos ? [w.badPos(cut.pos)] : [])].map((x) => <Tx key={x} size={15}>{x}</Tx>)}
      <View style={{ flexDirection: 'row' }}><Button tone="plain" label={w.ok} onPress={seen} /></View>
    </View>
  );
}
function Board({ open, cut, seen, compare }: { open: (id: number) => void; cut: Cut | null; seen: () => void; compare?: ComparePreset }) {
  const { full: whole, paired, needAll, was, snap, t, lang, both: names, foes, mates, me, rival, seat, pos, fav, roles, setDraft } = useStore(), w = drafts[lang], both = useSeats(), [only, setOnly] = useState(false), [more, setMore] = useState(0), [side, setSide] = useState<Side>(foes.length < 5 ? 'foes' : mates.length < 4 ? 'mates' : 'me');
  // The heroes to pick only need the games of every pair. The plan, further down, waits for the rest.
  const here = useShown(); useEffect(() => { if (here && !whole) needAll(); }, [here, whole, needAll]);
  /** Emptying asks first, and what was here stays one tap away. */
  const [asking, setAsking] = useState(false), [cleared, setCleared] = useState(false), empty = () => { setAsking(false); setCleared(true); setDraft({ ...NOBODY, was: { foes, mates, pos, me, rival, seat, ...(was ? { was: { ...was, was: undefined } } : {}) } }); pickFor('foes'); };
  const my = me ? heroById.get(me) : undefined, real = useMemo(() => (my ? rolesIn(snap, my.id).map((r) => r.pos) : undefined), [snap, my]);
  const wide = useWide(), lists = useMemo(() => ({ foes, mates, me: me ? [me] : [] }), [foes, mates, me]), taken = useMemo(() => [...foes, ...mates, ...(me ? [me] : [])], [foes, mates, me]);
  const pool = only && fav.length > 0, best = useMemo(() => (paired ? options(snap, foes, mates, pos, pool ? fav : undefined) : { list: [], small: false, all: [] }), [paired, snap, foes, mates, pos, pool, fav]), usual = useMemo(() => strong(snap, pos, taken), [snap, pos, taken]), usualAll = useMemo(() => strong(snap, pos, taken, heroes.length).length, [snap, pos, taken]);
  // The list of heroes is open to start with. After each pick it closes, so the suggestions are right there.
  const /* Closed as soon as there is somebody, also when the draft came with a link or from another day: the heroes to pick go first. */ [asked, setAdding] = useState(false), adding = asked || !taken.length, pickFor = (x: Side) => { setSide(x); setAdding(true); };
  // The address says who is in the draft, so the link opens the same one.
  const key = (id?: number) => { const h = id ? heroById.get(id) : undefined; return h && slugOf(h); }, view = asQuery({ foes: foes.map(key).join(','), mates: mates.map(key).join(','), me: key(me), compare: compare?.a ? [key(compare.a), key(compare.b)].filter(Boolean).join(',') : '', pos: compare?.pos || pos || '' }), link = useLink();
  useView('/draft', view); useTitle(w.title);
  // The next empty side comes by itself, so nobody has to change it in the middle of a draft.
  const add = useCallback((id: number) => {
    if (side !== 'me' && lists[side].length >= LIMIT[side]) return; setAdding(false); setDraft(side === 'me' ? { me: id } : { [side]: [...lists[side], id] });
    if (side === 'me' || lists[side].length + 1 >= LIMIT[side]) setSide((['foes', 'mates', 'me'] as const).find((x) => x !== side && lists[x].length < LIMIT[x]) ?? side);
  }, [side, lists, setDraft]);
  const out = (x: Side, id: number) => { setDraft(x === 'me' ? { me: undefined } : x === 'foes' ? { foes: foes.filter((y) => y !== id), rival: (rival ?? []).filter((y) => y !== id) } : { mates: mates.filter((y) => y !== id) }); setSide(x); };
  const team = (ids: number[]) => ids.map((id) => heroById.get(id)).filter(Boolean) as Hero[];
  const enough = best.all.filter((r) => !thin(r)), rows = useMemo(() => shown(best.list, (id) => heroById.get(id)!.name), [best]), big = rows.filter((r) => !thin(r)), small = rows.filter(thin), counts = pos ? t.pl.pick.bestRole(t.posName[pos], MIN.matchup) : t.pl.pick.bestNote;

  const slot = (x: Side, i: number) => {
    const h = heroById.get(lists[x][i]), on = side === x && i === lists[x].length;
    return h ? (
      <Pressable accessibilityRole="button" accessibilityLabel={t.remove(h.name)} onPress={() => out(x, h.id)} style={{ flex: 1, maxWidth: 74, borderRadius: 13, borderWidth: 2, borderColor: x === 'me' ? c.hot : 'transparent', alignItems: 'center' }}>
        <Portrait hero={h} w={wide ? 66 : 58} square r={11} />
        <View style={{ position: 'absolute', right: -2, top: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Tx size={14} bold color={c.bg} style={{ lineHeight: 18 }}>×</Tx></View>
      </Pressable>
    ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={t.pn.tapNow[x]} onPress={() => pickFor(x)} style={{ flex: 1, maxWidth: 74, height: wide ? 66 : 60, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: on && adding ? c.hot : c.line, alignItems: 'center', justifyContent: 'center' }}>
        {x === 'me' ? <Tx bold color={c.hot}>{t.me.you}</Tx> : <Tx size={22} color={on && adding ? c.hot : c.dim}>+</Tx>}
      </Pressable>
    );
  };
  /** How far the points can be from the true ones, in points. */
  const offOf = (r: Suggestion) => pts(spread(snap, r), lang).slice(1);
  const option = (r: Suggestion) => {
    const h = heroById.get(r.id)!, on = more === r.id, vs = foes.length ? against(snap, r.id, foes) : null, role = pickPos(snap, r.id), few = thin(r), off = offOf(r), here = pos ? wonAt(snap, r.id, pos) : null, p = t.pl.pick;
    return (
      <View testID="pick" style={{ paddingVertical: 10, gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(r.score, lang), off)} onPress={() => open(r.id)} style={({ pressed }) => [s.line, { alignItems: 'flex-start' }, pressed && { opacity: 0.6 }]}>
          <Portrait hero={h} w={76} />
          <View style={{ flex: 1, gap: 2 }}>
            <Tx bold size={17} numberOfLines={2}>{h.name}{fav.includes(r.id) ? <Tx color={c.hot}> {'\u2605'}</Tx> : null}</Tx>
            {role ? <Positions list={role.v.map((x) => x.pos)} /> : <Tx size={13} color={c.dim}>{t.me.noRole}</Tx>}
            {role?.side === 'pro' ? <Tx size={13} color={c.dim}>{t.posPro}</Tx> : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}><Head size={26} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head><Tx testID="plus-minus" size={13} color={c.dim}>{t.au.plus(off)}</Tx></View>
        </Pressable>
        <Sum r={r} />
        {vs ? <View style={{ gap: 2 }}><Tx testID="wins" size={15} bold>{p.wins(pct(vs.wr, lang))}</Tx><Why r={r} foes={foes} /><Tx size={13} color={c.dim}>{`${t.me.winsN(num(vs.n, lang), vs.known, foes.length, vs.known > 1 ? p.each(num(Math.floor(vs.n / vs.known), lang)) : '')}. ${t.cs.draft.rate(pts(margin(vs.n), lang).slice(1))}.`}</Tx></View> : null}
        {few ? <Tx testID="thin" size={13} bold color={c.hot}>{p.thin(num(perHero(r), lang), r.known === 1, num(THIN.draft, lang))}</Tx> : null}
        <General id={r.id} />
        {here ? <Tx testID="here" size={13}>{t.ro.won(t.posName[pos], num(here[1], lang), num(here[0], lang), pct(here[1] / here[0], lang))}</Tx> : null}
        {on ? <View style={{ gap: 8 }}><Crosses r={r} />{whole && foes.length && (pos || role) ? <LaneOf hero={h} pos={pos || role!.v[0].pos} foes={foes} /> : null}</View> : null}
        <Pressable accessibilityRole="button" aria-expanded={on} onPress={() => setMore(on ? 0 : r.id)} style={{ minHeight: 40, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{on ? t.me.less : t.me.detail}</Tx></Pressable>
      </View>
    );
  };
  const Read = ({ title, ids }: { title: string; ids: number[] }) => {
    const r = readTeam(team(ids));
    const Who = ({ label, x }: { label: string; x: { h: Hero }[] }) => { const who = [...new Set(x.map((y) => y.h))]; return <View style={{ gap: 7 }}><Fact label={label} value={String(who.length)} />{who.length ? <Wrap>{who.map((h) => <HeroName key={h.id} hero={h} />)}</Wrap> : null}</View>; };
    return (
      <Section title={title} note={t.factsNote(snap.patch.latest)}>
        <Card>
          <Fact label={t.nCtl} value={String(r.ctl.length)} />
          {r.ctl.length ? <Fact label={t.nBlocked} value={t.ofN(r.blocked.length, r.ctl.length)} /> : null}
          <View testID="dmg-types" style={{ gap: 7 }}>
            <Tx bold>{t.au.dmg.title}</Tx>
            {(['Magical', 'Physical', 'Pure'] as const).map((k) => <Tx key={k} size={15}><Tx size={15} bold>{`${t.au.dmg.kinds[k]}: ${r.by[k].length || t.au.dmg.none}`}</Tx>{r.by[k].length ? `. ${r.by[k].map((x) => (ids.length > 1 ? `${x.a[lang]} (${x.h.name})` : x.a[lang])).join(', ')}` : ''}</Tx>)}
            <Tx size={13} color={c.dim}>{`${t.au.dmg.note}${r.by.Pure.length ? ` ${t.au.dmg.pure}` : ''}`}</Tx>
          </View>
          <Who label={t.nInv} x={r.inv} />
          <Who label={t.nEva} x={r.eva} />
        </Card>
      </Section>
    );
  };
  const reply = foes.length ? answers(team(foes)) : [];
  const page = useRef<any>(null), results = useRef<any>(null), toResults = () => { if (Platform.OS === 'web') results.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); else results.current?.measureLayout?.(page.current?.getInnerViewRef?.() ?? page.current, (_: number, y: number) => page.current?.scrollTo?.({ y, animated: true })); };
  /** The next empty place: when this side is full, the first one that isn't. */
  const next = ([side, 'foes', 'mates', 'me'] as const).find((x) => (x === 'foes' ? foes.length < 5 : x === 'mates' ? mates.length < 4 : !me)) ?? side;
  const left = 10 - taken.length, ready = foes.length > 0 && taken.length > foes.length, picks = !me && taken.length > 0;
  return (
    <ScrollView ref={page} keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols whole>
      <Full style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Head h={1} size={wide ? 36 : 30} style={{ flex: 1 }}>{taken.length && !wide ? fastText[lang].pick : w.title}</Head>
            {taken.length && CONNECTED ? <Chip label={t.cl.shareView} icon={<Icon d={PATHS.share} size={17} />} onPress={() => link.give(t.cl.shareDraft, `${site()}/draft${view}`)} /> : null}
            {taken.length ? <Pressable accessibilityRole="button" aria-expanded={asking} onPress={() => setAsking(!asking)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.reset}</Tx></Pressable> : null}
          </View>
          {link.done ? <Copied url={`${site()}/draft${view}`} /> : null}
        </View>
        {asking && taken.length ? <View testID="empty-ask" style={{ backgroundColor: c.raised, borderRadius: 14, padding: 14, gap: 10, maxWidth: 900 }}><Tx bold>{t.cs.draft.ask(taken.length)}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button label={t.cs.draft.yes} onPress={empty} /><Button tone="plain" label={t.cs.draft.no} onPress={() => setAsking(false)} /></View></View> : null}
        {cut ? <CutNote cut={cut} seen={seen} /> : null}
        {picks ? <TopPick rows={[...big, ...small]} foes={foes} pos={pos} ready={paired} open={open} /> : null}
        {was && !taken.length ? (
          <Card testID="was" style={{ gap: 10, maxWidth: 900 }}>
            {/* The one just emptied goes first. One from before it isn't lost either: it goes below. */}
            {[{ x: was, left: was.was }, ...(was.was ? [{ x: was.was, left: { ...was, was: undefined } }] : [])].map(({ x, left: other }, i) => (
              <View key={i} testID={i ? 'was-older' : 'was-last'} style={{ gap: 10 }}>
                <View style={{ gap: 2 }}><Tx bold>{`${i ? t.cs.draft.older(inDraft(x)) : cleared ? t.cs.draft.just(inDraft(x)) : t.ck.draft.was(inDraft(x))}.`}</Tx>{i ? null : <Tx size={14} color={c.dim}>{t.ck.draft.wasWhy}</Tx>}</View>
                <Wrap>{[...x.foes, ...x.mates, ...(x.me ? [x.me] : [])].flatMap((id) => { const h = heroById.get(id); return h ? [<Portrait key={id} hero={h} w={58} r={6} />] : []; })}</Wrap>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone={i ? 'plain' : 'main'} label={t.ck.draft.back} onPress={() => { setDraft({ ...NOBODY, ...x, was: other }); setCleared(false); setAdding(false); }} /><Button tone="plain" label={t.ck.draft.drop} onPress={() => { setDraft({ was: other }); if (!i) setCleared(false); }} /></View>
              </View>
            ))}
          </Card>
        ) : null}
        <View style={{ gap: 14, maxWidth: 900 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>{(['foes', 'mates', 'me'] as const).map((x) => <Pressable key={x} testID={`side-${x}`} accessibilityRole="button" {...chosen(side === x)} onPress={() => pickFor(x)} style={{ flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: side === x ? c.pick : c.raised }}><Tx bold size={15} color={side === x ? c.onPick : c.ink}>{`${t.pn.sides[x]} ${lists[x].length}/${LIMIT[x]}`}</Tx></Pressable>)}</View>
          <View style={wide ? { flexDirection: 'row', gap: 36 } : { gap: 10 }}>
            <View style={[{ flexDirection: 'row', gap: 6 }, wide && { flex: 1 }]}>{[0, 1, 2, 3, 4].map((i) => <Fragment key={i}>{slot('foes', i)}</Fragment>)}</View>
            <View style={[{ flexDirection: 'row', gap: 6 }, wide && { flex: 1 }]}>{[0, 1, 2, 3].map((i) => <Fragment key={i}>{slot('mates', i)}</Fragment>)}{slot('me', 0)}</View>
          </View>
          <View testID="ask-pos" style={{ gap: 6 }}>
            <Tx bold size={17}>{t.tc.draft.ask}</Tx><PosPick value={pos} any={my ? t.ro.draft.auto : t.tc.draft.any} onPick={(p) => setDraft({ pos: p })} real={real} />
            <Tx testID="ask-note" size={14} color={c.dim}>{my && real?.length ? t.ro.draft.real(my.name, real.map((p) => t.posName[p]).join(', ')) : pos ? t.cs.draft.chosen(t.posName[pos]) : t.tc.draft.askWhy}</Tx>
            {!pos && !my && roles.length && roles.length < 3 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{roles.map((p) => <Chip key={p} label={t.tc.draft.role(t.posName[p])} onPress={() => setDraft({ pos: p })} />)}</View> : null}
          </View>
          {taken.length ? null : <FivePicks tap={open} />}
          {left > 0 && !adding ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone={ready ? 'main' : 'plain'} label={`+ ${w.more[next]}`} onPress={() => pickFor(next)} />{ready ? <Button tone="plain" label={w.seePlan} onPress={toResults} /> : null}</View> : null}
        </View>
        <Tx size={14} color={c.dim}>{taken.length ? t.cl.draftHere : w.note}</Tx>
        {left > 0 && adding ? <View testID="chooser" style={{ gap: 10 }}><View style={s.between}><Head h={2} size={24} style={{ flex: 1 }}>{t.pn.tapNow[side]}</Head>{taken.length ? <Chip label={w.close} onPress={() => setAdding(false)} /> : null}</View><ChooseHero id="draft-search" taken={taken} onPick={add} placeholder={w.search} pos={side === 'me' ? pos : 0} /></View> : null}
      </Full>
      {taken.length && paired ? <Full><FivePicks tap={open} /></Full> : null}
      {taken.length ? <TeamHas /> : null}{taken.length ? <Danger /> : null}
      {paired || compare?.a ? <Full><OneOnOne mine={me ? [me] : (rows.length ? rows : usual).slice(0, 3).map((r) => r.id)} foes={foes} pos={me ? 0 : pos} preset={compare} /></Full> : null}
      {!picks || !paired ? null : <Full style={{ gap: 14 }}>
        {fav.length ? <View style={{ flexDirection: 'row' }}><Chip label={`★ ${t.me.mineOnly}`} on={only} onPress={() => setOnly(!only)} /></View> : null}
        {rows.length ? null : <NoData title={pool ? t.me.mineNone : t.draftNone} />}
        {/* Two lists with their own titles: one goes by points, the other by name. Under one title, the names read like an order that isn't there. */}
        {big.length ? <Section title={`${t.pl.pick.bestTitle} (${big.length})`} stamp={<Stamp />}><Higher big={big} small={small} /><Card testID="best" style={{ gap: 0, paddingVertical: 6 }}>{big.map((r) => <Fragment key={r.id}>{option(r)}</Fragment>)}</Card><Tx size={14} color={c.dim}>{`${t.pv.draft.order} ${counts} ${t.au.near} ${t.au.total}`}</Tx></Section> : null}
        {small.length ? <Section title={`${t.pv.draft.small} (${small.length})`} note={`${big.length ? '' : `${t.pv.draft.smallOnly} `}${t.pv.draft.smallNote(offOf(small.reduce((a, r) => (spread(snap, r) > spread(snap, a) ? r : a))))}${big.length ? '' : ` ${counts}`}`} stamp={big.length ? null : <View style={{ gap: 2 }}><Stamp /><Tx size={13} color={c.dim}>{t.au.total}</Tx></View>}><Card testID="few-from" style={{ gap: 0, paddingVertical: 6 }}>{small.map((r) => <Fragment key={r.id}>{option(r)}</Fragment>)}</Card></Section> : null}
        {rows.length ? <Rest all={pool ? best.all.filter((r) => fav.includes(r.id)) : best.all} shown={rows} most={MOST} /> : null}
      </Full>}
      {picks && usual.length ? <Section title={t.pl.pick.strong(pos ? t.posName[pos] : '')} note={`${pos ? t.pl.pick.strongRole(t.posName[pos], num(THIN.draft, lang)) : t.pl.pick.strongAll}${usualAll > usual.length ? ` ${t.cs.draft.top(usual.length, usualAll, pos ? t.posName[pos] : '')}` : ''}`} stamp={pos ? <RoleStamp pos={pos} /> : <Stamp />}><Card testID="strong" style={{ gap: 0, paddingVertical: 6 }}>{usual.map((x) => <HeroLine key={x.id} hero={heroById.get(x.id)!} pos={pos} onPress={() => open(x.id)} />)}</Card></Section> : null}
      <Full><View ref={results} style={{ gap: 24 }}>
        {left === 0 ? <Head testID="draft-full" size={26} color={c.good}>{w.full}</Head> : ready ? <Tx testID="draft-left" bold>{w.missing(left)}</Tx> : <Tx testID="plan-need" color={c.dim}>{taken.length ? w.planNeed(foes.length > 0, picks && best.list.length > 0) : t.draftStart}</Tx>}
        {!ready ? null : whole ? <><Goal {...both} /><Builds {...both} /></> : <Tx testID="plan-wait" color={c.dim}>{t.say.loadingAll}</Tx>}
      </View></Full>
      {!picks || !paired || !best.all.length ? null : (
        <>
          <Full><Section title={t.tc.draft.how}><Card testID="how-points" style={{ gap: 8, maxWidth: 900 }}>
            {[...t.ct.sumHow, t.pl.pick.thinHow(num(THIN.draft, lang), taken.length, num(THIN.draft * taken.length, lang)), ...(foes.length ? [t.me.teamNote] : []), t.tc.draft.lane].map((x) => <Tx key={x} size={14}>{x}</Tx>)}
            <Tx testID="who-is-out" size={14}>{t.pv.draft.out(heroes.length, taken.length, best.all.length, best.list.length, MIN.matchup, pos ? t.posName[pos] : '', best.all[0].known, best.list.some((r) => r.score <= 0))}</Tx>
          </Card></Section></Full>
          {enough.length > 16 ? <Section title={t.pl.pick.worstTitle} stamp={<Stamp />}><Card style={{ gap: 0, paddingVertical: 6 }}>{enough.slice(-4).reverse().map((r) => <Fragment key={r.id}>{option(r)}</Fragment>)}</Card></Section> : null}
        </>
      )}
      {foes.length ? <Read title={t.readFoe} ids={foes} /> : null}
      {reply.length ? (
        <Section title={t.answersTitle}>
          {reply.map((g) => (
            <Card key={g.purpose} testID={`reply-${g.purpose}`} style={{ gap: 6 }}>
              <View style={{ gap: 8 }}>{purposes[g.purpose].map((k) => <ItemName key={k} k={k} w={44} size={16} bold sub={g.purpose === 'reflect' ? t.au.reply.each[k] : names && items[k].en !== items[k].es ? items[k].en : undefined} />)}</View>
              <Tx testID="reply-why" size={14}>{t.au.reply.why[g.purpose]}</Tx>
              <Tx size={13} color={c.dim}>{t.because}</Tx>
              <View style={{ gap: 6 }}>{g.why.slice(0, 5).map((w) => <Cause key={`${w.h.id}${w.a.key}`} {...w} />)}{g.why.length > 5 ? <Tx size={13} color={c.dim}>{`+${g.why.length - 5}`}</Tx> : null}</View>
            </Card>
          ))}
        </Section>
      ) : null}
      {mates.length || me ? <Read title={t.readMates} ids={me ? [me, ...mates] : mates} /> : null}
    </Cols></ScrollView>
  );
}
