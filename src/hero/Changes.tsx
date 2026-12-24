import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { linkTo } from '../link';
import { useNav } from '../nav';
import { useStore } from '../store';
import type { Hero, Note } from '../types';
import { Attribute, Extra, Skill, Tree } from '../art';
import { c, Card, Section, Tx } from '../ui';

const ORDER = ['base', 'Q', 'W', 'E', 'R', 'other', 'talent'];
/** Valve's own words about this hero in the newest patch, grouped by skill. Nothing is summed up or judged. */
export function Changes({ hero }: { hero: Hero }) {
  const { t, lang, notes } = useStore(), list = notes.heroes[hero.id] ?? [], groups = new Map<string, Note[]>();
  for (const n of list) { const k = `${n.on}|${n.name?.en ?? ''}`; groups.set(k, [...(groups.get(k) ?? []), n]); }
  const rank = (k: string) => ORDER.indexOf(k.split('|')[0]);
  return (
    <View style={{ gap: 12 }}>
      {[...groups].sort((a, b) => rank(a[0]) - rank(b[0])).map(([k, rows]) => {
        const on = rows[0].on, ab = hero.ab.find((a) => a.key === on);
        return (
          <View key={k} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{ab ? <Skill a={ab} size={34} /> : on === 'talent' ? <Tree size={34} /> : on === 'base' ? <View style={{ width: 34, alignItems: 'center' }}><Attribute attr={hero.attr} size={26} /></View> : rows[0].icon ? <Extra icon={rows[0].icon} size={34} /> : null}<Tx bold style={{ flex: 1 }}>{ab?.[lang] ?? rows[0].name?.[lang] ?? (on === 'talent' ? t.talents : on === 'base' ? t.baseStats : t.otherChange)}</Tx></View>
            {rows.map((n, i) => <Tx key={i} size={15} color={c.dim}>{`${n.v !== notes.patch ? `${n.v}: ` : ''}${n[lang]}`}</Tx>)}
          </View>
        );
      })}
    </View>
  );
}
/** A hero no patch notes name yet has no changes to show: what there is to see is the hero. */
export function Newcomer({ hero }: { hero: Hero }) {
  const { t, lang } = useStore();
  return (
    <View testID="newcomer" style={{ gap: 12 }}>
      <Tx size={15}>{t.freshText}</Tx>
      {hero.ab.map((a) => <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Skill a={a} size={34} /><Tx bold style={{ flex: 1 }}>{a[lang]}</Tx></View>)}
    </View>
  );
}
/** From the patch page to the hero's own. */
export function ToGuide({ hero }: { hero: Hero }) {
  const { t } = useStore(), { go } = useNav();
  return <Pressable testID="to-guide" accessibilityLabel={`${t.cr.seeGuide}: ${hero.name}`} {...linkTo({ k: 'hero', id: hero.id }, go)} style={{ minHeight: 48, justifyContent: 'center' }}><Tx bold color={c.hot}>{t.cr.seeGuide}</Tx></Pressable>;
}
/** On the hero's own page. Closed at first, because some heroes have twenty lines. */
export function ChangesCard({ hero }: { hero: Hero }) {
  const { t, notes, named } = useStore(), [open, setOpen] = useState(false), n = notes.heroes[hero.id]?.length ?? 0;
  if (!Object.keys(notes.heroes).length) return null;
  return (
    <Section title={t.heroChanges(named(notes.patch))} note={t.valveText}>
      <Card style={{ gap: 12 }}>
        <Tx bold>{n ? t.changesN(n) : hero.fresh ? t.freshHero : t.noChanges}</Tx>
        {open ? <Changes hero={hero} /> : null}
        {n ? <Pressable accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{open ? t.hide : t.showAll}</Tx></Pressable> : null}
      </Card>
    </Section>
  );
}
