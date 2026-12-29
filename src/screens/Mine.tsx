import { Pressable, View } from 'react-native';
import { useLoad, useServer, type GuideCard } from '../creators/api';
import { Button, GuideRow } from '../creators/parts';
import { useNav } from '../nav';
import { scopeText } from '../scopeText';
import { useStore } from '../store';
import { c, Section, Tx } from '../ui';

const DAYS = 14;

/** New guides, only from the creators they follow: the server is who filters. Empty for a guest, for who follows nobody and while the answer comes. */
export function useNewGuides() {
  const { me } = useServer(), { data } = useLoad<{ list: GuideCard[] }>(me ? '/api/guides?following=1&sort=new' : null), since = Date.now() / 1000 - DAYS * 86400;
  return me ? data?.list.filter((g) => g.at >= since).slice(0, 3) ?? [] : [];
}
/** With guides, the second thing of the front page. */
export function NewGuides({ list }: { list: GuideCard[] }) {
  const { t } = useStore();
  return <View testID="new-guides"><Section title={t.me.newGuides} note={t.me.newGuidesNote}><View style={{ gap: 10 }}>{list.map((g) => <GuideRow key={g.id} g={g} />)}</View></Section></View>;
}
/** Without any, one line further down: the best place of the page is not for saying that there is nothing. The button is always whole: on the narrowest phones it is the text that takes a second line. */
export function NoNewGuides() {
  const { t, lang } = useStore(), { me } = useServer(), { section } = useNav();
  return <View testID="no-new-guides" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tx size={14} color={c.dim} style={{ flex: 1 }}>{me ? t.me.newNone : scopeText[lang].follow}</Tx><Button tone="plain" label={t.me.seeCreators} onPress={() => section(2)} /></View>;
}
