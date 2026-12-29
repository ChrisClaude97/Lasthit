import { useContext, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { doorText } from '../doorText';
import { linkTo } from '../link';
import { useNav } from '../nav';
import { Portrait } from '../art';
import { heroById, useStore } from '../store';
import { c, Card, Chip, Tx } from '../ui';
import Profile from './Profile';
import { useLoad, useServer, type GuideCard, type Me, type Person } from './api';
import { StatsOf, type Stats } from './Own';
import { Button, Check, Fail, Field, FrontContext, GuideRow, Page, PersonRow, Status, useSend } from './parts';

type In = { token?: string; me: Me };
type Waiting = { pending: true; email: string; wait: number };
const EMPTY = { email: '', name: '', password: '', age: false, rules: false };
type Form = typeof EMPTY;
/** Signed in: their profile. Otherwise, the way in. It is also the first screen of LastHit when nobody is signed in. */
export default function Account({ join, act, hero }: { join?: boolean; act?: boolean; hero?: number }) {
  const { t } = useStore(), { me, state, refresh } = useServer(), front = !!useContext(FrontContext), [how, setHow] = useState<'in' | 'up' | 'lost'>(join ? 'up' : 'in'), [form, setForm] = useState<Form>(EMPTY), [wait, setWait] = useState<Waiting | null>(null);
  // The first screen doesn't wait for the server: they can start writing while it wakes up.
  if (state !== 'ok' && !front && !(state === 'fail' && me)) return <Page wide="read" title={t.cr.joinTitle}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  const put = (x: Partial<Form>) => setForm((f) => ({ ...f, ...x }));
  return me ? <Profile me={me} /> : wait ? <Code act={act} hero={hero} wait={wait} password={form.password} other={() => setWait(null)} /> : how === 'lost' ? <Lost form={form} put={put} close={() => setHow('in')} /> : <Join act={act} hero={hero} how={how} turn={setHow} form={form} put={put} onWait={setWait} />;
}
/** In. From the first screen, to their profile. From something that needed the account, back to it. From anywhere else this same page becomes their profile. */
function useEnter(act?: boolean) { const { enter, refresh } = useServer(), { back, go } = useNav(), front = useContext(FrontContext); return (x: In) => { enter(x); refresh(); if (front) { if (!front.linked) go({ k: 'account' }); } else if (act) back(); }; }
const EMAIL = { autoCapitalize: 'none', autoCorrect: false, autoComplete: 'email', keyboardType: 'email-address', maxLength: 254 } as const, SECRET = { secureTextEntry: true, autoCapitalize: 'none', maxLength: 200 } as const;
/** Only on the first screen, that doesn't wait for the server: why what they send can take a while. */
function Slow() {
  const { t } = useStore(), { state } = useServer(), [late, setLate] = useState(false);
  useEffect(() => { if (state === 'ok') return; const x = setTimeout(() => setLate(true), 5000); return () => clearTimeout(x); }, [state]);
  return state !== 'ok' && (late || state === 'fail') ? <Tx testID="slow" size={14} color={c.dim}>{state === 'fail' ? t.cr.noNet : t.cr.waking}</Tx> : null;
}
/** They come from a guide they wrote without an account: it says which one, that it is safe, and what happens when they get in. */
function Door({ hero }: { hero?: number }) {
  const { t } = useStore(), { back } = useNav(), h = heroById.get(hero ?? 0); if (!h) return null;
  return <Card testID="door" style={{ gap: 12, borderLeftWidth: 4, borderLeftColor: c.hot }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Portrait hero={h} w={84} /><Tx bold size={18} style={{ flex: 1 }}>{t.cl.door(h.name)}</Tx></View><Tx>{t.cl.doorWhy}</Tx><Button tone="plain" label={t.cl.doorBack} onPress={back} /></Card>;
}
function Join({ act, hero, how, turn, form, put, onWait }: { act?: boolean; hero?: number; how: 'in' | 'up'; turn: (h: 'in' | 'up' | 'lost') => void; form: Form; put: (x: Partial<Form>) => void; onWait: (x: Waiting) => void }) {
  const { t, lang, from } = useStore(), { call, signups, steam, state } = useServer(), { go } = useNav(), enter = useEnter(act), front = !!useContext(FrontContext), { run, busy, fail, errorOf, setFail } = useSend(true), up = how === 'up', { email, name, password, age, rules } = form, turnTo = (h: 'in' | 'up' | 'lost') => { setFail(null); if (fail?.code === 'wrongPass' || h === 'lost') put({ password: '' }); turn(h); };
  const send = async () => {
    if (busy || !email || !password || (up && !name)) return;
    const x = await run(() => (up ? call<Waiting>('POST', '/api/signup', { email, name, password, age, rules, lang, ...(from ? { from } : {}) }) : call<In | Waiting>('POST', '/api/login', { email, password })), false);
    if (x) { if ('pending' in x) onWait(x); else enter(x); }
  };
  // The owner's own email always gets in, so the form stays there, folded.
  const [anyway, setAnyway] = useState(false), closed = up && !signups && state === 'ok', shut = closed && !anyway;
  return (
    <Page wide="read" title={front ? (up ? t.cr.gateUp : t.cr.gateIn) : t.cr.joinTitle}>
      {hero ? <Door hero={hero} /> : <Tx>{front ? (steam ? t.cr.gateSteam : t.cr.gateWhy) : t.cr.joinWhy}</Tx>}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Chip label={t.cr.signIn} on={!up} onPress={() => turnTo('in')} /><Chip label={t.cr.signUp} on={up} onPress={() => turnTo('up')} /></View>
      {steam && !hero && !front ? <Card testID="steam-door" style={{ gap: 6, borderLeftWidth: 4, borderLeftColor: c.hot }}><Tx bold size={18}>{doorText[lang].steam.title}</Tx><Tx size={14}>{doorText[lang].steam.inside}</Tx><Pressable {...linkTo({ k: 'summary' }, go)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{doorText[lang].steam.how}</Tx></Pressable></Card> : null}
      {closed ? <Card><Tx bold>{t.cr.closed}</Tx></Card> : null}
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
          {front ? <Slow /> : null}<Button label={busy ? t.cr.sending : up ? t.cr.signUp : t.cr.signIn} busy={busy} disabled={!email || !password || (up && !name)} onPress={send} />
        </>
      )}
      {up ? null : <Button tone="plain" label={t.cr.recover} onPress={() => turnTo('lost')} />}
    </Page>
  );
}
/** Six numbers from the email. There is no account until they are written here. */
function Code({ act, hero, wait, password, other }: { act?: boolean; hero?: number; wait: Waiting; password: string; other: () => void }) {
  const { t } = useStore(), { call } = useServer(), enter = useEnter(act), { run, busy, fail } = useSend(true), more = useSend(true), [code, setCode] = useState(''), [until, setUntil] = useState(() => Date.now() + wait.wait * 1000), [now, setNow] = useState(Date.now), [sent, setSent] = useState(false), left = Math.max(0, Math.ceil((until - now) / 1000)), email = wait.email;
  useEffect(() => { if (Date.now() >= until) return; const x = setInterval(() => { setNow(Date.now()); if (Date.now() >= until) clearInterval(x); }, 500); return () => clearInterval(x); }, [until]);
  useEffect(() => { if (more.fail?.code === 'wait') { setNow(Date.now()); setUntil(Date.now() + (more.fail.more.wait ?? 60) * 1000); } }, [more.fail]);
  const send = async (x: string) => { if (busy) return; const a = await run(() => call<In>('POST', '/api/verify', { email, password, code: x }), false); if (a) enter(a); };
  const type = (v: string) => { const x = v.replace(/\D/g, '').slice(0, 6); setCode(x); if (x.length === 6 && x !== code) send(x); };
  const again = async () => { const x = await more.run(() => call<{ wait?: number }>('POST', '/api/resend', { email }), false); if (x) { setSent(true); setCode(''); setNow(Date.now()); setUntil(Date.now() + 60_000); } };
  return (
    <Page wide="read" title={t.cr.codeTitle}>
      <Door hero={hero} />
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
  const { t } = useStore(), { call } = useServer(), { run, busy, fail, errorOf } = useSend(true), [sent, setSent] = useState<string | null>(null), send = async () => { if (!busy && form.email && (await run(() => call('POST', '/api/forgot', { email: form.email }), false))) setSent(form.email.trim()); };
  return (
    <Page wide="read" title={t.cr.resetTitle}>
      {sent ? <Card><Tx testID="reset-sent" bold>{t.cr.lostSent(sent)}</Tx></Card> : (
        <><Tx>{t.cr.lostWhy}</Tx><Field label={t.cr.email} value={form.email} onChangeText={(x) => put({ email: x })} {...EMAIL} onSubmitEditing={send} error={errorOf('email')} /><Fail text={fail && !fail.field ? fail.text : null} /><Button label={busy ? t.cr.sending : t.cr.lostSend} busy={busy} disabled={!form.email} onPress={send} /></>
      )}
      <Button tone="plain" label={t.cr.toSignIn} onPress={close} />
    </Page>
  );
}
/** The pages of the links in our emails. Both ask for a password: having the email open is not enough. */
function FromMail({ token, title, why, label, field, path, hint }: { token?: string; title: string; why: string; label: string; field: string; path: string; hint?: boolean }) {
  const { t } = useStore(), { call, enter, refresh } = useServer(), { replace } = useNav(), { run, busy, fail } = useSend(true), [password, setPassword] = useState(''), dead = !token || ['linkOld', 'resetOld'].includes(fail?.code ?? '');
  const send = async () => { if (busy || !password) return; const x = await run(() => call<In>('POST', path, { token, password }), false); if (x) { enter(x); refresh(); replace({ k: 'account' }); } };
  return (
    <Page wide="read" title={title}>
      {dead ? <Card style={{ gap: 12 }}><Tx bold>{fail?.text ?? t.cr.linkGone}</Tx><Button label={t.cr.toSignIn} onPress={() => replace({ k: 'account' })} /></Card> : (
        <><Tx>{why}</Tx><Field label={field} value={password} onChangeText={setPassword} {...SECRET} autoComplete={hint ? 'new-password' : 'current-password'} onSubmitEditing={send} note={hint ? t.cr.passwordHint : undefined} error={fail?.text} /><Button label={busy ? t.cr.sending : label} busy={busy} disabled={!password} onPress={send} /></>
      )}
    </Page>
  );
}
/** Forms are for one column. */
export const Verify = ({ token }: { token?: string }) => { const { t } = useStore(); return <FromMail token={token} title={t.cr.verifyTitle} why={t.cr.verifyWhy} label={t.cr.confirm} field={t.cr.password} path="/api/verify" />; };
export const Reset = ({ token }: { token?: string }) => { const { t } = useStore(); return <FromMail token={token} title={t.cr.resetTitle} why={t.cr.resetWhy} label={t.cr.changePassword} field={t.cr.newPassword} path="/api/reset" hint />; };
export function MyGuides() {
  const { t } = useStore(), { data, error, load } = useLoad<{ list: (GuideCard & { stats: Stats })[] }>('/api/mine');
  return (
    <Page title={t.cr.myGuides}>
      <Tx size={14} color={c.dim}>{t.cr.statsNote}</Tx>
      {!data ? <Status error={error} retry={load} /> : data.list.length ? data.list.map((g) => <GuideRow key={g.id} g={g} extra={(
        <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}><StatsOf s={g.stats} /></View>
      )} />) : <Tx color={c.dim}>{t.cr.noGuides}</Tx>}
    </Page>
  );
}
export function Following() {
  const { t } = useStore(), { data, error, load } = useLoad<{ list: Person[] }>('/api/following');
  return <Page title={t.cr.following}>{!data ? <Status error={error} retry={load} /> : data.list.length ? <View>{data.list.map((p) => <PersonRow key={p.name} p={p} />)}</View> : <Tx color={c.dim}>{t.cr.followingNone}</Tx>}</Page>;
}
