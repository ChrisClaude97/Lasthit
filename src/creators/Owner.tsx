import { useState } from 'react';
import { View } from 'react-native';
import { Portrait } from '../art';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import { c, Card, day, Section, s, Tx } from '../ui';
import { useLoad, useServer, type By } from './api';
import { Button, Fail, Name, Page, Status, Twice, useSend } from './parts';

interface Note { id: number; kind: 'error' | 'idea'; body: string; about: { hero?: number; tab?: number; patch?: string; data?: number }; lang: string; by: string | null; at: number; done: boolean }
/** What people wrote, with the page they were on and how old its numbers were. */
function Feedback() {
  const { t, lang } = useStore(), { call } = useServer(), { go } = useNav(), { data, error, load } = useLoad<{ open: number; list: Note[] }>('/api/owner/feedback'), { run, fail } = useSend(), [done, setDone] = useState(false);
  const mark = async (n: Note) => { if (await run(() => call('POST', `/api/owner/feedback/${n.id}`, { done: !n.done }))) load(); }, list = data?.list.filter((n) => n.done === done) ?? [];
  return (
    <Section title={data ? `${t.gr.inbox} (${data.open})` : t.gr.inbox}>
      <Fail text={fail?.text} />
      {!data ? <Status error={error} retry={load} /> : list.length ? list.map((n) => {
        const hero = heroById.get(n.about.hero ?? 0);
        return (
          <View key={n.id} testID="feedback-note"><Card style={{ gap: 9 }}>
            <Tx size={14} bold color={n.kind === 'error' ? c.str : c.int}>{`${t.gr.fbKinds[n.kind]}. ${day(n.at, lang)}`}</Tx>
            <Tx>{n.body}</Tx>
            {hero ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Portrait hero={hero} w={56} /><Tx size={14} color={c.dim} style={{ flex: 1 }}>{`${hero.name}${t.tabs[n.about.tab ?? -1] ? `, ${t.tabs[n.about.tab!]}` : ''}`}</Tx></View> : null}
            <Tx size={14} color={c.dim}>{[n.by ? t.gr.fbBy(n.by) : t.gr.fbNobody, n.about.patch ? `${t.patch} ${n.about.patch}` : '', n.about.data ? t.gr.fbData(day(n.about.data, lang)) : ''].filter(Boolean).join('. ')}.</Tx>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={n.done ? t.gr.fbReopen : t.gr.fbDone} onPress={() => mark(n)} />{hero ? <Button tone="plain" label={t.cr.seeGuide} onPress={() => go({ k: 'hero', id: hero.id })} /> : null}</View>
          </Card></View>
        );
      }) : <Tx color={c.dim}>{done ? t.cr.noOne : t.gr.fbNone}</Tx>}
      {data && (done || data.list.some((n) => n.done)) ? <Button tone="plain" label={done ? t.gr.fbShowOpen : t.gr.fbShowDone} onPress={() => setDone(!done)} /> : null}
    </Section>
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
      <Feedback />
      {log.data ? (
        <>
          <Section title={t.cr.banned}>{log.data.banned.length ? log.data.banned.map((p) => <View key={p.name} style={s.between}><View style={{ flex: 1 }}><Tx bold>{p.name}</Tx><Tx size={13} color={c.dim}>{day(p.at, lang)}</Tx></View><Button tone="plain" label={t.cr.unban} onPress={() => act('unban', 'user', p.name)} /></View>) : <Tx color={c.dim}>{t.cr.noOne}</Tx>}</Section>
          <Section title={t.cr.log}>{log.data.list.slice(0, all ? 100 : 5).map((x) => <View key={x.id}><Tx><Tx bold>{`${t.cr.acts[x.action] ?? x.action}: `}</Tx>{x.about}</Tx><Tx size={13} color={c.dim}>{day(x.at, lang)}</Tx></View>)}{!log.data.list.length ? <Tx color={c.dim}>{t.cr.noOne}</Tx> : log.data.list.length > 5 && !all ? <Button tone="plain" label={t.cr.more} onPress={() => setAll(true)} /> : null}</Section>
        </>
      ) : null}
    </Page>
  );
}
