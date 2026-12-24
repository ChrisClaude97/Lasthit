import { View } from 'react-native';
import { MIN } from '../config';
import { controls, edges, skillsOf, total } from '../stats';
import { heroById, items, useStore } from '../store';
import type { Ability, Hero, Lang } from '../types';
import type { Strings } from '../i18n';
import { ItemArt, Role, Skill, SkillName } from '../art';
import { Bar, c, Card, dec, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { Sequence } from './Sequence';
import { EdgeRow, useHero, type TabProps } from './shared';
import { General } from '../General';
import { Stamp } from '../Stamp';

const secs = (a: Ability, lang: Lang, t: Strings) => (a.ctl!.s.length ? `${t.effect[a.ctl!.e]}${a.ctl!.max ? ` ${t.upTo}` : ''} ${dec(a.ctl!.s.at(-1)!, lang, 2)} s` : t.effect[a.ctl!.e]);
const ControlLine = ({ h, lang, t }: { h: Hero; lang: Lang; t: Strings }) => {
  const list = controls(h);
  return list.length ? <View style={{ gap: 3, paddingTop: 3 }}>{list.slice(0, 2).map(({ a }) => <SkillName key={a.key} a={a} size={13} color={c.dim} extra={`: ${secs(a, lang, t).toLowerCase()}`} />)}</View> : <Tx size={13} color={c.dim}>{t.noControl}</Tx>;
};
/** Damage sources arrive as ability codes, item codes or "attack". */
function useSource(hero: Hero) {
  const { t, lang } = useStore();
  return (k: string) => k === 'attack' ? t.attacks : items[k]?.[lang] ?? skillsOf(hero).find((a) => String(a.id) === k)?.[lang] ?? null;
}
const Source = ({ hero, k }: { hero: Hero; k: string }) => {
  const a = skillsOf(hero).find((x) => String(x.id) === k);
  return <View style={{ width: 38, alignItems: 'center' }}>{a ? <Skill a={a} size={30} bare={!!a.orbs} /> : items[k] ? <ItemArt k={k} w={38} /> : k === 'attack' ? <Role of="Carry" size={20} /> : null}</View>;
};
/** The three orbs that make one of Invoker's spells. */
const Orbs = ({ hero, of, size = 26 }: { hero: Hero; of: string; size?: number }) => {
  const { lang } = useStore(), list = [...of].map((k) => hero.ab.find((a) => a.key === k)!);
  return <View testID="orbs" accessibilityLabel={list.map((a) => a[lang]).join(' + ')} style={{ flexDirection: 'row', gap: 3 }}>{list.map((a, i) => <Skill key={i} a={a} size={size} />)}</View>;
};
export default function Combos({ hero, open }: TabProps) {
  const { b, d, t, lang, both, snap, few, sample, who } = useHero(hero), own = controls(hero), name = useSource(hero);
  const allies = edges(snap, hero.id, 'al'), known = allies.length, mates = allies.filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6);
  const sum = own.reduce((a, x) => a + x.secs, 0), timed = own.filter((x) => x.secs).length;
  const top = b.dmg ? b.dmg.by.map(([k, v]) => ({ k, v, n: name(k) })).filter((x) => x.n).slice(0, hero.more ? 10 : 6) : [];
  /** Everything not named above, so the bars always add up to the whole. */
  const rest = 1 - top.reduce((a, x) => a + x.v, 0), dmg = top.length ? [...top, ...(rest >= 0.005 ? [{ k: 'other', v: rest, n: t.otherDmg }] : [])] : null;
  const facts = (a: Ability) => [
        a.t === 'passive' ? t.passive : null, a.ctl ? secs(a, lang, t) : null, a.dt ? t.dmgType[a.dt] : null, a.ch ? t.channel : null,
        a.rng ? `${t.rangeOf} ${num(a.rng[a.rng.length - 1], lang)}` : null, a.cp && a.t !== 'passive' ? `${t.castTime} ${dec(a.cp, lang, 2)} s` : null,
        a.bkb === undefined || !(a.foe || a.ctl || a.dt) ? null : a.bkb ? t.bkbYes : t.bkbNo, a.dis ? t.dis[a.dis] : null,
      ].filter(Boolean);
  const one = (v: Ability['cd'], say: (x: string) => string) => (v == null ? null : say(typeof v === 'string' ? v : v[v.length - 1]));
  return (
    <>
      <Sequence hero={hero} />
      <Section title={t.chain} note={t.factsNote(snap.patch.latest)}>
        <Card style={{ backgroundColor: c.raised, gap: 10 }}>
          {own.length ? (
            <>
              {own.map(({ a }) => (
                <View key={a.id} style={[s.between, { justifyContent: 'flex-start' }]}>
                  <Skill a={a} size={44} bare={!!a.orbs} /><View style={{ flex: 1, gap: 3 }}><Tx bold>{a[lang]}</Tx>{a.orbs ? <Orbs hero={hero} of={a.orbs} size={18} /> : null}{a.ctl!.s.length ? null : <Tx size={13} color={c.dim}>{t.noSecs}</Tx>}</View><Tx bold>{secs(a, lang, t)}</Tx>
                </View>
              ))}
              {timed > 1 ? <Head size={24}>{t.chainSum(dec(sum, lang, 2))}</Head> : null}
            </>
          ) : <Tx>{t.chainNone}</Tx>}
        </Card>
      </Section>
      <Section title={t.combo} note={t.comboNote(snap.patch.latest)}>
        <Card style={{ gap: 18 }}>
          {hero.ab.map((a) => (
            <View key={a.key} style={{ flexDirection: 'row', gap: 12 }}>
              <Skill a={a} size={48} />
              <View style={{ flex: 1, gap: 2 }}><Tx bold>{a[lang]}</Tx>{both && a.en !== a.es ? <Tx size={13} color={c.dim}>{a.en}</Tx> : null}<Tx size={14} color={c.dim}>{facts(a).join(', ')}</Tx></View>
            </View>
          ))}
        </Card>
      </Section>
      {hero.more ? (
        <Section title={t.invoked} note={t.invokedNote(snap.patch.latest)}>
          <Card style={{ gap: 18 }}>
            {hero.more.map((a) => (
              <View key={a.id} testID="invoked" style={{ flexDirection: 'row', gap: 12 }}>
                <Skill a={a} size={48} bare />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={[s.between, { gap: 8, alignItems: 'flex-start' }]}><View style={{ flex: 1 }}><Tx bold>{a[lang]}</Tx>{both && a.en !== a.es ? <Tx size={13} color={c.dim}>{a.en}</Tx> : null}</View><Orbs hero={hero} of={a.orbs!} /></View>
                  <Tx size={14} color={c.dim}>{[...facts(a), one(a.cd, t.cooldown), one(a.mc, t.mana)].filter(Boolean).join(', ')}</Tx>
                </View>
              </View>
            ))}
          </Card>
        </Section>
      ) : null}
      <Section title={t.dmgFrom} note={t.dmgFromNote(who)}>
        {b.dmg && dmg?.length ? (
          <Card style={{ gap: 12 }}>
            {dmg.map((x) => (
              <View key={x.k} style={{ gap: 5 }}>
                <View style={s.between}><Source hero={hero} k={x.k} /><Tx style={{ flex: 1 }}>{x.n}</Tx><Tx bold>{pct(x.v, lang, 0)}</Tx></View><Bar v={x.v} />
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(b.dmg.n)}</Tx>
          </Card>
        ) : <NoData title={t.noData} why={few(MIN.damage)} />}
      </Section>
      <Section title={t.comboAllies} note={t.comboAlliesNote} stamp={<Stamp n={total(d?.br)[0]} of={t.stampOf(hero.name)} />}>
        <General id={hero.id} size={14} />
        {mates.length ? <Card style={{ gap: 6, paddingVertical: 10 }}>{mates.map((e) => <EdgeRow key={e.id} e={e} onOpen={open} extra={<ControlLine h={heroById.get(e.id)!} lang={lang} t={t} />} />)}</Card>
          : <NoData title={t.noData} why={known ? t.pairEven(known) : t.pairNone(MIN.matchup)} />}
      </Section>
    </>
  );
}
