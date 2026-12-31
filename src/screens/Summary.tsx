import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { CONNECTED, site, useServer, type Me } from '../creators/api';
import { Button, Fail, Page, Status, Twice, useOpen, useSend } from '../creators/parts';
import { fixPos, forget, look, lookNow, useGames, useWhose } from '../me/use';
import { General } from '../me/General';
import { LastGame } from '../me/LastGame';
import { LastTen } from '../me/LastTen';
import { whyNot } from '../me/games';
import WhyNot from '../me/WhyNot';
import { useNav } from '../nav';
import { doorText } from '../doorText';
import { useStore } from '../store';
import { say } from '../toast';
import { useWide } from '../wide';
import { c, Card, Head, NoData, s, Section, Tx } from '../ui';

/** How it went at Steam's page: our server sends the browser back with one word. Read once. */
let landed = Platform.OS === 'web' && typeof location !== 'undefined' ? /^\/summary$/.test(location.pathname) && (/[?&]steam=(ok|no|late|fail|many)\b/.exec(location.search)?.[1] as 'ok' | 'no' | 'late' | 'fail' | 'many' | undefined) : undefined;

const useSteam = () => { const { call } = useServer(), send = useSend(), open = useOpen(); return { ...send, start: async () => { if (Platform.OS !== 'web') return open(`${site()}/summary`); const x = await send.run(() => call<{ url: string }>('POST', '/api/steam/start', {})); if (x) location.assign(x.url); } }; };
/** One of their Dota accounts, by its Steam name. Touching it makes it the one in use. One that is not in use can be disconnected here, without touching the others; the one in use is disconnected below. */
function One({ id, on, use, off }: { id: number; on: boolean; use: () => void; off?: () => void }) {
  const { t } = useStore(), w = t.ten.acc, is = useWhose(id), name = is?.name ?? `${id}`, medal = is ? t.ten.medals[is.medal] : '';
  return (
    <View style={{ gap: 6 }}>
      <Pressable testID={`dota-${id}`} accessibilityRole="radio" aria-checked={on} accessibilityLabel={[name, medal].filter(Boolean).join(', ')} onPress={on ? undefined : use} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 2, borderColor: on ? c.hot : c.line, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flex: 1 }}><Tx testID={on ? 'steam-name' : undefined} bold>{name}</Tx>{medal ? <Tx size={14} color={c.dim}>{medal}</Tx> : null}</View>{on ? <Tx size={14} bold color={c.hot}>{w.inUse}</Tx> : null}
      </Pressable>
      {off ? <View style={{ alignItems: 'flex-start' }}><Twice label={w.offOne} onPress={off} /></View> : null}
    </View>
  );
}
/** Their Dota accounts and the way to add another one. Each has its own games and summaries. Steam gives the one that is open in that browser, and it may not be the one they play on. */
export function Whose({ id }: { id: number }) {
  const { t } = useStore(), w = t.ten.acc, { me, call, setMe } = useServer(), { start, busy, fail } = useSteam(), to = useSend(), list = me?.dotas?.length ? me.dotas : [id];
  const use = async (x: number) => { const y = await to.run(() => call<Me>('POST', '/api/steam/use', { id: x })); if (y) setMe(y); };
  const off = async (x: number) => { const y = await to.run(() => call<Me>('DELETE', `/api/steam?id=${x}`)); if (y) { forget(x); setMe(y); say(w.gone); } };
  return (
    <View style={{ gap: 10 }}>
      <View testID="dota-accounts" accessibilityRole="radiogroup" accessibilityLabel={w.accounts} style={{ gap: 8 }}>{list.map((x) => <One key={x} id={x} on={x === id} use={() => { if (!to.busy) use(x); }} off={list.length > 1 && x !== id ? () => { if (!to.busy) off(x); } : undefined} />)}</View>
      {list.length > 1 ? <Tx size={14} color={c.dim}>{w.apart}</Tx> : null}<Tx testID="dota-id" size={14} color={c.dim}>{w.id(id)}</Tx><Tx size={14} color={c.dim}>{w.other}</Tx>
      <Fail text={(to.fail ?? fail)?.text} />{list.length < 5 ? <View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={w.change} busy={busy} onPress={start} /></View> : <Tx size={14}>{w.many}</Tx>}
    </View>
  );
}
const Steps = () => { const w = useStore().t.ten.acc; return <Card style={{ gap: 10 }}>{w.how.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={c.hot}>{`${i + 1}`}</Head><Tx style={{ flex: 1 }}>{x}</Tx></View>)}</Card>; };
/** What it takes, before anybody goes to Steam: public games and ranked ones, and without an account, the account first. */
export const Before = ({ free = false }: { free?: boolean }) => { const { t, snap } = useStore(), w = t.ten.acc; return <Card testID="steam-before" style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: c.fresh }}><Tx bold>{w.first1}</Tx>{w.need(snap.patch.id, free).map((x) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><Tx aria-hidden color={c.dim}>•</Tx><Tx size={15} style={{ flex: 1 }}>{x}</Tx></View>)}</Card>; };
/** The way to Steam. `short`: on the profile, without the three steps. */
export function Connect({ short }: { short?: boolean }) {
  const { t } = useStore(), w = t.ten.acc, { start, busy, fail } = useSteam(), web = Platform.OS === 'web';
  return (
    <View style={{ gap: 16 }}>
      <Tx size={17}>{w.why}</Tx>
      <Before />
      {short ? <Tx color={c.dim}>{w.safe}</Tx> : <Steps />}
      {web ? null : <Tx color={c.dim}>{w.web}</Tx>}<Fail text={fail?.text} /><Button label={web ? w.connect : w.openWeb} busy={busy} onPress={start} />
      {short ? null : <Tx size={14} color={c.dim}>{w.where}</Tx>}
    </View>
  );
}
export function Yours({ me, id, brief }: { me: Me; id: number; /** The account is already on the page. */ brief?: boolean }) {
  const { t } = useStore(), w = t.ten.acc, { call, setMe } = useServer(), { run, busy, fail } = useSend();
  const gift = async (on: boolean) => { const x = await run(() => call<Me>('POST', '/api/steam/gift', { on })); if (x) setMe(x); };
  const off = async () => { const x = await run(() => call<Me>('DELETE', `/api/steam?id=${id}`)); if (x) { forget(id); setMe(x); say(w.gone); } };
  return (
    <Section title={w.yours}>
      <Card style={{ gap: 12 }}>
        <View style={s.between}><Tx bold style={{ flex: 1 }}>{w.gift}</Tx><Toggle label={w.gift} on={!!me.gift} onChange={(v) => { if (!busy) gift(v); }} /></View>
        <Tx size={14}>{w.giftText}</Tx><Tx size={14} color={c.dim}>{w.giftTrue}</Tx>
      </Card>
      <Card style={{ gap: 12 }}>{brief ? null : <Whose id={id} />}<Tx size={14} color={c.dim}>{w.where}</Tx><Fail text={fail?.text} /><View style={{ alignItems: 'flex-start' }}><Twice key={id} label={(me.dotas?.length ?? 1) > 1 ? w.offOne : w.off} onPress={off} /></View></Card>
    </Section>
  );
}
/** Without an account: the same way to Steam, whole, with the one thing it needs first. */
function Guest({ open, onEnter }: { open: boolean; onEnter: () => void }) {
  const { t, lang } = useStore(), w = t.ten.acc, q = doorText[lang].steam;
  return (
    <View testID="steam-guest" style={{ gap: 16 }}>
      <Section title={q.title}>
        <Tx size={17}>{w.why}</Tx>
        <Before free />
        <Card style={{ gap: 10 }}><Tx bold>{q.guest}</Tx><Button label={open ? q.button : w.signIn} onPress={onEnter} />{open ? <Tx size={14} color={c.dim}>{q.after}</Tx> : <Tx>{w.soon}</Tx>}</Card>
      </Section>
      <Section title={q.steps}><Steps /><Tx size={14} color={c.dim}>{w.where}</Tx></Section>
    </View>
  );
}
export default function Summary() {
  const { t, snap } = useStore(), w = t.ten.acc, { me, steam, state, refresh } = useServer(), { go } = useNav(), g = useGames(), wide = useWide(), [told, setTold] = useState(() => landed);
  useEffect(() => { landed = undefined; if (told === 'ok') { say(w.ok); setTold(undefined); } }, [told, w]);
  useEffect(() => { if (g.id) lookNow(g.id, snap.patch.since); }, [g.id, snap.patch.since]);
  if (!CONNECTED || state !== 'ok') return <Page wide="own" title={t.ten.title}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  const st = g.state, why = whyNot(st, g.busy), other = !g.last && (why === 'few' || why === 'none');
  return (
    <Page wide="own" title={t.ten.title}>
      {told ? <Card><Tx testID="steam-told" bold color={c.bad} accessibilityRole="alert">{w[told]}</Tx></Card> : null}
      {!me ? <Guest open={steam} onEnter={() => go({ k: 'account', act: true })} /> : !me.steam ? <NoData title={w.soon} /> : !g.id ? <Connect /> : (
        <>
          {(me.dotas?.length ?? 1) > 1 && !other ? <Card testID="dota-top"><Whose id={g.id} /></Card> : null}
          {st && (!g.last || st.wait > 0 || g.busy || g.fail) ? (
            <Card style={{ gap: 10 }}>
              {!g.last ? <WhyNot g={g} /> : null}
              {other ? <Whose id={g.id} /> : null}
              {st.wait > 0 && g.last ? <Tx testID="sum-wait">{w.wait(st.wait)}</Tx> : null}{st.lost > 0 && !g.last ? <Tx size={14} color={c.dim}>{w.lost(st.lost)}</Tx> : null}
              {g.busy ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><ActivityIndicator color={c.hot} />{g.last ? <Tx color={c.dim}>{w.reading}</Tx> : null}</View> : g.fail && g.last ? <Tx bold color={c.bad}>{w[g.fail]}</Tx> : null}
              {g.busy || g.ten?.rows.length ? null : <View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={w.again} onPress={() => look(g.id!, snap.patch.since, true)} /></View>}
            </Card>
          ) : null}
          {g.ten?.rows.length ? (
            <View style={{ flexDirection: wide && g.last ? 'row' : 'column', gap: 28, alignItems: 'stretch' }}>
              {g.last ? <View style={{ flex: wide ? 3 : undefined }}><LastGame j={g.last} medal={g.kept!.medal} late={!!st?.late} slips={g.kept!.slips} end={g.ten.rows.find((x) => x.m === g.last!.g.m)?.e} onPos={(p) => fixPos(g.last!.g.m, p, snap.patch.since)} /></View> : null}
              <View style={{ flex: wide && g.last ? 2 : undefined }}><LastTen x={g.ten} medal={g.kept!.medal} busy={g.busy} onSync={() => look(g.id!, snap.patch.since, true)} onPos={(m, p) => fixPos(m, p, snap.patch.since)} /></View>
            </View>
          ) : null}
          {g.last || g.block ? <General b={g.block} before={g.before} have={st?.have ?? 0} there={g.there} mine={g.kept?.blocks.length ?? 0} /> : null}
          <Yours me={me} id={g.id} brief={other || (me.dotas?.length ?? 1) > 1} />
        </>
      )}
    </Page>
  );
}
