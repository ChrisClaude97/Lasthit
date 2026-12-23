import { useState } from 'react';
import { View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Chip, day, Head, num, Section, Tx } from '../ui';
import { useLoad, useServer, type GuideCard, type Me, type Person } from './api';
import { Avatar, Button, Check, CopyButton, Fail, Field, GuideRow, Name, Page, PersonRow, Status, Twice, useSend } from './parts';

type In = { token: string; me: Me; recovery?: string };
export default function Account({ join }: { join?: boolean }) {
  const { t } = useStore(), { me, state, refresh } = useServer(), [code, setCode] = useState<string | null>(null), { back } = useNav();
  if (code) return (
    <Page title={t.cr.saveCode}>
      <Tx>{t.cr.saveCodeWhy}</Tx><Card><Head size={32} selectable style={{ textAlign: 'center' }}>{code}</Head></Card>
      <CopyButton label={t.cr.copy} text={code} /><Button label={t.cr.savedIt} onPress={() => { setCode(null); back(); }} />
    </Page>
  );
  if (state !== 'ok') return <Page title={t.cr.joinTitle}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  return me ? <Mine me={me} /> : <Join onCode={setCode} join={join} />;
}
function Join({ onCode, join }: { onCode: (code: string) => void; join?: boolean }) {
  const { t, lang, from } = useStore(), { call, enter, signups, refresh } = useServer(), { back, go } = useNav(), { run, busy, fail, errorOf, setFail } = useSend();
  const [how, setHow] = useState<'in' | 'up' | 'lost'>(join ? 'up' : 'in'), [name, setName] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState(''), [boss, setBoss] = useState(false), [age, setAge] = useState(false), [rules, setRules] = useState(false), turn = (h: typeof how) => { setHow(h); setFail(null); setCode(''); };
  const send = async () => {
    const x = await run(() => (how === 'in' ? call<In>('POST', '/api/login', { name, password }) : how === 'up' ? call<In>('POST', '/api/signup', { name, password, age, rules, lang, ...(boss ? { code } : {}), ...(from ? { from } : {}) }) : call<In>('POST', '/api/recover', { name, password, code })), false);
    if (!x) return;
    if (x.recovery) onCode(x.recovery);
    enter(x.token, x.me); refresh(); if (!x.recovery) back();
  };
  const shut = how === 'up' && !signups && !boss;
  return (
    <Page title={t.cr.joinTitle}>
      <Tx>{t.cr.joinWhy}</Tx>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Chip label={t.cr.signIn} on={how === 'in'} onPress={() => turn('in')} /><Chip label={t.cr.signUp} on={how === 'up'} onPress={() => turn('up')} /></View>
      {how === 'up' && !signups ? <Card><Tx bold>{t.cr.closed}</Tx></Card> : null}
      {shut ? null : (
        <>
          <Field label={t.cr.name} value={name} onChangeText={setName} autoCapitalize="none" autoCorrect={false} autoComplete="username" maxLength={20} note={how === 'up' ? t.cr.nameHint : undefined} error={errorOf('name')} />
          {how === 'lost' ? <Field label={t.cr.code} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={40} error={errorOf('code')} /> : null}
          <Field label={how === 'lost' ? t.cr.newPassword : t.cr.password} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={how === 'in' ? 'current-password' : 'new-password'} maxLength={200} note={how === 'in' ? undefined : t.cr.passwordHint} error={errorOf('password')} />
          {how === 'up' ? (
            <>
              <Card style={{ gap: 6 }}><Tx bold>{t.cr.rulesTitle}</Tx>{t.cr.rulesList.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</Card>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={t.gr.readTerms} onPress={() => go({ k: 'legal', doc: 'terms' })} /><Button tone="plain" label={t.gr.readRules} onPress={() => go({ k: 'legal', doc: 'rules' })} /><Button tone="plain" label={t.gr.readPrivacy} onPress={() => go({ k: 'legal', doc: 'privacy' })} /></View>
              <View><Check label={t.cr.age} on={age} onPress={() => setAge(!age)} error={errorOf('age')} /><Check label={t.gr.accept} on={rules} onPress={() => setRules(!rules)} error={errorOf('rules')} /></View>
              {boss ? <Field label={t.cr.ownerCode} value={code} onChangeText={setCode} secureTextEntry autoCapitalize="none" maxLength={200} error={errorOf('code')} /> : null}
            </>
          ) : null}
          <Fail text={fail && !['name', 'password', 'code'].includes(fail.field ?? '') ? fail.text : null} />
          <Button label={busy ? t.cr.sending : how === 'up' ? t.cr.signUp : how === 'in' ? t.cr.signIn : t.cr.changePassword} busy={busy} disabled={!name || !password} onPress={send} />
        </>
      )}
      {how === 'in' ? <Button tone="plain" label={t.cr.recover} onPress={() => turn('lost')} /> : null}
      {how === 'up' && !signups && !boss ? <Button tone="plain" label={t.cr.haveCode} onPress={() => setBoss(true)} /> : null}
    </Page>
  );
}
function Mine({ me }: { me: Me }) {
  const { t, lang } = useStore(), { call, setMe, leave } = useServer(), { go } = useNav(), edit = useSend(), pass = useSend(), gone = useSend(), blocked = useLoad<{ list: string[] }>('/api/blocked');
  const [bio, setBio] = useState(me.bio), [links, setLinks] = useState([0, 1, 2].map((i) => me.channels[i]?.url ?? '')), [saved, setSaved] = useState(false), [current, setCurrent] = useState(''), [next, setNext] = useState(''), [changed, setChanged] = useState(false), [last, setLast] = useState('');
  const save = async () => { setSaved(false); const x = await edit.run(() => call<Me>('PATCH', '/api/me', { bio, ...(me.linksFrom ? {} : { channels: links.map((l) => l.trim()).filter(Boolean) }) })); if (x) { setMe(x); setSaved(true); } };
  return (
    <Page title={t.cr.account}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Avatar by={me} size={64} /><View style={{ flex: 1 }}><Name by={me} size={22} /></View></View>
      <View style={{ gap: 10 }}><Button label={t.cr.publish} onPress={() => go({ k: 'write' })} /><Button tone="plain" label={t.cr.myGuides} onPress={() => go({ k: 'mine' })} /><Button tone="plain" label={t.cr.myProfile} onPress={() => go({ k: 'user', name: me.name })} />{me.owner ? <Button tone="plain" label={t.gr.board} onPress={() => go({ k: 'owner' })} /> : null}</View>
      <Section title={t.cr.settings}>
        <Field label={t.cr.bio} value={bio} onChangeText={setBio} multiline maxLength={300} placeholder={t.cr.bioHint} style={{ minHeight: 90 }} error={edit.errorOf('bio')} />
        {me.linksFrom ? <Tx size={14} color={c.dim}>{t.cr.linksFrom(day(me.linksFrom, lang))}</Tx> : links.map((l, i) => <Field key={i} label={`${t.cr.channels} (${i + 1})`} value={l} onChangeText={(x) => setLinks(links.map((y, j) => (j === i ? x : y)))} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={200} note={i ? undefined : t.cr.channelHint} error={edit.fail?.field === 'channels' && (edit.fail.at ?? 0) === i ? edit.fail.text : null} />)}
        <Tx size={14} color={c.dim}>{t.cr.photoNote}</Tx>
        <Fail text={edit.fail && !edit.fail.field ? edit.fail.text : null} /><Button label={saved ? t.cr.saved : t.cr.save} busy={edit.busy} onPress={save} />
      </Section>
      <Section title={t.cr.changePassword}>
        <Field label={t.cr.current} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" error={pass.errorOf('current')} /><Field label={t.cr.newPassword} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" note={t.cr.passwordHint} error={pass.errorOf('password')} />
        <Fail text={pass.fail && !pass.fail.field ? pass.fail.text : null} /><Button tone="plain" busy={pass.busy} label={changed ? t.cr.saved : t.cr.changePassword} disabled={!current || !next} onPress={async () => { if (await pass.run(() => call('PATCH', '/api/me', { current, password: next }))) { setChanged(true); setCurrent(''); setNext(''); } }} />
      </Section>
      {blocked.data?.list.length ? <Section title={t.cr.blockedPeople}>{blocked.data.list.map((n) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tx bold style={{ flex: 1 }}>{n}</Tx><Button tone="plain" label={t.cr.unblock} onPress={() => call('DELETE', `/api/users/${encodeURIComponent(n)}/block`, {}).then(blocked.load).catch(() => {})} /></View>)}</Section> : null}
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
