import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useAlerts } from '../alerts';
import { AlertsSettings } from '../AlertsUI';
import { withLang } from '../language';
import { linkOut } from '../link';
import { useNav } from '../nav';
import { Portrait } from '../art';
import { heroById, useStore } from '../store';
import { c, day, num, s, Tx } from '../ui';
import { say } from '../toast';
import { site, useLoad, useServer, type Profile } from './api';
import { Avatar, Button, canShare, CopyButton, Fail, GuideRow, Name, Page, PLATFORM, Status, Twice, useOpenFail, useSend, useShare } from './parts';
import Report from './Report';

export function UserPage({ name }: { name: string }) {
  const { t, lang } = useStore(), { call } = useServer(), { offer } = useAlerts(), { go } = useNav(), at = `/api/users/${encodeURIComponent(name)}`, { data: p, error, load, setData } = useLoad<Profile>(at), { run, busy, fail } = useSend(), fails = useOpenFail(), share = useShare(), url = `${site()}/u/${encodeURIComponent(name)}`;
  if (!p) return <Page title={name}><Status error={error} retry={load} /></Page>;
  return (
    <Page title={p.name}>
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Avatar by={p} size={84} /><View style={{ flex: 1, gap: 2 }}><Name by={p} size={24} />{p.verified ? <Tx size={14} color={c.int}>{t.cr.verified}</Tx> : null}<Tx size={14} color={c.dim}>{`${t.cr.followersN(num(p.followers, lang))}, ${t.cr.guidesN(num(p.guides, lang))}, ${t.cr.likesN(num(p.likes, lang))}`}</Tx></View></View>
        {p.bio ? <Tx>{p.bio}</Tx> : null}
        {p.channels.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{p.channels.map((x) => <Pressable key={x.url} {...linkOut(x.url, fails)} style={s.chip}><View style={{ alignItems: 'center' }}><Tx size={15} bold>{`${PLATFORM[x.p]}: ${x.name}`}</Tx>{x.ok ? null : <Tx testID="unproved" size={12} color={c.dim}>{t.cr.unproved}</Tx>}</View></Pressable>)}</View> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {p.mine || p.blocked ? null : <Button tone={p.following ? 'plain' : 'main'} busy={busy} label={p.following ? t.cr.unfollow : t.cr.follow} onPress={async () => { const x = await run(() => call<{ following: boolean }>(p.following ? 'DELETE' : 'POST', `${at}/follow`, {})); if (x) say(x.following ? t.say.followed(p.name) : t.say.unfollowed(p.name)); if (x?.following) offer('follow', p.name); if (x) setData({ ...p, ...x, followers: p.followers + (x.following ? 1 : -1) }); }} />}
          {canShare() ? <Button tone="plain" label={t.cr.share} onPress={() => share(p.name, url)} /> : <CopyButton label={t.cr.copyLink} text={withLang(url)} />}
        </View>
        <Fail text={fail?.text} />{p.blocked ? <Tx bold>{t.cr.blockedNote}</Tx> : null}
      </View>
      {p.list.map((g) => <GuideRow key={g.id} g={g} />)}
      {p.mine ? <Button tone="plain" label={t.cr.account} onPress={() => go({ k: 'account' })} /> : <View style={{ gap: 10 }}><Report kind="user" id={p.name} />{p.blocked ? <Button tone="plain" label={t.cr.unblock} onPress={async () => { if (await run(() => call('DELETE', `${at}/block`, {}))) { say(t.say.unblocked(p.name)); load(); } }} /> : <Twice label={t.cr.block} onPress={async () => { if (await run(() => call('POST', `${at}/block`, {}))) load(); }} />}</View>}
    </Page>
  );
}
interface Notice { id: number; kind: string; at: number; read: boolean; guide?: number; by?: string; hero?: number; pos?: number; title?: string; what?: string }
export function Notices() {
  const { t, lang } = useStore(), { go } = useNav(), { call, setUnread } = useServer(), { data, error, load } = useLoad<{ list: Notice[] }>('/api/notices');
  useEffect(() => { if (data?.list.some((n) => !n.read)) call('POST', '/api/notices/read', {}).then(() => setUnread(0)).catch(() => {}); }, [data]);
  const words = (n: Notice) => { const w = t.cr.notice, title = n.title ?? ''; return n.kind === 'guide' ? w.guide(n.by ?? '', heroById.get(n.hero ?? 0)?.name ?? '', (t.posName[n.pos ?? 0] ?? '').toLowerCase()) : n.kind === 'approved' ? w.approved(title) : n.kind === 'featured' ? w.featured(title) : n.kind === 'verified' ? w.verified : n.what === 'comment' ? w.removedComment(title) : w.removedGuide(title); };
  return (
    <Page title={t.cr.notices}>
      {!data ? <Status error={error} retry={load} /> : data.list.length ? data.list.map((n) => (
        <Pressable key={n.id} accessibilityRole="button" disabled={!n.guide} onPress={() => n.guide && go({ k: 'guide', id: n.guide })} style={[s.card, { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, borderLeftColor: n.read ? c.line : c.hot }]}>{heroById.get(n.hero ?? 0) ? <Portrait hero={heroById.get(n.hero!)!} w={72} /> : null}<View style={{ flex: 1, gap: 4 }}><Tx bold={!n.read}>{words(n)}</Tx><Tx size={13} color={c.dim}>{day(n.at, lang)}</Tx></View></Pressable>
      )) : <Tx color={c.dim}>{t.cr.noticeNone}</Tx>}
      <AlertsSettings />
    </Page>
  );
}
