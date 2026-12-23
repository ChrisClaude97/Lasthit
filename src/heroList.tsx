import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { pickPos } from './pick';
import { inBracket, rate } from './stats';
import { heroes, previous, useStore } from './store';
import type { Hero } from './types';
import { Attribute, Portrait, Positions } from './art';
import { c, fold, Head, num, pct, s, Tx, wrColor } from './ui';
import { Stamp } from './Stamp';
import { useTyped } from './typed';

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
export function find(q: string) {
  const t = fold(q), order = (h: Hero) => ((NICK[h.key] ?? '').split(' ').includes(t) ? 0 : fold(h.name).startsWith(t) ? 1 : 2);
  return heroes.filter((h) => match(h, q)).sort((a, b) => order(a) - order(b));
}
export const useQuery = () => useState('');

export function SearchBox({ value, onChange, placeholder, id }: { value: string; onChange: (v: string) => void; placeholder: string; id: string }) {
  const { t } = useStore(), box = useTyped({ value, onChangeText: onChange });
  return (
    <View>
      <TextInput ref={box} nativeID={id} accessibilityLabel={placeholder} value={value} onChangeText={onChange} placeholder={placeholder}
        placeholderTextColor={c.dim} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={s.input} />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.clear} onPress={() => onChange('')}
          style={{ position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Tx size={22} color={c.dim}>×</Tx>
        </Pressable>
      ) : null}
    </View>
  );
}
export function HeroLine({ hero, bracket = 'all', onPress }: { hero: Hero; bracket?: string; onPress: () => void }) {
  const { snap, t, lang } = useStore();
  const d = snap.heroes[hero.id], tally = inBracket(d, bracket), wr = rate(tally, 200), pos = pickPos(snap, previous, hero.id);
  const pick = bracket === 'all' ? tally[0] / snap.sources.ranked.matches : null;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.line, { minHeight: 68 }, pressed && { opacity: 0.6 }]}>
      <Portrait hero={hero} w={78} />
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Tx bold size={17} numberOfLines={1} style={{ flexShrink: 1 }}>{hero.name}</Tx><Attribute attr={hero.attr} size={16} label={t.attr[hero.attr]} /></View>
        {pos ? <Positions list={pos.v.map((p) => p.pos)} /> : <Tx testID="no-role" size={14} color={c.dim} numberOfLines={2}>{t.roleFew(d?.ban?.[1] ?? 0)}</Tx>}
        {pos?.old ? <Tx size={13} bold color={c.old}>{t.posOld(t.position, previous.patch)}</Tx> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {wr === null ? <Tx size={14} color={c.dim}>{t.noData}</Tx> : <Head size={24} color={wrColor(wr)}>{pct(wr, lang)}</Head>}
        {pick !== null ? <Tx size={13} color={c.dim}>{`${t.pr} ${pct(pick, lang)}`}</Tx> : null}
        <Tx size={13} color={c.dim}>{`${num(tally[0], lang)} ${t.games}`}</Tx>
      </View>
    </Pressable>
  );
}
export function Results({ q, onOpen, max = 8 }: { q: string; onOpen: (id: number) => void; max?: number }) {
  const { t } = useStore(), list = find(q).slice(0, max);
  return <View>{list.length ? [<Stamp key="stamp" />, ...list.map((h) => <HeroLine key={h.id} hero={h} onPress={() => onOpen(h.id)} />)] : <Tx color={c.dim}>{t.none}</Tx>}</View>;
}
