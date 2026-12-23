import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Chip, day, Head, num, Section, Tx } from '../ui';
import { say } from '../toast';
import { useLoad, useServer, type GuideCard, type Me, type Person } from './api';
import { Avatar, Button, Check, Fail, Field, GuideRow, Name, Page, PersonRow, Status, Twice, useSend } from './parts';

type In = { token?: string; me: Me };
type Waiting = { pending: true; email: string; wait: number };
const EMPTY = { email: '', name: '', password: '', age: false, rules: false };
type Form = typeof EMPTY;
export default function Account({ join }: { join?: boolean }) {
  const { t } = useStore(), { me, state, refresh } = useServer(), [how, setHow] = useState<'in' | 'up' | 'lost'>(join ? 'up' : 'in'), [form, setForm] = useState<Form>(EMPTY), [wait, setWait] = useState<Waiting | null>(null);
  if (state !== 'ok') return <Page title={t.cr.joinTitle}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  const put = (x: Partial<Form>) => setForm((f) => ({ ...f, ...x }));
  return me ? <Mine me={me} /> : wait ? <Code wait={wait} password={form.password} other={() => setWait(null)} /> : how === 'lost' ? <Lost form={form} put={put} close={() => setHow('in')} /> : <Join how={how} turn={setHow} form={form} put={put} onWait={setWait} />;
}
/** In, and back to what they were doing. */
function useEnter() { const { enter, refresh } = useServer(), { back } = useNav(); return (x: In) => { enter(x); refresh(); back(); }; }
const EMAIL = { autoCapitalize: 'none', autoCorrect: false, autoComplete: 'email', keyboardType: 'email-address', maxLength: 254 } as const, SECRET = { secureTextEntry: true, autoCapitalize: 'none', maxLength: 200 } as const;
function Join({ how, turn, form, put, onWait }: { how: 'in' | 'up'; turn: (h: 'in' | 'up' | 'lost') => void; form: Form; put: (x: Partial<Form>) => void; onWait: (x: Waiting) => void }) {
  const { t, lang, from } = useStore(), { call, signups } = useServer(), { go } = useNav(), enter = useEnter(), { run, busy, fail, errorOf, setFail } = useSend(), up = how === 'up', { email, name, password, age, rules } = form, turnTo = (h: 'in' | 'up' | 'lost') => { setFail(null); if (fail?.code === 'wrongPass' || h === 'lost') put({ password: '' }); turn(h); };
  const send = async () => {
    if (busy || !email || !password || (up && !name)) return;
    const x = await run(() => (up ? call<Waiting>('POST', '/api/signup', { email, name, password, age, rules, lang, ...(from ? { from } : {}) }) : call<In | Waiting>('POST', '/api/login', { email, password })), false);
    if (x) { if ('pending' in x) onWait(x); else enter(x); }
  };
  // The owner's own email always gets in, so the form stays there, folded.
  const [anyway, setAnyway] = useState(false), shut = up && !signups && !anyway;
  return (
    <Page title={t.cr.joinTitle}>
      <Tx>{t.cr.joinWhy}</Tx>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Chip label={t.cr.signIn} on={!up} onPress={() => turnTo('in')} /><Chip label={t.cr.signUp} on={up} onPress={() => turnTo('up')} /></View>
      {up && !signups ? <Card><Tx bold>{t.cr.closed}</Tx></Card> : null}
      {shut ? <Button tone="plain" label={t.cr.iOwn} onPress={() => setAnyway(true)} /> : (
        <>
          <Field label={t.cr.email} value={email} onChangeText={(x) => put({ email: x })} {...EMAIL} note={up ? t.cr.emailHint : undefined} error={errorOf('email')} />
          {up ? <Field label={t.cr.name} value={name} onChangeText={(x) => put({ name: x })} autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={20} note={t.cr.nameHint} error={errorOf('name')} /> : null}
          <Field label={t.cr.password} value={password} onChangeText={(x) => put({ password: x })} {...SECRET} autoComplete={up ? 'new-password' : 'current-password'} onSubmitEditing={up ? undefined : send} note={up ? t.cr.passwordHint : undefined} error={errorOf('password')} />
          {up ? (
            <>
              <Card style={{ gap: 6 }}><Tx bold>{t.cr.rulesTitle}</Tx>{t.cr.rulesList.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</Card>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={t.gr.readTerms} onPress={() => go({ k: 'legal', doc: 'terms' })} /><Button tone="plain" label={t.gr.readRules} onPress={() => go({ k: 'legal', doc: 'rules' })} /><Button tone="plain" label={t.gr.readPrivacy} onPress={() => go({ k: 'legal', doc: 'privacy' })} /></View>
              <View><Check label={t.cr.age} on={age} onPress={() => put({ age: !age })} error={errorOf('age')} /><Check label={t.gr.accept} on={rules} onPress={() => put({ rules: !rules })} error={errorOf('rules')} /></View>
            </>
          ) : null}
          <Fail text={fail && !['email', 'name', 'password'].includes(fail.field ?? '') ? fail.text : null} />
          <Button label={busy ? t.cr.sending : up ? t.cr.signUp : t.cr.signIn} busy={busy} disabled={!email || !password || (up && !name)} onPress={send} />
        </>
      )}
      {up ? null : <Button tone="plain" label={t.cr.recover} onPress={() => turnTo('lost')} />}
    </Page>
  );
}
/** Six numbers from the email. There is no account until they are written here. */
function Code({ wait, password, other }: { wait: Waiting; password: string; other: () => void }) {
  const { t } = useStore(), { call } = useServer(), enter = useEnter(), { run, busy, fail } = useSend(), more = useSend(), [code, setCode] = useState(''), [until, setUntil] = useState(() => Date.now() + wait.wait * 1000), [now, setNow] = useState(Date.now), [sent, setSent] = useState(false), left = Math.max(0, Math.ceil((until - now) / 1000)), email = wait.email;
  useEffect(() => { if (Date.now() >= until) return; const x = setInterval(() => { setNow(Date.now()); if (Date.now() >= until) clearInterval(x); }, 500); return () => clearInterval(x); }, [until]);
  useEffect(() => { if (more.fail?.code === 'wait') { setNow(Date.now()); setUntil(Date.now() + (more.fail.more.wait ?? 60) * 1000); } }, [more.fail]);
  const send = async (x: string) => { if (busy) return; const a = await run(() => call<In>('POST', '/api/verify', { email, password, code: x }), false); if (a) enter(a); };
  const type = (v: string) => { const x = v.replace(/\D/g, '').slice(0, 6); setCode(x); if (x.length === 6 && x !== code) send(x); };
  const again = async () => { const x = await more.run(() => call<{ wait?: number }>('POST', '/api/resend', { email }), false); if (x) { setSent(true); setCode(''); setNow(Date.now()); setUntil(Date.now() + 60_000); } };
  return (
    <Page title={t.cr.codeTitle}>
      <Tx testID="code-sent" size={18}>{t.cr.codeWhy(email)}</Tx>
      <Field label={t.cr.code} value={code} onChangeText={type} keyboardType="number-pad" autoComplete="one-time-code" autoFocus maxLength={9} style={{ fontSize: 30, lineHeight: 36, letterSpacing: 8, textAlign: 'center' }} error={fail?.text} />
      <Button label={busy ? t.cr.sending : t.cr.confirm} busy={busy} disabled={code.length !== 6} onPress={() => send(code)} />
      {sent ? <Tx size={14} bold>{t.cr.resent}</Tx> : null}<Fail text={more.fail && more.fail.code !== 'wait' ? more.fail.text : null} />
      <View style={{ gap: 10 }}><Button tone="plain" label={left ? t.cr.resendIn(left) : t.cr.resend} disabled={left > 0} busy={more.busy} onPress={again} /><Button tone="plain" label={t.cr.otherEmail} onPress={other} /></View>
      <Tx size={14} color={c.dim}>{t.cr.codeLater}</Tx>
    </Page>
  );
}
function Lost({ form, put, close }: { form: Form; put: (x: Partial<Form>) => void; close: () => void }) {
  const { t } = useStore(), { call } = useServer(), { run, busy, fail, errorOf } = useSend(), [sent, setSent] = useState<string | null>(null), send = async () => { if (!busy && form.email && (await run(() => call('POST', '/api/forgot', { email: form.email }), false))) setSent(form.email.trim()); };
  return (
    <Page title={t.cr.resetTitle}>
      {sent ? <Card><Tx testID="reset-sent" bold>{t.cr.lostSent(sent)}</Tx></Card> : (
        <><Tx>{t.cr.lostWhy}</Tx><Field label={t.cr.email} value={form.email} onChangeText={(x) => put({ email: x })} {...EMAIL} onSubmitEditing={send} error={errorOf('email')} /><Fail text={fail && !fail.field ? fail.text : null} /><Button label={busy ? t.cr.sending : t.cr.lostSend} busy={busy} disabled={!form.email} onPress={send} /></>
      )}
      <Button tone="plain" label={t.cr.toSignIn} onPress={close} />
    </Page>
  );
}
/** The pages of the links in our emails. Both ask for a password: having the email open is not enough. */
function FromMail({ token, title, why, label, field, path, hint }: { token?: string; title: string; why: string; label: string; field: string; path: string; hint?: boolean }) {
  const { t } = useStore(), { call, enter, refresh } = useServer(), { replace } = useNav(), { run, busy, fail } = useSend(), [password, setPassword] = useState(''), dead = !token || ['linkOld', 'resetOld'].includes(fail?.code ?? '');
  const send = async () => { if (busy || !password) return; const x = await run(() => call<In>('POST', path, { token, password }), false); if (x) { enter(x); refresh(); replace({ k: 'account' }); } };
  return (
    <Page title={title}>
      {dead ? <Card style={{ gap: 12 }}><Tx bold>{fail?.text ?? t.cr.linkGone}</Tx><Button label={t.cr.toSignIn} onPress={() => replace({ k: 'account' })} /></Card> : (
        <><Tx>{why}</Tx><Field label={field} value={password} onChangeText={setPassword} {...SECRET} autoComplete={hint ? 'new-password' : 'current-password'} onSubmitEditing={send} note={hint ? t.cr.passwordHint : undefined} error={fail?.text} /><Button label={busy ? t.cr.sending : label} busy={busy} disabled={!password} onPress={send} /></>
      )}
    </Page>
  );
}
export const Verify = ({ token }: { token?: string }) => { const { t } = useStore(); return <FromMail token={token} title={t.cr.verifyTitle} why={t.cr.verifyWhy} label={t.cr.confirm} field={t.cr.password} path="/api/verify" />; };
export const Reset = ({ token }: { token?: string }) => { const { t } = useStore(); return <FromMail token={token} title={t.cr.resetTitle} why={t.cr.resetWhy} label={t.cr.changePassword} field={t.cr.newPassword} path="/api/reset" hint />; };
function Mine({ me }: { me: Me }) {
  const { t, lang } = useStore(), { call, setMe, leave } = useServer(), { go } = useNav(), edit = useSend(), pass = useSend(), gone = useSend(), blocked = useLoad<{ list: string[] }>('/api/blocked');
  const [bio, setBio] = useState(me.bio), [links, setLinks] = useState([0, 1, 2].map((i) => me.channels[i]?.url ?? '')), [saved, setSaved] = useState(false), [current, setCurrent] = useState(''), [next, setNext] = useState(''), [changed, setChanged] = useState(false), [last, setLast] = useState('');
  const save = async () => { setSaved(false); const x = await edit.run(() => call<Me>('PATCH', '/api/me', { bio, ...(me.linksFrom ? {} : { channels: links.map((l) => l.trim()).filter(Boolean) }) })); if (x) { setMe(x); setSaved(true); say(t.cr.saved); } };
  return (
    <Page title={t.cr.account}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Avatar by={me} size={64} /><View style={{ flex: 1 }}><Name by={me} size={22} /><Tx testID="my-email" size={14} color={c.dim}>{me.email}</Tx></View></View>
      <View style={{ gap: 10 }}><Button label={t.cr.publish} onPress={() => go({ k: 'write' })} /><Button tone="plain" label={t.cr.myGuides} onPress={() => go({ k: 'mine' })} /><Button tone="plain" label={t.cr.myProfile} onPress={() => go({ k: 'user', name: me.name })} />{me.owner ? <Button tone="plain" label={t.gr.board} onPress={() => go({ k: 'owner' })} /> : null}</View>
      <Section title={t.cr.settings}>
        <Field label={t.cr.bio} value={bio} onChangeText={setBio} multiline maxLength={300} placeholder={t.cr.bioHint} style={{ minHeight: 90 }} error={edit.errorOf('bio')} />
        {me.linksFrom ? <Tx size={14} color={c.dim}>{t.cr.linksFrom(day(me.linksFrom, lang))}</Tx> : links.map((l, i) => <Field key={i} label={`${t.cr.channels} (${i + 1})`} value={l} onChangeText={(x) => setLinks(links.map((y, j) => (j === i ? x : y)))} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={200} note={i ? undefined : t.cr.channelHint} error={edit.fail?.field === 'channels' && (edit.fail.at ?? 0) === i ? edit.fail.text : null} />)}
        <Tx size={14} color={c.dim}>{t.cr.photoNote}</Tx>
        <Fail text={edit.fail && !edit.fail.field ? edit.fail.text : null} /><Button label={saved ? t.cr.saved : t.cr.save} busy={edit.busy} onPress={save} />
      </Section>
      <Section title={t.cr.changePassword}>
        <Field label={t.cr.current} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" error={pass.errorOf('current')} /><Field label={t.cr.newPassword} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" note={t.cr.passwordHint} error={pass.errorOf('password')} />
        <Fail text={pass.fail && !pass.fail.field ? pass.fail.text : null} /><Button tone="plain" busy={pass.busy} label={changed ? t.cr.saved : t.cr.changePassword} disabled={!current || !next} onPress={async () => { if (await pass.run(() => call('PATCH', '/api/me', { current, password: next }))) { setChanged(true); setCurrent(''); setNext(''); say(t.cr.saved); } }} />
      </Section>
      {blocked.data?.list.length ? <Section title={t.cr.blockedPeople}>{blocked.data.list.map((n) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tx bold style={{ flex: 1 }}>{n}</Tx><Button tone="plain" label={t.cr.unblock} onPress={async () => { if (await edit.run(() => call('DELETE', `/api/users/${encodeURIComponent(n)}/block`, {}))) { say(t.say.unblocked(n)); blocked.load(); } }} /></View>)}</Section> : null}
      <Button tone="plain" label={t.cr.signOut} onPress={leave} />
      <Section title={t.cr.deleteAccount} note={t.cr.deleteWhy}>
        <Field label={t.cr.password} value={last} onChangeText={setLast} secureTextEntry autoCapitalize="none" error={gone.fail?.text} />
        {last ? <Twice label={t.cr.deleteAccount} onPress={async () => { if (await gone.run(() => call('POST', '/api/me/delete', { password: last }))) leave(); }} /> : null}
      </Section>
    </Page>
  );
}
type Stats = Record<'views' | 'likes' | 'clicks' | 'follows' | 'views7' | 'likes7' | 'clicks7' | 'follows7', number>;
export function MyGuides() {
  const { t, lang } = useStore(), { data, error, load } = useLoad<{ list: (GuideCard & { stats: Stats })[] }>('/api/mine');
  return (
    <Page title={t.cr.myGuides}>
      <Tx size={14} color={c.dim}>{t.cr.statsNote}</Tx>
      {!data ? <Status error={error} retry={load} /> : data.list.length ? data.list.map((g) => <GuideRow key={g.id} g={g} extra={(
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}>
          {(['views', 'likes', 'clicks', 'follows'] as const).map((k) => <View key={k} style={{ width: '46%' }}><Tx size={13} color={c.dim}>{t.cr.stats[k]}</Tx><Head size={26} accessibilityRole="none">{num(g.stats[k], lang)}</Head><Tx size={13} color={c.dim}>{t.cr.last7(num(g.stats[`${k}7`], lang))}</Tx></View>)}
        </View>
      )} />) : <Tx color={c.dim}>{t.cr.noGuides}</Tx>}
    </Page>
  );
}
export function Following() {
  const { t } = useStore(), { data, error, load } = useLoad<{ list: Person[] }>('/api/following');
  return <Page title={t.cr.following}>{!data ? <Status error={error} retry={load} /> : data.list.length ? <View>{data.list.map((p) => <PersonRow key={p.name} p={p} />)}</View> : <Tx color={c.dim}>{t.cr.followingNone}</Tx>}</Page>;
}
