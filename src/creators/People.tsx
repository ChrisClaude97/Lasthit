import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useAlerts } from '../alerts';
import { useNav } from '../nav';
import { Portrait } from '../art';
import { heroById, useStore } from '../store';
import { c, Card, day, Head, num, s, Section, Tx } from '../ui';
import { site, useLoad, useServer, type By, type Profile } from './api';
import { Avatar, Button, canShare, CopyButton, Fail, GuideRow, Name, Page, PLATFORM, share, Status, Twice, useSend } from './parts';
import Report from './Report';

export function UserPage({ name }: { name: string }) {
  const { t, lang } = useStore(), { call } = useServer(), { offer } = useAlerts(), { go } = useNav(), at = `/api/users/${encodeURIComponent(name)}`, { data: p, error, load, setData } = useLoad<Profile>(at), { run, busy, fail } = useSend(), url = `${site()}/u/${encodeURIComponent(name)}`;
  if (!p) return <Page title={name}><Status error={error} retry={load} /></Page>;
  return (
    <Page title={p.name}>
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Avatar by={p} size={84} /><View style={{ flex: 1, gap: 2 }}><Name by={p} size={24} />{p.verified ? <Tx size={14} color={c.int}>{t.cr.verified}</Tx> : null}<Tx size={14} color={c.dim}>{`${t.cr.followersN(num(p.followers, lang))}, ${t.cr.guidesN(num(p.guides, lang))}, ${t.cr.likesN(num(p.likes, lang))}`}</Tx></View></View>
        {p.bio ? <Tx>{p.bio}</Tx> : null}
        {p.channels.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{p.channels.map((x) => <Pressable key={x.url} accessibilityRole="link" onPress={() => Linking.openURL(x.url).catch(() => {})} style={s.chip}><Tx size={15} bold>{`${PLATFORM[x.p]}: ${x.name}`}</Tx></Pressable>)}</View> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {p.mine || p.blocked ? null : <Button tone={p.following ? 'plain' : 'main'} busy={busy} label={p.following ? t.cr.unfollow : t.cr.follow} onPress={async () => { const x = await run(() => call<{ following: boolean }>(p.following ? 'DELETE' : 'POST', `${at}/follow`, {})); if (x?.following) offer('follow', p.name); if (x) setData({ ...p, ...x, followers: p.followers + (x.following ? 1 : -1) }); }} />}
          {canShare() ? <Button tone="plain" label={t.cr.share} onPress={() => share(p.name, url)} /> : <CopyButton label={t.cr.copyLink} text={url} />}
        </View>
        <Fail text={fail?.text} />{p.blocked ? <Tx bold>{t.cr.blockedNote}</Tx> : null}
      </View>
      {p.list.map((g) => <GuideRow key={g.id} g={g} />)}
      {p.mine ? <Button tone="plain" label={t.cr.account} onPress={() => go({ k: 'account' })} /> : <View style={{ gap: 10 }}><Report kind="user" id={p.name} />{p.blocked ? <Button tone="plain" label={t.cr.unblock} onPress={async () => { if (await run(() => call('DELETE', `${at}/block`, {}))) load(); }} /> : <Twice label={t.cr.block} onPress={async () => { if (await run(() => call('POST', `${at}/block`, {}))) load(); }} />}</View>}
    </Page>
  );
}
interface Notice { id: number; kind: string; at: number; read: boolean; guide?: number; by?: string; hero?: number; pos?: number; title?: string; what?: string }
export function Notices() {
  const { t, lang } = useStore(), { go } = useNav(), { call, setUnread } = useServer(), { data, error, load } = useLoad<{ list: Notice[] }>('/api/notices');
  useEffect(() => { if (data?.list.some((n) => !n.read)) call('POST', '/api/notices/read', {}).then(() => setUnread(0)).catch(() => {}); }, [data]);
  const say = (n: Notice) => { const w = t.cr.notice, title = n.title ?? ''; return n.kind === 'guide' ? w.guide(n.by ?? '', heroById.get(n.hero ?? 0)?.name ?? '', (t.posName[n.pos ?? 0] ?? '').toLowerCase()) : n.kind === 'approved' ? w.approved(title) : n.kind === 'featured' ? w.featured(title) : n.kind === 'verified' ? w.verified : n.what === 'comment' ? w.removedComment(title) : w.removedGuide(title); };
  return (
    <Page title={t.cr.notices}>
      {!data ? <Status error={error} retry={load} /> : data.list.length ? data.list.map((n) => (
        <Pressable key={n.id} accessibilityRole="button" disabled={!n.guide} onPress={() => n.guide && go({ k: 'guide', id: n.guide })} style={[s.card, { flexDirection: 'row', alignItems: 'center', borderLeftWidth: 3, borderLeftColor: n.read ? c.line : c.hot }]}>{heroById.get(n.hero ?? 0) ? <Portrait hero={heroById.get(n.hero!)!} w={72} /> : null}<View style={{ flex: 1, gap: 4 }}><Tx bold={!n.read}>{say(n)}</Tx><Tx size={13} color={c.dim}>{day(n.at, lang)}</Tx></View></Pressable>
      )) : <Tx color={c.dim}>{t.cr.noticeNone}</Tx>}
    </Page>
  );
}
interface Case { kind: 'guide' | 'comment' | 'user'; id: number; guide: number | null; title: string; body: string; by: By; at: number; state: string; reports: { reason: string; note: string; by: string; at: number }[] }
interface Log { list: { id: number; action: string; kind: string; about: string; at: number }[]; banned: { name: string; at: number }[] }
export function OwnerPage() {
  const { t, lang } = useStore(), { call } = useServer(), { go } = useNav(), q = useLoad<{ list: Case[] }>('/api/owner/queue'), log = useLoad<Log>('/api/owner/log'), { run, fail } = useSend(), [all, setAll] = useState(false);
  const act = async (action: string, kind: Case['kind'], ref: number | string) => { if (await run(() => call('POST', '/api/owner/act', { action, kind, ref }))) { q.load(); log.load(); } };
  return (
    <Page title={t.cr.owner}>
      <Fail text={fail?.text} />
      <Section title={q.data ? `${t.cr.queue} (${q.data.list.length})` : t.cr.queue}>
        {!q.data ? <Status error={q.error} retry={q.load} /> : q.data.list.length ? q.data.list.map((x) => (
          <Card key={x.kind + x.id} style={{ gap: 9 }}>
            <Tx size={14} bold color={c.all}>{`${t.cr.kinds[x.kind]}. ${x.state === 'review' ? `${t.cr.held}. ` : ''}${x.reports.length ? `${t.cr.reportsN(x.reports.length)}.` : ''}`}</Tx>
            <Name by={x.by} />{x.title && x.kind !== 'user' ? <Tx bold size={17}>{x.title}</Tx> : null}<Tx numberOfLines={8}>{x.body}</Tx>
            {x.reports.length ? <Tx size={14} color={c.dim}>{Object.entries(x.reports.reduce<Record<string, number>>((a, r) => ({ ...a, [r.reason]: (a[r.reason] ?? 0) + 1 }), {})).map(([k, n]) => `${(t.cr.reasons as Record<string, string>)[k]}: ${n}`).join('. ')}</Tx> : null}
            {x.guide ? <Button tone="plain" label={t.cr.seeGuide} onPress={() => go({ k: 'guide', id: x.guide! })} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Button tone="plain" label={t.cr.approve} onPress={() => act('approve', x.kind, x.kind === 'user' ? x.by.name : x.id)} />
              {x.kind === 'user' ? null : <Twice label={t.cr.del} onPress={() => act('delete', x.kind, x.id)} />}<Twice label={t.cr.ban} onPress={() => act('ban', 'user', x.by.name)} />
            </View>
          </Card>
        )) : <Tx color={c.dim}>{t.cr.queueNone}</Tx>}
      </Section>
      {log.data ? (
        <>
          <Section title={t.cr.banned}>{log.data.banned.length ? log.data.banned.map((p) => <View key={p.name} style={s.between}><View style={{ flex: 1 }}><Tx bold>{p.name}</Tx><Tx size={13} color={c.dim}>{day(p.at, lang)}</Tx></View><Button tone="plain" label={t.cr.unban} onPress={() => act('unban', 'user', p.name)} /></View>) : <Tx color={c.dim}>{t.cr.noOne}</Tx>}</Section>
          <Section title={t.cr.log}>{log.data.list.slice(0, all ? 100 : 5).map((x) => <View key={x.id}><Tx><Tx bold>{`${t.cr.acts[x.action] ?? x.action}: `}</Tx>{x.about}</Tx><Tx size={13} color={c.dim}>{day(x.at, lang)}</Tx></View>)}{!log.data.list.length ? <Tx color={c.dim}>{t.cr.noOne}</Tx> : log.data.list.length > 5 && !all ? <Button tone="plain" label={t.cr.more} onPress={() => setAll(true)} /> : null}</Section>
        </>
      ) : null}
    </Page>
  );
}
