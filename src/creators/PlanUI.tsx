import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { mayOver, planText, type Plan } from '../subs';
import { useStore } from '../store';
import { c, Card, day, Head, Section, Tx } from '../ui';
import { useLoad, useServer } from './api';
import { Button, Fail, Twice, useSend } from './parts';

/** What is free and what isn't. Nobody sees it while the plan is closed, except the owner in their own page. */
export function FreePaid() {
  const { lang } = useStore(), w = planText[lang];
  return <View testID="free-paid" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{([[w.free, w.freeList, c.good], [w.paid, w.paidList, c.hot]] as const).map(([title, list, hue]) => <View key={title} style={{ flexGrow: 1, flexBasis: 240 }}><Card style={{ gap: 6, flex: 1, borderTopWidth: 4, borderTopColor: hue }}><Head h={3} size={22}>{title}</Head>{list.map((x) => <Tx key={x} size={15}>{x}</Tx>)}</Card></View>)}</View>;
}
/** On the first screen, only once it is open. */
export function PlanFront() { const { plan } = useServer(); return plan?.open ? <FreePaid /> : null; }
/** Goes to Stripe's page in this same window: it comes back by itself. */
const leave = (url: string) => { if (Platform.OS === 'web') location.assign(url); };
/** Somebody's own plan: what it costs, until when they have it, and how to stop it. Nothing while it is closed. */
export function PlanCard({ only }: { /** Only when the overlay is waiting for it. */ only?: boolean }) {
  const { lang } = useStore(), { me, plan, call, setPlan } = useServer(), { run, busy, fail } = useSend(), w = planText[lang], open = !!plan && !!me;
  // Back from Stripe's page: it is asked at once, and a few times more in case Stripe is still writing it down.
  useEffect(() => {
    if (Platform.OS !== 'web' || !open || !/[?&]plan=paid/.test(location.search)) return; let live = true, n = 0;
    const ask = () => call<Plan>('GET', '/api/plan').then((p) => { if (!live) return; setPlan(p); if (p.until === null && ++n < 5) setTimeout(ask, 3000); }).catch(() => {}); ask(); return () => { live = false; };
  }, [open, call, setPlan]);
  if (!open || (only && mayOver(plan, Date.now()))) return null; const on = plan.until !== null && plan.until * 1000 > Date.now(), date = plan.until ? day(plan.until, lang) : '', to = async (path: string) => { const x = await run(() => call<{ url: string }>('POST', path, {})); if (x) leave(x.url); }, end = async (v: boolean) => { const x = await run(() => call<Plan>('POST', '/api/plan/end', { end: v })); if (x) setPlan(x); };
  return (
    <Section title={only ? w.need : w.title} note={only ? w.needWhy : undefined}><Card testID="plan" style={{ gap: 10 }}>
      <Tx testID="plan-state" bold size={17}>{plan.gift ? w.gift : on ? (plan.ends ? w.ends(date) : w.until(date)) : w.paid}</Tx>{plan.unpaid ? <Tx bold color={c.bad}>{w.unpaid}</Tx> : null}
      {plan.gift || on || plan.unpaid ? null : <><FreePaid /><Button label={w.get} busy={busy} onPress={() => to('/api/plan/pay')} /><Tx size={14} color={c.dim}>{w.terms}</Tx></>}
      {on || plan.unpaid ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={w.card} onPress={() => to('/api/plan/card')} />{plan.ends ? <Button tone="plain" label={w.back} onPress={() => end(false)} /> : <Twice label={w.cancel} onPress={() => end(true)} />}</View> : null}
      <Fail text={fail?.text} />
    </Card></Section>
  );
}
interface Board { open: boolean; mode: 'none' | 'test' | 'live'; active: number }
/** The owner's switch, and how everything would look. */
export function PlanOwner() {
  const { lang } = useStore(), { call, plan, refresh } = useServer(), { data, load } = useLoad<Board>('/api/owner/plan'), { run, busy, fail } = useSend(), w = planText[lang], o = w.owner, [look, setLook] = useState(false);
  if (!data) return null; const flip = async (open: boolean) => { if (await run(() => call('POST', '/api/owner/plan', { open }))) { load(); refresh(); } }, pay = async () => { const x = await run(() => call<{ url: string }>('POST', '/api/plan/pay', {})); if (x) leave(x.url); };
  return (
    <Section title={o.title}><Card testID="plan-owner" style={{ gap: 12 }}>
      <Tx testID="plan-is" bold size={17} color={data.open ? c.all : c.good}>{data.open ? o.on : o.shut}</Tx><Tx size={15}>{o.key[data.mode]}</Tx><Tx size={14} color={c.dim}>{o.count(data.active)}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button tone="plain" label={o.look} onPress={() => setLook(!look)} />
        {data.mode === 'test' ? (plan?.test ? <Button tone="plain" label={o.tryStop} busy={busy} onPress={async () => { if (await run(() => call('DELETE', '/api/owner/plan/trial'))) { load(); refresh(); } }} /> : <Button label={o.try} busy={busy} onPress={pay} />) : null}
        {data.open ? <Twice label={o.close} onPress={() => flip(false)} /> : data.mode === 'live' ? <Twice label={o.open} onPress={() => flip(true)} /> : null}
      </View><Fail text={fail?.text} />{look ? <FreePaid /> : null}
    </Card></Section>
  );
}
