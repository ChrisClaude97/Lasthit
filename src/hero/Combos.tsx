import { View } from 'react-native';
import { MIN } from '../config';
import { controls, edges } from '../stats';
import { heroById, items, useStore } from '../store';
import type { Ability, Hero, Lang } from '../types';
import type { Strings } from '../i18n';
import { Bar, c, Card, dec, Head, KeyCap, NoData, num, pct, s, Section, Tx } from '../ui';
import { EdgeRow, From, useHero, type TabProps } from './shared';

const secs = (a: Ability, lang: Lang, t: Strings) => `${t.effect[a.ctl!.e]}${a.ctl!.max ? ` ${t.upTo}` : ''} ${dec(a.ctl!.s[a.ctl!.s.length - 1], lang, 2)} s`;
export const controlLine = (h: Hero, lang: Lang, t: Strings) => {
  const list = controls(h);
  return list.length ? list.slice(0, 2).map(({ a }) => `${a[lang]}: ${secs(a, lang, t).toLowerCase()}`).join('. ') : t.noControl;
};
/** Damage sources arrive as ability codes, item codes or "attack". */
function useSource(hero: Hero) {
  const { t, lang } = useStore();
  return (k: string) => k === 'attack' ? t.attacks : items[k]?.[lang] ?? hero.ab.find((a) => String(a.id) === k)?.[lang] ?? null;
}
export default function Combos({ hero, open }: TabProps) {
  const { b, t, lang, snap, few, sample } = useHero(hero), own = controls(hero), name = useSource(hero);
  const mates = edges(snap, hero.id, 'al').filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6);
  const sum = own.reduce((a, x) => a + x.secs, 0);
  const top = b.dmg ? b.dmg.v.by.map(([k, v]) => ({ k, v, n: name(k) })).filter((x) => x.n).slice(0, 6) : [];
  /** Everything not named above, so the bars always add up to the whole. */
  const rest = 1 - top.reduce((a, x) => a + x.v, 0), dmg = top.length ? [...top, ...(rest >= 0.005 ? [{ k: 'other', v: rest, n: t.otherDmg }] : [])] : null;
  return (
    <>
      <Section title={t.chain}>
        <Card style={{ backgroundColor: c.raised, gap: 10 }}>
          {own.length ? (
            <>
              {own.map(({ a }) => (
                <View key={a.key} style={[s.between, { justifyContent: 'flex-start' }]}>
                  <KeyCap k={a.key} /><Tx bold style={{ flex: 1 }}>{a[lang]}</Tx><Tx bold>{secs(a, lang, t)}</Tx>
                </View>
              ))}
              {own.length > 1 ? <Head size={24}>{t.chainSum(dec(sum, lang, 2))}</Head> : null}
            </>
          ) : <Tx>{t.chainNone}</Tx>}
        </Card>
      </Section>
      <Section title={t.combo} note={t.comboNote(snap.patch.latest)}>
        <Card style={{ gap: 18 }}>
          {hero.ab.map((a) => {
            const facts = [
              a.t === 'passive' ? t.passive : null, a.ctl ? secs(a, lang, t) : null, a.dt ? t.dmgType[a.dt] : null, a.ch ? t.channel : null,
              a.rng ? `${t.rangeOf} ${num(a.rng[a.rng.length - 1], lang)}` : null, a.cp && a.t !== 'passive' ? `${t.castTime} ${dec(a.cp, lang, 2)} s` : null,
              a.bkb === undefined || !(a.foe || a.ctl || a.dt) ? null : a.bkb ? t.bkbYes : t.bkbNo, a.dis ? t.dis[a.dis] : null,
            ].filter(Boolean);
            return (
              <View key={a.key} style={{ flexDirection: 'row', gap: 12 }}>
                <KeyCap k={a.key} />
                <View style={{ flex: 1, gap: 2 }}><Tx bold>{a[lang]}</Tx>{lang === 'es' && a.en !== a.es ? <Tx size={13} color={c.dim}>{a.en}</Tx> : null}<Tx size={14} color={c.dim}>{facts.join(', ')}</Tx></View>
              </View>
            );
          })}
        </Card>
      </Section>
      <Section title={t.dmgFrom} note={t.dmgFromNote}>
        {b.dmg && dmg?.length ? (
          <From old={b.dmg.old}><Card style={{ gap: 12 }}>
            {dmg.map((x) => (
              <View key={x.k} style={{ gap: 5 }}>
                <View style={s.between}><Tx style={{ flex: 1 }}>{x.n}</Tx><Tx bold>{pct(x.v, lang, 0)}</Tx></View><Bar v={x.v} />
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(b.dmg.v.n, b.dmg.old)}</Tx>
          </Card></From>
        ) : <NoData title={t.noData} why={few(MIN.damage)} />}
      </Section>
      <Section title={t.comboAllies} note={t.comboAlliesNote}>
        {mates.length ? <Card style={{ gap: 6, paddingVertical: 10 }}>{mates.map((e) => <EdgeRow key={e.id} e={e} onOpen={open} extra={controlLine(heroById.get(e.id)!, lang, t)} />)}</Card>
          : <NoData title={t.noData} />}
      </Section>
      <NoData title={t.order} why={t.orderWhy} />
    </>
  );
}
