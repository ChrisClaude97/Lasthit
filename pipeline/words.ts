/** Valve shortens many talents in Spanish to fit its own boxes ("+8 % de vel. de mov. por Sed de B. activa"). Here there is room, so every word is written whole. Nothing else of the text changes. */
const WORDS: [RegExp, string | ((all: string, ...x: string[]) => string)][] = [
  [/\bt\. de recarga/g, 'tiempo de recarga'], [/\brest\. de vida/g, 'restauración de vida'], [/\bef\. negativo/g, 'efecto negativo'], [/\bobj\. /g, 'objetivos '],
  [/(\d) acum\./g, '$1 acumulaciones'], [/\bacum\./g, 'acumulación'], [/\bvel(?:oc)?\./g, 'velocidad'], [/\bmov\./g, 'movimiento'], [/\bralent\./g, 'ralentización'], [/\bamp\./g, 'amplificación'], [/\blanz\./g, 'lanzamiento'], [/\bprob\./g, 'probabilidad'],
  [/\b(R|r)eg(?:en)?\./g, (_a, r) => `${r}egeneración`], [/\bdist\./g, 'distancia'], [/\baturd\./g, 'aturdimiento'], [/\barm\./g, 'armadura'], [/\balc\./g, 'alcance'], [/\bdur\./g, 'duración'],
  [/(duración) mín\.?\/máx\./g, '$1 mínima/máxima'], [/\bmín\.?\/máx\./g, 'mínimo/máximo'], [/(velocidad de movimiento|vida) máx\./g, '$1 máxima'], [/(acumulaciones) máx\./g, '$1 máximas'], [/máx\./g, 'máximo'], [/(\d s)\. (?=de )/g, '$1 '],
];
/** `skills`: the hero's own skills in Spanish, to finish a name cut in the middle ("Sed de B.", "Rayo Esf."). */
export function written(text: string, skills: string[]): string {
  let x = WORDS.reduce((s, [a, b]) => s.replace(a, b as string), text);
  for (const name of skills) for (let n = name.length - 1; n > name.lastIndexOf(' ') + 1; n--) { const cut = `${name.slice(0, n)}.`, at = x.indexOf(cut); if (name.includes(' ') && at >= 0 && at + cut.length < x.length) x = x.replace(cut, name); }
  return x;
}
/** A shortened word is still there. The daily job says so, so somebody adds it. */
export const shortened = (text: string) => /(?:^|[ /])[a-záéíóúñ]{1,6}\.(?=[ /,])/i.test(text);
