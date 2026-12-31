/**
 * After-game death review, in the style CT asked for: which deaths look avoidable and which ones cost the most,
 * each with the reason the data shows and what to do next time. Original wording and rules, from OpenDota facts only:
 * the second of each death, whether it was inside a team fight, whether Black King Bar was bought and unused,
 * and whether an expensive item arrived right after. Never a score, and never about the suggested build:
 * a death next to an item is about waiting for it, not about which item it was.
 */
import { phaseOf } from '../stats';
import type { Mine } from '../ten';

export type Why = 'alone' | 'bkb' | 'item' | 'again' | 'late' | 'lost';
export interface Death { at: number; phase: 0 | 1 | 2; why: Why[]; /** The expensive item that arrived right after this death. */ item?: string; gap?: number }
/** An expensive item this soon after a death was worth waiting for. */
const WAIT = 120;
/** Dying again this soon after the previous death: back in the same danger without resetting. */
const AGAIN = 180;
/** Internal order only, never shown: late deaths cost the longest respawn, then the clearest avoidable signals. */
const COST: Record<Why, number> = { late: 4, alone: 3, bkb: 3, item: 2, again: 2, lost: 1 };

export function deathReview(g: Mine, big: (k: string) => boolean): { all: Death[]; avoidable: Death[]; costliest: Death[]; known: boolean } {
  const marks = g.how?.split('|')[0] ?? '', known = g.how !== null;
  const all: Death[] = g.dead.map((at, i) => {
    const why: Why[] = [], mark = marks[i] ?? '';
    if (mark && '-oO'.includes(mark)) why.push('alone');
    if (mark === 'n') why.push('bkb');
    const soon = g.buy.filter(([k, t]) => big(k) && t > at && t - at <= WAIT).sort((a, b) => a[1] - b[1])[0];
    if (soon) why.push('item');
    if (i > 0 && at - g.dead[i - 1] <= AGAIN) why.push('again');
    if (phaseOf(at) === 2) why.push('late');
    const fight = (g.fights ?? []).find((f) => f[0] <= at && at <= f[1] && f[4] > 0);
    if (fight && fight[2] >= 3 && fight[3] <= 1 && !why.includes('alone')) why.push('lost');
    return { at, phase: phaseOf(at) as 0 | 1 | 2, why, ...(soon ? { item: soon[0], gap: soon[1] - at } : {}) };
  });
  const avoidable = all.filter((d) => d.why.some((w) => w !== 'late' && w !== 'lost'));
  const costliest = [...all].filter((d) => d.why.length).sort((a, b) => b.why.reduce((s, w) => s + COST[w], 0) - a.why.reduce((s, w) => s + COST[w], 0) || b.at - a.at).slice(0, 3);
  return { all, avoidable, costliest, known };
}

export const deathText = {
  es: {
    title: 'Tus muertes, una por una', note: 'Solo lo que muestran los datos de la partida: el minuto, si fue en pelea de equipo y qué llegó justo después. Sin nota y sin culpar las compras.',
    none: 'No moriste en toda la partida. Nada que corregir aquí.',
    count: (a: number, n: number) => a ? `${a} de tus ${n} muertes parecen evitables. Las que más costaron:` : `Ninguna de tus ${n} muertes se ve evitable con estos datos. Las que más costaron:`,
    noData: 'SIN DATO de peleas en esta partida: solo se puede decir el minuto y lo que llegó después.',
    at: (m: string) => `Min ${m}`,
    why: { alone: 'Fuera de una pelea de equipo', bkb: 'Con Black King Bar comprada y sin usar', item: 'Justo antes de completar un objeto caro', again: 'Otra vez poco después de la muerte anterior', late: 'Muerte tardía: la espera para revivir es la más larga', lost: 'En una pelea que tu equipo perdió clara' } as Record<Why, string>,
    item: (item: string, gap: string) => `${item} llegó ${gap} después.`,
    todo: 'La próxima vez',
    fix: { alone: 'Antes de farmear lejos, cuenta los rivales que se ven: si faltan, retrocede.', bkb: 'Actívala al entrar, no cuando ya te controlaron.', item: 'Si el objeto está a menos de 2 minutos, complétalo antes de buscar pelea.', again: 'Al revivir, resetea primero: vida, maná y visión antes de volver al mismo sitio.', late: 'Después del 25, muévete con tu equipo y lleva siempre para volver.', lost: 'Si la pelea ya va perdida, sal vivo: una muerte más no la salva.' } as Record<Why, string>,
  },
  en: {
    title: 'Your deaths, one by one', note: 'Only what the match data shows: the minute, whether it was in a team fight, and what arrived right after. No score, and no blaming the purchases.',
    none: 'You did not die in the whole game. Nothing to fix here.',
    count: (a: number, n: number) => a ? `${a} of your ${n} deaths look avoidable. The ones that cost the most:` : `None of your ${n} deaths looks avoidable with this data. The ones that cost the most:`,
    noData: 'NO DATA on fights in this game: only the minute and what arrived after can be said.',
    at: (m: string) => `Min ${m}`,
    why: { alone: 'Outside a team fight', bkb: 'With Black King Bar bought and unused', item: 'Right before finishing an expensive item', again: 'Again shortly after the previous death', late: 'Late death: the respawn wait is the longest', lost: 'In a fight your team clearly lost' } as Record<Why, string>,
    item: (item: string, gap: string) => `${item} came ${gap} later.`,
    todo: 'Next time',
    fix: { alone: 'Before farming far away, count the enemies that show: if some are missing, step back.', bkb: 'Use it when you enter, not once you are controlled.', item: 'If the item is under 2 minutes away, finish it before looking for a fight.', again: 'After respawning, reset first: health, mana and vision before going back to the same place.', late: 'After 25, move with your team and always carry a way back.', lost: 'If the fight is already lost, get out alive: one more death does not save it.' } as Record<Why, string>,
  },
};
