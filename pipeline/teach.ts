/**
 * What every hero has and does, out of Valve's own game files: each skill in Valve's words with its numbers, the innate, what
 * Aghanim's Shard and Scepter change, and the hero's numbers at level 1. In both languages. Nothing here is written by hand: a text whose
 * numbers can't all be read is left out and told to the owner.
 */
import type { Hero, HeroTeach, Notes, NumberRow, Say, StaticData, Taught, Upgrade } from '../src/types';
import { about, figure, gives, plainMinus, rest, type Lang } from './about';
import { at, isKv, kv, type Kv } from './kv';
import { clean, type Valve, type Words } from './valve';
import { written } from './words';

const TIP = 'dota_tooltip_ability_', LANGS = ['en', 'es'] as const;
/** Some names have their gender in front ("#|f|#Garra de Hierro") and a key of their own. */
const named = (w: Words, key: string) => clean((w.get(TIP + key) ?? w.get(`${TIP}${key}:n`) ?? '').replace(/^#\|\w\|#/, ''));
const both = (w: Record<Lang, Words>, key: string): Say => ({ en: named(w.en, key), es: named(w.es, key) || named(w.en, key) });
export type Raw = Record<Lang, Words>;
type Up = 'shard' | 'scepter' | null;
/** `pick`: which of the three choices of the upgrade. Only Invoker's have them. */
interface With { up: Up; pick?: number }
const list = (s: string) => s.trim().split(/\s+/), tidy = (n: number) => String(Math.round(n * 1000) / 1000);
const flat = (x: string[]) => (x.every((v) => v === x[0]) ? [x[0]] : x);
const plain = (s: string) => /^[-+=x\d.%\s]+$/.test(s);

/** "18 16 14 12" with "-2", "=5", "x2" or "+50%": what the number is with the upgrade. */
export function apply(base: string[], mod: string | undefined): string[] {
  if (!mod) return base;
  const m = list(mod), n = Math.max(base.length, m.length);
  return Array.from({ length: n }, (_, i) => {
    const b = Number(base[Math.min(i, base.length - 1)]), k = /^([=+x-]?)([\d.]+)(%?)$/.exec(m[Math.min(i, m.length - 1)]); if (!k) return 'NaN';
    const v = Number(k[2]); return tidy(k[1] === '=' ? v : k[1] === 'x' ? b * v : k[3] ? b * (1 + (k[1] === '-' ? -v : v) / 100) : b + (k[1] === '-' ? -v : v));
  });
}
const modOf = (v: Kv, w: With): string | undefined => { if (!w.up) return undefined; const x = (w.pick ? v[`special_bonus_${w.up}_${w.pick}`] : undefined) ?? (w.pick ? undefined : v[`special_bonus_${w.up}`]); return typeof x === 'string' ? x : undefined; };
/** A number of a skill at each of its levels. Null: the file has none. */
export function value(a: Kv | undefined, name: string, w: With = { up: null }): string[] | null {
  const key = name.toLowerCase(), v = at(a, 'abilityvalues', key) ?? a?.[key]; if (!a || v === undefined) return null;
  const base = isKv(v) ? (typeof v.value === 'string' && v.value ? v.value : '0') : v; if (!plain(base)) return null;
  const out = apply(list(base).map((x) => tidy(Number(x.replace(/[^\d.-]/g, '')))), isKv(v) ? modOf(v, w) : undefined);
  return out.some((x) => x === 'NaN') ? null : flat(out);
}
/** How much the upgrade itself moves a number: "+2" is 2. */
const step = (a: Kv | undefined, name: string, w: With) => { const v = at(a, 'abilityvalues', name.toLowerCase()), m = isKv(v) ? modOf(v, w) : undefined; return m && plain(m) ? flat(list(m).map((x) => tidy(Math.abs(Number(x.replace(/[^\d.-]/g, '')))))) : null; };
/** `%damage%` in Valve's text becomes its number. `lost` gets the names no file explains. */
export function filled(raw: string, a: Kv | undefined, w: With, lang: Lang, lost: Set<string>): string {
  const text = raw.replace(/^En inglés: ?<b>.*?<\/b>\.?(?:\\n|\n|<br>)*/i, '').replace(/%([A-Za-z]\w*)%/g, (_, k: string) => {
    const v = value(a, k, w) ?? (/^bonus_/i.test(k) ? step(a, k.slice(6), w) : null); if (!v) { lost.add(k.toLowerCase()); return ''; }
    return figure(v.length > 1 ? v : v[0], lang);
  }).replace(/ ?%%/g, '%');
  // A heading runs into its text, a label shouts, and once two words are stuck together. Two words of the trade are said whole.
  const whole = (t: string) => (lang === 'es' ? t.replace(/\bDPS\b/g, 'daño por segundo').replace(/\bhabilidad vectorizada\b/g, 'habilidad a la que le eliges el punto y la dirección').replace(/^Vectorizada\./, 'Eliges el punto y la dirección.') : t);
  return whole(text.replace(/<\/h1>/gi, '. ').replace(/<br\s*\/?>|\\n/gi, '\n').split('\n').map((x) => plainMinus(clean(x)).replace(/^([\p{Lu} ]{4,}):/u, (_, t: string) => `${t[0]}${t.slice(1).toLowerCase()}:`).replace(/\bde(Quas|Wex|Exort)\b/g, 'de $1')).filter(Boolean).join('\n'));
}
const KEEP = /\b(aoe|hp|dps|gpm|xpm|bkb|dpm|xp|hud)\b/gi;
/** Valve cuts words to fit its boxes, and here they fit. "Máx." agrees with the word before it. */
const CUT: [RegExp, string | ((all: string, ...x: string[]) => string)][] = [
  [/\bbonif\./g, 'bonificación'], [/\breduc\./g, 'reducción'], [/\bef\. /g, 'efecto '], [/\bresist\./g, 'resistencia'], [/\bmult\./g, 'multiplicador'], [/\bdif\./g, 'diferencia'],
  [/(\S+) (m[áí][xn])\./g, (_a, w, m) => `${w} ${m === 'máx' ? 'máxim' : 'mínim'}${/(a|ción|sión|dad|tud)$|(as|ciones|siones|dades)$/.test(w) ? 'a' : 'o'}${/s$/.test(w) ? 's' : ''}`],
  [/\bmáx\./g, 'máximo'], [/\bmín\./g, 'mínimo'],
];
const cased = (t: string) => t.replace(KEEP, (w) => w.toUpperCase()).replace(/\b(quas|wex|exort)\b/g, (w) => w[0].toUpperCase() + w.slice(1));
/** Is this number a time? By its English name, which says it always. */
export const seconds = (en: string) => (/\b(duration|interval|intervals|delay|lifetime|timer|time)\b/i.test(en) || /^(max|min|maximum|minimum) (stun|root|fear)$|^(stun|root|fear) (max|min)$|bonus mark stun$/i.test(en)) && !/radius|amp\b|times|over time$|lock/i.test(en);
/** "%BONUS MOVE SPEED:" is "Bonus move speed" and a percentage. */
export function label(raw: string, lang: Lang): { text: string; pct: boolean } | null {
  const x = clean(raw).replace(/:$/, '').trim(), pct = /^[+-]?%/.test(x); let t = x.replace(/^[+-]?%?[+-]?/, '').trim(); if (!t || /[%$]/.test(t)) return null;
  t = t === t.toUpperCase() ? t.toLowerCase() : t[0].toLowerCase() + t.slice(1);
  t = cased(lang === 'es' ? written(CUT.reduce((x, [a, b]) => x.replace(a, b as string), t), []) : t);
  return { text: t[0].toUpperCase() + t.slice(1), pct };
}
/** What the game itself writes under every skill, whatever its name in the file. */
const COMMON: [string, string, string, string][] = [
  ['abilitycooldown', 'Cooldown', 'Tiempo de recarga', ' s'], ['abilitymanacost', 'Mana', 'Maná', ''], ['abilityhealthcost', 'Health cost', 'Coste de vida', ''], ['abilitycastrange', 'Cast range', 'Alcance de lanzamiento', ''],
  ['abilitycharges', 'Charges', 'Cargas', ''], ['abilitychargerestoretime', 'Each charge returns in', 'Cada carga vuelve en', ' s'], ['abilitychanneltime', 'Channel', 'Canalización', ' s'], ['abilitydamage', 'Damage', 'Daño', ''],
];
const zero = (v: string[] | null) => !v || v.every((x) => Number(x) === 0), joined = (v: string[], end = '') => v.join(' / ') + end;
/** Valve's Spanish reads "burn" as fire here, and it is burned mana. */
const MEANT: Record<string, string> = { invoker_emp_damage_per_mana_pct: '%DAÑO DEL MANÁ QUEMADO:' };
const labels = (raw: Raw, code: string, key: string) => { const [en, es] = LANGS.map((l) => label((l === 'es' ? MEANT[`${code}_${key}`] : undefined) ?? raw[l].get(`${TIP}${code}_${key}`) ?? '', l)); return en && es ? { en, es } : null; };
/** Every number of a skill that has a name in the game. With `w`, only the ones the upgrade changes, with what they were before. */
export function numbers(a: Kv, code: string, raw: Raw, w?: With): NumberRow[] {
  const out: NumberRow[] = [], values = at(a, 'abilityvalues'), seen = new Set<string>();
  const put = (key: string, en: string, es: string, end: string) => {
    if (seen.has(key)) return; seen.add(key);
    const was = value(a, key), now = w ? value(a, key, w) : was; if (!now) return;
    if (w ? joined(now) === joined(was ?? ['0']) : zero(was)) return;
    out.push(w && !zero(was) ? [en, es, joined(now, end), joined(was!, end)] : [en, es, joined(now, end)]);
  };
  // A range of -1 is Valve's way to say that it has none: it is no number to show.
  for (const [key, en, es, end] of COMMON) if (!value(a, key, w)?.every((v) => Number(v) < 0)) put(key, en, es, end);
  for (const key of isKv(values) ? Object.keys(values) : []) { const l = labels(raw, code, key); if (l) put(key, l.en.text, l.es.text, l.en.pct || /percentage/i.test(String(at(values, key, 'display_type') ?? '')) ? '%' : seconds(l.en.text) ? ' s' : ''); }
  return out;
}
const TYPES: Record<string, string> = { damage_type_physical: 'Physical', damage_type_magical: 'Magical', damage_type_pure: 'Pure' };

/** One hero's file, read whole. `fail` hears about everything that could not be read. */
export function teachHero(h: Hero, file: string, raw: Raw, fail: (what: string) => void): HeroTeach {
  const me = Object.values(kv(file)).flatMap((x) => (isKv(x) ? [x[`npc_dota_hero_${h.key}`]] : [])).find(isKv), defs = at(me, 'abilitydefinitions'); if (!me || !isKv(defs)) throw new Error(`${h.name}: its file can't be read`);
  const own = [...new Set(Object.keys(me).filter((k) => /^ability\d+$/.test(k)).sort((a, b) => +a.slice(7) - +b.slice(7)).map((k) => me[k]).filter((c): c is string => typeof c === 'string' && isKv(defs[c]) && !/^special_bonus|^generic_hidden|_empty\d*$/.test(c)))], /** The second press of the same key: "stop", "release". It teaches nothing. */ again = (c: string) => /_(stop|end|cancel|release)$|untransform$|toggle_move$|tether_break$|empty_souvenir$/.test(c);
  const def = (c: string) => defs[c] as Kv, has = (c: string, end: string) => raw.en.has(TIP + c + end) && raw.es.has(TIP + c + end), yes = (c: string, k: string) => def(c)[k] === '1';
  const main = [...h.ab, ...(h.more ?? [])].map((a) => a.code).filter((c) => isKv(defs[c]));
  const say = (c: string, end: string, w: With): Say | null => {
    if (!has(c, end)) return null; const lost = new Set<string>(), [en, es] = LANGS.map((l) => filled(raw[l].get(TIP + c + end)!, def(c), w, l, lost));
    if (lost.size) { fail(`${h.name}: ${c}${end}: no hay número para ${[...lost].join(', ')}`); return null; } return en && es ? { en, es } : null;
  };
  const taught = (c: string, w: With = { up: null }): Taught => {
    const d = say(c, '_description', w), known = main.includes(c), dt = TYPES[String(def(c).abilityunitdamagetype ?? '').toLowerCase()], x = numbers(def(c), c, raw);
    return { ...(known ? {} : { n: both(raw, c), ...(dt ? { dt } : {}) }), ...(d ? { d } : {}), ...(x.length ? { x } : {}) } as Taught;
  };
  /** A skill the hero only has with the upgrade. Oracle's says it another way: it is there, switched off (`enabled` 0), and the Scepter switches it on. */
  const brings = (c: string, up: 'shard' | 'scepter') => yes(c, up === 'shard' ? 'isgrantedbyshard' : 'isgrantedbyscepter') || (yes(c, up === 'shard' ? 'hasshardupgrade' : 'hasscepterupgrade') && !main.includes(c) && value(def(c), 'enabled')?.[0] === '0' && value(def(c), 'enabled', { up })?.[0] === '1');
  const innate = own.filter((c) => yes(c, 'innate')), granted = (c: string) => brings(c, 'shard') || brings(c, 'scepter');
  const s: Record<string, Taught> = {};
  for (const c of new Set([...main, ...own])) if (!granted(c) && (main.includes(c) || (has(c, '_description') && !again(c)))) s[c] = taught(c);
  const ups = (up: 'shard' | 'scepter'): Upgrade[] => {
    const out: Upgrade[] = [], mine = [...new Set([...main, ...own])];
    /** Invoker chooses one of three: the numbers of each choice are apart in his file. */
    const picks = (c: string) => [1, 2, 3].filter((n) => isKv(at(def(c), 'abilityvalues')) && Object.values(at(def(c), 'abilityvalues') as Kv).some((v) => isKv(v) && `special_bonus_${up}_${n}` in v));
    for (const c of mine) {
      if (brings(c, up)) { const w = { up } as With, d = say(c, '_description', w); if (d) { const x = numbers(up2(def(c), w), c, raw); out.push({ c, new: true, n: both(raw, c), d, ...(x.length ? { x } : {}) }); } continue; }
      if (!yes(c, up === 'shard' ? 'hasshardupgrade' : 'hasscepterupgrade') || (!has(c, `_${up}_description`) && !own.includes(c))) continue;
      const p = h.key === 'invoker' ? picks(c)[0] : undefined, w: With = { up, ...(p ? { pick: p } : {}) }, d = say(c, `_${up}_description`, w); if (!d) continue;
      const x = numbers(def(c), c, raw, w); if (!out.some((o) => o.d.en === d.en && o.pick === w.pick)) out.push({ c, ...(p ? { pick: p } : {}), ...(main.includes(c) ? {} : { n: both(raw, c) }), d, ...(x.length ? { x } : {}) });
    }
    return out.sort((a, b) => (a.pick ?? 0) - (b.pick ?? 0));
  };
  return { base: base(me, h, innate.reduce((a, c) => a + Number(value(def(c), 'damage_stat_bonus_pct')?.[0] ?? 0), 0)), s, innate, up: { shard: ups('shard'), scepter: ups('scepter') } };
}
/** The skill as it is with the upgrade that brings it. */
const up2 = (a: Kv, w: With): Kv => { const v = at(a, 'abilityvalues'); return isKv(v) ? { ...a, abilityvalues: Object.fromEntries(Object.keys(v).map((k) => [k, isKv(v[k]) ? { ...(v[k] as Kv), value: (value(a, k, w) ?? ['x']).join(' ') } : v[k]])) } : a; };

/** 7.42: 200 of health and 20 more per point of strength, 12 of mana per point of intelligence, one of armor every 6 of agility. `HP` and the rest are checked against Valve's patch notes in the tests. */
export const HP = 200, HP_STR = 20, MANA = 75, MANA_INT = 12, AGI_ARMOR = 6, UNIVERSAL = 0.45, RESIST = 25, RESIST_INT = 0.125;
/** `more`: Void Spirit's innate gives him that much more attack damage per point of attribute. */
function base(me: Kv, h: Hero, more: number): HeroTeach['base'] {
  const n = (k: string, or: number) => { const x = Number(me[k.toLowerCase()] ?? NaN); return Number.isFinite(x) ? x : or; }, of = (k: string): [number, number] => [n(`AttributeBase${k}`, NaN), n(`Attribute${k}Gain`, NaN)];
  const str = of('Strength'), agi = of('Agility'), int = of('Intelligence'), extra = Math.floor((1 + more / 100) * (h.attr === 'all' ? UNIVERSAL * (str[0] + agi[0] + int[0]) : { str, agi, int }[h.attr as 'str'][0]) + 1e-9);
  if ([...str, ...agi, ...int].some((x) => !Number.isFinite(x))) throw new Error(`${h.name}: no attributes`);
  return {
    str, agi, int, hp: Math.round(n('StatusHealth', HP) + HP_STR * str[0]), mana: Math.round(n('StatusMana', MANA) + MANA_INT * int[0]), dmg: [n('AttackDamageMin', NaN) + extra, n('AttackDamageMax', NaN) + extra],
    armor: Math.round(10 * (n('ArmorPhysical', -1) + agi[0] / AGI_ARMOR)) / 10, magic: Math.round(10 * (n('MagicalResistance', RESIST) + RESIST_INT * int[0])) / 10, move: n('MovementSpeed', NaN), range: n('AttackRange', h.range), rate: n('AttackRate', 1.7), day: n('VisionDaytimeRange', 1800), night: n('VisionNighttimeRange', 800),
  };
}

/** Skills said to be stopped by Linken's Sphere, when a note of Valve's says they aren't. The build tells the owner. */
export const unblocked = (heroes: Hero[], en: Raw['en']) => heroes.flatMap((h) => [...h.ab, ...(h.more ?? [])]).filter((a) => a.ctl && a.aim && Array.from({ length: 9 }, (_, i) => en.get(`${TIP}${a.code}_note${i}`) ?? '').some((x) => /not trigger spell (block|reflect)|(not|cannot be) blocked by linken/i.test(x))).map((a) => a.code);

/** The shop counts from before the horn: its first 90 seconds come before 0:00. */
const HORN = 90;
/** What an item gives ("+6 Strength, +3 Armor") when its text only tells its skill, and the mana that skill takes. */
export function gear(items: StaticData['items'], dcItems: Record<string, any>, v: Valve, told: Notes['about'], file = ''): Notes['gear'] {
  if (!v.items) return undefined; const game = file ? Object.values(kv(file)).find(isKv) : undefined;
  return Object.fromEntries(Object.keys(items).flatMap((k) => {
    const x = dcItems[k]; if (!x) return [];
    const [en, es] = LANGS.map((l) => gives(k, x, v.items![l], v.ab[l], l)), g = en && es && told?.[k]?.en !== en ? { en, es } : null, mc = Number(x.mc) || 0, [n, max, every, first] = ['itemstockinitial', 'itemstockmax', 'itemstocktime', 'iteminitialstocktime'].map((f) => Number(at(game, `item_${k}`, f))), st = max > 0 && every > 10 && every < 3600 ? [n || 0, max, every] : null, from = first > HORN ? first - HORN : 0;
    const r = rest(k, x, v), joined = items[k].of.length > 0 && at(game, `item_${k}`, 'itempurchasable') === '0';
    return g || mc || st || from || r || joined ? [[k, { ...(g ? { g } : {}), ...(mc ? { mc } : {}), ...(st ? { st: st as [number, number, number] } : {}), ...(from ? { from } : {}), ...(r ? { r } : {}), ...(joined ? { joined: true as const } : {}) }]] : [];
  }));
}
/** What the shop sells and isn't in the list of items of the guide, because nobody's build is about it: today the Town Portal Scroll. The levels of an item that is there, like Dagon's, are that item. */
export function sold(items: StaticData['items'], parts: Notes['parts'], dcItems: Record<string, any>, v: Valve, file: string): Notes['sold'] {
  const game = Object.values(kv(file)).find(isKv); if (!isKv(game)) return undefined; const names = new Set(Object.values(items).map((x) => x.en));
  const list = Object.keys(game).filter((k) => /^item_(?!recipe)/.test(k) && isKv(game[k])).map((k) => k.slice(5)).filter((k) => { const f = (x: string) => at(game, `item_${k}`, x); return !items[k] && !parts?.[k] && dcItems[k] && f('itempurchasable') !== '0' && f('isobsolete') !== '1' && Number(f('itemcost')) > 0; });
  const told = about(Object.fromEntries(list.map((k) => [k, {}])) as unknown as StaticData['items'], dcItems, v);
  return Object.fromEntries(list.flatMap((k) => { const n = both(v.ab, `item_${k}`), x = dcItems[k], r = rest(k, x, v); return n.en && !names.has(n.en) && told[k] ? [[k, { n, c: Number(at(game, `item_${k}`, 'itemcost')), d: told[k], ...(Number(x.mc) ? { mc: Number(x.mc) } : {}), ...(Number(x.cd) ? { cd: Number(x.cd) } : {}), ...(r ? { r } : {}) }]] : []; }));
}
/** The small pieces the big items are made of. The guide never recommends them alone, so they aren't in its list of items. */
export function pieces(items: StaticData['items'], dcItems: Record<string, any>, v: Valve, fail: (what: string) => void): Notes['parts'] {
  const list = [...new Set(Object.values(items).flatMap((x) => x.of))].filter((k) => !items[k]).sort(), told = about(Object.fromEntries(list.map((k) => [k, {}])) as unknown as StaticData['items'], dcItems, v);
  return Object.fromEntries(list.flatMap((k) => { const n = both(v.ab, `item_${k}`), c = Number(dcItems[k]?.cost); if (!n.en || !c) { fail(`Componente sin nombre o sin precio: ${k}`); return []; } return [[k, { n, c, ...(told[k] ? { d: told[k] } : {}) }]]; }));
}
const WHO: Record<string, NonNullable<Notes['neutral']>['tiers'][number]['extra'][number]['who'][number]> = { global: 'any', strength: 'str', agility: 'agi', intelligence: 'int', universal: 'all' };
const clock = (s: unknown) => { const m = /^(\d+):(\d\d)$/.exec(String(s)); if (!m) throw new Error(`neutral items: no time in ${s}`); return Number(m[1]) * 60 + Number(m[2]); };
/** The tiers of neutral items, as many as the file has: from when, what each one costs, its items and its enhancements. */
export function neutrals(file: string, items: string, dcAll: Record<string, any>, v: Valve, fail: (what: string) => void): Notes['neutral'] {
  /** The item's own time to use it isn't in the package. */
  const game = Object.values(kv(items)).find(isKv), dcItems = Object.fromEntries(Object.entries(dcAll).map(([k, x]) => { const t = at(game, `item_${k}`, 'abilitychanneltime'); return [k, typeof t === 'string' ? { ...x, attrib: [...(x.attrib ?? []), { key: 'abilitychanneltime', value: t }] } : x]; }));
  const root = Object.values(kv(file)).find(isKv), tiers = at(root, 'neutral_tiers'); if (!isKv(tiers) || !v.items) throw new Error("neutral items: the file can't be read");
  const short = (k: string) => k.replace(/^item_/, ''), n = (k: string) => both(v.ab, `item_${k}`);
  return {
    free: clock(at(root, 'madstone_limits', 'madstone_no_limit_time')),
    tiers: Object.values(tiers).filter(isKv).map((t) => {
      const list = Object.values((t.item_pools ?? {}) as Kv).flatMap((p) => Object.keys((at(p, 'items') ?? {}) as Kv)).map(short), told = about(Object.fromEntries(list.map((k) => [k, {}])) as unknown as StaticData['items'], dcItems, v), extra = new Map<string, { k: string; n: Say; d: Say; who: string[] }>();
      for (const [who, set] of Object.entries((t.enhancements ?? {}) as Kv)) for (const [key, lv] of Object.entries(set as Kv)) {
        const k = short(key), had = extra.get(k); if (had) { had.who.push(WHO[who]); continue; }
        // "0 / 12 / 15" are its three levels. What is zero at this one isn't there yet.
        const x = dcItems[k], one = x && { ...x, attrib: (x.attrib ?? []).map((a: any) => { const l = String(a.value).split(' / '); return { ...a, value: l[Math.min(Number(lv), l.length) - 1] }; }).filter((a: any) => Number(a.value) !== 0) };
        const [en, es] = LANGS.map((l) => (one ? gives(k, one, v.items![l], v.ab[l], l) : null)); if (!en || !es) { fail(`Mejora neutral sin texto: ${k}`); continue; }
        extra.set(k, { k, n: n(k), d: { en, es }, who: [WHO[who]] });
      }
      for (const k of list) if (!told[k]) fail(`Objeto neutral sin texto: ${k}`);
      return { at: clock(t.start_time), cost: Number(t.craft_cost), ...(t.recraft_cost ? { again: Number(t.recraft_cost) } : {}), pick: [Number(t.trinket_options), Number(t.enhancement_options)] as [number, number], items: list.map((k) => { const x = dcItems[k], r = rest(k, x, v), mc = Number(x?.mc) || 0, cd = Number(x?.cd) || 0; return { k, n: n(k), ...(told[k] ? { d: told[k] } : {}), ...(r ? { r } : {}), ...(mc ? { mc } : {}), ...(cd ? { cd } : {}) }; }), extra: [...extra.values()] as any };
    }),
  };
}
/** What falls from Roshan, the Tormentor and the lotus pools, and what each rune does. None of it is in the shop, so no list of items has it. */
export const DROPS = ['aegis', 'roshans_banner', 'cheese', 'refresher_shard', 'horn_of_battle_greater', 'famango', 'great_famango', 'greater_famango'], RUNES = ['bounty', 'water', 'doubledamage', 'haste', 'illusion', 'invisibility', 'regeneration', 'arcane', 'shield', 'xp'];
export function world(items: string, dcItems: Record<string, any>, v: Valve, runes: Record<Lang, Words>, fail: (what: string) => void): Notes['world'] {
  const game = Object.values(kv(items)).find(isKv), out: NonNullable<Notes['world']> = { drops: {}, runes: {} };
  for (const k of DROPS) {
    const x = at(game, `item_${k}`), lost = new Set<string>(), raw = (l: Lang) => v.tips![l].get(`${TIP}item_${k}_description`); if (!isKv(x) || !dcItems[k] || !raw('en') || !raw('es')) { fail(`Sin texto de Valve: ${k}`); continue; }
    const [en, es] = LANGS.map((l) => filled(raw(l)!.replace(/(?:\\n)*En inglés:.*$/s, ''), x, { up: null }, l, lost)); if (lost.size || !en || !es) { fail(`Sin número en el texto de ${k}: ${[...lost].join(', ')}`); continue; }
    out.drops[k] = { n: both(v.ab, `item_${k}`), d: { en, es } };
  }
  for (const k of RUNES) { const n = { en: runes.en.get(`dota_tooltip_rune_${k}`), es: runes.es.get(`dota_tooltip_rune_${k}`) }, d = { en: runes.en.get(`dota_tooltip_rune_${k}_description`), es: runes.es.get(`dota_tooltip_rune_${k}_description`) }; if (n.en && n.es && d.en && d.es) out.runes[k] = { n: n as Say, d: d as Say }; else fail(`Runa sin texto de Valve: ${k}`); }
  return out;
}
/**
 * All of it for a patch. A hero whose file doesn't arrive or can't be read keeps what it had if it was of this same patch; if not, it stays
 * empty, its page says so and the owner is told. Text of a patch before is never shown as today's.
 */
export async function teach(facts: StaticData, v: Valve, version: string, dcItems: Record<string, any>, had: Notes, told: Notes['about'], fail: (what: string) => void): Promise<Pick<Notes, 'teach' | 'gear' | 'neutral' | 'world' | 'parts' | 'sold'>> {
  const old = had.teach?.v === version ? had : undefined; if (!v.file || !v.tips) return old ? { teach: old.teach, gear: old.gear, neutral: old.neutral, world: old.world, parts: old.parts, sold: old.sold } : {};
  const h: NonNullable<Notes['teach']>['h'] = {}, queue = [...facts.heroes];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let x = queue.shift(); x; x = queue.shift()) {
      try { h[x.id] = teachHero(x, await v.file!(`scripts/npc/heroes/npc_dota_hero_${x.key}.txt`), v.tips!, fail); }
      catch (e) { const was = old?.teach?.h[x.id]; if (was) h[x.id] = was; fail(`${x.name}: ${was ? 'se mantiene el texto que ya teníamos del mismo parche' : 'se queda sin el texto de sus habilidades'} (${(e as Error).message})`); }
    }
  }));
  for (const x of facts.heroes) for (const up of ['shard', 'scepter'] as const) if (h[x.id] && !h[x.id].up[up].length) fail(`${x.name}: Valve no tiene texto de su ${up === 'shard' ? 'Fragmento' : 'Cetro'} de Aghanim. Su página lo dice.`);
  for (const c of unblocked(facts.heroes, v.tips.en)) fail(`${c}: Valve dice que la Esfera de Linken no lo bloquea, y la app la sugiere contra él`);
  const game = v.file('scripts/npc/items.txt'), neutral = await Promise.all([v.file('scripts/npc/neutral_items.txt'), game]).then(([t, items]) => neutrals(t, items, dcItems, v, fail)).catch((e: Error) => { fail(`Objetos neutrales: ${e.message}`); return old?.neutral; });
  const falls = await game.then((items) => { if (!v.runes) throw new Error('sin textos de runas'); return world(items, dcItems, v, v.runes, fail); }).catch((e: Error) => { fail(`Runas y premios: ${e.message}`); return old?.world; });
  const file = await game.catch(() => ''), parts = pieces(facts.items, dcItems, v, fail), more = file ? sold(facts.items, parts, dcItems, v, file) : old?.sold;
  return { teach: { v: version, h: Object.fromEntries(Object.entries(h).sort((a, b) => +a[0] - +b[0])) }, gear: gear(facts.items, dcItems, v, told, file), parts, ...(more ? { sold: more } : {}), ...(neutral ? { neutral } : {}), ...(falls ? { world: falls } : {}) };
}
