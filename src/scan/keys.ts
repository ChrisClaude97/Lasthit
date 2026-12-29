/** The keys each person chooses for the live panel: what each one marks, and how it is written, kept and shown. */
import { tidy, type Overlay } from '../overlay/cells';
import type { Key } from '../panel/live';
import { tidyTips, type TipSet } from '../tips/set';

export interface Bind { /** The browser's name of the key: "Numpad1", "KeyG", "F9". */ code: string; ctrl?: true; alt?: true; shift?: true }
/** For the row over the game: go to the next square, take it away, five seconds less or more, the level of that ultimate, and hide or show everything. */
export type Hand = 'pick' | 'drop' | 'less' | 'more' | 'level' | 'hide';
/** For the live tips: close the one that is out, and hide or show them all. */
export type TipHand = 'shut' | 'quiet' | 'side';
/** `1ult` to `5back`: rival 1 to 5. Then Roshan, the Tormentor and take back the last one. */
export type Act = `${1 | 2 | 3 | 4 | 5}${Key}` | 'roshan' | 'tormentor' | 'glyph' | 'undo' | Hand | TipHand;
export interface Keys { b: Partial<Record<Act, Bind>>; /** Rivals in the order of the top bar instead of by role. */ bar?: true; /** The row over the game: only once they changed something of it. */ over?: Overlay; /** The live tips, the same way. */ tips?: TipSet }
export const RIVALS = [1, 2, 3, 4, 5] as const, KINDS: Key[] = ['ult', 'bkb', 'back'], MORE = ['roshan', 'tormentor', 'glyph', 'undo'] as const, HANDS: Hand[] = ['pick', 'drop', 'less', 'more', 'level', 'hide'], TIP_HANDS: TipHand[] = ['shut', 'quiet', 'side'];
export const ACTS: Act[] = [...RIVALS.flatMap((r) => KINDS.map((k) => `${r}${k}` as Act)), ...MORE, ...HANDS, ...TIP_HANDS];
export const EMPTY: Keys = { b: {} };
/** A set to start from: the number pad, with Ctrl for Black King Bar and Alt for the buyback. */
export const PAD: Keys['b'] = { ...Object.fromEntries(RIVALS.flatMap((r) => [[`${r}ult`, { code: `Numpad${r}` }], [`${r}bkb`, { code: `Numpad${r}`, ctrl: true }], [`${r}back`, { code: `Numpad${r}`, alt: true }]])), roshan: { code: 'Numpad7' }, tormentor: { code: 'Numpad8' }, glyph: { code: 'Numpad6' }, undo: { code: 'Numpad0' } };
/** The rest of the number pad, for the row over the game. */
export const PAD_OVER: Partial<Record<Hand, Bind>> = { pick: { code: 'Numpad9' }, drop: { code: 'NumpadDecimal' }, less: { code: 'NumpadSubtract' }, more: { code: 'NumpadAdd' }, level: { code: 'NumpadDivide' }, hide: { code: 'NumpadMultiply' } };
/** Two keys that neither Dota 2 nor the number pad of the panel use. */
export const PAD_TIPS: Partial<Record<TipHand, Bind>> = { shut: { code: 'Insert' }, quiet: { code: 'Delete' }, side: { code: 'Home' } };
/** Puts those keys, without taking any from what it already does. */
export const withOver = (k: Keys, set: Keys['b'] = PAD_OVER): Keys => ({ ...k, b: { ...k.b, ...Object.fromEntries(Object.entries(set).filter(([, x]) => !Object.values(k.b).some((y) => sameKey(x, y)))) } });

const PLAIN: Record<string, number> = { Space: 0x20, PageUp: 0x21, PageDown: 0x22, End: 0x23, Home: 0x24, ArrowLeft: 0x25, ArrowUp: 0x26, ArrowRight: 0x27, ArrowDown: 0x28, Insert: 0x2d, Delete: 0x2e, NumpadMultiply: 0x6a, NumpadAdd: 0x6b, NumpadSubtract: 0x6d, NumpadDecimal: 0x6e, NumpadDivide: 0x6f, Semicolon: 0xba, Equal: 0xbb, Comma: 0xbc, Minus: 0xbd, Period: 0xbe, Slash: 0xbf, Backquote: 0xc0, BracketLeft: 0xdb, Backslash: 0xdc, BracketRight: 0xdd, Quote: 0xde, IntlBackslash: 0xe2, Pause: 0x13 };
/** The number Windows gives that key, or 0 when it can't be used. */
export function vk(code: string): number {
  const m = /^(?:Key([A-Z])|Digit(\d)|Numpad(\d)|F(\d{1,2}))$/.exec(code); if (!m) return PLAIN[code] ?? 0;
  if (m[1]) return m[1].charCodeAt(0); if (m[2]) return 0x30 + Number(m[2]); if (m[3]) return 0x60 + Number(m[3]); const n = Number(m[4]); return n >= 1 && n <= 24 ? 0x6f + n : 0;
}
const NAMES: Record<string, [es: string, en: string]> = { Space: ['Espacio', 'Space'], PageUp: ['Re Pág', 'Page Up'], PageDown: ['Av Pág', 'Page Down'], End: ['Fin', 'End'], Home: ['Inicio', 'Home'], ArrowLeft: ['←', '←'], ArrowUp: ['↑', '↑'], ArrowRight: ['→', '→'], ArrowDown: ['↓', '↓'], Insert: ['Insert', 'Insert'], Delete: ['Supr', 'Delete'], NumpadMultiply: ['Num *', 'Num *'], NumpadAdd: ['Num +', 'Num +'], NumpadSubtract: ['Num −', 'Num −'], NumpadDecimal: ['Num .', 'Num .'], NumpadDivide: ['Num /', 'Num /'], Semicolon: [';', ';'], Equal: ['=', '='], Comma: [',', ','], Minus: ['-', '-'], Period: ['.', '.'], Slash: ['/', '/'], Backquote: ['`', '`'], BracketLeft: ['[', '['], Backslash: ['\\', '\\'], BracketRight: [']', ']'], Quote: ["'", "'"], IntlBackslash: ['<', '<'], Pause: ['Pausa', 'Pause'] };
export function keyName(b: Bind, lang: 'es' | 'en'): string {
  const k = b.code.replace(/^Key|^Digit/, '').replace(/^Numpad(\d)$/, 'Num $1'), name = NAMES[b.code]?.[lang === 'es' ? 0 : 1] ?? k;
  return [b.ctrl ? 'Ctrl' : '', b.alt ? 'Alt' : '', b.shift ? (lang === 'es' ? 'Mayús' : 'Shift') : '', name].filter(Boolean).join(' + ');
}
export const sameKey = (a?: Bind, b?: Bind) => !!a && !!b && a.code === b.code && !a.ctrl === !b.ctrl && !a.alt === !b.alt && !a.shift === !b.shift;
/** What a press means, from the browser's own event. null while only Ctrl, Alt or Shift are down, or for a key that can't be used. */
export const pressed = (e: { code: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }): Bind | null => (e.metaKey || !vk(e.code) ? null : { code: e.code, ...(e.ctrlKey ? { ctrl: true as const } : {}), ...(e.altKey ? { alt: true as const } : {}), ...(e.shiftKey ? { shift: true as const } : {}) });
export const actOf = (k: Keys, b: Bind): Act | null => ACTS.find((a) => sameKey(k.b[a], b)) ?? null;
/** One key does one thing: giving it to another takes it from the one that had it. */
export function give(k: Keys, act: Act, b: Bind | null): Keys { const next = Object.fromEntries(Object.entries(k.b).filter(([a, x]) => a !== act && !(b && sameKey(x, b)))) as Keys['b']; if (b) next[act] = b; return { ...k, b: next }; }
/** Keys Dota 2 comes with for something else. While the panel has one, the game doesn't get it. */
const DOTA = /^(Key[QWEDFRASHMBTGYZXCVNOPUILK]|Digit[1-7]|F[1-8]|Space|Backquote|Tab)$/;
export const usedByDota = (b: Bind) => !b.ctrl && !b.alt && !b.shift && DOTA.test(b.code);
/** Only what we know, whatever the server or an old version kept. */
export function clean(x: unknown): Keys {
  const v = x as { b?: Record<string, { code?: unknown; ctrl?: unknown; alt?: unknown; shift?: unknown }>; bar?: unknown; over?: unknown; tips?: unknown } | null, b: Keys['b'] = {};
  for (const a of ACTS) { const y = v?.b?.[a]; if (y && typeof y.code === 'string' && vk(y.code)) b[a] = { code: y.code, ...(y.ctrl ? { ctrl: true as const } : {}), ...(y.alt ? { alt: true as const } : {}), ...(y.shift ? { shift: true as const } : {}) }; }
  return { b, ...(v?.bar ? { bar: true as const } : {}), ...(v?.over && typeof v.over === 'object' ? { over: tidy(v.over) } : {}), ...(v?.tips && typeof v.tips === 'object' ? { tips: tidyTips(v.tips) } : {}) };
}
