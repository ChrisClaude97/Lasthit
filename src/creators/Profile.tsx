/** The profile of whoever is signed in: their Steam, their summary and their heroes first, all kept in the account. */
import { PlanCard } from './PlanUI';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { forget, useGames } from '../me/use';
import { often } from '../me/general';
import { meText } from '../me/text';
import WhyNot from '../me/WhyNot';
import { useNav } from '../nav';
import { Connect, Whose, Yours } from '../screens/Summary';
import { heroById, useStore } from '../store';
import { say } from '../toast';
import { c, Card, day, Head, Section, Tx } from '../ui';
import { useLoad, useServer, type Me } from './api';
import { Avatar, Button, Fail, Field, Icon, Name, Page, Twice, useSend } from './parts';

const HEROES = 12;
const Line = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
/** Steam and the summary that comes out of it. */
function Dota({ me }: { me: Me }) {
  const { t, lang, snap } = useStore(), w = t.ten.acc, m = meText[lang], { go } = useNav(), g = useGames(), st = g.state, bad = g.block && often(g.block, -1)[0], good = g.block && often(g.block, 1)[0];
  if (!me.steam) return <Section title={t.cr.dota}><Card testID="steam-soon" style={{ gap: 6 }}><Tx bold size={18}>{w.connect}</Tx><Tx>{w.soon}</Tx></Card></Section>;
  return (
    <>
      <Section title={t.cr.dota}>
        {g.id ? (
          <Card testID="steam-on" style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon d="m5 12.5 4.5 4.5L19 7.5" size={24} color={c.good} /><Tx bold size={18}>{t.cr.steamOn}</Tx></View>
            <Whose id={g.id} /><View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={t.cr.steamMore} onPress={() => go({ k: 'manage' })} /></View>
          </Card>
        ) : <Card testID="steam-off" style={{ gap: 14 }}><Connect short /></Card>}
      </Section>
      <Section title={t.ten.title} note={t.cr.sumNote}>
        <Card testID="my-summary" style={{ gap: 12 }}>
          {!g.id ? <Tx color={c.dim}>{t.cr.sumWait}</Tx> : g.last ? (
            <>
              <Tx testID="my-last" bold size={18}>{m.one.home(heroById.get(g.last.g.h)!.name, g.last.g.won)}</Tx>
              {bad ? <Tx testID="my-bad"><Tx bold color={c.bad}>{`${m.all.topBad}: `}</Tx>{`${m.bad[bad.k]}, ${m.all.count(bad.x, bad.of)}.`}</Tx> : null}
              {good ? <Tx testID="my-good"><Tx bold color={c.good}>{`${m.all.topGood}: `}</Tx>{`${m.good[good.k]}, ${m.all.count(good.x, good.of)}.`}</Tx> : null}
              <Tx size={14} color={c.dim}>{(g.block ? m.all.next : m.all.first)(st?.have ?? 0)}</Tx>
            </>
          ) : <WhyNot g={g} />}
          {g.id ? <Button label={w.open} onPress={() => go({ k: 'summary' })} /> : null}
        </Card>
      </Section>
    </>
  );
}
/** Whether what is on this device is already in the account too. The order of the heroes doesn't matter. */
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
function Heroes({ me }: { me: Me }) {
  const { t, fav, roles } = useStore(), { go } = useNav(), list = fav.flatMap((x) => heroById.get(x) ?? []), up = !!me.prefs && same(me.prefs.fav, fav) && same(me.prefs.roles, roles), some = list.length + roles.length > 0;
  return (
    <Section title={t.me.yourHeroes} note={some ? (up ? t.cr.kept : t.cr.keptHere) : undefined}>
      <Card testID="my-heroes" style={{ gap: 14 }}>
        {roles.length ? <Tx bold>{`${t.cr.plays}: ${roles.map((p) => t.posName[p]).join(', ')}`}</Tx> : null}
        {list.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{list.slice(0, HEROES).map((h) => (
            <Pressable key={h.id} accessibilityRole="button" accessibilityLabel={h.name} onPress={() => go({ k: 'hero', id: h.id })} style={({ pressed }) => ({ width: 92, gap: 4, opacity: pressed ? 0.6 : 1 })}>
              <Portrait hero={h} w={92} r={8} /><Tx size={13} numberOfLines={2} style={{ textAlign: 'center' }}>{h.name}</Tx>
            </Pressable>
          ))}</View>
        ) : <Tx color={c.dim}>{t.me.chooseCard}</Tx>}
        {list.length > HEROES ? <Tx size={14} color={c.dim}>{t.cr.andMore(list.length - HEROES)}</Tx> : null}
        <Button tone={list.length ? 'plain' : 'main'} label={list.length ? t.cr.changeHeroes : t.me.editHeroes} onPress={() => go({ k: 'picks' })} />
      </Card>
    </Section>
  );
}
export default function Profile({ me }: { me: Me }) {
  const { t } = useStore(), { leave } = useServer(), { go, back } = useNav(), out = useSend();
  return (
    <Page title={t.cr.account}>
      <View testID="profile" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Avatar by={me} size={72} /><View style={{ flex: 1 }}><Name by={me} size={26} /><Tx testID="my-email" size={14} color={c.dim}>{me.email}</Tx></View></View>
      <Dota me={me} />
      <PlanCard />
      <Heroes me={me} />
      <Section title={t.cr.forCreators}>
        <Line><Button tone="plain" label={t.cr.publish} onPress={() => go({ k: 'write' })} /><Button tone="plain" label={t.cr.myGuides} onPress={() => go({ k: 'mine' })} /><Button tone="plain" label={t.cr.myProfile} onPress={() => go({ k: 'user', name: me.name })} /></Line>
      </Section>
      <Section title={t.cr.joinTitle}>
        <Line>{me.owner ? <Button tone="plain" label={t.gr.board} onPress={() => go({ k: 'owner' })} /> : null}<Button tone="plain" label={t.cr.manage} onPress={() => go({ k: 'manage' })} /><Button tone="plain" label={t.me.settings} onPress={() => go({ k: 'settings' })} />
          <Button tone="plain" label={t.cr.signOut} busy={out.busy} onPress={async () => { if (await out.run(async () => { await leave(); return true; })) { (me.dotas ?? []).forEach(forget); back(); } }} /></Line>
      </Section>
    </Page>
  );
}
/** Everything that is set once and left alone: the Dota number, the public page, the password and closing the account. */
export function Manage({ me }: { me: Me }) {
  const { t, lang } = useStore(), { call, setMe, leave } = useServer(), { back } = useNav(), edit = useSend(), pass = useSend(), gone = useSend(), blocked = useLoad<{ list: string[] }>('/api/blocked');
  const [bio, setBio] = useState(me.bio), [links, setLinks] = useState([0, 1, 2].map((i) => me.channels[i]?.url ?? '')), [saved, setSaved] = useState(false), [current, setCurrent] = useState(''), [next, setNext] = useState(''), [changed, setChanged] = useState(false), [last, setLast] = useState('');
  const save = async () => { setSaved(false); const x = await edit.run(() => call<Me>('PATCH', '/api/me', { bio, ...(me.linksFrom ? {} : { channels: links.map((l) => l.trim()).filter(Boolean) }) })); if (x) { setMe(x); setSaved(true); say(t.cr.saved); } };
  return (
    <Page title={t.cr.manage}>
      {me.steam && me.dota ? <Yours me={me} id={me.dota} /> : null}
      <Section title={t.cr.settings}>
        <Field label={t.cr.bio} value={bio} onChangeText={setBio} multiline maxLength={300} placeholder={t.cr.bioHint} style={{ minHeight: 90 }} error={edit.errorOf('bio')} />
        {me.linksFrom ? <Tx size={14} color={c.dim}>{t.cr.linksFrom(day(me.linksFrom, lang))}</Tx> : links.map((l, i) => <Field key={i} label={`${t.cr.channels} (${i + 1})`} value={l} onChangeText={(x) => setLinks(links.map((y, j) => (j === i ? x : y)))} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={200} note={i ? undefined : t.cr.channelHint} error={edit.fail?.field === 'channels' && (edit.fail.at ?? 0) === i ? edit.fail.text : null} />)}
        <Tx size={14} color={c.dim}>{t.cr.photoNote}</Tx>{me.channels.some((x) => !x.ok) ? <Tx testID="unproved" size={14}>{t.cr.unprovedMine}</Tx> : null}
        <Fail text={edit.fail && !edit.fail.field ? edit.fail.text : null} /><Button label={saved ? t.cr.saved : t.cr.save} busy={edit.busy} onPress={save} />
      </Section>
      <Section title={t.cr.changePassword}>
        <Field label={t.cr.current} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" error={pass.errorOf('current')} /><Field label={t.cr.newPassword} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" note={t.cr.passwordHint} error={pass.errorOf('password')} />
        <Fail text={pass.fail && !pass.fail.field ? pass.fail.text : null} /><Button tone="plain" busy={pass.busy} label={changed ? t.cr.saved : t.cr.changePassword} disabled={!current || !next} onPress={async () => { if (await pass.run(() => call('PATCH', '/api/me', { current, password: next }))) { setChanged(true); setCurrent(''); setNext(''); say(t.cr.saved); } }} />
      </Section>
      {blocked.data?.list.length ? <Section title={t.cr.blockedPeople}>{blocked.data.list.map((n) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tx bold style={{ flex: 1 }}>{n}</Tx><Button tone="plain" label={t.cr.unblock} onPress={async () => { if (await edit.run(() => call('DELETE', `/api/users/${encodeURIComponent(n)}/block`, {}))) { say(t.say.unblocked(n)); blocked.load(); } }} /></View>)}</Section> : null}
      <Section title={t.cr.deleteAccount} note={t.cr.deleteWhy}>
        <Field label={t.cr.password} value={last} onChangeText={setLast} secureTextEntry autoCapitalize="none" error={gone.fail?.text} />
        {last ? <Twice label={t.cr.deleteAccount} onPress={async () => { if (await gone.run(() => call('POST', '/api/me/delete', { password: last }))) { await leave(true); (me.dotas ?? []).forEach(forget); back(); } }} /> : null}
      </Section>
    </Page>
  );
}
