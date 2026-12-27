import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Attribute, Extra, ItemArt, Portrait, Role, Skill } from '../art';
import { MIN } from '../config';
import type { Blocks, Side } from '../pick';
import { items, useStore } from '../store';
import { aghsVs, bought, choices, costOf, local, skillOf, sorted, teachOf, UPS, type Up } from '../teach';
import type { Ability, Hero, HeroTeach, NumberRow, Say, Taught, Upgrade } from '../types';
import { Bar, c, Card, Chip, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { LateGame } from './Bought';
import { Orbs } from './Combos';
import { NeutralBrief, Neutrals } from './Neutrals';
import { useHero } from './shared';
import { Stand } from './Stand';
import { Line } from './Versus';

/** The first numbers of a skill, before "see all". */
const FEW = 4;
export function useTeach(hero: Hero): { x: HeroTeach | null; v: string } { const { notes, snap } = useHero(hero); return { x: teachOf(notes, hero, snap.patch.latest), v: notes.teach?.v ?? snap.patch.latest }; }
/** Valve's words, one paragraph each. */
const Words = ({ d, lang }: { d: Say; lang: 'es' | 'en' }) => <View style={{ gap: 6 }}>{d[lang].split('\n').filter(Boolean).map((p, i) => <Tx key={i} size={15}>{p}</Tx>)}</View>;
/** An orb of Invoker goes up to level 8. Valve's ninth number is the one the Scepter brings, so it is said apart. */
function Ninth({ v, lang }: { v: string; lang: 'es' | 'en' }) {
  const { t } = useStore(), l = v.split(' / '); if (l.length !== 9) return <>{local(v, lang)}</>;
  const end = /( s|%)$/.exec(l[8])?.[0] ?? '';
  return <>{`${local(l.slice(0, 8).join(' / ') + end, lang)}  `}<Tx size={13} color={c.dim}>{t.fx.withNinth(local(l[8], lang))}</Tx></>;
}
/** Each number with its name. `all`: they are few because only the ones an upgrade changes come. */
function Numbers({ x, all }: { x?: NumberRow[]; all?: boolean }) {
  const { t, lang } = useStore(), [open, setOpen] = useState(false), list = sorted(x), shown = all || open ? list : list.slice(0, FEW); if (!list.length) return null;
  return (
    <View style={{ gap: 6 }}>
      <View testID="numbers" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 }}>
        {shown.map((r, i) => <View key={i} accessible style={{ gap: 1, maxWidth: '100%' }}><Tx size={13} color={c.dim}>{lang === 'es' ? r[1] : r[0]}</Tx><Tx bold size={15}><Ninth v={r[2]} lang={lang} />{r[3] ? <Tx size={13} color={c.dim}>{`  (${t.fx.was(local(r[3], lang))})`}</Tx> : null}</Tx></View>)}
      </View>
      {list.length > FEW && !all ? <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Tx bold size={14} color={c.hot}>{open ? t.fx.less : t.fx.more(list.length)}</Tx></Pressable> : null}
    </View>
  );
}
/** The name of a skill with its other language below, its picture and what kind of skill it is. */
function SkillBox({ a, x, code, tag, both, size = 48 }: { a?: Ability; x?: Taught; code: string; tag?: ReactNode; both: boolean; size?: number }) {
  const { t, lang } = useStore(), n = a ?? x?.n, dt = a?.dt ?? x?.dt as Ability['dt'], kind = [a?.t === 'passive' ? t.passive : null, a?.ch ? t.channel : null, dt ? t.dmgType[dt] : null].filter(Boolean).join('. '); if (!n) return null;
  return (
    <Card testID={`skill-${code}`} style={{ gap: 10 }}>
      <View style={[s.between, { gap: 12 }]}>
        {a ? <Skill a={a} size={size} bare={!!a.orbs} /> : x?.icon === '' ? <View style={{ width: size, alignItems: 'center' }}><Role of="Nuker" size={24} /></View> : <Extra icon={x?.icon ?? code} size={size} />}
        <View style={{ flex: 1, gap: 1 }}><Tx bold size={17}>{n[lang]}</Tx>{both && n.en !== n.es ? <Tx size={13} color={c.dim}>{n.en}</Tx> : null}{kind ? <Tx size={13} color={c.dim}>{kind}</Tx> : null}</View>
      </View>
      {x?.d ? <Words d={x.d} lang={lang} /> : null}
      <Numbers x={x?.x} />
      {typeof tag === 'string' ? <Tx size={14} color={c.dim}>{tag}</Tx> : tag}
    </Card>
  );
}
/** Every skill of the hero: what it does, how much it hits, how often, what it costs. `levels`: at which levels people put points in each one. */
export function SkillsText({ hero, levels }: { hero: Hero; levels: (a: Ability) => string }) {
  const { t, lang, both } = useHero(hero), { x, v } = useTeach(hero), w = t.fx, main = hero.ab.map((a) => a.code), more = (hero.more ?? []).map((a) => a.code);
  /** Invoker's innate is one of his four, already above. */
  const innate = x?.innate.find((k) => x.s[k]?.n), own = hero.ab.find((a) => x?.innate.includes(a.code)), rest = x ? Object.keys(x.s).filter((k) => !main.includes(k) && !more.includes(k) && !x.innate.includes(k) && x.s[k].n) : [];
  return (
    <>
      <Section title={w.does} note={x ? w.from(v) : undefined}>
        {x ? null : <NoData title={t.noData} why={w.none(v)} />}
        {hero.ab.map((a) => <SkillBox key={a.code} a={a} x={x?.s[a.code]} code={a.code} both={both} tag={levels(a)} />)}
      </Section>
      {x ? <Section title={w.innate} note={w.innateNote}>
        <View testID="innate" style={{ gap: 12 }}>{innate ? <SkillBox x={x.s[innate]} code={innate} both={both} tag={w.innateTag} /> : own ? <Tx>{w.innateIs(own[lang])}</Tx> : null}<Tx size={14} color={c.dim}>{w.facets}</Tx></View>
      </Section> : null}
      {hero.more?.length ? <Section title={t.invoked} note={`${t.invokedNote(v)} ${w.ninth}`}>{hero.more.map((a) => <SkillBox key={a.code} a={a} x={x?.s[a.code]} code={a.code} both={both} tag={<Orbs hero={hero} of={a.orbs ?? ''} />} />)}</Section> : null}
      {rest.length ? <Section title={w.others} note={w.othersNote}>{rest.map((k) => <SkillBox key={k} x={x!.s[k]} code={k} both={both} />)}</Section> : null}
    </>
  );
}

/** One thing the Shard or the Scepter does: to which skill, in Valve's words, with the numbers that change. */
function Change({ hero, u, brief }: { hero: Hero; u: Upgrade; brief?: boolean }) {
  const { t, lang } = useStore(), a = skillOf(hero, u.c), name = a?.[lang] ?? u.n?.[lang] ?? '';
  return (
    <View testID={`up-${u.c}`} style={{ gap: 8 }}>
      <View style={[s.between, { gap: 10 }]}>{a ? <Skill a={a} size={34} bare={!!a.orbs} /> : <Extra icon={u.icon || 'innate'} size={34} />}<Tx bold style={{ flex: 1 }}>{u.new ? t.fx.brings(name) : t.fx.changes(name)}</Tx></View>
      <Words d={u.d} lang={lang} />
      {brief ? null : <Numbers x={u.x} all={!u.new} />}
    </View>
  );
}
/** How often this position buys it, at which minute and how it goes, each with its games. */
export function BoughtLine({ hero, up }: { hero: Hero; up: Up }) {
  const { b, t, lang, who, few } = useHero(hero), w = t.fx, x = bought(b, UPS.find((u) => u[0] === up)![1]), n = (v: number) => num(v, lang);
  if (x.kind === 'none') return <View testID={`bought-${up}`}><Tx bold>{w.noData}</Tx><Tx size={14} color={c.dim}>{few(MIN.proGames)}</Tx></View>;
  if (x.kind === 'rare') return <Tx testID={`bought-${up}`}>{w.rare(pct(MIN.itemShare, lang, 0), n(x.n), who)}</Tx>;
  return (
    <View testID={`bought-${up}`} style={{ gap: 5 }}>
      <Bar v={x.k / x.n} /><Tx>{w.bought(pct(x.k / x.n, lang, 0), n(x.k), n(x.n), who)}</Tx>
      <Tx>{`${w.when(clock(x.at))} ${x.enough ? w.wins(pct(x.w / x.k, lang, 0), n(x.w), n(x.k)) : w.winsNone(n(x.k), MIN.item)}`}</Tx>
    </View>
  );
}
/** Against which enemies it is bought clearly more or less, in numbers. If the games say nothing clear, that is what it says. */
export function FoesLine({ hero, up, open }: { hero: Hero; up: Up; open?: (id: number) => void }) {
  const { snap, side, role, t, lang, who, b } = useHero(hero), w = t.fx, x = useMemo(() => aghsVs(snap, hero.id, side, role, up), [snap, hero, side, role, up]), n = (y: number) => num(y, lang);
  return (
    <View testID={`foes-${up}`} style={{ gap: 6 }}>
      <Tx bold size={14} color={c.dim}>{w.against}</Tx>
      {x.l.length ? x.l.map((r) => <Line key={r.w[0]} w={r.w} open={open} note={r.all ? w.wide : undefined} />) : <Tx size={14} color={c.dim}>{x.why === 'same' ? w.same(n(x.met), MIN.against) : x.why === 'rare' ? w.sameRare : x.why === 'soon' ? w.sameSoon : w.sameFew(n(b.now?.var?.n ?? b.n), MIN.variants, who)}</Tx>}
      {x.l.length ? <Tx size={13} color={c.dim}>{w.usual}</Tx> : null}
    </View>
  );
}
/** On the tab of what changes: how each upgrade goes up or down by enemy, and the way to what it does. */
export function AghsFoes({ hero, open, onSee }: { hero: Hero; open: (id: number) => void; onSee?: () => void }) {
  const { t, iname } = useHero(hero), w = t.fx;
  return (
    <Section title={w.foes} note={w.foesNote}>
      {UPS.map(([up, key]) => <Card key={up} testID={`aghs-foes-${up}`} style={{ gap: 12 }}><View style={[s.between, { gap: 12 }]}><ItemArt k={key} w={52} /><Tx bold size={17} style={{ flex: 1 }}>{iname(key)}</Tx></View><BoughtLine hero={hero} up={up} /><FoesLine hero={hero} up={up} open={open} /></Card>)}
      {onSee ? <View style={{ flexDirection: 'row' }}><Chip label={w.seeDoes} onPress={onSee} /></View> : null}
    </Section>
  );
}
/** What one upgrade does, in Valve's words, without anything about who buys it. */
export function Does({ hero, up }: { hero: Hero; up: Up }) {
  const { t, notes, snap, full, stuck, needAll } = useStore(), x = teachOf(notes, hero, snap.patch.latest), list = x?.up[up] ?? [], groups = choices(list);
  // Valve's words come after the first part of the page. The guide form doesn't wait for them, and until they came it said that there were none.
  useEffect(() => { if (!full) needAll(); }, [full, needAll]);
  if (!full) return <Tx testID="aghs-wait" size={14} color={c.dim}>{stuck ? t.say.loadFail : t.say.loadingAll}</Tx>;
  if (!list.length) return <Tx size={14} color={c.dim}>{t.fx.none(snap.patch.latest)}</Tx>;
  return <View style={{ gap: 12 }}>{groups.some((g) => g.pick) ? <Tx bold>{t.fx.picks(hero.name)}</Tx> : null}{groups.map((g) => <View key={g.pick} style={{ gap: 12 }}>{g.pick ? <Tx bold color={c.hot}>{t.fx.pick(g.pick)}</Tx> : null}{g.l.map((u, i) => <Change key={i} hero={hero} u={u} brief />)}</View>)}</View>;
}
/** In one match: what each upgrade does on this hero, how its position buys it and what these very enemies change. */
export function AghsNow({ hero, side, pos, foes, b }: { hero: Hero; side: Side; pos: number; foes: number[]; b: Pick<Blocks, 'now'> }) {
  const { t, lang, snap, notes } = useStore(), w = t.fx, x = teachOf(notes, hero, snap.patch.latest), n = (v: number) => num(v, lang);
  return <>{UPS.map(([up, key]) => { const got = bought(b, key), l = aghsVs(snap, hero.id, side, pos, up, foes).l, list = x?.up[up] ?? []; return (
    <View key={up} testID={`aghs-now-${up}`} style={{ flexDirection: 'row', gap: 12 }}>
      <ItemArt k={key} w={46} />
      <View style={{ flex: 1, gap: 3 }}>
        <Tx bold>{items[key]?.[lang] ?? key}</Tx>
        {list.length ? <Tx size={14}>{[...new Set(list.map((u) => { const s = skillOf(hero, u.c)?.[lang] ?? u.n?.[lang] ?? ''; return u.new ? w.brings(s) : w.changes(s); }))].join(' · ')}</Tx> : null}
        <Tx size={14} color={c.dim}>{got.kind === 'yes' ? `${w.shareOf(pct(got.k / got.n, lang, 0), n(got.k), n(got.n), clock(got.at))}.` : got.kind === 'rare' ? w.rareShort(pct(MIN.itemShare, lang, 0), n(got.n)) : w.noData}</Tx>
        {!foes.length ? null : l.length ? l.map((r) => <Line key={r.w[0]} w={r.w} note={r.all ? w.wide : undefined} />) : <Tx size={14} color={c.dim}>{w.none5}</Tx>}
      </View>
    </View>); })}</>;
}
/** Both upgrades of the hero, with what each one does and how this position buys it. `brief`: on the summary, without the numbers of each skill. */
export function Aghs({ hero, brief, open, onSee }: { hero: Hero; brief?: boolean; open?: (id: number) => void; /** To the tab that has all of it. */ onSee?: () => void }) {
  const { t, lang, both, iname } = useHero(hero), { x, v } = useTeach(hero), w = t.fx;
  return (
    <Section title={w.aghs(hero.name)} note={w.aghsNote(v)}>
      {UPS.map(([up, key]) => { const list = x?.up[up] ?? [], groups = choices(list); return (
        <Card key={up} testID={`aghs-${up}`} style={{ gap: 14 }}>
          <View style={[s.between, { gap: 12 }]}><ItemArt k={key} w={56} /><View style={{ flex: 1, gap: 1 }}><Tx bold size={18}>{iname(key)}</Tx>{both && items[key] && items[key].en !== items[key].es ? <Tx size={13} color={c.dim}>{items[key].en}</Tx> : null}<Tx size={13} color={c.dim}>{w.costs(num(costOf(items, key), lang))}</Tx></View></View>
          {!x ? <NoData title={t.noData} why={w.none(v)} /> : !list.length ? <Tx>{w.noUp(iname(key), hero.name)}</Tx> : null}
          {groups.some((g) => g.pick) ? <Tx bold>{w.picks(hero.name)}</Tx> : null}
          {groups.map((g) => <View key={g.pick} style={{ gap: 12 }}>{g.pick ? <Tx bold color={c.hot}>{w.pick(g.pick)}</Tx> : null}{g.l.map((u, i) => <Change key={i} hero={hero} u={u} brief={brief} />)}</View>)}
          <View style={{ height: 1, backgroundColor: c.line }} />
          <BoughtLine hero={hero} up={up} />
          {brief ? null : <FoesLine hero={hero} up={up} open={open} />}
        </Card>); })}
      <Tx size={13} color={c.dim}>{`${w.gold} ${t.lateNote}`}</Tx>
      {onSee ? <View style={{ flexDirection: 'row' }}><Chip label={w.see} onPress={onSee} /></View> : null}
    </Section>
  );
}
/** What the hero has at level 1 with nothing bought. */
export function BaseStats({ hero }: { hero: Hero }) {
  const { t, lang } = useStore(), { x, v } = useTeach(hero), w = t.fx, b = x?.base, d = (n: number) => local(String(n), lang); if (!b) return null;
  const rows: [string, string][] = [[w.stat.hp, num(b.hp, lang)], [w.stat.mana, num(b.mana, lang)], [w.stat.dmg, `${b.dmg[0]}-${b.dmg[1]}`], [w.stat.armor, d(b.armor)], [w.stat.magic, local(`${b.magic}%`, lang)], [w.stat.move, d(b.move)], [w.stat.range, `${d(b.range)} (${hero.melee ? w.melee : w.ranged})`], [w.stat.rate, `${d(b.rate)} (${w.rateNote})`], [w.stat.sight, `${num(b.day, lang)} / ${num(b.night, lang)}`]];
  return (
    <Section title={w.base} note={w.baseNote(v)}>
      <Card testID="base-stats" style={{ gap: 9 }}>
        {(['str', 'agi', 'int'] as const).map((k) => <View key={k} style={s.between}><Attribute attr={k} size={20} /><Tx style={{ flex: 1 }}>{`${w.attr[k]}${hero.attr === k ? ` (${w.main})` : ''}`}</Tx><Tx bold>{b[k][0]}</Tx><Tx size={14} color={c.dim}>{w.grows(d(b[k][1]))}</Tx></View>)}
        <View style={{ height: 1, backgroundColor: c.line }} />
        {rows.map(([k, val]) => <View key={k} style={[s.between, { gap: 12 }]}><Tx style={{ flex: 1 }}>{k}</Tx><Tx bold style={{ flexShrink: 1, textAlign: 'right' }}>{val}</Tx></View>)}
      </Card>
    </Section>
  );
}
/** What the files say needs no games: it stays on the page of a position nobody plays the hero in. */
export const Always = ({ hero, tab, open }: { hero: Hero; tab: number; open: (id: number) => void }) => (tab === 0 ? <><Stand hero={hero} /><Aghs hero={hero} brief /><NeutralBrief hero={hero} /><BaseStats hero={hero} /></> : tab === 2 ? <><LateGame hero={hero} /><Neutrals hero={hero} /></> : tab === 1 ? <><SkillsText hero={hero} levels={() => ''} /><Aghs hero={hero} open={open} /></> : null);
