import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useShown } from './nav';
import { pickPos, shareAt, wonAt } from './pick';
import { rate, thinRate, total } from './stats';
import { MIN, THIN } from './config';
import { heroes, useStore } from './store';
import type { Hero, Snapshot } from './types';
import { Attribute, Portrait, Positions } from './art';
import { WrKey } from './WrKey';
import { c, fold, Head, num, pct, s, Tx, wrColor } from './ui';
import { Stamp } from './Stamp';
import { useTyped } from './typed';
import { nearest } from './near';
import { toTop } from './keyboard';

/** Nicknames players type. */
const NICK: Record<string, string> = {
  antimage: 'am', crystal_maiden: 'cm', phantom_assassin: 'pa', phantom_lancer: 'pl', queenofpain: 'qop', nevermore: 'sf', skeleton_king: 'wk',
  templar_assassin: 'ta', earthshaker: 'es', ember_spirit: 'ember', faceless_void: 'fv void', furion: 'np furion profeta', keeper_of_the_light: 'kotl',
  legion_commander: 'lc', life_stealer: 'ls naix', obsidian_destroyer: 'od', ogre_magi: 'ogro', spirit_breaker: 'sb bara', tidehunter: 'tide',
  shredder: 'timber', vengefulspirit: 'vs venge', windrunner: 'wr', witch_doctor: 'wd', winter_wyvern: 'ww', monkey_king: 'mk', sand_king: 'sk',
  dragon_knight: 'dk', death_prophet: 'dp', chaos_knight: 'ck', bounty_hunter: 'bh', ancient_apparition: 'aa', shadow_shaman: 'ss rhasta',
  shadow_demon: 'sd', nyx_assassin: 'nyx', night_stalker: 'ns balanar', void_spirit: 'vs voidspirit', terrorblade: 'tb', dark_seer: 'ds',
  dark_willow: 'dw', elder_titan: 'et', primal_beast: 'pb', lone_druid: 'ld', abyssal_underlord: 'ul', wisp: 'io', zuus: 'zeus', bex: 'bogg',
};
export function match(h: Hero, q: string) {
  const t = fold(q);
  return !t || fold(h.name).includes(t) || fold(h.key).includes(t) || (NICK[h.key] ?? '').split(' ').some((n) => n.startsWith(t));
}
/** The heroes of what somebody typed. With a mistake in it, the closest names: `close` says so. */
export function search(q: string): { list: Hero[]; close: boolean } {
  const list = exact(q); if (list.length || !fold(q)) return { list, close: false };
  return { list: nearest(q, heroes, (h) => [h.name, ...(NICK[h.key] ?? '').split(' ').filter((n) => n.length > 3)]), close: true };
}
function exact(q: string) {
  const t = fold(q), order = (h: Hero) => ((NICK[h.key] ?? '').split(' ').includes(t) ? 0 : fold(h.name).startsWith(t) ? 1 : 2);
  return heroes.filter((h) => match(h, q)).sort((a, b) => order(a) - order(b));
}
/** Nothing is written like that: which names it could be. The names are right below, to tap. */
export function DidYouMean({ list }: { list: string[] }) {
  const { t } = useStore();
  return <Tx testID="close" bold>{t.didYouMean(list)}</Tx>;
}
/** The first heroes of a search with, before them, the line that says they are only the closest names. */
export function useHits(q: string, max: number, keep: (h: Hero) => boolean = () => true) {
  const all = q.trim() ? search(q) : { list: [], close: false }, hits = all.list.filter(keep).slice(0, max);
  return { hits, line: all.close && hits.length ? <DidYouMean list={hits.map((h) => h.name)} /> : null };
}
/** What somebody is looking for on a page. It goes away with the page: coming back to a list shows all of it, not what an old search left. */
export function useQuery() {
  const shown = useShown(), [q, setQ] = useState(''); useEffect(() => { if (!shown) setQ(''); }, [shown]); return [q, setQ] as const;
}

export function SearchBox({ value, onChange, placeholder, id }: { value: string; onChange: (v: string) => void; placeholder: string; id: string }) {
  const { t } = useStore(), box = useTyped({ value, onChangeText: onChange }), whole = useRef<any>(null);
  return (
    <View ref={whole} style={{ scrollMarginTop: 10 } as object}>
      <TextInput ref={box} nativeID={id} accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder}
        placeholderTextColor={c.dim} autoCorrect={false} autoCapitalize="none" returnKeyType="search" onFocus={() => toTop(whole.current)} style={s.input} />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.clear} onPress={() => onChange('')}
          style={{ position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Tx size={22} color={c.dim}>×</Tx>
        </Pressable>
      ) : null}
    </View>
  );
}
/** Nothing matches: it says so, and takes back what was typed right there, without looking for the small × of the box. */
export const Nothing = ({ text, clear, label }: { text?: string; clear: () => void; label?: string }) => { const { t } = useStore(); return <View style={{ gap: 2, alignItems: 'flex-start' }}><Tx testID="nothing" color={c.dim}>{text ?? t.none}</Tx><Pressable testID="clear-search" accessibilityRole="button" onPress={clear} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{label ?? t.ls.clearSearch}</Tx></Pressable></View>; };
/** The positions of a hero in words, for whoever hears the list instead of seeing it. */
export const playsOf = (t: ReturnType<typeof useStore>['t'], snap: Snapshot, id: number) => { const l = pickPos(snap, id)?.v.map((p) => t.posName[p.pos]); return l ? t.pv.plays(l.join(', ')) : t.pv.noPos; };
/** A hero in a list. With a position, the big number is what it wins in that position and nowhere else, and what it wins in all of them goes apart, with its name. */
export function HeroLine({ hero, pos: at = 0, onPress }: { hero: Hero; /** The position of the list. */ pos?: number; onPress: () => void }) {
  const { snap, t, lang } = useStore(), w = t.pl.pick;
  const d = snap.heroes[hero.id], whole = total(d?.br), tally = at ? wonAt(snap, hero.id, at) ?? [0, 0] : whole, wr = rate(tally, MIN.bracket), every = rate(whole, MIN.bracket), pos = pickPos(snap, hero.id), n = num(tally[0], lang);
  const all = snap.sources.ranked.matches, few = wr !== null && thinRate(tally[0]), part = at ? shareAt(snap, hero.id, at) : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.hero(hero.name, at ? t.posName[at] : '', wr === null ? '' : pct(wr, lang), n, at ? '' : playsOf(t, snap, hero.id))} onPress={onPress} style={({ pressed }) => [s.line, { minHeight: 68 }, (!!at || few) && { flexWrap: 'wrap', rowGap: 2, paddingVertical: 6 }, pressed && { opacity: 0.6 }]}>
      <Portrait hero={hero} w={78} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Tx bold size={17} numberOfLines={2} style={{ flexShrink: 1 }}>{hero.name}</Tx><Attribute attr={hero.attr} size={16} label={t.attr[hero.attr]} /></View>
        {pos ? <Positions list={pos.v.map((p) => p.pos)} on={at} /> : <Tx testID="no-role" size={14} color={c.dim} numberOfLines={2}>{t.roleFew(d?.rk?.n ?? 0)}</Tx>}
        {pos?.side === 'pro' ? <Tx testID="pos-pro" size={13} color={c.dim}>{t.posPro}</Tx> : null}
      </View>
      <View style={{ alignItems: 'flex-end', maxWidth: 112 }}>
        {wr === null ? <Tx size={14} color={c.dim} style={{ textAlign: 'right' }}>{t.noData}</Tx> : <Head size={24} color={few ? c.ink : wrColor(wr)}>{pct(wr, lang)}</Head>}
        {all && !at ? <Tx size={13} color={c.dim}>{`${t.pr} ${pct(tally[0] / all, lang)}`}</Tx> : null}
        <Tx testID={at ? 'in-role' : 'its-games'} size={14} bold style={{ textAlign: 'right' }}>{t.ro.games(n)}</Tx>
      </View>
      {/* Under the row, in the whole width: which games the big number counts, and what it wins in all its positions. */}
      {at ? <Tx testID="which" size={13} color={c.dim} style={{ width: '100%' }}>{wr === null ? w.noRate(n, t.posName[at], MIN.bracket) : part ? t.ls.heroes.share(t.posName[at], num(part.n, lang), num(part.all, lang), pct(part.share, lang), part.pro) : w.which(t.posName[at])}{few ? <Tx testID="thin-rate" size={13} bold color={c.warn}>{` ${w.thinRate(num(THIN.draft, lang))}.`}</Tx> : null}{every !== null ? ` ${w.everywhere(pct(every, lang), num(whole[0], lang))}.` : ''}</Tx>
        : few ? <Tx testID="thin-rate" size={13} bold color={c.warn} style={{ width: '100%' }}>{w.thinRate(num(THIN.draft, lang))}</Tx> : null}
    </Pressable>
  );
}
export function Results({ q, onOpen, clear, max = 8, none }: { q: string; onOpen: (id: number) => void; clear: () => void; max?: number; /** What it says when there is nothing: the front page looks for items too. */ none?: string }) {
  const { t } = useStore(), { hits: list, line } = useHits(q, max);
  return <View>{list.length ? [line ? <View key="close" style={{ paddingBottom: 6 }}>{line}</View> : null, <Stamp key="stamp" />, <WrKey key="color" />, ...list.map((h) => <HeroLine key={h.id} hero={h} onPress={() => onOpen(h.id)} />)] : <Nothing text={none} clear={clear} />}</View>;
}
