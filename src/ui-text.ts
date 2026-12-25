/** Numbers and dates in words, for screens and for everything that has no screen. */
import type { Lang } from './types';

/** The number of a percentage, as text and without its sign. Rounding never says "none" or "all" when it isn't so: 4 of 969 is 0.4, not 0, and 965 of 969 is 99.6, not 100. */
const share = (v: number, d: number) => {
  const x = 100 * v, n = x.toFixed(d); if (x <= 0 || x >= 100 || (Number(n) > 0 && Number(n) < 100)) return n;
  const fine = x.toFixed(1); return Number(fine) <= 0 ? '<0.1' : Number(fine) >= 100 ? '>99.9' : fine;
};
/** What that text is worth, to add up what the screen shows. */
export const shown = (v: number, d = 1) => Number(share(v, d).replace(/[<>]/, ''));
/** The sign never goes to the next line alone. */
export const pct = (v: number, lang: Lang, d = 1) => { const n = share(v, d); return lang === 'es' ? `${n.replace('.', ',')}\u00a0%` : `${n}%`; };
export const dec = (v: number, lang: Lang, d = 1) => { const n = String(Number(v.toFixed(d))); return lang === 'es' ? n.replace('.', ',') : n; };
export const pts = (v: number, lang: Lang) => {
  const n = Math.round(1000 * v) / 10, text = Math.abs(n).toFixed(1).replace('.', lang === 'es' ? ',' : '.');
  return (n > 0 ? '+' : n < 0 ? '\u2212' : '') + text;
};
export const num = (v: number, lang: Lang) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'es' ? '.' : ',');
export const gap = (v: number, lang: Lang) => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + num(Math.abs(v), lang);
export const clock = (sec: number) => String(Math.max(0, Math.round(sec / 60)));
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (sec: number, lang: Lang) => {
  const d = new Date(1000 * sec);
  return lang === 'es' ? `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}` : `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};
/** A day of the data ("2026-11-25") without its year, for two stretches of the same month side by side. */
export const shortDay = (d: string, lang: Lang) => day(Date.parse(`${d}T12:00:00`) / 1000, lang).replace(/,? \d{4}$/, '');
/** Days, hours and minutes between two moments: how long a sample really is. */
export const lasts = (from: number, to: number) => { const m = Math.max(0, Math.floor(to / 60) - Math.floor(from / 60)); return [Math.floor(m / 1440), Math.floor((m % 1440) / 60), m % 60] as const; };
/** Day and time on this phone's clock. */
export const moment = (sec: number, lang: Lang) => { const d = new Date(1000 * sec); return `${day(sec, lang)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** The time zone of this device on that day, as "GMT−5". An hour without it can be read as anybody's. */
export const zone = (sec: number) => { const m = -new Date(1000 * sec).getTimezoneOffset(), a = Math.abs(m); return m ? `GMT${m < 0 ? '\u2212' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}` : 'GMT'; };
/** The moment with its time zone: for everything that says how fresh the numbers are. */
export const when = (sec: number, lang: Lang) => `${moment(sec, lang)} ${zone(sec)}`;
export const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
