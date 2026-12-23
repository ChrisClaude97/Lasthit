import { useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { Button, Field, Page, Twice } from '../creators/parts';
import { useStore } from '../store';
import { say } from '../toast';
import { fresh, LEADS, mmss, nameOf, useClock, useMatch } from '../timer';
import { alive, CHECKED, coming, PATCH, readClock, roshanBack, THINGS, TORMENTOR, type Match, type Thing } from '../timings';
import { newer } from '../download';
import { c, Card, Chip, Head, num, Row, s, Section, Tx } from '../ui';

/** What each one looks like from afar. Never color alone: the name is always next to it. */
const TONE: Record<Thing, string> = { roshan: c.str, tormentor: c.int, power: c.hot, bounty: c.all, wisdom: '#B79CF2', water: '#8FD0DA', stack: c.agi };
const Dot = ({ k }: { k: Thing }) => <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: TONE[k] }} />;
/** Times of the map belong to one patch. When a newer one is out, say so. */
export function OldTimes() {
  const { t, status } = useStore();
  return newer(status.live.id, PATCH) ? <View style={{ backgroundColor: c.old, borderRadius: 14, padding: 14 }}><Tx bold color="#1B1238">{t.gr.oldTimes(PATCH, status.live.id)}</Tx></View> : null;
}
function Boss({ k, m, now }: { k: 'roshan' | 'tormentor'; m: Match; now: number }) {
  const { t } = useStore(), { fell, undo } = useMatch(), g = t.gr, up = alive(m, k, now), n = m[k].length, last = m[k][n - 1];
  const when = n ? (k === 'roshan' ? g.between(...(roshanBack(n).map((x) => mmss(last + x)) as [string, string])) : g.backAt(mmss(last + TORMENTOR.again))) : k === 'tormentor' && !up ? g.notYet(mmss(TORMENTOR.first)) : null;
  return (
    <View testID={`boss-${k}`} style={{ gap: 8 }}>
      <View style={s.between}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Dot k={k} /><Tx bold size={18}>{g.things[k]}</Tx>{n ? <Tx size={14} color={c.dim}>{g.deaths(n)}</Tx> : null}</View>
          <Tx color={c.dim}>{up ? g.isAlive : up === null ? `${g.isMaybe}. ${when}` : when ?? g.isDead}</Tx>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button tone="plain" label={k === 'roshan' ? g.died : g.fell} onPress={() => { fell(k); say(g.noted(g.things[k], mmss(now))); }} disabled={up === false} />{n ? <Button tone="plain" label={g.undo} onPress={() => undo(k)} /> : null}
      </View>
    </View>
  );
}
const Line = ({ label, note, children }: { label: string; note?: string; children: ReactNode }) => <View style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View>{children}</View>;

/** Outside the page on purpose: the page is drawn four times a second, and a button made again in the middle of a tap loses it. */
function Step({ d, onPress }: { d: number; onPress: (d: number) => void }) {
  const { t } = useStore();
  return <Pressable testID={`step${d}`} accessibilityRole="button" accessibilityLabel={(d < 0 ? t.gr.back : t.gr.forward)(`${Math.abs(d)} s`)} onPress={() => onPress(d)} style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold>{`${d < 0 ? '\u2212' : '+'}${Math.abs(d)}`}</Tx></Pressable>;
}
export default function Timers() {
  const { t, lang } = useStore(), g = t.gr, { match, setup, last, warn, begin, shift, hold, end, change } = useMatch(), now = useClock(match), [text, setText] = useState(''), [bad, setBad] = useState(false), sound = fresh(last);
  const put = () => { const v = readClock(text); setBad(v === null); if (v !== null) { begin(v); setText(''); } }, next = match ? coming(match, now, setup.on) : [];
  return (
    <Page title={g.timers}>
      <OldTimes />
      {match ? (
        <Card style={{ gap: 14 }}>
          <View style={{ margin: -16, marginBottom: 0, padding: 16, paddingBottom: sound ? 16 : 0, gap: 6, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: sound ? c.hot : 'transparent' }}>
            <Head testID="clock" size={76} accessibilityRole="none" color={sound ? '#2A0B04' : c.ink} style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }}>{mmss(now)}</Head>
            {sound || match.held !== null ? <Tx testID="sound" bold size={20} color={sound ? '#2A0B04' : c.dim} style={{ textAlign: 'center' }}>{sound ?? g.paused}</Tx> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>{[-10, -1, 1, 10].map((d) => <Step key={d} d={d} onPress={shift} />)}</View>
          <Button label={match.held === null ? g.pause : g.resume} onPress={hold} />
        </Card>
      ) : (
        <Card style={{ gap: 14 }}>
          <Tx>{g.timersNote}</Tx><Button label={g.start} onPress={() => begin(0)} /><Tx size={14} color={c.dim}>{g.startNote}</Tx>
          <Field label={g.already} value={text} onChangeText={(v) => { setText(v); setBad(false); }} placeholder="12:30" keyboardType="numbers-and-punctuation" maxLength={7} returnKeyType="done" onSubmitEditing={put} error={bad ? g.badTime : null} />
          <Button tone="plain" label={g.set} onPress={put} />
        </Card>
      )}
      {match ? (
        <>
          {/* Before the list: when Roshan falls there is no time to look for the button. */}
          <Card style={{ gap: 20 }}><Boss k="roshan" m={match} now={now} /><Boss k="tormentor" m={match} now={now} /></Card>
          <Section title={g.soon}>
            <Card style={{ gap: 0, paddingVertical: 4 }}>
              {next.map((x, i) => (
                <View key={x.k + (x.kind ?? '')} testID="coming" style={[s.line, { minHeight: i ? 54 : 70 }, i ? { borderTopWidth: 1, borderTopColor: c.line } : null]}>
                  <Dot k={x.k} /><View style={{ flex: 1 }}><Tx bold size={i ? 16 : 20}>{nameOf(t, x)}</Tx><Tx size={14} color={c.dim}>{g.at(mmss(x.at))}</Tx></View>
                  <Head size={i ? 26 : 38} accessibilityRole="none" color={x.at - now <= setup.lead ? c.hot : c.ink} style={{ fontVariant: ['tabular-nums'] }}>{x.at - now < 1 ? g.now : mmss(Math.ceil(x.at - now))}</Head>
                </View>
              ))}
            </Card>
          </Section>
        </>
      ) : null}
      <Section title={g.alerts} note={g.keepOpen}>
        <Card style={{ gap: 16 }}>
          <View style={{ gap: 8 }}><Tx bold>{g.lead}</Tx><Row>{LEADS.map((n) => <Chip key={n} label={g.secs(n)} on={setup.lead === n} onPress={() => change({ lead: n })} />)}</Row></View>
          <Line label={g.voice}><Toggle label={g.voice} on={setup.voice} onChange={(voice) => change({ voice })} /></Line>
          {Platform.OS === 'web' ? null : <Line label={g.buzz}><Toggle label={g.buzz} on={setup.buzz} onChange={(v) => change({ buzz: v })} /></Line>}
          <Button tone="plain" label={g.test} onPress={() => warn(g.testSay)} />
        </Card>
      </Section>
      <Section title={g.what}>
        <Card style={{ gap: 14 }}>{THINGS.map((k) => <Line key={k} label={g.things[k]} note={k === 'stack' ? g.stackNote : undefined}><Toggle label={g.things[k]} on={setup.on.includes(k)} onChange={(v) => change({ on: THINGS.filter((x) => (x === k ? v : setup.on.includes(x))) })} /></Line>)}</Card>
      </Section>
      {match ? <Twice label={g.end} onPress={end} /> : null}
      <Tx size={14} color={c.dim}>{g.proof(num(CHECKED.games, lang), num(CHECKED.roshan, lang), num(CHECKED.tormentor, lang), PATCH)}</Tx>
    </Page>
  );
}
