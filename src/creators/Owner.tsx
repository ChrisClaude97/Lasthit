import { useState } from 'react';
import { View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { Portrait } from '../art';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import type { Entry } from '../types';
import { ENOUGH_RANKED } from '../config';
import { c, Card, day, Head, moment, num, Section, s, Tx } from '../ui';
import { useLoad, useServer, type By } from './api';
import { PlanOwner } from './PlanUI';
import { Button, Fail, Name, Page, Status, Twice, useOpen, useSend } from './parts';

interface Note { id: number; kind: 'error' | 'idea'; body: string; about: { hero?: number; tab?: number; patch?: string; data?: number }; lang: string; by: string | null; email: string | null; at: number; done: boolean }
/** What people wrote, with the page they were on and how old its numbers were. */
function Feedback({ changed }: { changed: () => void }) {
  const { t, lang } = useStore(), { call } = useServer(), { go } = useNav(), { data, error, load } = useLoad<{ open: number; list: Note[] }>('/api/owner/feedback'), { run, fail } = useSend(), [done, setDone] = useState(false);
  const mark = async (n: Note) => { if (await run(() => call('POST', `/api/owner/feedback/${n.id}`, { done: !n.done }))) { load(); changed(); } }, list = data?.list.filter((n) => n.done === done) ?? [];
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
            {n.email ? <Tx selectable size={14}>{n.email}</Tx> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={n.done ? t.gr.fbReopen : t.gr.fbDone} onPress={() => mark(n)} />{hero ? <Button tone="plain" label={t.cr.seeGuide} onPress={() => go({ k: 'hero', id: hero.id })} /> : null}</View>
          </Card></View>
        );
      }) : <Tx color={c.dim}>{done ? t.cr.noOne : t.gr.fbNone}</Tx>}
      {data && (done || data.list.some((n) => n.done)) ? <Button tone="plain" label={done ? t.gr.fbShowOpen : t.gr.fbShowDone} onPress={() => setDone(!done)} /> : null}
    </Section>
  );
}
interface Summary { users: number; users_week: number; seen_week: number; verified: number; banned: number; invited: number; guides: number; guides_week: number; creators: number; comments_week: number; likes_week: number; feedback: number; devices: number; tens: number; generals: number; sent_week: number; failed_week: number; signups: boolean; mail: { on: boolean; last: number | null; fail: { at: number; why: string } | null; today: number; most: number } }
const RUNS = 'https://github.com/ChrisClaude97/Lasthit/actions', LATE = 30;
/** What the daily job says about itself. It reaches the phone with the data, so it is there even if our server is not. */
function Daily() {
  const { t, lang, status } = useStore(), g = t.gr, x = status.live, n = (v: number) => num(v, lang), hours = Math.floor((Date.now() / 1000 - status.at) / 3600), fails = status.log.filter((e): e is Extract<Entry, { k: 'fail' }> => e.k === 'fail');
  const bad = status.fail ? g.dFail(moment(status.fail.since, lang)) : status.wait === 'facts' ? g.dFacts(x.id) : status.wait ? g.dWait(x.id, n(x.ranked ?? 0), n(ENOUGH_RANKED)) : hours >= LATE ? g.dLate(n(hours)) : null, tone = status.fail || (!status.wait && bad) ? c.bad : status.wait ? c.all : c.good;
  return (
    <Section title={g.daily}>
      <View testID="daily"><Card style={{ gap: 10, borderLeftWidth: 5, borderLeftColor: tone }}>
        <Tx bold size={18} color={tone}>{`${bad ?? g.dOk}.`}</Tx>{status.fail ? <Tx size={14}>{status.fail.what}</Tx> : null}
        <View><Tx>{`${g.dLast}: ${moment(status.at, lang)}`}</Tx><Tx>{g.dCounts(x.id, n(x.ranked ?? 0), n(x.pro))}</Tx><Tx size={14} color={c.dim}>{`${g.dCheck}: ${moment(status.checkedAt, lang)}`}</Tx></View>
        <View style={{ gap: 4 }}><Tx bold size={14} color={c.dim}>{g.dFails}</Tx>{fails.length ? fails.slice(0, 5).map((e) => <Tx key={e.at} size={14}>{`${moment(e.at, lang)}: ${e.what}`}</Tx>) : <Tx size={14} color={c.dim}>{g.dNoFails}</Tx>}</View>
        <Button tone="plain" label={g.dRuns} onPress={() => open(RUNS)} />
      </Card></View>
    </Section>
  );
}
/** Screens that failed on somebody's device, grouped. No person behind any of them. */
function Crashes() {
  const { t, lang } = useStore(), { data } = useLoad<{ list: { page: string; message: string; spot: string; on: string; n: number; first: number; at: number }[] }>('/api/owner/crashes'); if (!data) return null;
  return (
    <Section title={t.say.crashes} note={t.say.crashesNote}>
      <Card style={{ gap: 12 }}>{data.list.length ? data.list.map((x, i) => <View key={i} testID="crash" style={{ gap: 2 }}><Tx bold size={14}>{`${x.page} (${x.on}): ${t.say.times(num(x.n, lang))}, ${moment(x.at, lang)}`}</Tx><Tx size={14}>{x.message}</Tx><Tx size={13} color={c.dim} numberOfLines={3}>{x.spot}</Tx></View>) : <Tx color={c.dim}>{t.say.noCrashes}</Tx>}</Card>
    </Section>
  );
}
function Glance({ x, queue }: { x: Summary; queue?: number }) {
  const { t, lang } = useStore(), g = t.gr, n = (v: number) => num(v, lang), plus = (v: number) => (v ? `+${n(v)}` : '0');
  const tiles: [keyof typeof g.nums, number | undefined, string?, boolean?][] = [['users', x.users, `${g.inWeek(plus(x.users_week))}. ${g.came(n(x.seen_week))}`], ['guides', x.guides, g.inWeek(plus(x.guides_week))], ['queue', queue, undefined, !!queue], ['feedback', x.feedback, undefined, !!x.feedback], ['creators', x.creators, g.active30], ['tens', x.tens, g.generals(n(x.generals))], ['phones', x.devices, g.sentWeek(n(x.sent_week), n(x.failed_week))]];
  return (
    <Section title={g.now2} note={g.onlyYou}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {tiles.map(([k, v, more, alert]) => <View key={k} testID={`tile-${k}`} style={{ flexGrow: 1, flexBasis: 150 }}><Card style={{ gap: 2, flex: 1, borderWidth: 1.5, borderColor: alert ? c.all : c.card }}><Head size={38} color={alert ? c.all : c.ink}>{v === undefined ? '...' : n(v)}</Head><Tx bold size={14}>{g.nums[k]}</Tx>{more ? <Tx size={14} color={c.dim}>{more}</Tx> : null}</Card></View>)}
      </View>
      <Tx size={14} color={c.dim}>{`${g.more2(n(x.verified), n(x.invited), n(x.banned))} ${g.activity(n(x.comments_week), n(x.likes_week))}`}</Tx>
    </Section>
  );
}
/** Who may come in, whether the emails go out, and one test notification for the owner's own devices. */
function Doors({ x, changed }: { x: Summary; changed: () => void }) {
  const { t, lang } = useStore(), g = t.gr, { call, refresh } = useServer(), door = useSend(), push = useSend(), [open, setOpen] = useState(x.signups), [got, setGot] = useState<{ status: string }[] | null>(null), n = (v: number) => num(v, lang), m = x.mail;
  const flip = async (v: boolean) => { setOpen(v); if (await door.run(() => call('POST', '/api/owner/signups', { open: v }))) { changed(); refresh(); } else setOpen(!v); };
  return (
    <Section title={g.doors}>
      <Card style={{ gap: 14 }}>
        <View style={s.between}><View style={{ flex: 1, paddingRight: 12, gap: 2 }}><Tx bold>{g.doorsOn}</Tx><Tx size={14} color={c.dim}>{open ? g.open : g.shut}</Tx></View><Toggle label={g.doorsOn} on={open} onChange={flip} /></View><Fail text={door.fail?.text} />
        <Tx testID="mail-state" bold={!m.on || !!m.fail} color={!m.on || m.fail ? c.bad : c.ink}>{!m.on ? g.mailOff : m.fail ? g.mailBad(moment(m.fail.at, lang), m.fail.why) : `${g.mailOk(n(m.today), n(m.most))}${m.last ? ` ${g.mailLast(moment(m.last, lang))}` : ''}`}</Tx>
        <Button tone="plain" label={g.tryPush} busy={push.busy} onPress={async () => { setGot(null); const r = await push.run(() => call<{ list: { status: string }[] }>('POST', '/api/owner/push-test', {})); if (r) setGot(r.list); }} /><Fail text={push.fail?.text} />
        {got ? <Tx testID="push-test" size={14} bold>{got.length ? g.trySent(n(got.filter((y) => /^(201|200|ok)$/.test(y.status)).length), n(got.length)) : g.tryNone}</Tx> : null}
      </Card>
    </Section>
  );
}
interface Case { kind: 'guide' | 'comment' | 'user'; id: number; guide: number | null; title: string; body: string; by: By; at: number; state: string; reports: { reason: string; note: string; by: string; at: number }[] }
interface Log { list: { id: number; action: string; kind: string; about: string; at: number }[]; banned: { name: string; at: number }[] }
export function OwnerPage() {
  const { t, lang } = useStore(), { call } = useServer(), { go } = useNav(), q = useLoad<{ list: Case[] }>('/api/owner/queue'), log = useLoad<Log>('/api/owner/log'), sum = useLoad<Summary>('/api/owner/summary'), { run, fail } = useSend(), [all, setAll] = useState(false);
  const act = async (action: string, kind: Case['kind'], ref: number | string) => { if (await run(() => call('POST', '/api/owner/act', { action, kind, ref }))) { q.load(); log.load(); sum.load(); } };
  return (
    <Page title={t.gr.board}>
      <Daily />
      {sum.data ? <><Glance x={sum.data} queue={q.data?.list.length} /><Doors x={sum.data} changed={sum.load} /><PlanOwner /><Crashes /></> : <Status error={sum.error} retry={sum.load} />}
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
      <Feedback changed={sum.load} />
      {log.data ? (
        <>
          <Section title={t.cr.banned}>{log.data.banned.length ? log.data.banned.map((p) => <View key={p.name} style={s.between}><View style={{ flex: 1 }}><Tx bold>{p.name}</Tx><Tx size={13} color={c.dim}>{day(p.at, lang)}</Tx></View><Button tone="plain" label={t.cr.unban} onPress={() => act('unban', 'user', p.name)} /></View>) : <Tx color={c.dim}>{t.cr.noOne}</Tx>}</Section>
          <Section title={t.cr.log}>{log.data.list.slice(0, all ? 100 : 5).map((x) => <View key={x.id}><Tx><Tx bold>{`${t.cr.acts[x.action] ?? x.action}: `}</Tx>{x.about}</Tx><Tx size={13} color={c.dim}>{day(x.at, lang)}</Tx></View>)}{!log.data.list.length ? <Tx color={c.dim}>{t.cr.noOne}</Tx> : log.data.list.length > 5 && !all ? <Button tone="plain" label={t.cr.more} onPress={() => setAll(true)} /> : null}</Section>
        </>
      ) : null}
    </Page>
  );
}
