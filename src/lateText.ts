/** The late game: what closes the plan and what is only for some games, and when each one is for. */
const es = {
  bias: 'Ojo con las victorias de esta lista', biasText: (hero: string, all: string, item: string, wr: string) => `Un objeto caro lo compra sobre todo quien ya va ganando: tuvo el oro y el tiempo. ${hero} gana ${all} en total aquí. Que con ${item} salga ${wr} no quiere decir que comprarlo gane la partida.`, biasOnly: 'Un objeto caro lo compra sobre todo quien ya va ganando: tuvo el oro y el tiempo. Un porcentaje alto no quiere decir que comprarlo gane la partida.',
  plan: 'Cierra tu plan', planNote: (p: string) => `Lo lleva el ${p} de las partidas o más.`, some: 'Situacional: solo con motivo', someNote: (p: string) => `Lo llevan menos del ${p} de las partidas. Mira el «Cuándo» antes de comprarlo.`,
  noPlan: (p: string) => `Ningún objeto tan tardío llega al ${p} de las partidas: aquí todo es situacional.`, noSome: 'Ningún otro objeto tardío llega al mínimo de compras.',
  when: 'Cuándo:', still: (l: string) => `Donde más se compra: ${l}`, soon: (p: string) => `al terminar lo de «Juego medio». Es de los fijos: lo lleva el ${p}.`, better: (x: string) => `cuando ya tengas ${x}: es su mejora.`, betterSome: (x: string) => `solo si ya tienes ${x} y te sobra oro: es su mejora.`,
  foe: (who: string, k: string, n: string, p: string, usual: string) => `contra ${who}. Lo llevan ${k} de ${n} partidas (${p}), y en partidas igual de largas lo normal es ${usual}.`, line: (what: string, k: string, n: string, p: string, usual: string) => `${what}. Lo llevan ${k} de ${n} partidas (${p}), y en partidas igual de largas lo normal es ${usual}.`, also: (l: string) => `También contra ${l}.`,
  does: (l: string) => `Qué hace: ${l}`, open: 'SIN DATO de contra quién: ningún rival hace que se compre claramente más. Decide por lo que hace.',
};
const en: typeof es = {
  bias: 'Careful with the wins on this list', biasText: (hero, all, item, wr) => `An expensive item is mostly bought by whoever is already winning: they had the gold and the time. ${hero} wins ${all} overall here. Showing ${wr} with ${item} doesn't mean that buying it wins the game.`, biasOnly: "An expensive item is mostly bought by whoever is already winning: they had the gold and the time. A high percentage doesn't mean that buying it wins the game.",
  plan: 'Closes your plan', planNote: (p) => `At least ${p} of the games have it.`, some: 'Situational: only with a reason', someNote: (p) => `Less than ${p} of the games have it. Look at "When" before you buy it.`,
  noPlan: (p) => `No item this late reaches ${p} of the games: everything here is situational.`, noSome: 'No other late item reaches the minimum of purchases.',
  when: 'When:', still: (l) => `Bought most: ${l}`, soon: (p) => `once the "Mid game" items are done. It is one of the fixed ones: ${p} of the games have it.`, better: (x) => `once you have ${x}: it is its upgrade.`, betterSome: (x) => `only if you already have ${x} and gold to spare: it is its upgrade.`,
  foe: (who, k, n, p, usual) => `against ${who}. ${k} of ${n} games have it (${p}), and ${usual} is normal in games just as long.`, line: (what, k, n, p, usual) => `${what}. ${k} of ${n} games have it (${p}), and ${usual} is normal in games just as long.`, also: (l) => `Also against ${l}.`,
  does: (l) => `What it does: ${l}`, open: 'NO DATA on who it is for: no enemy makes it clearly more common. Decide by what it does.',
};
export const lateText = { es, en };
/** The first things a long text says, whole sentences only: "6,0 s." isn't the end of one, and the name of a skill ("Pasiva: Robo de Vida.") goes with what it does or not at all. */
export function brief(text: string, most = 150): string {
  const l = text.split(/\. (?=[A-ZÁÉÍÓÚÑ¿+])/).reduce<string[]>((a, x) => { const last = a[a.length - 1]; if (last !== undefined && /^(Activa|Pasiva|Alternar|Active|Passive|Toggle): [^.]*$/.test(last)) a[a.length - 1] = `${last}. ${x}`; else a.push(x); return a; }, []);
  let o = l[0]; for (const x of l.slice(1)) { if (o.length + x.length > most) break; o += `. ${x}`; } return /[.!?]$/.test(o) ? o : `${o}.`;
}
