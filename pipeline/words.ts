/** Valve shortens many talents in Spanish to fit its own boxes ("+8 % de vel. de mov. por Sed de B. activa"). Here there is room, so every word is written whole. Nothing else of the text changes. */
const WORDS: [RegExp, string | ((all: string, ...x: string[]) => string)][] = [
  [/\bt\. de recarga/g, 'tiempo de recarga'], [/\brest\. de vida/g, 'restauración de vida'], [/\bef\. negativo/g, 'efecto negativo'], [/\bobj\. /g, 'objetivos '],
  [/(\d) acum\./g, '$1 acumulaciones'], [/\bacum\./g, 'acumulación'], [/\bvel(?:oc)?\./g, 'velocidad'], [/\bmov\./g, 'movimiento'], [/\bralent\./g, 'ralentización'], [/\bamp\./g, 'amplificación'], [/\blanz\./g, 'lanzamiento'], [/\bprob\./g, 'probabilidad'],
  [/\b(R|r)eg(?:en)?\./g, (_a, r) => `${r}egeneración`], [/\bdist\./g, 'distancia'], [/\baturd\./g, 'aturdimiento'], [/\barm\./g, 'armadura'], [/\balc\./g, 'alcance'], [/\bdur\./g, 'duración'],
  [/(duración) mín\.?\/máx\./g, '$1 mínima/máxima'], [/\bmín\.?\/máx\./g, 'mínimo/máximo'], [/(velocidad de movimiento|vida) máx\./g, '$1 máxima'], [/(acumulaciones) máx\./g, '$1 máximas'], [/máx\./g, 'máximo'], [/(\d s)\. (?=de )/g, '$1 '],
];
/** Two English words Valve leaves in its Spanish. Said in Spanish, with the same gender, so the sentence around them stays right. A label in capitals stays in capitals. */
const loud = (all: string, x: string) => (all === all.toUpperCase() && all.length > 3 ? x.toUpperCase() : /^[A-Z]/.test(all) && all !== 'DPS' ? x[0].toUpperCase() + x.slice(1) : x);
export function spanish(text: string): string {
  const shout = text.length > 8 && text === text.toUpperCase();
  return text.replace(/\b(super|mega)creep(s?)\b/gi, (a, _x, s) => `${a.slice(0, -(5 + s.length))}esbirro${s}`).replace(/\bcreeps\b/gi, (a) => loud(a, 'esbirros')).replace(/\bcreep\b/gi, (a) => loud(a, 'esbirro')).replace(/\bDPS\b/g, shout ? 'DAÑO POR SEGUNDO' : 'daño por segundo');
}
/** Talents (and notes about them) where Valve calls a skill by another name than the one the skill has on screen. The hero's key, what the text says, and the skill's own name. */
export const RENAMED: [string, RegExp, string][] = [
  ['ancient_apparition', /^Escalofrío ralentiza/, 'Escalofrío Óseo ralentiza'], ['bex', /^Engullir otorga/, 'Ingurgitar otorga'], ['bristleback', /umbral de daño para Bristleback/, 'umbral de daño para Espalda Espinosa'], ['centaur', /\bRepresaliar\b/, 'Represalia'],
  ['crystal_maiden', /Guardiana Glaciar/, 'Guardia Glacial'], ['dragon_knight', /como Ancestral\b/, 'en Forma de Dragón Ancestral'], ['invoker', /\bCongelación\b/, 'Ola de Frío'], ['wisp', /\bReubicar\b/, 'Traslado'],
  ['jakiro', /Escarcha y Fuego Líquidos/, 'Escarcha Líquida y Fuego Líquido'], ['keeper_of_the_light', /de velocidad de movimiento adicional para Forma Espiritual/, 'de Velocidad Radiante adicional en Forma Espiritual'],
  ['kez', /Katana de los Kazurai/, 'Katana Kazurai'], ['kez', /Carrera del Halcón/, 'Embate de Halcón'], ['legion_commander', /¡Acábalos!/, '¡A por Ellos!'], ['lina', /para Fuego Lento/, 'para A Fuego Lento'], ['muerta', /Atravesar el Velo/, 'Perforar el Velo'],
  ['ogre_magi', /Pura Suerte/, 'Pura Chiripa'], ['ogre_magi', /Multilanzamiento/, 'Lanzamiento Múltiple'], ['phantom_lancer', /Doppelganger/, 'Doppelgänger'], ['puck', /para Travieso/, 'para Típico de Puck'], ['pudge', /Escudo Cárnico/, 'Escudo de Carne'],
  ['troll_warlord', /Furia del Berserker/, 'Furia de Berserker'], ['undying', /para Sepulcro/, 'para Lápida'], ['windrunner', /Viento en Popa/, 'Viento de Cola'],
];
export const renamed = (key: string, text: string) => RENAMED.reduce((s, [k, from, to]) => (k === key ? s.replace(from, to) : s), text);
/** Valve's Spanish file as the app says it. The key of a text tells whose hero it is ("dota_patch_7_42a_pudge_talent"). */
export const ours = (m: Map<string, string>) => new Map([...m].map(([k, v]) => { let x = spanish(v); for (const [h, from, to] of RENAMED) if (k.includes(h)) x = x.replace(from, to); return [k, x] as [string, string]; }));
/** `skills`: the hero's own skills in Spanish, to finish a name cut in the middle ("Sed de B.", "Rayo Esf."). */
export function written(text: string, skills: string[]): string {
  let x = spanish(WORDS.reduce((s, [a, b]) => s.replace(a, b as string), text));
  for (const name of skills) for (let n = name.length - 1; n > name.lastIndexOf(' ') + 1; n--) { const cut = `${name.slice(0, n)}.`, at = x.indexOf(cut); if (name.includes(' ') && at >= 0 && at + cut.length < x.length) x = x.replace(cut, name); }
  return x;
}
/** A shortened word is still there. The daily job says so, so somebody adds it. */
export const shortened = (text: string) => /(?:^|[ /])[a-záéíóúñ]{1,6}\.(?=[ /,])/i.test(text);
