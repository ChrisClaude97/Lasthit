import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { canTake, emptyBuild, levelsOf, MAX_ITEMS, PHASES, type Build, type Phase } from '../creators';
import { HeroLine, find, SearchBox } from '../heroList';
import { useNav } from '../nav';
import { heroById, items, useStore } from '../store';
import type { Hero, Lang } from '../types';
import { ItemArt, Point, Portrait, PosChip, StatsName, Talent, TreeName, Wrap } from '../art';
import { c, Card, Chip, day, fold, s, Section, Tx } from '../ui';
import { ApiError, useLoad, useServer, type Guide } from './api';
import { Button, Check, Fail, Field, Page, Status, useSend } from './parts';

const DRAFT = 'lh.draft';
function Order({ hero, build, set }: { hero: Hero; build: Build; set: (b: Build) => void }) {
  const { t } = useStore(), at = levelsOf(hero), next = at[build.order.length];
  return (
    <View style={{ gap: 10 }}>
      <Tx bold>{t.cr.skillOrder}</Tx>
      {build.order ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{[...build.order].map((k, i) => <View key={i} style={{ alignItems: 'center', width: 34 }}><Tx size={12} color={c.dim}>{at[i]}</Tx><Point hero={hero} k={k} size={34} /></View>)}</View> : null}
      <Tx size={14} color={c.dim}>{next === undefined ? t.cr.orderDone : t.cr.nextPoint(next)}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[...'QWERTS'].map((k) => {
          const ok = canTake(hero, build.order, k), label = k === 'T' ? t.talents : k === 'S' ? t.stats : k;
          return <Pressable key={k} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !ok }} disabled={!ok} onPress={() => set({ ...build, order: build.order + k })} style={{ opacity: ok ? 1 : 0.25 }}><Point hero={hero} k={k} size={48} /></Pressable>;
        })}
        {build.order ? <Button tone="plain" label={t.cr.undo} onPress={() => set({ ...build, order: build.order.slice(0, -1) })} /> : null}
      </View>
      <Wrap><TreeName color={c.dim}>{t.talents}</TreeName><StatsName color={c.dim}>{t.stats}</StatsName></Wrap>
    </View>
  );
}
function Items({ phase, build, set }: { phase: Phase; build: Build; set: (b: Build) => void }) {
  const { t, lang } = useStore(), [open, setOpen] = useState(false), [q, setQ] = useState(''), list = build.items[phase], put = (next: string[]) => set({ ...build, items: { ...build.items, [phase]: next } });
  const found = useMemo(() => (q ? Object.entries(items).filter(([, x]) => fold(x.es).includes(fold(q)) || fold(x.en).includes(fold(q))).slice(0, 8) : []), [q]);
  return (
    <View style={{ gap: 8 }}>
      <Tx bold>{t.cr.phase[phase]}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map((k, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={t.cr.remove(items[k][lang])} onPress={() => put(list.filter((_, j) => j !== i))} style={[s.chip, { backgroundColor: c.raised, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 9 }]}><ItemArt k={k} w={36} /><Tx size={15}>{`${items[k][lang]}  ×`}</Tx></Pressable>)}
        {list.length < MAX_ITEMS ? <Chip label={t.cr.addItem} on={open} onPress={() => setOpen(!open)} /> : null}
      </View>
      {open && list.length < MAX_ITEMS ? <View style={{ gap: 8 }}><SearchBox id={`item-${phase}`} value={q} onChange={setQ} placeholder={t.cr.itemSearch} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{found.map(([k, x]) => <Chip key={k} label={x[lang]} icon={<ItemArt k={k} w={34} />} onPress={() => { put([...list, k]); setQ(''); }} />)}</View></View> : null}
    </View>
  );
}
export default function Write({ id, hero: start }: { id?: number; hero?: number }) {
  const { t, lang, status: live } = useStore(), { call, me } = useServer(), { back, replace } = useNav(), { run, busy, fail, errorOf, setFail } = useSend(), { data: old, error, load } = useLoad<Guide>(id ? `/api/guides/${id}` : null);
  const [heroId, setHero] = useState(start ?? 0), [q, setQ] = useState(''), [pos, setPos] = useState(0), [title, setTitle] = useState(''), [body, setBody] = useState(''), [videos, setVideos] = useState(['']), [build, setBuild] = useState(emptyBuild), [guideLang, setLang] = useState<Lang>(lang), [checked, setChecked] = useState(false), [ready, setReady] = useState(!id);
  useEffect(() => { if (old && !ready) { setHero(old.hero); setPos(old.pos); setTitle(old.title); setBody(old.body); setVideos([...old.videos.map((v) => v.url), ...(old.videos.length ? [] : [''])]); setBuild(old.build ? { ...old.build, names: undefined, items: Object.fromEntries(PHASES.map((p) => [p, old.build!.items[p].filter((k) => items[k])])) as Build['items'] } : emptyBuild()); setLang(old.lang); setReady(true); } }, [old, ready]);
  // What you were writing survives leaving the page or closing the app.
  useEffect(() => { if (id) return; AsyncStorage.getItem(DRAFT).then((x) => { const d = x ? JSON.parse(x) : null; if (!d || (start && d.heroId !== start)) return; setHero(d.heroId); setPos(d.pos); setTitle(d.title); setBody(d.body); setVideos(d.videos); setBuild(d.build); setLang(d.guideLang); }).catch(() => {}); }, [id, start]);
  useEffect(() => { if (id || !(title || body)) return; const x = setTimeout(() => { AsyncStorage.setItem(DRAFT, JSON.stringify({ heroId, pos, title, body, videos, build, guideLang })).catch(() => {}); }, 500); return () => clearTimeout(x); }, [id, heroId, pos, title, body, videos, build, guideLang]);
  const hero = heroById.get(heroId);
  if (!ready) return <Page title={t.cr.writeEdit}><Status error={error} retry={load} /></Page>;
  const send = async () => {
    if (!hero) return setFail({ code: 'hero', text: t.cr.err.hero, field: 'hero', more: {} });
    if (!pos) return setFail({ code: 'pos', text: t.cr.err.pos, field: 'pos', more: {} });
    const done = await run(async () => {
      const x = await call<{ id: number; state: string }>(id ? 'PUT' : 'POST', id ? `/api/guides/${id}` : '/api/guides', { hero: heroId, pos, title, body, videos: videos.map((v) => v.trim()).filter(Boolean), build, lang: guideLang, checked });
      if (!x.id) throw new ApiError('server'); return x;
    });
    if (done) { if (id) back(); else { AsyncStorage.removeItem(DRAFT).catch(() => {}); replace({ k: 'guide', id: done.id }); } }
  };
  const young = me?.linksFrom ? t.cr.linksFrom(day(me.linksFrom, lang)) : null;
  return (
    <Page title={id ? t.cr.writeEdit : t.cr.writeNew}>
      <Section title={t.cr.hero}>
        {hero ? <View style={s.line}><Portrait hero={hero} w={96} /><Tx bold size={18} style={{ flex: 1 }}>{hero.name}</Tx><Button tone="plain" label={t.cr.change} onPress={() => { setHero(0); setBuild(emptyBuild()); setQ(''); }} /></View>
          : <><SearchBox id="write-hero" value={q} onChange={setQ} placeholder={t.search} />{q ? <View>{find(q).slice(0, 5).map((h) => <HeroLine key={h.id} hero={h} onPress={() => { setHero(h.id); setFail(null); }} />)}</View> : null}</>}
        <Fail text={errorOf('hero')} />
      </Section>
      <Section title={t.cr.pickRole}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={pos === p} onPress={() => { setPos(p); if (fail?.field === 'pos') setFail(null); }} />)}</View><Fail text={errorOf('pos')} /></Section>
      <Field label={t.cr.guideTitle} value={title} onChangeText={setTitle} maxLength={80} placeholder={t.cr.titleHint} error={errorOf('title')} />
      <Field label={t.cr.body} value={body} onChangeText={setBody} maxLength={6000} multiline note={t.cr.bodyHint} style={{ minHeight: 220 }} error={errorOf('body')} />
      <Section title={t.cr.videoLinks} note={young ?? undefined}>
        {young ? null : videos.map((v, i) => <Field key={i} label={`${t.cr.videoHint} (${i + 1})`} value={v} onChangeText={(x) => setVideos(videos.map((y, j) => (j === i ? x : y)))} autoCapitalize="none" autoCorrect={false} keyboardType="url" maxLength={300} error={fail?.field === 'videos' && (fail.at ?? i) === i ? fail.text : null} />)}
        {young || videos.length >= 4 ? null : <Button tone="plain" label={t.cr.addVideo} onPress={() => setVideos([...videos, ''])} />}
        {young ? <Fail text={errorOf('videos')} /> : null}
      </Section>
      {hero ? (
        <Section title={t.cr.buildOpt} note={t.cr.buildNote}>
          <Card style={{ gap: 22 }}>
            <Order hero={hero} build={build} set={setBuild} />
            <View style={{ gap: 12 }}>
              <Tx bold>{t.cr.talents}</Tx>
              {hero.tal.map((tier, i) => (
                <View key={i} style={{ gap: 6 }}>
                  <Tx size={14} color={c.dim}>{`${t.level} ${10 + 5 * i}`}</Tx>
                  {tier.map((x, side) => { const on = build.tal[i] === side; return <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setBuild({ ...build, tal: build.tal.map((y, j) => (j === i ? (on ? null : (side as 0 | 1)) : y)) })} style={{ minHeight: 46, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c.hot : c.line, paddingHorizontal: 14, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Talent hero={hero} t={x} /><Tx size={15} bold={on} style={{ flex: 1 }}>{x[lang]}</Tx></Pressable>; })}
                </View>
              ))}
            </View>
            {PHASES.map((p) => <Items key={p} phase={p} build={build} set={setBuild} />)}
          </Card>
          <Fail text={errorOf('build')} />
        </Section>
      ) : null}
      <Section title={t.cr.guideLang}><View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Español" on={guideLang === 'es'} onPress={() => setLang('es')} /><Chip label="English" on={guideLang === 'en'} onPress={() => setLang('en')} /></View></Section>
      {old?.old ? <Check label={t.cr.checked(live.live.id)} on={checked} onPress={() => setChecked(!checked)} /> : null}
      <Card style={{ gap: 6 }}><Tx bold>{t.cr.rulesTitle}</Tx>{t.cr.rulesList.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</Card>
      <Fail text={fail?.text} />
      <Button label={busy ? t.cr.sending : id ? t.cr.saveChanges : t.cr.publishNow} busy={busy} onPress={send} />
    </Page>
  );
}
