import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { CONNECTED, site, useServer, type Me } from '../creators/api';
import { Button, Fail, Page, Status, Twice, useOpen, useSend } from '../creators/parts';
import { forget, look, lookNow, useGames, useWhose } from '../me/use';
import { LastGame } from '../me/LastGame';
import TenView from '../me/TenView';
import { whyNot } from '../me/games';
import WhyNot from '../me/WhyNot';
import { useNav } from '../nav';
import { doorText } from '../doorText';
import { useStore } from '../store';
import { TEN } from '../ten';
import { say } from '../toast';
import { c, Card, Head, NoData, s, Section, Tx } from '../ui';

/** How it went at Steam's page: our server sends the browser back with one word. Read once. */
let landed = Platform.OS === 'web' && typeof location !== 'undefined' ? /^\/summary$/.test(location.pathname) && (/[?&]steam=(ok|no|late|fail)\b/.exec(location.search)?.[1] as 'ok' | 'no' | 'late' | 'fail' | undefined) : undefined;

const useSteam = () => { const { call } = useServer(), send = useSend(), open = useOpen(); return { ...send, start: async () => { if (Platform.OS !== 'web') return open(`${site()}/summary`); const x = await send.run(() => call<{ url: string }>('POST', '/api/steam/start', {})); if (x) location.assign(x.url); } }; };
/** Which account is connected, by its Steam name, and the way to another one: Steam gives the one that is open in that browser, and it may not be the one they play on. */
export function Whose({ id }: { id: number }) {
  const { t } = useStore(), w = t.ten.acc, is = useWhose(id), { start, busy, fail } = useSteam();
  return (
    <View style={{ gap: 10 }}>
      {is ? <Tx testID="steam-name" bold>{w.is(is.name, t.ten.medals[is.medal])}</Tx> : null}<Tx testID="dota-id">{w.id(id)}</Tx><Tx size={14} color={c.dim}>{w.other}</Tx>
      <Fail text={fail?.text} /><View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={w.change} busy={busy} onPress={start} /></View>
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
  const off = async () => { const x = await run(() => call<Me>('DELETE', '/api/steam')); if (x) { forget(); setMe(x); say(w.gone); } };
  return (
    <Section title={w.yours}>
      <Card style={{ gap: 12 }}>
        <View style={s.between}><Tx bold style={{ flex: 1 }}>{w.gift}</Tx><Toggle label={w.gift} on={!!me.gift} onChange={(v) => { if (!busy) gift(v); }} /></View>
        <Tx size={14}>{w.giftText}</Tx><Tx size={14} color={c.dim}>{w.giftTrue}</Tx>
      </Card>
      <Card style={{ gap: 12 }}>{brief ? null : <Whose id={id} />}<Tx size={14} color={c.dim}>{w.where}</Tx><Fail text={fail?.text} /><View style={{ alignItems: 'flex-start' }}><Twice label={w.off} onPress={off} /></View></Card>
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
  const { t, snap } = useStore(), w = t.ten.acc, { me, steam, state, refresh } = useServer(), { go } = useNav(), g = useGames(), [told, setTold] = useState(() => landed);
  useEffect(() => { landed = undefined; if (told === 'ok') { say(w.ok); setTold(undefined); } }, [told, w]);
  useEffect(() => { if (g.id) lookNow(g.id, snap.patch.since); }, [g.id, snap.patch.since]);
  if (!CONNECTED || state !== 'ok') return <Page wide="own" title={t.ten.title}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  const st = g.state, left = st ? Math.max(0, TEN - st.fresh) : 0, why = whyNot(st, g.busy), other = !g.sum && (why === 'few' || why === 'none');
  return (
    <Page wide="own" title={t.ten.title}>
      {told ? <Card><Tx testID="steam-told" bold color={c.bad} accessibilityRole="alert">{w[told]}</Tx></Card> : null}
      {!me ? <Guest open={steam} onEnter={() => go({ k: 'account', act: true })} /> : !me.steam ? <NoData title={w.soon} /> : !g.id ? <Connect /> : (
        <>
          {st && (!g.sum || st.fresh > 0 || st.wait > 0 || g.busy || g.fail) ? (
            <Card style={{ gap: 10 }}>
              {!g.sum ? <WhyNot g={g} /> : null}
              {other ? <Whose id={g.id} /> : null}
              {g.sum ? <Tx testID="next-sum" bold>{left ? w.next(left) : w.making}</Tx> : null}
              {st.wait > 0 && g.sum && !left ? <Tx>{w.wait(st.wait)}</Tx> : null}{st.lost > 0 && !g.sum ? <Tx size={14} color={c.dim}>{w.lost(st.lost)}</Tx> : null}
              {g.busy ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><ActivityIndicator color={c.hot} />{g.sum ? <Tx color={c.dim}>{w.reading}</Tx> : null}</View> : g.fail && g.sum ? <Tx bold color={c.bad}>{w[g.fail]}</Tx> : null}
              {g.busy ? null : <View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={w.again} onPress={() => look(g.id!, snap.patch.since, true)} /></View>}
            </Card>
          ) : null}
          {g.kept?.games.length ? <LastGame kept={g.kept} trend={!!g.sum} /> : null}
          {g.sum ? <TenView d={g.sum} medal={g.kept!.medal} /> : null}
          <Yours me={me} id={g.id} brief={other} />
        </>
      )}
    </Page>
  );
}
