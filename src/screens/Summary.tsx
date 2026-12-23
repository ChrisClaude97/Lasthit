import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { CONNECTED, site, useServer, type Me } from '../creators/api';
import { Button, Fail, Page, Status, Twice, useOpen, useSend } from '../creators/parts';
import { forget, look, useGames } from '../me/use';
import { LEAST } from '../me/games';
import TenView from '../me/TenView';
import { useNav } from '../nav';
import { useStore } from '../store';
import { TEN } from '../ten';
import { say } from '../toast';
import { c, Card, Head, NoData, s, Section, Tx } from '../ui';

/** How it went at Steam's page: our server sends the browser back with one word. Read once. */
let landed = Platform.OS === 'web' && typeof location !== 'undefined' ? /^\/summary$/.test(location.pathname) && (/[?&]steam=(ok|no|late|fail)\b/.exec(location.search)?.[1] as 'ok' | 'no' | 'late' | 'fail' | undefined) : undefined;

/** The way to Steam. `short`: on the profile, without the three steps. */
export function Connect({ short }: { short?: boolean }) {
  const { t } = useStore(), w = t.ten.acc, { call } = useServer(), { run, busy, fail } = useSend(), open = useOpen(), web = Platform.OS === 'web';
  const start = async () => { if (!web) return open(`${site()}/summary`); const x = await run(() => call<{ url: string }>('POST', '/api/steam/start', {})); if (x) location.assign(x.url); };
  return (
    <View style={{ gap: 16 }}>
      <Tx size={17}>{w.why}</Tx>
      {short ? <Tx color={c.dim}>{w.safe}</Tx> : <Card style={{ gap: 10 }}>{w.how.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} accessibilityRole="none" color={c.hot}>{`${i + 1}`}</Head><Tx style={{ flex: 1 }}>{x}</Tx></View>)}</Card>}
      {web ? null : <Tx color={c.dim}>{w.web}</Tx>}<Fail text={fail?.text} /><Button label={web ? w.connect : w.openWeb} busy={busy} onPress={start} />
      {short ? null : <Tx size={14} color={c.dim}>{w.where}</Tx>}
    </View>
  );
}
export function Yours({ me, id }: { me: Me; id: number }) {
  const { t } = useStore(), w = t.ten.acc, { call, setMe } = useServer(), { run, busy, fail } = useSend();
  const gift = async (on: boolean) => { const x = await run(() => call<Me>('POST', '/api/steam/gift', { on })); if (x) setMe(x); };
  const off = async () => { const x = await run(() => call<Me>('DELETE', '/api/steam')); if (x) { forget(); setMe(x); say(w.gone); } };
  return (
    <Section title={w.yours}>
      <Card style={{ gap: 12 }}>
        <View style={s.between}><Tx bold style={{ flex: 1 }}>{w.gift}</Tx><Toggle label={w.gift} on={!!me.gift} onChange={(v) => { if (!busy) gift(v); }} /></View>
        <Tx size={14}>{w.giftText}</Tx><Tx size={14} color={c.dim}>{w.giftTrue}</Tx>
      </Card>
      <Card style={{ gap: 12 }}><Tx testID="dota-id">{w.id(id)}</Tx><Tx size={14} color={c.dim}>{w.where}</Tx><Fail text={fail?.text} /><View style={{ alignItems: 'flex-start' }}><Twice label={w.off} onPress={off} /></View></Card>
    </Section>
  );
}
export default function Summary() {
  const { t, snap } = useStore(), w = t.ten.acc, { me, state, refresh } = useServer(), { go } = useNav(), g = useGames(), [told, setTold] = useState(() => landed);
  useEffect(() => { landed = undefined; if (told === 'ok') { say(w.ok); setTold(undefined); } }, [told, w]);
  if (!CONNECTED || state !== 'ok') return <Page title={t.ten.title}><Status error={state === 'fail' ? 'net' : null} retry={refresh} /></Page>;
  const st = g.state, left = st ? Math.max(0, TEN - st.fresh) : 0;
  return (
    <Page title={t.ten.title}>
      {told ? <Card><Tx testID="steam-told" bold color={c.bad} accessibilityRole="alert">{w[told]}</Tx></Card> : null}
      {!me ? <View style={{ gap: 16 }}><Tx size={17}>{w.why}</Tx><Tx>{w.account}</Tx><Button label={w.signIn} onPress={() => go({ k: 'account', act: true })} /></View> : !me.steam ? <NoData title={w.soon} /> : !g.id ? <Connect /> : (
        <>
          {st && (!g.sum || st.fresh > 0 || st.wait > 0 || g.busy || g.fail) ? (
            <Card style={{ gap: 10 }}>
              {!g.sum ? <Head size={26}>{st.none ? w.none : w.first}</Head> : null}
              {st.none ? <Tx>{w.noneText}</Tx> : !g.sum && !g.busy && !st.wait && st.have < LEAST ? <Tx testID="few-games">{w.few(st.have, LEAST, snap.patch.id)}</Tx> : null}
              {g.sum ? <Tx testID="next-sum" bold>{left ? w.next(left) : w.making}</Tx> : null}
              {st.wait > 0 && (!g.sum || !left) ? <Tx>{w.wait(st.wait)}</Tx> : null}{st.lost > 0 && !g.sum ? <Tx size={14} color={c.dim}>{w.lost(st.lost)}</Tx> : null}
              {g.busy ? <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><ActivityIndicator color={c.hot} /><Tx color={c.dim}>{w.reading}</Tx></View> : g.fail ? <Tx bold color={c.bad}>{w[g.fail]}</Tx> : null}
              {g.busy ? null : <View style={{ alignItems: 'flex-start' }}><Button tone="plain" label={w.again} onPress={() => look(g.id!, snap.patch.since, true)} /></View>}
            </Card>
          ) : null}
          {g.sum ? <TenView d={g.sum} medal={g.kept!.medal} /> : null}
          <Yours me={me} id={g.id} />
        </>
      )}
    </Page>
  );
}
