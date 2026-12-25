import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { hasBuild, hasSwaps } from '../creators';
import { AghsView } from './Aghs';
import { NeutralView } from './Neutral';
import { useAlerts } from '../alerts';
import { withLang } from '../language';
import { linkOut } from '../link';
import { useNav } from '../nav';
import { Banner, Role } from '../art';
import { heroById, heroes, items, useStore } from '../store';
import { c, Card, day, Head, num, s, Section, Tx } from '../ui';
import { say } from '../toast';
import { site, useLoad, useServer, type Comment, type Guide } from './api';
import BuildView from './BuildView';
import { guideText } from './copy';
import Own from './Own';
import { TikTok } from './Player';
import { SwapsView } from './Swaps';
import { Avatar, Button, canShare, CopyButton, Fail, Field, Icon, Mark, Name, Page, PATHS, PLATFORM, Status, Thumb, Twice, useOpenFail, useSend, useShare } from './parts';
import Report from './Report';

function Follow({ g, onChange }: { g: Guide; onChange: (on: boolean) => void }) {
  const { t } = useStore(), { call } = useServer(), { run, busy } = useSend(), { offer } = useAlerts(), who = `/api/users/${encodeURIComponent(g.by.name)}/follow`;
  return <Button tone="plain" busy={busy} label={g.following ? t.cr.unfollow : t.cr.follow} onPress={async () => { const x = await run(() => call<{ following: boolean }>(g.following ? 'DELETE' : 'POST', who, { guide: g.id })); if (x) { onChange(x.following); say(x.following ? t.say.followed(g.by.name) : t.say.unfollowed(g.by.name)); if (x.following) offer('follow', g.by.name); } }} />;
}
function Says({ m, onGone }: { m: Comment; onGone: () => void }) {
  const { t, lang } = useStore(), { call } = useServer(), { run } = useSend(), { go } = useNav();
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
      <Pressable accessibilityRole="button" onPress={() => go({ k: 'user', name: m.by.name })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}><Avatar by={m.by} size={32} /><Name by={m.by} /><Tx size={13} color={c.dim}>{day(m.at, lang)}</Tx></Pressable>
      <Tx>{m.body}</Tx>
      {m.state === 'review' ? <Tx size={14} bold color={c.all}>{t.cr.inReview}</Tx> : null}
      <View style={{ alignItems: 'flex-start' }}>{m.mine ? <Twice label={t.cr.del} onPress={async () => { if (await run(() => call('DELETE', `/api/comments/${m.id}`, {}))) { say(t.say.deleted); onGone(); } }} /> : <Report kind="comment" id={m.id} />}</View>
    </View>
  );
}
export default function GuidePage({ id }: { id: number }) {
  const { t, lang, status } = useStore(), { go, back } = useNav(), { call, me } = useServer(), { data: g, error, load, setData } = useLoad<Guide>(`/api/guides/${id}`), hero = g ? heroById.get(g.hero) : undefined;
  const like = useSend(), talk = useSend(), fails = useOpenFail(), share = useShare(), [text, setText] = useState(''), url = `${site()}/g/${id}`;
  useEffect(() => { if (g) call('POST', `/api/guides/${id}/view`, {}).catch(() => {}); }, [!g, id]);
  if (!g || !hero) return <Page title={t.cr.maker}><Status error={error} retry={load} /></Page>;
  const seen = (i: number) => { call('POST', `/api/guides/${id}/click`, { i }).catch(() => {}); };
  const heart = async () => { const x = await like.run(() => call<{ liked: boolean; likes: number }>(g.liked ? 'DELETE' : 'POST', `/api/guides/${id}/like`, {})); if (x) setData({ ...g, ...x }); };
  const comment = async () => { const x = await talk.run(() => call<Comment>('POST', `/api/guides/${id}/comments`, { body: text })); if (x) { setText(''); setData({ ...g, comments: g.comments + (x.state === 'live' ? 1 : 0), list: [x, ...g.list] }); } };
  return (
    <Page title={hero.name} tabTitle={g.title}>
      <View style={{ gap: 12 }}>
        <Banner hero={hero} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><Mark label={t.cr.maker} />{g.old ? <Mark warn label={t.cr.maybeOld(g.patch)} /> : null}</View>
        <Head h={2} size={34}>{g.title}</Head>
        <Pressable accessibilityRole="button" onPress={() => go({ k: 'hero', id: hero.id, pos: g.pos })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}><Role of={g.pos} size={22} color={c.ink} /><Tx bold>{`${hero.name}, ${t.posName[g.pos]}`}</Tx></Pressable>
        <Pressable accessibilityRole="button" onPress={() => go({ k: 'user', name: g.by.name })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar by={g.by} size={44} /><View style={{ flex: 1 }}><Name by={g.by} size={17} /><Tx size={14} color={c.dim}>{t.cr.followersN(num(g.followers, lang))}</Tx></View>{g.mine ? null : <Follow g={g} onChange={(on) => setData({ ...g, following: on, followers: g.followers + (on ? 1 : -1) })} />}</Pressable>
        <Tx size={14} color={c.dim}>{`${t.cr.forPatch(g.patch)}. ${g.upd > g.at + 60 ? t.cr.updated(day(g.upd, lang)) : t.cr.published(day(g.at, lang))}. ${t.cr.inLang[g.lang]}.`}</Tx>
        {g.old ? <View style={{ borderLeftWidth: 3, borderLeftColor: c.old, paddingLeft: 12 }}><Tx size={14} color={c.dim}>{t.cr.maybeOldWhy(g.patch, status.live.latest)}</Tx></View> : null}
        {g.state === 'review' ? <Tx bold color={c.all}>{t.cr.guideInReview}</Tx> : null}
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          {g.mine ? <View style={[s.chip, { flexDirection: 'row', alignItems: 'center' }]}><Tx bold>{t.cr.likesN(num(g.likes, lang))}</Tx></View>
            : <Button tone={g.liked ? 'plain' : 'main'} busy={like.busy} icon={<Icon d={PATHS.heart} size={20} color={g.liked ? c.hot : '#2A0B04'} fill={g.liked} />} label={`${g.liked ? t.cr.liked : t.cr.like} (${num(g.likes, lang)})`} onPress={heart} />}
          {canShare() ? <Button tone="plain" icon={<Icon d={PATHS.share} size={18} />} label={t.cr.share} onPress={() => share(t.cr.shareText(g.title, g.by.name), url)} /> : <CopyButton label={t.cr.copyLink} text={withLang(url)} />}
        </View>
        <Fail text={like.fail?.text} />
        {g.mine ? <View style={{ flexDirection: 'row', gap: 10 }}><Button tone="plain" label={t.cr.edit} onPress={() => go({ k: 'write', id })} /><Twice label={t.cr.del} onPress={async () => { if (await like.run(() => call('DELETE', `/api/guides/${id}`, {}))) { say(t.say.deleted); back(); } }} /></View> : null}
      </View>
      {g.mine ? <><Own g={g} /><Keep g={g} url={withLang(url)} /></> : null}
      {g.videos.length ? (
        <Section title={t.cr.videos}>
          <View style={{ gap: 16 }}>{g.videos.map((v, i) => v.p === 'tiktok' && !v.thumb && TikTok ? (
            <View key={v.url} testID="video" style={{ gap: 7 }}>
              <TikTok url={v.url} name={`${PLATFORM[v.p]}: ${v.title || t.cr.untitled}`} onPlay={() => seen(i)} />{v.title ? <Tx bold numberOfLines={2}>{v.title}</Tx> : null}
              <Pressable {...linkOut(v.url, fails, () => seen(i))} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Tx size={14} color={c.dim}>{t.cr.openVideo(PLATFORM[v.p])}</Tx></Pressable>
            </View>
          ) : (
            <Pressable key={v.url} testID="video" {...linkOut(v.url, fails, () => seen(i))} accessibilityLabel={`${t.cr.openVideo(PLATFORM[v.p])}: ${v.title || t.cr.untitled}`} style={({ pressed }) => ({ gap: 7, opacity: pressed ? 0.75 : 1 })}>
              <Thumb v={v} big /><Tx bold numberOfLines={2}>{v.title || t.cr.untitled}</Tx><Tx size={14} color={c.dim}>{t.cr.openVideo(PLATFORM[v.p])}</Tx>
            </Pressable>
          ))}</View>
        </Section>
      ) : null}
      <Section title={t.cr.explain}><View style={{ gap: 12 }}>{g.body.split(/\n{2,}/).map((p, i) => <Tx key={i} size={17} style={{ lineHeight: 26 }}>{p}</Tx>)}</View></Section>
      {hasBuild(g.build) ? (
        <>
          <BuildView hero={hero} build={g.build!} />
          {g.build!.aghs ? <AghsView hero={hero} build={g.build!} /> : null}
          {g.build!.neu ? <NeutralView build={g.build!} /> : null}
          {hasSwaps(g.build) ? <SwapsView hero={hero} build={g.build!} onHero={(h) => go({ k: 'hero', id: h })} /> : null}
          <Section title={t.cr.file} note={t.cr.fileNote}>
            <Card>
              {t.cr.fileSteps.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={c.hot}>{i + 1}</Head><Tx style={{ flex: 1 }}>{x}</Tx></View>)}
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><CopyButton label={t.cr.fileLink} text={`${url}.build`} />{Platform.OS === 'web' ? <Button tone="plain" label={t.cr.fileGet} onPress={() => open(`${url}.build`)} /> : null}</View>
              <Tx size={14} color={c.dim}>{t.cr.fileWarn}</Tx>
            </Card>
          </Section>
        </>
      ) : <>{g.build?.aghs ? <AghsView hero={hero} build={g.build} /> : null}{g.build?.neu ? <NeutralView build={g.build} /> : null}{hasSwaps(g.build) ? <SwapsView hero={hero} build={g.build!} onHero={(h) => go({ k: 'hero', id: h })} /> : null}</>}
      <Section title={`${t.cr.comments} (${num(g.comments, lang)})`}>
        <Field label={t.cr.commentHint} value={text} onChangeText={setText} multiline maxLength={800} style={{ minHeight: 90 }} error={talk.fail?.text} />
        <Button label={talk.busy ? t.cr.sending : t.cr.send} busy={talk.busy} disabled={text.trim().length < 2} onPress={comment} />
        {g.list.length ? g.list.map((m) => <Says key={m.id} m={m} onGone={() => setData({ ...g, comments: g.comments - (m.state === 'live' ? 1 : 0), list: g.list.filter((x) => x.id !== m.id) })} />) : <Tx color={c.dim}>{t.cr.noComments}</Tx>}
      </Section>
      {g.mine ? null : <Report kind="guide" id={id} />}
      {me?.owner ? <OwnerTools id={id} name={g.by.name} verified={g.by.verified} onGone={back} /> : null}
    </Page>
  );
}
/** The author's own copy of what they wrote. */
function Keep({ g, url }: { g: Guide; url: string }) {
  const { t, lang } = useStore(), m = t.au.maker, hero = heroById.get(g.hero)!, text = guideText(g, hero, t, lang, items, heroes, url, t.cr.published(day(g.at, lang)));
  const get = () => { const a = document.createElement('a'), at = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.href = at; a.download = `lasthit-${hero.key}-${g.id}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(at), 5000); };
  return <Section title={m.copy} note={m.copyNote}><View testID="keep-copy" style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><CopyButton label={m.copyAll} text={text} />{Platform.OS === 'web' ? <Button tone="plain" label={m.copyGet} onPress={get} /> : null}</View></Section>;
}
function OwnerTools({ id, name, verified, onGone }: { id: number; name: string; verified: boolean; onGone: () => void }) {
  const { t } = useStore(), { call } = useServer(), { run, fail, busy } = useSend(), [done, setDone] = useState<string | null>(null), [ok, setOk] = useState(verified);
  const act = async (action: string, kind: 'guide' | 'user') => { if (await run(() => call('POST', '/api/owner/act', { action, kind, ref: kind === 'guide' ? id : name }))) { setDone(t.cr.acts[action]); if (action === 'verify' || action === 'unverify') setOk(action === 'verify'); if (action === 'delete' || action === 'ban') onGone(); } };
  return (
    <Section title={t.gr.board}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button tone="plain" busy={busy} label={t.cr.feature} onPress={() => act('feature', 'guide')} /><Button tone="plain" busy={busy} label={ok ? t.cr.unverify : t.cr.verify} onPress={() => act(ok ? 'unverify' : 'verify', 'user')} />
        <Twice label={t.cr.del} onPress={() => act('delete', 'guide')} /><Twice label={t.cr.ban} onPress={() => act('ban', 'user')} />
      </View>
      {done ? <Tx bold color={c.good}>{done}</Tx> : null}<Fail text={fail?.text} />
    </Section>
  );
}
