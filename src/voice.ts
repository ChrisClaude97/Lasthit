import * as Speech from 'expo-speech';
import { Platform, Vibration } from 'react-native';
import { open, speaker, type Pack } from './lines';
import { HEROES, VERSION } from './recorded';
import type { Lang } from './types';

/**
 * The voice. LastHit brings its own recordings (public/voice), one clean voice per language and the same on every computer. The voice of the device
 * is only for when they can't sound, and only if it speaks the language of the app: a computer without a Spanish voice read the Spanish lines with
 * an English one. With neither, a short tone.
 */
const web = Platform.OS === 'web' && typeof window !== 'undefined';
/** iPhone and iPad: they always have a Spanish voice, and it also sounds with the ringer off. */
const apple = web && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
const OWN = web && !apple && typeof AudioContext !== 'undefined';
/** How long a warning waits for its recording, in ms. Later than this it's better with the voice of the device. */
const WAIT = 1500, GAP = 0.06;
/** Whoever tries the voice gets an answer within this, in ms, whether it sounded or not. */
export const ANSWER = 4000;

const packs = new Map<string, Promise<Pack | null>>();
export const has = (pack: string) => pack[0] !== 'h' || HEROES.includes(Number(pack.slice(1)));
const get = (lang: Lang, pack: string) => {
  const url = `/voice/${VERSION}/${lang}/${pack}.bin`, had = packs.get(url); if (had) return had;
  const p = has(pack) ? fetch(url).then(async (r) => (r.ok ? open(await r.arrayBuffer()) : null)).catch(() => null) : Promise.resolve(null);
  packs.set(url, p); p.then((x) => { if (!x) packs.delete(url); }); return p;
};
/** Brings them before they are needed. */
export function bring(lang: Lang, list: string[]) { if (OWN) list.forEach((x) => { get(lang, x); }); }

let box: AudioContext | null = null, turn = 0, sounds: AudioScheduledSourceNode[] = [];
const late = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((k) => { setTimeout(() => k(null), ms); })]);
/**
 * The context is never suspended between warnings: in the Windows program the page sits hidden behind the game, and a suspended
 * context there can refuse to resume without a click, so every countdown after the first stayed silent (owner, Dec 30 2026).
 * A running context that sounds nothing costs next to nothing. If it won't run, it is thrown away and made again once.
 */
const awake = async () => {
  box ??= new AudioContext({ latencyHint: 'playback' });
  if (box.state !== 'running') await late(box.resume().catch(() => {}), 600);
  if (box.state !== 'running') { const old = box; box = new AudioContext({ latencyHint: 'playback' }); old.close().catch(() => {}); await late(box.resume().catch(() => {}), 600); }
  return box.state === 'running' ? box : null;
};
function rest(_mine: number) { /* The context stays running: see awake(). */ }
if (OWN && typeof document !== 'undefined') {
  // The first tap or key anywhere unlocks sound for the whole session, before any countdown needs it.
  const unlock = () => { void awake(); };
  document.addEventListener('pointerdown', unlock, { once: true }); document.addEventListener('keydown', unlock, { once: true });
}
let elNow: HTMLAudioElement | null = null;
function stop() { try { elNow?.pause(); } catch { /* It had ended. */ } elNow = null; sounds.forEach((x) => { try { x.onended = null; x.stop(); } catch { /* It had ended. */ } }); sounds = []; }

/** One recording after another. `late`: one of them didn't arrive in time; `shut`: the browser doesn't let anything sound. In both nothing has sounded. The sound is asked for at once, inside the tap, and not after the recordings. */
/** The recordings through a plain audio element, for when the context won't run at all. One after another, same pieces. */
async function element(found: ArrayBuffer[], mine: number): Promise<'own' | 'shut'> {
  for (const b of found) {
    if (mine !== turn) return 'own';
    const url = URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' })), el = elNow = new Audio(url);
    const done = await late(new Promise<boolean>((k) => { el.onended = () => k(true); el.onerror = () => k(false); el.play().then(() => {}, () => k(false)); }), 9000);
    URL.revokeObjectURL(url); if (!done) return 'shut';
  }
  return 'own';
}
async function play(lang: Lang, pieces: string[], mine: number): Promise<'own' | 'late' | 'shut'> {
  const [found, a] = await Promise.all([late(Promise.all(pieces.map(async (x) => { const [pack, k] = x.split('/'); return (await get(lang, pack))?.get(k) ?? null; })), WAIT), awake()]);
  if (mine !== turn) return 'own'; if (!found || found.some((x) => !x)) return 'late'; if (!a) return element(found as ArrayBuffer[], mine);
  const list = await late(Promise.all(found.map((x) => a.decodeAudioData(x!.slice(0)))), 1000); if (mine !== turn) return 'own'; if (!list) return 'late';
  let at = a.currentTime + 0.03; sounds = list.map((b) => { const s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(at); at += b.duration + GAP; return s; });
  sounds[sounds.length - 1].onended = () => rest(mine); return 'own';
}
/** What came out: our recording, the voice of the device, a short tone, nothing, or nothing because the browser lets no sound out. */
export type Heard = 'own' | 'device' | 'tone' | 'none' | 'shut';
async function tone(mine: number): Promise<Heard> {
  const a = await awake(); if (!a || mine !== turn) return 'none'; const s = a.createOscillator(), v = a.createGain(); s.frequency.value = 880; v.gain.setValueAtTime(0.18, a.currentTime); v.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35);
  s.connect(v); v.connect(a.destination); s.start(); s.stop(a.currentTime + 0.35); s.onended = () => rest(mine); sounds = [s]; return 'tone';
}

async function device(text: string, lang: Lang, mine: number): Promise<Heard> {
  if (!web) { Speech.stop(); Speech.speak(text, { language: lang === 'es' ? 'es-MX' : 'en-US' }); return 'device'; }
  const s = window.speechSynthesis; let list = s?.getVoices() ?? [];
  // Some browsers bring the list a moment later.
  if (s && !list.length) { await late(new Promise<void>((k) => { s.addEventListener?.('voiceschanged', () => k(), { once: true }); }), 400); list = s.getVoices(); }
  if (mine !== turn) return 'none'; const v = speaker(list, lang); if (!v) return OWN ? tone(mine) : 'none';
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang;
  // It only counts as heard when the browser says that it started.
  const began = new Promise<Heard>((k) => { u.onstart = () => k('device'); u.onerror = () => k('none'); }); s.speak(u); return (await late(began, OWN ? 1500 : 2500)) ?? 'none';
}
/** Says it out loud: its recordings (src/lines.ts), or the voice of the device. A device without any just stays quiet. It answers with what sounded. */
export function speak(text: string, lang: Lang, pieces: string[]): Promise<Heard> {
  const mine = ++turn; try { stop(); if (web) window.speechSynthesis?.cancel(); } catch { /* Nothing was sounding. */ }
  return (OWN && pieces.length ? play(lang, pieces, mine).catch(() => 'late' as const) : Promise.resolve('late' as const)).then((x): Heard | Promise<Heard> => (x === 'own' ? 'own' : mine === turn ? device(text, lang, mine).then((y) => (y === 'none' && x === 'shut' ? 'shut' : y)) : 'none')).catch((): Heard => 'none');
}
export function buzz() { try { Vibration.vibrate([0, 300, 150, 300]); } catch { /* No motor here. */ } }
