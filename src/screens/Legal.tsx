import { View } from 'react-native';
import { useServer } from '../creators/api';
import { Button, Page, useOpenFail } from '../creators/parts';
import { DOCS, LEGAL, SINCE, type Doc } from '../legal';
import { linkOut } from '../link';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Chip, day, Head, Row, Tx } from '../ui';

export default function Legal({ doc }: { doc: Doc }) {
  const { t, lang } = useStore(), { go, replace } = useNav(), x = LEGAL[lang][doc], { contact } = useServer(), fails = useOpenFail();
  return (
    <Page wide="read" title={x.title}>
      <Row>{DOCS.map((k) => <Chip key={k} label={LEGAL[lang][k].title} on={k === doc} onPress={() => replace({ k: 'legal', doc: k })} />)}</Row>
      <Tx size={14} color={c.dim}>{t.gr.since(day(Date.parse(`${SINCE}T12:00:00Z`) / 1000, lang))}</Tx>
      {x.parts.map((s) => <View key={s.h} style={{ gap: 8 }}><Head h={2} size={24}>{s.h}</Head>{s.p.map((p) => <Tx key={p}>{p}</Tx>)}</View>)}
      {contact ? <View style={{ gap: 6 }}><Head h={2} size={24}>{t.gr.contact}</Head><Tx>{t.gr.contactNote}</Tx><Tx testID="contact" bold selectable {...linkOut(`mailto:${contact}`, fails)}>{contact}</Tx></View> : null}
      <Button tone="plain" label={t.gr.write} onPress={() => go({ k: 'feedback', kind: 'idea' })} />
    </Page>
  );
}
/** At the foot of the main pages: whose guide this is, where the numbers come from, and the four texts. */
/** `here`: on the page of how we count itself, without the way to it. */
export function Footer({ here }: { here?: boolean }) {
  const { t, lang } = useStore(), { go, section } = useNav();
  return (
    <View testID="footer" style={{ gap: 8 }}>
      <Tx size={14} color={c.dim}>{t.legal}</Tx><Tx size={14} color={c.dim}>{t.credit}</Tx>
      <Row>{here ? null : <Chip label={t.data} onPress={() => section(5)} />}{DOCS.map((k) => <Chip key={k} label={LEGAL[lang][k].title} onPress={() => go({ k: 'legal', doc: k })} />)}</Row>
    </View>
  );
}
