import { memo, useCallback, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, Skill } from '../art';
import { Button, Field, INK, Twice } from '../creators/parts';
import { heroById, items, useStore } from '../store';
import { mmss, nameOf, spanOf, useMatch, useNow, what } from '../timer';
import { AEGIS, alive, clockFault, coming, glyphs, leadOf, LONGEST, PATCH, readClock, roshanBack, TORMENTOR, type Match, type Thing } from '../timings';
import { newer } from '../download';
import { keyName, type Act } from '../scan/keys';
import { move } from '../scan/order';
import { useScan } from '../scan/scan';
import { say } from '../toast';
import type { Hero } from '../types';
import { c, Card, Chip, Head, num, s, Tx } from '../ui';
import { bigOf, BOUGHT, KEYS, levels, marksOf, sooner, span, stateOf, tapOf, type Key, type Mark } from './live';

export const TONE: Record<Thing, string> = { roshan: '#C9A6FF', tormentor: '#8FB8FF', power: '#3CCBFF', bounty: '#FFB98A', wisdom: '#A98BFF', water: '#8FE3F0', stack: '#9DB0DC' };
/** How long a button shines after something came back. */
const SHINE = 20;
/** `not`: it isn't on the map, so there is nothing to mark. Green is only for a power the enemy doesn't have. */
type Look = 'idle' | 'away' | 'may' | 'new' | 'back' | 'not';
const LOOK: Record<Look, { bg: string; ink: string; edge: string }> = {
  idle: { bg: c.raised, ink: c.ink, edge: c.line }, away: { bg: c.goodBack, ink: c.good, edge: c.goodLine }, may: { bg: c.all, ink: c.onAll, edge: c.all }, new: { bg: c.alarm, ink: c.onAlarm, edge: c.alarm }, back: { bg: c.raised, ink: c.ink, edge: c.alarm }, not: { bg: c.card, ink: c.dim, edge: c.line },
};
/** One big button: a picture, and over it the countdown. */
function Big({ look, icon, time, label, sub, a11y, onPress, off, tall, testID }: { look: Look; icon?: ReactNode; time?: string | null; label: string; sub?: string; a11y: string; onPress: () => void; off?: boolean; tall: number; testID: string }) {
  const k = LOOK[look];
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={a11y} aria-disabled={!!off} disabled={off} onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minHeight: tall, borderRadius: 14, borderWidth: 1.5, borderColor: k.edge, backgroundColor: k.bg, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 1, opacity: pressed ? 0.6 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      {time ? <Head testID={`${testID}-time`} size={Math.round(tall * 0.42)} color={k.ink} style={{ fontVariant: ['tabular-nums'] }}>{time}</Head> : icon}
      <Tx fixed size={13} bold numberOfLines={2} color={k.ink} style={{ textAlign: 'center', lineHeight: 16 }}>{label}</Tx>
      {sub ? <Tx size={13} numberOfLines={1} color={k.ink} style={{ textAlign: 'center' }}>{sub}</Tx> : null}
    </Pressable>
  );
}
/** What one enemy has used. Only this button is drawn again when its second changes. */
function Used({ hero, k, n, tall }: { hero: Hero; k: Key; n: number; tall: number }) {
  const { t, lang } = useStore(), { match, tap } = useMatch(), a = k === 'ult' ? bigOf(hero) : null, bind = useScan().keys.b[`${n}${k}` as Act], mark = tapOf(match?.taps ?? [], hero.id, k), wait = match ? spanOf(match, { id: hero.id, k }) : null, p = t.pn;
  const [look, left] = useNow(match, (now) => { const x = stateOf(mark, wait, now); return !x ? 'idle|' : x.is === 'back' ? `${now - mark!.at - wait![1] < SHINE ? 'new' : 'back'}|` : `${x.is}|${mmss(Math.ceil(x.left))}`; }).split('|') as [Look, string];
  const name = k === 'ult' ? a?.[lang] ?? '' : k === 'bkb' ? p.bkb : p.back, under = look === 'may' ? p.may : look === 'new' ? p.returned : look === 'back' ? p.ready : name;
  if (k === 'ult' && !a) return <View style={{ flex: 1, minHeight: tall, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, alignItems: 'center', justifyContent: 'center', padding: 4 }}><Tx size={13} color={c.dim} style={{ textAlign: 'center' }}>{p.noBig}</Tx></View>;
  const size = Math.round(tall * 0.48), icon = k === 'ult' ? <Skill a={a!} size={size} bare /> : k === 'bkb' ? <ItemArt k="black_king_bar" w={Math.round(size * 1.3)} /> : <Coin size={size} />;
  return <Big testID={`used-${hero.key}-${k}`} tall={tall} look={look} icon={icon} time={left || null} label={under} sub={bind ? keyName(bind, lang) : undefined} a11y={p.a11y(name, hero.name, look === 'idle' ? p.idle : look === 'away' ? `${p.away}, ${left}` : look === 'may' ? p.may : p.ready)} onPress={() => (match ? tap(hero.id, k) : say(p.first))} />;
}
/** Our own drawing: Valve has no picture for the buyback. */
const Coin = ({ size }: { size: number }) => <View aria-hidden style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#E9C46A', borderWidth: Math.max(2, size / 12), borderColor: '#B98A22', alignItems: 'center', justifyContent: 'center' }}><Head size={size * 0.62} color="#4A3405">$</Head></View>;
const Enemy = memo(function Enemy({ id, n: seat, tall, onSeat }: { id: number; n: number; tall: number; onSeat: (id: number) => void }) {
  const { t } = useStore(), { match, level } = useMatch(), hero = heroById.get(id); if (!hero) return null;
  const n = levels(hero), lv = match?.lv?.[id] ?? 0, w = Math.round(tall * 0.8);
  const face = <><Portrait hero={hero} w={w} square r={12} />{n > 1 ? <Tx size={13} bold color={lv ? c.ink : c.dim}>{t.pn.level(lv)}</Tx> : null}</>, box = { width: w, minHeight: tall, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 2 };
  return (
    <View testID="enemy" style={{ flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>
      <Pressable testID={`seat-${hero.key}`} accessibilityRole="button" accessibilityLabel={t.ky.seat(hero.name, seat)} onPress={() => onSeat(id)} style={({ pressed }) => ({ width: 30, minHeight: tall, borderRadius: 10, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Head size={24} color={c.dim}>{seat}</Head></Pressable>
      {n > 1 ? <Pressable testID={`level-${hero.key}`} accessibilityRole="button" accessibilityLabel={t.pn.levelA11y(hero.name, lv)} onPress={() => (match ? level(id, (lv + 1) % 4) : say(t.pn.first))} style={box}>{face}</Pressable> : <View accessible accessibilityLabel={hero.name} style={box}>{face}</View>}
      {KEYS.map((k) => <Used key={k} hero={hero} k={k} n={seat} tall={tall} />)}
    </View>
  );
});
export function Enemies({ tall, toDraft }: { tall: number; toDraft: () => void }) {
  const { t, foes, setDraft } = useStore(), { match } = useMatch(), { list, keys, state } = useScan(), [open, setOpen] = useState(0), who = list.find((x) => x.id === open);
  const seat = useCallback((id: number) => setOpen((o) => (o === id ? 0 : id)), []);
  if (!foes.length) return state === 'none' || state === 'on' ? null : <Card style={{ gap: 12 }}><Tx>{t.pn.noFoes}</Tx><Button label={t.pn.toDraft} onPress={toDraft} /></Card>;
  return <View style={{ gap: 8 }}>{match ? <Tx testID="foes-note" size={14} color={c.dim}>{t.pn.foesNote}</Tx> : null}{list.map((x) => <View key={x.id} style={{ gap: 8 }}><Enemy id={x.id} n={x.n} tall={tall} onSeat={seat} />{who?.id === x.id && !keys.bar ? <View testID="seats" style={{ gap: 6 }}><Tx size={14} bold>{t.ky.seatTo(heroById.get(x.id)?.name ?? '')}</Tx><View style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3, 4, 5].map((n) => <View key={n} style={{ flex: 1 }}><Chip label={String(n)} on={n === x.n} onPress={() => { setDraft({ seat: move(list, x.id, n) }); setOpen(0); }} /></View>)}</View></View> : null}</View>)}</View>;
}
/** What each one leaves when it falls: a picture says more than a dot of color. */
const DROPS = { roshan: 'aegis', tormentor: 'aghanims_shard' } as const;
function Boss({ k, tall }: { k: 'roshan' | 'tormentor'; tall: number }) {
  const { t } = useStore(), { match, fell } = useMatch(), p = t.pn;
  const [look, left, note] = useNow(match, (now) => {
    // Before the match it says what there is at 0:00, not two buttons that look the same: Roshan is there and the Tormentor isn't yet.
    const m = match; if (!m) return k === 'roshan' ? `idle||${p.alive}` : `not||${p.from(mmss(TORMENTOR.first))}`; const up = alive(m, k, now), n = m[k].length, last = m[k][n - 1];
    if (up) return `idle||${p.alive}`; if (up === null) return `may|${mmss(Math.ceil(last + roshanBack(n)[1] - now))}|${p.mayBe}`;
    const at = n ? last + (k === 'roshan' ? roshanBack(n)[0] : TORMENTOR.again) : TORMENTOR.first; return `not|${mmss(Math.ceil(at - now))}|${!n ? p.from(mmss(at)) : k === 'roshan' ? p.between(mmss(at), mmss(last + roshanBack(n)[1])) : p.backAt(mmss(at))}`;
  }).split('|') as [Look, string, string];
  const name = p[k];
  return <Big testID={`boss-${k}`} tall={tall} look={look} time={left || null} icon={<View style={{ borderRadius: 7, borderWidth: 2, borderColor: TONE[k] }}><ItemArt k={DROPS[k]} w={40} name={name} /></View>} label={look === 'not' ? t.gr.things[k] : name} sub={note} a11y={`${look === 'not' ? t.gr.things[k] : name}. ${look === 'not' && left ? `${note}. ${p.left(left)}` : note || left}`} off={look === 'not'} onPress={() => (match ? fell(k) : say(p.first))} />;
}
/** The enemy fortification: how many uses are left by the ones the player saw. */
function Glyph({ tall }: { tall: number }) {
  const { t } = useStore(), { match, fell } = useMatch(), p = t.pn, [left, back] = useNow(match, (now) => { const g = match?.glyph?.length ? glyphs(match.glyph, now) : null; return g && g.back !== null ? `${g.left}|${mmss(Math.ceil(g.back - now))}` : '2|'; }).split('|');
  return <Big testID="boss-glyph" tall={tall} look={left === '0' ? 'away' : 'idle'} time={back || null} icon={<Head size={26} color="#63B8FF">{left}</Head>} label={p.glyph} sub={p.glyphs(Number(left))} a11y={`${p.glyph}. ${p.glyphs(Number(left))}`} off={left === '0'} onPress={() => (match ? fell('glyph') : say(p.first))} />;
}
/** Everybody whose portrait is known, to say who took the Aegis, and the ultimates of the allies: only what the player saw. */
function Aegis() {
  const { t, foes, mates, me } = useStore(), { match, holds } = useMatch(), n = match?.roshan.length ?? 0, on = useNow(match, (now) => !!match && n > 0 && now - match.roshan[n - 1] < AEGIS), ids = [...(me ? [me] : []), ...mates, ...foes]; if (!on || !ids.length) return null;
  return <Card testID="aegis" style={{ gap: 8 }}><Tx bold>{t.pn.aegis}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ids.map((id) => { const h = heroById.get(id), has = match?.holder?.n === n && match.holder.id === id; return h ? <Pressable key={id} testID="aegis-hero" accessibilityRole="button" accessibilityLabel={h.name} aria-pressed={has} onPress={() => holds(id)} style={({ pressed }) => ({ borderRadius: 10, borderWidth: 3, borderColor: has ? c.hot : 'transparent', opacity: pressed ? 0.6 : 1 })}><Portrait hero={h} w={52} square r={8} /></Pressable> : null; })}</View><Tx size={14} color={c.dim}>{t.pn.aegisNote}</Tx></Card>;
}
function Allies({ tall }: { tall: number }) {
  const { t, mates } = useStore(), { match } = useMatch(), l = mates.flatMap((id) => heroById.get(id) ?? []).filter((h) => bigOf(h)); if (!match || !l.length) return null;
  return <View testID="allies" style={{ gap: 6 }}><Tx bold>{t.pn.allies}</Tx><View style={{ flexDirection: 'row', gap: 8 }}>{l.map((h) => <View key={h.id} style={{ flex: 1, gap: 4, alignItems: 'stretch' }}><Tx fixed size={13} numberOfLines={1} style={{ textAlign: 'center' }}>{h.name}</Tx><View style={{ flexDirection: 'row' }}><Used hero={h} k="ult" n={0} tall={tall} /></View></View>)}</View><Tx size={14} color={c.dim}>{t.pn.alliesNote}</Tx></View>;
}
export const Bosses = ({ tall }: { tall: number }) => <View style={{ gap: 10 }}><View style={{ flexDirection: 'row', gap: 8 }}><Boss k="roshan" tall={tall} /><Boss k="tormentor" tall={tall} /><Glyph tall={tall} /></View><Aegis /><Allies tall={Math.round(tall * 0.85)} /></View>;
/** Takes back the last thing marked with one tap, or any other from the list. */
export function Undo() {
  const { t } = useStore(), { match, takeBack, drop } = useMatch(), [open, setOpen] = useState(false), all = match ? marksOf(match) : [], x = all[0]; if (!x) return null;
  const name = (m: Mark) => (m.k === 'tap' ? t.pn.of(what(t, m.tap.k), heroById.get(m.tap.id)?.name ?? '') : t.pn[m.k]);
  return <View style={{ gap: 8 }}><Pressable testID="undo" accessibilityRole="button" onPress={takeBack} style={({ pressed }) => ({ minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, opacity: pressed ? 0.6 : 1 })}><Tx bold numberOfLines={1}>{t.pn.undo(name(x))}</Tx></Pressable>
    {all.length > 1 ? <Pressable testID="marks-open" accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}><Tx size={14} bold color={c.hot}>{open ? t.pn.marksHide : t.pn.marks(all.length)}</Tx></Pressable> : null}
    {open && all.length > 1 ? <Card testID="marks" style={{ gap: 0, paddingVertical: 4 }}>{all.map((m, i) => <View key={`${m.k}${m.at}${i}`} testID="mark" style={[s.line, { minHeight: 46 }, i ? { borderTopWidth: 1, borderTopColor: c.line } : null]}><Tx style={{ flex: 1 }}>{name(m)}</Tx><Tx size={14} color={c.dim}>{mmss(m.at)}</Tx><Pressable accessibilityRole="button" accessibilityLabel={t.pn.unmark(name(m), mmss(m.at))} onPress={() => drop(m)} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={20} color={c.hot} style={{ lineHeight: 24 }}>×</Tx></Pressable></View>)}</Card> : null}
  </View>;
}
function Row({ i, m, big }: { i: number; m: Match; big?: boolean }) {
  const { t } = useStore(), { setup } = useMatch();
  const [k, name, at, left, hot] = useNow(m, (now) => { const x = coming(m, now, setup.on)[i]; return x ? [x.k, nameOf(t, x), mmss(x.at), x.at - now < 1 ? t.gr.now : mmss(Math.ceil(x.at - now)), x.at - now <= leadOf(x.k, setup.lead) ? 1 : ''].join('|') : ''; }).split('|');
  return k ? <View testID="coming" style={[s.line, { minHeight: big ? 52 : 44 }, i ? { borderTopWidth: 1, borderTopColor: c.line } : null]}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: TONE[k as Thing] }} /><Tx bold size={i ? 16 : 18} style={{ flex: 1 }}>{name}</Tx><Tx size={14} color={c.dim}>{t.gr.at(at)}</Tx><Head size={i ? 24 : 32} color={hot ? c.warn : c.ink} style={{ fontVariant: ['tabular-nums'], minWidth: 58, textAlign: 'right' }}>{left}</Head></View> : null;
}
/** What the map brings next. */
export function Soon({ n }: { n: number }) { const { match } = useMatch(); return match ? <Card testID="soon" style={{ gap: 0, paddingVertical: 4 }}>{Array.from({ length: n }, (_, i) => <Row key={i} i={i} m={match} />)}</Card> : null; }
/** Before the match: the person starts the clock. */
export function Start() {
  const { t } = useStore(), g = t.gr, { begin } = useMatch(), [text, setText] = useState(''), [bad, setBad] = useState(''), put = () => { const v = readClock(text), f = clockFault(text); setBad(!f ? '' : f.k === 'shape' ? g.badTime : f.k === 'secs' ? t.pv.clock.secs(f.n) : t.pv.clock.mins(LONGEST)); if (v !== null) { begin(v); setText(''); } };
  return (
    <Card testID="start" style={{ gap: 12 }}>
      <Tx testID="start-note">{g.startNote(g.start)}</Tx>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><View style={{ flex: 1 }}><Field label={g.already} value={text} onChangeText={(v) => { setText(v); setBad(''); }} placeholder="12:30" keyboardType="numbers-and-punctuation" maxLength={7} returnKeyType="done" onSubmitEditing={put} error={bad || null} /></View><Button tone="plain" label={g.set} onPress={put} /></View>
    </Card>
  );
}
/** Times of the map belong to one patch. When a newer one is out, say so. */
export function OldTimes() { const { t, status } = useStore(); return newer(status.live.id, PATCH) ? <View style={{ backgroundColor: c.old, borderRadius: 14, padding: 14 }}><Tx bold color={c.onOld}>{t.gr.oldTimes(PATCH, status.live.id)}</Tx></View> : null; }
/** Where the times come from, and the enemies whose talent brings theirs sooner. */
export function How() {
  const { t, lang, foes } = useStore(), { match, talent } = useMatch(), fast = foes.flatMap((id) => { const h = heroById.get(id), a = h && bigOf(h), n = a ? sooner(h, a) : 0; return n ? [{ id, name: h!.name, skill: a![lang], n, on: !!match?.tal?.includes(id) }] : []; });
  // The foot of the panel says the level that was marked: with it the count is exact, and without it, why it isn't.
  const ults = foes.flatMap((id) => { const h = heroById.get(id), a = h && bigOf(h), lv = match?.lv?.[id] ?? 0, s = a && levels(h) > 1 ? span(h, 'ult', items, lv, match?.tal?.includes(id)) : null; return s ? [{ id, lv, name: h!.name, skill: a![lang], s }] : []; });
  return <View style={{ gap: 8 }}>{match ? ults.map((x) => <Tx key={x.id} testID="ult-note" size={14}>{x.lv ? t.pn.ultAt(x.name, x.lv, x.skill, num(x.s[0], lang)) : t.pn.ultAny(x.name, x.skill, num(x.s[0], lang), num(x.s[1], lang))}</Tx>) : null}{fast.map((x) => (match ? <View key={x.id} testID="talent-note" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx size={14} style={{ flex: 1 }}>{(x.on ? t.ov.talentOn : t.ov.talent)(x.name, x.skill, x.n)}</Tx><Chip label={t.ov.talentYes} on={x.on} onPress={() => talent(x.id, !x.on)} /></View> : <Tx key={x.id} testID="talent-note" size={14}>{t.pn.talent(x.name, x.skill, x.n)}</Tx>))}<Tx testID="how" size={14} color={c.dim}>{t.pn.how(num(BOUGHT.pairs, lang))}</Tx>{match ? null : <Tx size={14} color={c.dim}>{t.pn.still}</Tx>}</View>;
}
export const NOBODY = { foes: [], mates: [], me: undefined, rival: [], seat: {} };
export function Fresh() {
  const { t, setDraft } = useStore(), { again, state } = useScan(), { match, end } = useMatch(), { foes, mates, me } = useStore(); if (!match && !foes.length && !mates.length && !me) return null;
  return <View style={{ gap: 6 }}><Twice label={t.pn.fresh} onPress={() => { end(); setDraft(NOBODY); again(); }} /><Tx size={14} color={c.dim} style={{ textAlign: 'center' }}>{state === 'off' ? t.pn.freshNote : t.ky.freshOn}</Tx></View>;
}
