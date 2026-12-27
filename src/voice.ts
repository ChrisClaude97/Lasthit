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
const WAIT = 2500, GAP = 0.06;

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
/** The sound card is only in use while something sounds. */
const awake = async () => { box ??= new AudioContext({ latencyHint: 'playback' }); if (box.state !== 'running') await late(box.resume(), 600); return box.state === 'running' ? box : null; };
function rest(mine: number) { setTimeout(() => { if (mine === turn) box?.suspend().catch(() => {}); }, 400); }
function stop() { sounds.forEach((x) => { try { x.onended = null; x.stop(); } catch { /* It had ended. */ } }); sounds = []; }

/** One recording after another. false if any is missing or the browser doesn't let it sound: then nothing has sounded. */
async function play(lang: Lang, pieces: string[], mine: number): Promise<boolean> {
  const found = await late(Promise.all(pieces.map(async (x) => { const [pack, k] = x.split('/'); return (await get(lang, pack))?.get(k) ?? null; })), WAIT);
  if (mine !== turn) return true; if (!found || found.some((x) => !x)) return false;
  const a = await awake(); if (!a) return false; const list = await Promise.all(found.map((x) => a.decodeAudioData(x!.slice(0)))); if (mine !== turn) return true;
  let at = a.currentTime + 0.03; sounds = list.map((b) => { const s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(at); at += b.duration + GAP; return s; });
  sounds[sounds.length - 1].onended = () => rest(mine); return true;
}
/** What came out: our recording, the voice of the device, a short tone or nothing. */
export type Heard = 'own' | 'device' | 'tone' | 'none';
async function tone(mine: number): Promise<Heard> {
  const a = await awake(); if (!a || mine !== turn) return 'none'; const s = a.createOscillator(), v = a.createGain(); s.frequency.value = 880; v.gain.setValueAtTime(0.18, a.currentTime); v.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35);
  s.connect(v); v.connect(a.destination); s.start(); s.stop(a.currentTime + 0.35); s.onended = () => rest(mine); sounds = [s]; return 'tone';
}

async function device(text: string, lang: Lang, mine: number): Promise<Heard> {
  if (!web) { Speech.stop(); Speech.speak(text, { language: lang === 'es' ? 'es-MX' : 'en-US' }); return 'device'; }
  const s = window.speechSynthesis; let list = s?.getVoices() ?? [];
  // Some browsers bring the list a moment later.
  if (s && !list.length) { await late(new Promise<void>((k) => { s.addEventListener?.('voiceschanged', () => k(), { once: true }); }), 1000); list = s.getVoices(); }
  if (mine !== turn) return 'none'; const v = speaker(list, lang); if (!v) return OWN ? tone(mine) : 'none';
  const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang;
  // It only counts as heard when the browser says that it started.
  const began = new Promise<Heard>((k) => { u.onstart = () => k('device'); u.onerror = () => k('none'); }); s.speak(u); return (await late(began, 3000)) ?? 'none';
}
/** Says it out loud: its recordings (src/lines.ts), or the voice of the device. A device without any just stays quiet. It answers with what sounded. */
export function speak(text: string, lang: Lang, pieces: string[]): Promise<Heard> {
  const mine = ++turn; try { stop(); if (web) window.speechSynthesis?.cancel(); } catch { /* Nothing was sounding. */ }
  return (OWN && pieces.length ? play(lang, pieces, mine).catch(() => false) : Promise.resolve(false)).then((ok): Heard | Promise<Heard> => (ok ? 'own' : mine === turn ? device(text, lang, mine) : 'none')).catch((): Heard => 'none');
}
export function buzz() { try { Vibration.vibrate([0, 300, 150, 300]); } catch { /* No motor here. */ } }
