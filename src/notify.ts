/**
 * Everything a phone notification can say. There are exactly four kinds and no way to write another one:
 * a new patch, new guides by creators they follow, what their own guides received, and a big change in LastHit.
 */
import { strings } from './i18n';
import type { Lang } from './types';

export const KINDS = ['patch', 'creators', 'mine', 'app'] as const;
export type Kind = (typeof KINDS)[number];
/** What the person chose. `quiet`: hours of the night without notifications, in their own time. */
export type Choice = Record<Kind, boolean> & { quiet: [number, number] | null };
/** Everything starts off: nothing is on until they turn it on. */
export const START: Choice = { patch: false, creators: false, mine: false, app: false, quiet: [22, 8] };
/** What the switches showed before they started off, though nobody had chosen it. */
export const UNASKED: Choice = { ...START, patch: true, creators: true, mine: true };
export const flat = (c: Choice) => JSON.stringify([c.patch, c.creators, c.mine, !!c.app, c.quiet]);
/** Where notifications were never turned on, the switches that showed as on by themselves go back to off, and an account's own choice comes down again. */
export const started = <M,>(old: { on?: boolean; choice?: Partial<Choice>; mine?: M }): { choice: Choice; mine?: M } => (!old.on && (!old.choice || flat({ ...START, ...old.choice }) === flat(UNASKED)) ? { choice: START, mine: undefined } : { choice: { ...START, ...old.choice }, mine: old.mine });
export interface Text { title: string; body: string }

export const isQuiet = (hour: number, q: Choice['quiet']) => !!q && q[0] !== q[1] && (q[0] < q[1] ? hour >= q[0] && hour < q[1] : hour >= q[0] || hour < q[1]);
/** Day and time where the person is. */
export function local(at: number, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}
/** "Invoker, Axe y Pudge", or "Invoker, Axe y 3 más". */
export function names(list: string[], lang: Lang, max = 3) {
  const and = strings[lang].and, rest = list.length - max, one = rest > 0 ? [...list.slice(0, max), lang === 'es' ? `${rest} más` : `${rest} more`] : list;
  return one.length < 2 ? one.join('') : `${one.slice(0, -1).join(', ')} ${and} ${one[one.length - 1]}`;
}
const n = (x: number, lang: Lang) => x.toLocaleString(lang === 'es' ? 'es' : 'en'), plural = (x: number, one: string, many: string, lang: Lang) => `${n(x, lang)} ${x === 1 ? one : many}`;
const pos = (p: number, lang: Lang) => { const w = strings[lang].posName[p] ?? ''; return w.toLowerCase(); };

/** `changed`: names of their heroes that changed; null when Valve's list isn't ready. `mine`: they have heroes. */
export function patchText(lang: Lang, patch: string, changed: string[] | null, mine: boolean): Text {
  const es = lang === 'es', title = es ? `Parche ${patch} ya está en LastHit` : `Patch ${patch} is now in LastHit`, k = changed?.length ?? 0;
  if (!changed) return { title, body: es ? 'Todavía no tenemos la lista de cambios de cada héroe.' : "We don't have the list of changes for each hero yet." };
  if (!mine) return { title, body: es ? 'Toca para ver qué cambió.' : 'Tap to see what changed.' };
  if (!k) return { title, body: es ? 'Ninguno de tus héroes favoritos cambió.' : 'None of your favorite heroes changed.' };
  return { title, body: es ? `${k === 1 ? 'Cambió 1 de tus héroes favoritos' : `Cambiaron ${k} de tus héroes favoritos`}: ${names(changed, lang)}.` : `${k} of your favorite heroes changed: ${names(changed, lang)}.` };
}
export function creatorsText(lang: Lang, list: { by: string; hero: string; pos: number }[]): Text {
  const es = lang === 'es', what = (g: (typeof list)[number]) => `${g.hero} ${pos(g.pos, lang)}`.trim(), who = [...new Set(list.map((g) => g.by))];
  if (list.length === 1) return { title: es ? `Guía nueva de ${who[0]}` : `New guide by ${who[0]}`, body: es ? `${who[0]} subió una guía nueva de ${what(list[0])}.` : `${who[0]} posted a new ${what(list[0])} guide.` };
  const title = who.length === 1 ? (es ? `${list.length} guías nuevas de ${who[0]}` : `${list.length} new guides by ${who[0]}`) : es ? `${list.length} guías nuevas de ${who.length} creadores que sigues` : `${list.length} new guides by ${who.length} creators you follow`;
  if (who.length === 1) return { title, body: `${names(list.map(what), lang)}.` };
  return { title, body: `${names(list.map((g) => `${g.by} (${what(g)})`), lang)}.` };
}
/** `today`: every one of them arrived today, in the creator's own time. */
export function mineText(lang: Lang, list: { hero: string; likes: number; comments: number }[], today: boolean): Text {
  const es = lang === 'es', when = today ? (es ? 'hoy' : 'today') : es ? 'desde ayer' : 'since yesterday', likes = list.reduce((a, g) => a + g.likes, 0), comments = list.reduce((a, g) => a + g.comments, 0);
  const got = [likes ? plural(likes, es ? 'me gusta' : 'like', es ? 'me gusta' : 'likes', lang) : '', comments ? plural(comments, es ? 'comentario' : 'comment', es ? 'comentarios' : 'comments', lang) : ''].filter(Boolean).join(es ? ' y ' : ' and ');
  if (list.length === 1) return { title: es ? `Tu guía de ${list[0].hero}` : `Your ${list[0].hero} guide`, body: es ? `Tu guía de ${list[0].hero} recibió ${got} ${when}.` : `Your ${list[0].hero} guide got ${got} ${when}.` };
  return { title: es ? `Tus ${list.length} guías` : `Your ${list.length} guides`, body: es ? `Tus guías de ${names(list.map((g) => g.hero), lang)} recibieron ${got} ${when}.` : `Your ${names(list.map((g) => g.hero), lang)} guides got ${got} ${when}.` };
}
/** A big change in LastHit, in the words of its news. */
export const appText = (lang: Lang, f: { es: string; en: string }): Text => ({ title: lang === 'es' ? 'Nuevo en LastHit' : 'New in LastHit', body: `${f[lang]}.` });
