/**
 * Builds src/data/static.json: hero, ability, talent and item facts.
 * Spanish names come from Valve (pipeline/valve-base.json); mechanics come from dotaconstants, which mirrors the game files.
 * Every mapped field is checked, so the build stops instead of shipping a fact Valve no longer states.
 */
import { CONTROL, EVASION, INVISIBLE, PURPOSE } from './control';
import { readJson, writeJson } from './files';

const dc = (file: string) => readJson(`node_modules/dotaconstants/build/${file}.json`);
const abilities = dc('abilities'), ids = dc('ability_ids'), itemFacts = dc('items'), notes = dc('patchnotes');
const base = readJson('pipeline/valve-base.json');
const problems: string[] = [];
const list = (v: unknown): string[] => (v == null ? [] : ([] as unknown[]).concat(v).map(String));
/** Valve repeats a value per level when it never changes: keep one. */
const levels = (v: unknown): number[] | undefined => {
  const n = list(v).map((x) => Number(x.replace(/[%+]/g, '')));
  if (!n.length || n.some(Number.isNaN) || n.every((x) => x === 0)) return undefined;
  return n.every((x) => x === n[0]) ? [n[0]] : n;
};

const seen = new Set<string>();
const heroes = base.heroes.map((h: any) => ({
  ...h,
  ab: h.ab.map((a: any) => {
    const code = ids[a.id], x = abilities[code];
    if (!x) { problems.push(`${h.key}: ability ${a.id} is gone`); return a; }
    if (x.dname !== a.en) problems.push(`${h.key}: ${a.en} is now called ${x.dname}; its Spanish name needs an update`);
    seen.add(code);
    const field = (key: string) => x.attrib?.find((t: any) => t.key === key)?.value;
    const kind = list(x.behavior);
    const out: any = { ...a, code, cd: x.cd ?? null, mc: x.mc ?? null };
    out.t = kind.includes('Passive') ? 'passive' : kind.includes('Unit Target') ? 'unit' : kind.includes('Point Target') ? 'point' : 'none';
    if (list(x.target_team).includes('Enemy')) out.foe = true;
    if (kind.includes('Channeled')) out.ch = true;
    if (x.dmg_type) out.dt = x.dmg_type;
    if (x.bkbpierce) out.bkb = x.bkbpierce === 'Yes';
    if (x.dispellable) out.dis = x.dispellable === 'Yes' ? 'y' : x.dispellable === 'No' ? 'n' : 's';
    const range = levels(field('abilitycastrange')), point = levels(field('abilitycastpoint'));
    if (range && range[0] > 0) out.rng = range;
    if (point) out.cp = point[0];
    const rule = CONTROL[code];
    if (rule) {
      const time = levels(field(rule[1]));
      if (time) out.ctl = { e: rule[0], s: time, ...(rule[2] ? { max: true } : {}) };
      else problems.push(`${code}: field ${rule[1]} is empty or gone`);
    }
    if (INVISIBLE.includes(code)) {
      if (/invisib|out of visibility/i.test(x.desc)) out.inv = true; else problems.push(`${code}: text no longer mentions invisibility`);
    }
    if (EVASION.includes(code)) {
      if (/evasion|evade/i.test(x.desc + JSON.stringify(x.attrib))) out.eva = true; else problems.push(`${code}: text no longer mentions evasion`);
    }
    return out;
  }),
  tal: h.tal.map((tier: any[]) => tier.map((t) => { if (!ids[t.id]) problems.push(`${h.key}: talent ${t.id} is gone`); return { ...t, code: ids[t.id] }; })),
}));
for (const code of [...Object.keys(CONTROL), ...INVISIBLE, ...EVASION]) if (!seen.has(code)) problems.push(`${code}: not among the heroes' abilities`);

/** Valve's notes, oldest first: an item leaves with "removed from the game" and may come back later. */
const removed = new Map<string, string>();
for (const [version, n] of Object.entries<any>(notes)) for (const [key, text] of Object.entries(n.items ?? {})) {
  if (/removed from the game/i.test(JSON.stringify(text))) removed.set(key, version);
  else if (/Returning Item|New Item/i.test(JSON.stringify(text))) removed.delete(key);
}
const items = { ...base.items };
for (const [key, it] of Object.entries<any>(items)) {
  const x = itemFacts[key];
  if (!x) problems.push(`item ${key} is gone`);
  else if (removed.has(key)) problems.push(`item ${key} was removed in ${removed.get(key)}`);
  else items[key] = { ...it, c: x.cost, ...(x.cd ? { cd: x.cd } : {}) };
}
const purposes: Record<string, string[]> = {};
for (const [name, p] of Object.entries(PURPOSE)) {
  purposes[name] = p.items.filter((key) => {
    const text = JSON.stringify([itemFacts[key]?.abilities, itemFacts[key]?.attrib]);
    const ok = !!items[key] && p.test.test(text);
    if (!ok) problems.push(`item ${key}: Valve's text no longer supports "${name}"`);
    return ok;
  });
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const version = Object.keys(notes).at(-1)!.replace('_', '.');
writeJson('src/data/static.json', { patch: version, heroes, items, purposes });
console.log(`static.json: patch ${version}, ${heroes.length} heroes, ${Object.keys(items).length} items, ${Object.keys(CONTROL).length} control effects`);
