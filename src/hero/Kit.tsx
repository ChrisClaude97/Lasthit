import { View } from 'react-native';
import { ItemArt } from '../art';
import { scopeText } from '../scopeText';
import type { Hero } from '../types';
import { Bar, c, Card, dec, num, pct, s, Section, Tx } from '../ui';
import { useHero } from './shared';

/** What is carried for the team: observers, sentries, smoke and dust, with how often this position buys each one. Any position has it if its games do. */
export function Kit({ hero }: { hero: Hero }) {
  const { b, role, t, lang, iname, sample } = useHero(hero), plan = b.plan, v = b.sight, kit = plan?.kit ?? []; if (!plan || !kit.length) return null;
  return (
    <Section title={t.ro.kit} note={!v ? undefined : role >= 4 ? t.ro.kitNote(dec(v.obs, lang), dec(v.sen, lang)) : scopeText[lang].ownKit(hero.name, dec(v.obs, lang), dec(v.sen, lang))}>
      <Card testID="kit" style={{ gap: 12 }}>
        {kit.map((e) => (
          <View key={e.k} style={{ gap: 5 }}>
            <View style={s.between}><ItemArt k={e.k} w={44} /><Tx bold style={{ flex: 1 }}>{iname(e.k)}</Tx><Tx bold>{pct(e.share, lang, 0)}</Tx></View>
            <Bar v={e.share} /><Tx size={13} color={c.dim}>{t.of(num(e.n, lang), num(plan.n, lang))}</Tx>
          </View>
        ))}
        <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
      </Card>
    </Section>
  );
}
