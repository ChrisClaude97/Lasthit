import { View } from 'react-native';
import { MIN } from '../config';
import { TalentTree } from '../TalentTree';
import { scopeText } from '../scopeText';
import type { Hero } from '../types';
import { c, Card, NoData, num, pct, Section, Tx } from '../ui';
import { useHero } from './shared';

/** The hero's talent tree with how many took each one. The marked one was taken by more than half. */
export default function Talents({ hero }: { hero: Hero }) {
  const { b, t, lang, few, sample } = useHero(hero), tal = b.tal, cut = b.now?.cut, lost = [20, 25].flatMap((l, i) => (cut && cut[i] >= 0.01 * b.n ? [{ l, n: cut[i] }] : [])), enough = tal.some((x) => x.n >= MIN.talentTier);
  return (
    <Section title={t.talTree} note={enough ? `${t.talNote} ${t.ct.talRest} ${sample(b.n)}` : undefined}>
      {enough ? null : <NoData title={t.noData} why={few(MIN.talentTier)} />}
      <Card>
        <TalentTree hero={hero} levels={tal.map((l) => { const ok = l.n >= MIN.talentTier; return {
          level: l.level, foot: !enough ? undefined : ok ? t.ct.tal(l.level, num(l.n, lang), num(b.n, lang)) : t.ct.talFew(l.level, l.n, num(b.n, lang), MIN.talentTier),
          pair: l.sides.map((x) => ({ id: x.t.id, en: x.t.en, name: x.t[lang], icon: x.t.icon, on: ok && x.share! > 0.5, ...(ok ? { big: pct(x.share!, lang, 0), sub: `${t.of(num(x.n, lang), num(l.n, lang))}. ${x.wr === null ? t.au.wonFew(num(x.n, lang)) : t.au.won(num(x.w, lang), num(x.n, lang), pct(x.wr, lang, 0))}` } : enough ? { sub: t.ro.games(num(x.n, lang)) } : {}) })) as any,
        }; })} />
        {lost.map((x) => <Tx key={x.l} testID={`talent-cut-${x.l}`} size={14}>{scopeText[lang].cut(num(x.n, lang), num(b.n, lang), x.l)}</Tx>)}
        {hero.attr === 'all' && hero.tal.flat().some((x) => /^\+\d+ (Strength|Agility|Intelligence)$/.test(x.en)) ? <Tx testID="universal" size={13} color={c.dim}>{t.ls.hero.universal(hero.name, hero.tal.flat().find((x) => /^\+\d+ (Strength|Agility|Intelligence)$/.test(x.en))![lang])}</Tx> : null}
      </Card>
    </Section>
  );
}
