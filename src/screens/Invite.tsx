import { useEffect } from 'react';
import { View } from 'react-native';
import { APP_NAME } from '../config';
import { site, useLoad, useServer, type By } from '../creators/api';
import { Avatar, Button, canShare, CopyButton, Page, Status, useShare } from '../creators/parts';
import { withLang } from '../language';
import LangSwitch from '../LangSwitch';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Head, s, Tx } from '../ui';

function Link({ url: bare }: { url: string }) {
  const { t, lang } = useStore(), share = useShare(), url = withLang(bare, lang);
  return <><View style={{ borderRadius: 14, backgroundColor: c.raised, padding: 14 }}><Tx testID="link" bold selectable>{url.replace(/^https?:\/\//, '')}</Tx></View>{canShare() ? <Button label={t.gr.inviteShare} onPress={() => share(t.gr.inviteText, url)} /> : null}<CopyButton label={t.gr.inviteCopy} text={url} /></>;
}
export default function Invite() {
  const { t } = useStore(), { me, state, refresh } = useServer(), { go } = useNav(), { data } = useLoad<{ friends: number }>(me ? '/api/invite' : null);
  return (
    <Page wide="read" title={t.gr.invite}>
      <Tx>{t.gr.inviteNote}</Tx>
      {state !== 'ok' ? <Status error={state === 'fail' ? 'net' : null} retry={refresh} /> : me ? <><Link url={`${site()}/i/${encodeURIComponent(me.name)}`} />{data ? <Card><Tx testID="friends" bold>{t.gr.friends(data.friends)}</Tx></Card> : null}</> : (
        <><Card style={{ gap: 12 }}><Tx bold>{t.gr.inviteLogin}</Tx><Button label={t.cr.signUp} onPress={() => go({ k: 'account', join: true, act: true })} /></Card><Tx color={c.dim}>{t.gr.inviteOpen}</Tx><Link url={site()} /></>
      )}
    </Page>
  );
}
/** What somebody sees when they open a friend's link. */
export function Invited({ name }: { name: string }) {
  const { t, setFrom } = useStore(), { back } = useNav(), { data, error, load } = useLoad<By>(`/api/invite/${encodeURIComponent(name)}`);
  // The name is in the link itself, so nobody waits for the server to know who invites them. Only something that can be a name is shown.
  const by: By | null = data ?? (error === 'none' || !/^[\p{L}\p{N}._-]{3,20}$/u.test(name) ? null : { name, photo: null, verified: false });
  useEffect(() => { if (data) setFrom(data.name); }, [data]);
  return (
    <View style={{ flex: 1, padding: 20, gap: 18, justifyContent: 'center' }}>
      <View style={s.between}><Head size={42}>{APP_NAME}</Head><LangSwitch /></View>
      {by ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Avatar by={by} size={64} /><Head h={1} testID="invited" size={30} style={{ flex: 1 }}>{t.gr.invited(by.name)}</Head></View> : <Tx bold>{t.gr.invitedGone}</Tx>}
      {error && error !== 'none' ? <View style={{ gap: 8 }}><Tx size={14} color={c.dim}>{t.cr.noNet}</Tx><Button tone="plain" label={t.cr.retry} onPress={load} /></View> : null}
      <Tx size={18}>{t.gr.invitedText}</Tx><Button label={t.gr.enter} onPress={back} /><Tx size={14} color={c.dim}>{t.legal}</Tx>
    </View>
  );
}
