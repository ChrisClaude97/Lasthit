import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { noNeu, blankSwap, canTake, emptyBuild, hasBuild, LEAST, nextPoint, MAX_ITEMS, PHASES, swapProblem, type Build, type Phase } from '../creators';
import { ChooseHero } from '../ChooseHero';
import { DidYouMean, Nothing, SearchBox } from '../heroList';
import { nearest } from '../near';
import { mainRole, opens, viewOf } from '../pick';
import { MIN, START_GOLD } from '../config';
import { stepText } from '../stepText';
import { itemPlan, LATE } from '../stats';
import { useNav, useShown } from '../nav';
import { tiersOf, type Tier } from '../neutral';
import { heroById, items, useStore } from '../store';
import type { Hero, Lang } from '../types';
import { Ladder } from '../Ladder';
import { ladders } from '../ladderText';
import { coreOf, dataBuild, often, withKit } from './fromData';
import { Rules, RulesLine } from './Rules';
import { ItemArt, Point, Portrait, PosChip, StatsName, Wrap } from '../art';
import { TalentTree, type Branch } from '../TalentTree';
import { c, Card, Chip, clock, day, fold, moment, num, s, Section, Tx } from '../ui';
import { say } from '../toast';
import { ApiError, stale, useLoad, useServer, type Guide, type Quota } from './api';
import { draftKey, FIRST_KEY, goodBuild, linksKey, readDraft, readLinks, sameDraft, written, type Draft } from './draft';
import { AghsEditor } from './Aghs';
import { NeutralEditor } from './Neutral';
import Preview from './Preview';
import { SwapsEditor } from './Swaps';
import { Button, Check, Fail, Field, Page, Status, Twice, useSend } from './parts';

function Order({ hero, build, set }: { hero: Hero; build: Build; set: (b: Build) => void }) {
  const { t, lang } = useStore(), next = nextPoint(hero, build.order), whole = next === null, keys = [...'QWERS'].filter((k) => hero.ab.some((a) => a.key === k) || k === 'S');
  return (
    <View style={{ gap: 10 }}>
      <Tx bold>{t.cr.skillOrder}</Tx>
      <Ladder hero={hero} by="editor" order={build.order} size={34} />
      <Tx size={14} bold>{whole ? ladders[lang].done : t.cr.nextPoint(next)}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {whole ? null : keys.map((k) => {
          const ok = canTake(hero, build.order, k);
          return <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === 'S' ? t.stats : `${k}: ${hero.ab.find((a) => a.key === k)![lang]}`} aria-disabled={!ok} disabled={!ok} onPress={() => set({ ...build, order: build.order + k })} style={{ opacity: ok ? 1 : 0.25 }}><Point hero={hero} k={k} size={48} /></Pressable>;
        })}
        {build.order ? <Button tone="plain" label={t.cr.undo} onPress={() => set({ ...build, order: build.order.slice(0, -1) })} /> : null}
      </View>
      {whole ? null : <Wrap><StatsName color={c.dim}>{t.stats}</StatsName></Wrap>}
    </View>
  );
}
function Items({ hero, pos, phase, build, set }: { hero: Hero; pos: number; phase: Phase; build: Build; set: (b: Build) => void }) {
  const { t, lang, snap } = useStore(), [open, setOpen] = useState(false), [q, setQ] = useState(''), list = build.items[phase], role = pos || mainRole(snap, hero.id), sum = list.reduce((a, k) => a + (items[k]?.c ?? 0), 0), put = (next: string[]) => set({ ...build, items: { ...build.items, [phase]: next } });
  // Before anybody types, what players of this hero buy at that moment. A box with nothing under it looked broken.
  const { found, usual, close, none } = useMemo(() => {
    const all = Object.entries(items), typed = fold(q); if (typed) { const l = all.filter(([, x]) => fold(x.es).includes(typed) || fold(x.en).includes(typed)); return { found: (l.length ? l : nearest(q, all, ([, x]) => [x.es, x.en])).slice(0, 12), usual: 0, close: !l.length, none: false }; }
    const plan = itemPlan(viewOf(snap, hero.id, opens(snap, hero.id), role), items), l = plan ? { start: plan.start, early: [...withKit(plan), ...plan.flex], core: [...coreOf(plan), ...plan.flex], late: often(plan.tail) }[phase] : [];
    return { found: l.filter((x) => items[x.k] && (phase === 'start' || !list.includes(x.k))).slice(0, 12).map((x) => [x.k, items[x.k]] as const), usual: plan?.n ?? 0, close: false, none: phase === 'late' && !l.length };
  }, [q, list, phase, snap, hero, role]);
  return (
    <View style={{ gap: 8 }}>
      <Tx bold>{t.cr.phase[phase]}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map((k, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={t.cr.remove(items[k][lang])} onPress={() => put(list.filter((_, j) => j !== i))} style={[s.chip, { backgroundColor: c.raised, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 9 }]}><ItemArt k={k} w={36} /><Tx size={15}>{`${items[k][lang]}  ×`}</Tx></Pressable>)}
        {list.length < MAX_ITEMS ? <Chip label={t.cr.addItem} on={open} onPress={() => setOpen(!open)} /> : null}
      </View>
      {phase === 'start' && list.length ? <Tx testID="start-sum" size={14} color={sum > START_GOLD ? c.bad : c.dim} {...(sum > START_GOLD ? { accessibilityRole: 'alert' as const } : {})}>{sum > START_GOLD ? stepText[lang].over(num(sum, lang), num(START_GOLD, lang)) : stepText[lang].gold(num(sum, lang), num(START_GOLD, lang))}</Tx> : null}
      {open && list.length < MAX_ITEMS ? <View style={{ gap: 8 }}><SearchBox id={`item-${phase}`} value={q} onChange={setQ} placeholder={t.cr.itemSearch} />{q.trim() ? close && found.length ? <DidYouMean list={found.map(([, x]) => x[lang])} /> : found.length ? null : <Nothing text={t.cr.itemNone(q.trim())} clear={() => setQ('')} /> : found.length ? <Tx size={14} color={c.dim}>{t.cr.itemUsual(role ? `${hero.name} ${t.posName[role]}` : hero.name, num(usual, lang))}</Tx> : none ? <Tx testID="late-nothing" size={14} color={c.dim}>{t.cr.lateNone(role ? `${hero.name} ${t.posName[role]}` : hero.name, clock(LATE), MIN.item)}</Tx> : null}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{found.map(([k, x]) => <Chip key={k} label={x[lang]} icon={<ItemArt k={k} w={34} />} onPress={() => { put([...list, k]); setQ(''); }} />)}</View></View> : null}
    </View>
  );
}
const EMPTY = (lang: Lang, hero = 0): Omit<Draft, 'at'> => ({ hero, pos: 0, title: '', body: '', videos: [''], build: emptyBuild(), lang });
const facts = (tiers: Tier[]) => ({ heroes: [...heroById.values()], items, tiers }), remove = (key: string) => AsyncStorage.removeItem(key).catch(() => {});
/** Drafts written or opened in this visit. One from another visit could be somebody else's on a shared device, so its content waits for a yes. A page that loads again in the same browser tab is still the same visit. */
const visit = new Set<string>(), MARK = 'lh.here.';
const here = {
  add: (k: string) => { visit.add(k); try { sessionStorage.setItem(MARK + k, '1'); } catch { /* Only the web has it. */ } },
  has: (k: string) => { if (visit.has(k)) return true; try { return sessionStorage.getItem(MARK + k) === '1'; } catch { return false; } },
};
/** Today's guides are already out, or today's changes used up: which ones, and when the next one can go. */
function Full({ q }: { q: Quota }) {
  const { t, lang } = useStore(), { go } = useNav(), when = moment(q.again, lang), day = q.why === 'limitGuides', edits = q.why === 'limitEdits';
  return (
    <Card testID="day-full" style={{ gap: 10, borderLeftWidth: 4, borderLeftColor: c.hot }}>
      <Tx bold size={18}>{edits ? t.say.editsFull : day ? t.say.dayFull(q.max) : t.say.postsFull}</Tx><Tx>{edits ? t.say.editsFullWhy(when) : day ? t.say.dayFullWhy(q.max, when) : t.say.postsFullWhy(when)}</Tx>
      {q.list.length && !edits ? <View style={{ gap: 4 }}><Tx size={14} color={c.dim}>{t.say.dayList}</Tx>{q.list.map((g) => <Pressable key={g.id} accessibilityRole="button" onPress={() => go({ k: 'guide', id: g.id })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{`${heroById.get(g.hero)?.name ?? ''}: ${g.title}`}</Tx></Pressable>)}</View> : null}
    </Card>
  );
}
export default function Write({ id, hero: start }: { id?: number; hero?: number }) {
  const { t, lang, snap, notes, status: live } = useStore(), tiers = tiersOf(notes), { call, me, state } = useServer(), { settle, go } = useNav(), { run, busy, fail, errorOf, setFail } = useSend(), { data: old, error, load } = useLoad<Guide>(id ? `/api/guides/${id}` : null);
  const [d, setD] = useState(() => EMPTY(lang, start)), [checked, setChecked] = useState(false), [ready, setReady] = useState(false), [back, setBack] = useState<number | null>(null), [other, setOther] = useState<Draft | null>(null), [gate, setGate] = useState<Draft | null>(null), [kept, setKept] = useState(false), [look, setLook] = useState(false);
  /** They wanted to publish without an account: as soon as they are in and back here, it goes out. Coming back without one forgets it. */
  const wants = useRef(false), out = useRef<() => void>(() => {}), shown = useShown();
  useEffect(() => { if (!shown || !wants.current) return; wants.current = false; if (me && ready) out.current(); }, [shown, me?.name, ready]);
  const base = useRef(d), put = useCallback((x: Partial<Draft>) => setD((v) => ({ ...v, ...x })), []), { hero: heroId, pos, title, body, videos, build, lang: guideLang } = d;
  // Whether today still has room is said before anybody writes, not after. Without an answer from the server the page works the same.
  const [quota, setQuota] = useState<Quota | null>(null), ask = useCallback(() => { if (me) call<Quota>('GET', '/api/quota').then((x) => setQuota(id ? { ...x, why: x.edits ?? null } : x), () => {}); else setQuota(null); }, [id, me?.name, call]); useEffect(ask, [ask]);
  const user = me?.name, key = draftKey(user, id), young = !!me?.linksFrom;
  // The guide as it is published, or a blank page. Then, on top, what was written here and never published.
  useEffect(() => {
    if (ready || state === 'wait' || (id && !old)) return; let gone = false;
    (async () => {
      const from = old ? { hero: old.hero, pos: old.pos, title: old.title, body: old.body, videos: old.videos.length ? old.videos.map((v) => v.url) : [''], build: goodBuild(old.build, heroById.get(old.hero), items, tiers), lang: old.lang } : EMPTY(lang, start);
      const read = (k: string) => AsyncStorage.getItem(k).catch(() => null);
      let saved = readDraft(await read(key), facts(tiers)); if (!saved && !id) { saved = readDraft(await read(FIRST_KEY), facts(tiers)); if (saved) await AsyncStorage.setItem(key, JSON.stringify(saved)).then(() => remove(FIRST_KEY), () => {}); }
      const links = id && !old!.videos.length ? readLinks(await read(linksKey(user, id))) : [];
      if (gone) return;
      if (links.length) from.videos = links;
      base.current = from;
      if (saved && old && (saved.at <= old.upd * 1000 || sameDraft(saved, from))) { remove(key); saved = null; }
      if (saved && !id && !user && !here.has(key)) { setD(from); setGate(saved); }
      else if (saved && !id && start && saved.hero && saved.hero !== start) { setD(from); setOther(saved); }
      else if (saved) { const { at, ...x } = saved; setD({ ...x, hero: x.hero || from.hero }); setBack(at || Date.now()); }
      else setD(from);
      setReady(true);
    })();
    return () => { gone = true; };
  }, [old, ready, id, start, state, key]);
  // Who they are can arrive after the page: signing in here, or a connection that comes back. What is written stays, now under their name.
  const owner = useRef(key);
  useEffect(() => {
    if (owner.current === key) return; const before = owner.current; owner.current = key; if (!ready) return;
    if (written(d) && !sameDraft(d, base.current)) { if (before === draftKey(undefined, id)) remove(before); } else { setBack(null); setGate(null); setReady(false); }
  }, [key]);
  // What you were writing survives leaving the page or closing the app. Each account and each guide has its own draft.
  useEffect(() => {
    if (!ready || other || gate || busy) return; if (!written(d) || sameDraft(d, base.current)) { setKept(false); return; }
    const x = setTimeout(() => { here.add(key); AsyncStorage.setItem(key, JSON.stringify({ ...d, at: Date.now() })).then(() => setKept(true), () => { setKept(false); say(t.say.draftFail, true); }); }, 500); return () => clearTimeout(x);
  }, [ready, other, gate, busy, d, key]);
  useEffect(() => { if (fail?.field) say(fail.text, true); }, [fail]);
  const hero = heroById.get(heroId), data = useMemo(() => { const h = heroById.get(heroId); return h ? dataBuild(snap, h, items, pos, tiers) : null; }, [snap, heroId, pos, tiers]);
  if (!ready) return <Page wide="read" title={id ? t.cr.writeEdit : t.cr.writeNew}><Status error={error} retry={load} /></Page>;
  const when = (at: number) => `${day(at / 1000, lang)}, ${new Date(at).toLocaleTimeString(lang === 'es' ? 'es' : 'en', { hour: '2-digit', minute: '2-digit' })}`;
  const drop = async () => { await remove(key); setD(base.current); setBack(null); setKept(false); setFail(null); say(t.say.draftGone); };
  /** How many letters there are and how many it takes, while there aren't enough. */
  const few = (k: keyof typeof LEAST, x: string, always = true) => { const n = x.trim().length; return n < LEAST[k] && (always || n) ? t.cr.left(n, LEAST[k]) : undefined; };
  const shortOf = (k: keyof typeof LEAST, x: string) => { const n = x.trim().length; return fail?.code !== 'short' || fail.field !== k ? errorOf(k) : n < LEAST[k] ? t.cr.leftErr(n, LEAST[k]) : null; };
  const send = async () => {
    if (!hero) return setFail({ code: 'hero', text: t.cr.err.hero, field: 'hero', more: {} });
    if (!pos) return setFail({ code: 'pos', text: t.cr.err.pos, field: 'pos', more: {} });
    const swaps = (build.swaps ?? []).filter((x) => !blankSwap(x)), odd = swapProblem(hero, swaps, items, [...heroById.values()]); if (odd) return setFail({ code: `swap_${odd}`, text: t.cr.err[`swap_${odd}`], field: 'swaps', more: {} });
    // What the server would refuse is said here, with how much is missing, and before anybody makes an account for it.
    for (const [field, x, least] of [['title', title, LEAST.title], ['body', body, LEAST.body]] as const) if (x.trim().length < least) return setFail({ code: 'short', text: t.cr.leftErr(x.trim().length, least), field, more: {} });
    if (!me) {
      wants.current = true; return go({ k: 'account', join: true, act: true, hero: heroId });
    }
    const links = videos.map((v) => v.trim()).filter(Boolean), mine = (old?.videos ?? []).map((v) => v.url), wait = young && links.some((v) => !mine.includes(v));
    const done = await run(async () => {
      const go = () => call<{ id: number; state: string }>(id ? 'PUT' : 'POST', id ? `/api/guides/${id}` : '/api/guides', { hero: heroId, pos, title, body, videos: wait ? mine.filter((v) => links.includes(v)) : links, build, lang: guideLang, checked });
      // The connection can drop after the guide was saved. Then it is among today's guides, and asking once more brings that same guide, never a copy.
      const x = await go().catch(async (e) => {
        if (id || !(e instanceof ApiError) || e.code !== 'net') throw e;
        const q = await call<Quota>('GET', '/api/quota').catch(() => null); if (!q?.list.some((g) => g.hero === heroId && g.title === title.trim())) throw e; return go();
      });
      if (!x.id) throw new ApiError('server'); return x;
    });
    if (!done) { ask(); return; }
    await remove(key); if (wait) await AsyncStorage.setItem(linksKey(user, done.id), JSON.stringify(links)).catch(() => say(t.say.draftFail, true)); else await remove(linksKey(user, done.id));
    const review = done.state === 'review'; say(`${id ? (review ? t.say.savedReview : t.say.saved) : review ? t.say.publishedReview : t.say.published}${wait ? ` ${t.say.linksKept(links.length, day(me!.linksFrom!, lang))}` : ''}`);
    stale(`/api/guides/${done.id}`); settle({ k: 'guide', id: done.id });
  };
  out.current = send;
  if (gate) return (
    <Page wide="read" title={t.cr.writeNew}>
      <Card testID="draft-gate" style={{ gap: 14, borderLeftWidth: 4, borderLeftColor: c.hot }}><Tx bold size={18}>{t.cl.gate.title}</Tx><Tx>{t.cl.gate.text(when(gate.at))}</Tx><Tx size={14} color={c.dim}>{t.cl.gate.note}</Tx>{me ? null : <Tx testID="needs-account" size={14}>{t.au.maker.needs}</Tx>}
        <Button label={t.cl.gate.mine} onPress={() => { const { at, ...x } = gate; here.add(key); setD({ ...x, hero: x.hero || base.current.hero }); setBack(at || Date.now()); setGate(null); }} /><Twice label={t.cl.gate.fresh} onPress={() => { remove(key); setGate(null); say(t.say.draftGone); }} /></Card>
    </Page>
  );
  if (other) return (
    <Page wide="read" title={t.cr.writeNew}>
      <Card style={{ gap: 14 }}><Tx bold size={18}>{t.say.draftOther}</Tx><Tx>{t.say.draftOtherText(heroById.get(other.hero)?.name ?? '', other.title, when(other.at))}</Tx><Tx size={14} color={c.dim}>{t.say.draftOtherNote}</Tx>
        <Button label={t.say.draftGo} onPress={() => { const { at, ...x } = other; setD(x); setBack(at); setOther(null); }} /><Twice label={t.say.draftNew} onPress={() => { remove(key); setOther(null); say(t.say.draftGone); }} /></Card>
    </Page>
  );
  const label = busy ? t.cr.sending : id ? t.cr.saveChanges : quota?.why ? t.say.notYet : me ? t.cr.publishNow : t.cr.publishIn;
  if (look && hero) return <Preview hero={hero} d={d} back={() => setLook(false)}><RulesLine /><Button label={label} busy={busy} disabled={!!quota?.why} onPress={() => { setLook(false); send(); }} /></Preview>;
  return (
    <Page wide="read" title={id ? t.cr.writeEdit : t.cr.writeNew}>
      {!me && state !== 'wait' ? <Tx testID="try-note" color={c.dim}>{t.cr.tryNote}</Tx> : null}
      {!me && state !== 'wait' ? <Rules /> : null}
      {quota?.why ? <Full q={quota} /> : null}
      {back ? <Card style={{ gap: 10 }}><Tx testID="draft-back" bold>{id ? t.say.draftEdit(when(back)) : t.say.draftBack(when(back))}</Tx><Twice label={id ? t.say.draftDiscard : t.say.draftDelete} onPress={drop} /></Card> : null}
      <Section title={t.cr.hero}>
        {hero ? <View style={s.line}><Portrait hero={hero} w={96} /><Tx bold size={18} style={{ flex: 1 }}>{hero.name}</Tx><Button tone="plain" label={t.cr.change} onPress={() => { put({ hero: 0, build: emptyBuild() }); }} /></View>
          : <ChooseHero id="write-hero" onPick={(x) => { put({ hero: x }); setFail(null); }} />}
        <Fail text={errorOf('hero')} />
      </Section>
      <Section title={t.cr.pickRole}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={pos === p} onPress={() => { put({ pos: p }); if (fail?.field === 'pos') setFail(null); }} />)}</View><Fail text={errorOf('pos')} /></Section>
      <Field label={t.cr.guideTitle} value={title} onChangeText={(x) => put({ title: x })} maxLength={80} placeholder={t.cr.titleHint} note={few('title', title, false)} error={shortOf('title', title)} />
      <Field label={t.cr.body} value={body} onChangeText={(x) => put({ body: x })} maxLength={6000} multiline note={[t.cr.bodyHint, few('body', body)].filter(Boolean).join(' ')} style={{ minHeight: 220 }} error={shortOf('body', body)} />
      <Section title={t.cr.videoLinks} note={young ? t.say.prepare(day(me!.linksFrom!, lang)) : me ? undefined : t.cr.videosWhen}>
        {videos.map((v, i) => <Field key={i} label={`${t.cr.videoHint} (${i + 1})`} value={v} onChangeText={(x) => put({ videos: videos.map((y, j) => (j === i ? x : y)) })} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={300} error={fail?.field === 'videos' && (fail.at ?? i) === i ? fail.text : null} />)}
        {videos.length >= 4 ? null : <Button tone="plain" label={t.cr.addVideo} onPress={() => put({ videos: [...videos, ''] })} />}
      </Section>
      {hero ? (
        <Section title={t.cr.buildOpt} note={build.base ? t.cl.base.note : t.cr.buildNote}>
          {ready && data ? <Card testID="from-data" style={{ gap: 10 }}><Tx>{build.base ? t.cl.base.done(num(data.n, lang), t.who[data.side], `${hero.name} ${t.posName[data.pos]}`) : t.cl.base.offer(num(data.n, lang), t.who[data.side], `${hero.name} ${t.posName[data.pos]}`)}</Tx>{build.base ? null : hasBuild(build) ? <Twice label={t.cl.base.over} onPress={() => put({ build: { ...data.build, swaps: build.swaps, aghs: build.aghs ?? data.build.aghs, ...(noNeu(build.neu) ? {} : { neu: build.neu }) } })} /> : <Button tone="plain" label={t.cl.base.go} onPress={() => put({ build: { ...data.build, swaps: build.swaps, aghs: build.aghs ?? data.build.aghs, ...(noNeu(build.neu) ? {} : { neu: build.neu }) } })} />}</Card> : null}
          <Card style={{ gap: 22 }}>
            <Order hero={hero} build={build} set={(b) => put({ build: b })} />
            <View style={{ gap: 12 }}>
              <Tx bold>{t.talTree}</Tx>
              <TalentTree hero={hero} levels={hero.tal.map((tier, i) => ({ level: 10 + 5 * i, pair: tier.map((x, side) => { const on = build.tal[i] === side; return { id: x.id, en: x.en, name: x[lang], icon: x.icon, on, press: () => put({ build: { ...build, tal: build.tal.map((y, j) => (j === i ? (on ? null : (side as 0 | 1)) : y)) } }) }; }) as [Branch, Branch] }))} />
            </View>
            {PHASES.map((p) => <Items key={p} hero={hero} pos={pos} phase={p} build={build} set={(b) => put({ build: b })} />)}
          </Card>
          <Fail text={errorOf('build')} />
        </Section>
      ) : null}
      {hero ? <AghsEditor hero={hero} pos={pos} build={build} set={(b) => put({ build: b })} /> : null}
      {hero ? <NeutralEditor hero={hero} pos={pos} build={build} set={(b) => { put({ build: b }); if (fail?.field === 'neu') setFail(null); }} error={errorOf('neu')} /> : null}
      {hero ? <SwapsEditor hero={hero} pos={pos} build={build} set={(b) => { put({ build: b }); if (fail?.field === 'swaps') setFail(null); }} error={errorOf('swaps')} /> : null}
      <Section title={t.cr.guideLang}><View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Español" on={guideLang === 'es'} onPress={() => put({ lang: 'es' })} /><Chip label="English" on={guideLang === 'en'} onPress={() => put({ lang: 'en' })} /></View></Section>
      {old?.old ? <Check label={t.cr.checked(live.live.latest)} on={checked} onPress={() => setChecked(!checked)} /> : null}
      {me ? <Card style={{ gap: 6 }}><Tx bold>{t.cr.rulesTitle}</Tx>{t.cr.rulesList.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</Card> : null}
      <Fail text={fail?.text} />
      <RulesLine />
      <View style={{ gap: 10 }}><Button tone="plain" label={t.cr.look} onPress={() => (hero ? setLook(true) : setFail({ code: 'hero', text: t.cr.lookPick, field: 'hero', more: {} }))} /><Button label={label} busy={busy} disabled={!!quota?.why} onPress={send} /></View>
      {kept ? <View style={{ gap: 10 }}><Tx testID="draft-kept" size={14} color={c.dim} style={{ textAlign: 'center' }}>{me ? t.say.draftKept : t.cl.gate.kept}</Tx>{back ? null : <Twice label={id ? t.say.draftDiscard : t.say.draftDelete} onPress={drop} />}</View> : null}
    </Page>
  );
}
