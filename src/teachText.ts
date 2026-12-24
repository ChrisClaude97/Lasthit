/** What to do with the numbers: combos with their times, the lane, the farm, the draft and the live panel. Every line is LastHit's reading of numbers that are on the same page, and says so. */
const es = {
  reading: 'Los números son reales. Los pasos son la lectura que LastHit hace de ellos, no una estadística.',
  combo: {
    title: 'El combo, paso a paso', note: (p: string) => `Al nivel máximo de cada habilidad, con los tiempos de los archivos de Valve del parche ${p}.`,
    how: 'OpenDota no dice en qué orden pulsan sus habilidades, así que este orden lo calcula LastHit: primero lo que sujeta, luego el daño que cabe mientras dura y al final lo canalizado. Solo entran habilidades que de verdad suman daño en sus partidas. No cuenta el vuelo del proyectil ni lo que tarda en girar.',
    blink: (item: string, p: string, n: string, at: string) => `Entra con ${item}: la lleva el ${p} de ${n} partidas, hacia el minuto ${at}.`, before: 'Antes',
    cast: (s: string) => `tarda ${s} s en salir`, noCast: 'sin tiempo de lanzamiento en los archivos',
    holds: (e: string, s: string, from: string, to: string) => `${e} ${s} s: del segundo ${from} al ${to}`, atOne: (s: string) => `a nivel 1, ${s} s`, waits: 'Espera hasta aquí: entra justo antes de que se suelte.', channel: 'Se canaliza: suéltala la última, no puedes hacer nada más.', ult: 'Definitiva: al final, cuando ya no puede escapar.',
    range: (n: string) => `alcance ${n}`, near: 'no se apunta', second: (s: string) => `${s} s`,
    held: 'Tiempo sujeto', out: 'Todo lanzado en', left: 'Te queda para pegar', mana: 'Maná de todo', bkb: 'Si el rival tiene BKB activa', bkbNone: 'No le entra nada: espera a que se le acabe.', bkbAll: 'Le entra todo.', bkbSome: (l: string) => `Solo le entran: ${l}.`,
    sleep: (a: string, s: string) => `${a} lo duerme ${s} s, pero cualquier golpe lo despierta: úsala aparte, para sacar a uno de la pelea.`, closes: 'Nada de lo suyo lo deja quieto: solo le corta la salida, los hechizos o los golpes. Entra cuando un aliado lo sujete.',
    none: (h: string) => `${h} no tiene con qué sujetar a un rival`, noneWhy: 'Sin control propio no hay un orden que podamos calcular. Entra cuando un aliado lo sujete o cuando el rival ya gastó su escape. Abajo tienes de dónde sale su daño y con quién combina.', orbs: (h: string) => `${h} arma sus hechizos con orbes`, orbsWhy: 'El orden depende de cuáles dos tengas listos, y eso no sale en los datos. Abajo están los diez, con sus orbes, alcance y recarga.',
  },
  todo: 'Qué hacer',
  lane: {
    pace: (h: string, a: string, b: string) => `Tu meta: ${a} últimos golpes al minuto 5 y ${b} al minuto 10`, paceWhy: (h: string, n: string) => `Es lo normal de ${h} en ${n} partidas. Si llegas a eso, tu línea va bien aunque no mates a nadie.`,
    help: 'Tu línea no se mide en golpes', helpWhy: (a: string) => `Lo normal aquí son ${a} últimos golpes al minuto 10: esos son de tu compañero. Tu trabajo es que él llegue a los suyos.`,
    deny: (n: string) => `Deniega ${n} unidades de tu oleada antes del minuto 10`, denyWhy: 'Rematar a una unidad de tu propia oleada le quita oro y experiencia al rival.',
    strong: (p: string) => `Aprieta: gana la línea el ${p} de las veces`, strongWhy: 'Más de la mitad de sus líneas acaban con más oro que el rival. Juega adelante y castiga cada golpe que intente.', weak: (p: string) => `Con calma: gana la línea el ${p} de las veces`, weakWhy: 'Suele salir con menos oro que el rival. Asegura golpes, no mueras y crece después.', even: (p: string) => `Línea pareja: gana el ${p} de las veces`, evenWhy: 'La deciden los detalles: no pierdas golpes y no regales muertes.',
    good: (h: string) => `Si te toca ${h}, aprieta`, goodWhy: (g: string, n: string) => `${g} de oro de media al minuto 10, en ${n} partidas.`, bad: (h: string) => `Si te toca ${h}, juega seguro`, badWhy: (g: string, n: string) => `${g} de oro de media al minuto 10, en ${n} partidas. Pide ayuda pronto o cambia de línea.`,
  },
  farm: {
    pace: (a: string, b: string) => `Llega a ${a} últimos golpes al minuto 10 y a ${b} al minuto 20`, paceWhy: (h: string, n: string) => `Es el ritmo normal de ${h} en ${n} partidas. Si vas por debajo, farmea antes de pelear.`,
    camps: (p: string) => `Pasa por la jungla: el ${p} de su oro sale de campamentos`, campsWhy: 'Limpia los campamentos cercanos entre oleada y oleada, sin esperar en la línea.', waves: (p: string) => `Vive de las líneas: el ${p} de su oro sale de las oleadas`, wavesWhy: 'Coge cada oleada que quede libre antes de meterte en la jungla.', kills: (p: string) => `Participa en las peleas: el ${p} de su oro sale de matar héroes`, killsWhy: 'Farmear solo no le basta. Muévete con tu equipo cuando tenga sus habilidades listas.',
    stack: (n: string) => `Apila campamentos: ${n} por partida es lo normal`, stackWhy: 'Justo antes de que empiece un minuto nuevo, saca a los neutrales de su sitio: aparece otro grupo y luego hay el doble.',
    item: (i: string, at: string) => `Ten ${i} hacia el minuto ${at}`, itemWhy: (p: string, n: string) => `Se compra en el ${p} de ${n} partidas. Hasta entonces, farmear vale más que pelear sin motivo.`,
  },
  draft: {
    ask: '¿En qué posición vas a jugar?', askWhy: 'Sin elegir, salen héroes de todas las posiciones.', any: 'Todas', chosen: (p: string) => `Solo salen héroes que se juegan de ${p}. Toca «Todas» para verlos todos.`, role: (p: string) => `Usar mi rol: ${p}`,
    how: 'Cómo se calcula', howIs: (f: number) => [
      'Los puntos son cuánto sube su victoria por encima del 50%. +3 quiere decir unas 53 de cada 100.', 'Sumamos lo que gana en general y lo que gana de más, o de menos, contra cada rival y con cada aliado que pusiste. Un cruce con pocas partidas pesa menos.',
      `Muestra pequeña: menos de ${f} partidas por héroe elegido. Van en una lista aparte, debajo.`],
    out: (n: number, of: number, min: number, pos: boolean) => `Por qué faltan héroes: de ${of}, ${n} tienen datos aquí. ${pos ? 'Los demás no se juegan en esa posición o no llegan' : 'Los demás no llegan'} a ${min} partidas de 7k+ en algún cruce con los que elegiste.`,
    lane: 'La línea va aparte: no entra en los puntos. Toca «Ver partidas por héroe» y sale lo que hay.', laneIs: (r: string, g: string, n: string) => `En su línea contra ${r}: ${g} de oro al minuto 10 (${n} partidas)`, laneNone: (min: number) => `En su línea: ninguno de estos rivales llega a ${min} partidas.`,
  },
  panel: {
    seat: (p: string, h: string) => `No dijiste tu posición: usamos ${p}, la que más se juega con ${h}.`, seatNot: (p: string, w: string, h: string) => `Elegiste ${w}, pero no hay partidas suficientes de ${h} ahí. Esto es de ${p}.`, seatMine: (p: string) => `Posición: ${p}, la que elegiste.`, tapSeat: '¿Juegas en otra? Tócala:',
    early: (at: string) => `Vas por el ${at} y la ulti llega al nivel 6. ¿Seguro? Toca otra vez.`, hide: 'Ocultar el reloj', hidden: 'Reloj oculto. Sigue contando en el Panel.',
  },
};
export type Strings = typeof es;
const en: Strings = {
  reading: 'The numbers are real. The steps are how LastHit reads them, not a statistic.',
  combo: {
    title: 'The combo, step by step', note: (p) => `At the max level of each skill, with the times in Valve's files for patch ${p}.`,
    how: "OpenDota doesn't say in what order people press their skills, so LastHit works this order out: first what holds, then the damage that fits while it lasts, and what is channeled at the end. Only skills that really add damage in this hero's games are in it. Projectile travel and turning are not counted.",
    blink: (item, p, n, at) => `Go in with ${item}: ${p} of ${n} games have it, around minute ${at}.`, before: 'Before',
    cast: (s) => `takes ${s} s to come out`, noCast: 'no cast time in the files',
    holds: (e, s, from, to) => `${e} for ${s} s: from second ${from} to ${to}`, atOne: (s) => `${s} s at level 1`, waits: 'Wait until here: it lands just before the first one ends.', channel: "Channeled: use it last, you can't do anything else.", ult: "Ultimate: at the end, when they can't get away.",
    range: (n) => `range ${n}`, near: 'no target needed', second: (s) => `${s} s`,
    held: 'Time held', out: 'Everything out in', left: 'Time left to hit', mana: 'Mana for all of it', bkb: 'If the enemy has BKB on', bkbNone: 'Nothing gets through: wait until it ends.', bkbAll: 'All of it gets through.', bkbSome: (l) => `Only these get through: ${l}.`,
    sleep: (a, s) => `${a} puts them to sleep for ${s} s, but any hit wakes them: use it apart, to take one enemy out of the fight.`, closes: 'Nothing here keeps them still: it only cuts their way out, their spells or their attacks. Go in when an ally holds them.',
    none: (h) => `${h} has nothing to hold an enemy with`, noneWhy: 'Without control of its own there is no order we can work out. Go in when an ally holds the enemy or when the escape is already spent. Below you see where the damage comes from and who it combines with.', orbs: (h) => `${h} makes spells from orbs`, orbsWhy: 'The order depends on which two you have ready, and the data does not say that. All ten are below, with their orbs, range and cooldown.',
  },
  todo: 'What to do',
  lane: {
    pace: (_h, a, b) => `Your goal: ${a} last hits at minute 5 and ${b} at minute 10`, paceWhy: (h, n) => `That is normal for ${h} in ${n} games. If you get there, your lane is fine even without a kill.`,
    help: 'Last hits are not your job here', helpWhy: (a) => `${a} last hits at minute 10 is normal here: they belong to your partner. Your job is that they reach theirs.`,
    deny: (n) => `Deny ${n} creeps before minute 10`, denyWhy: 'Killing one of your own creeps takes gold and experience from the enemy.',
    strong: (p) => `Press: it wins the lane ${p} of the time`, strongWhy: 'More than half of its lanes end with more gold than the enemy. Play forward and punish every last hit they try.', weak: (p) => `Play it calm: it wins the lane ${p} of the time`, weakWhy: 'It usually leaves with less gold than the enemy. Secure last hits, stay alive and grow later.', even: (p) => `An even lane: it wins ${p} of the time`, evenWhy: 'Details decide it: miss no last hits and give no kills away.',
    good: (h) => `Against ${h}, press`, goodWhy: (g, n) => `${g} gold on average at minute 10, in ${n} games.`, bad: (h) => `Against ${h}, play safe`, badWhy: (g, n) => `${g} gold on average at minute 10, in ${n} games. Ask for help early or swap lanes.`,
  },
  farm: {
    pace: (a, b) => `Reach ${a} last hits at minute 10 and ${b} at minute 20`, paceWhy: (h, n) => `That is the normal pace of ${h} in ${n} games. If you are behind it, farm before you fight.`,
    camps: (p) => `Go through the jungle: ${p} of its gold comes from camps`, campsWhy: 'Clear the nearby camps between waves instead of waiting in the lane.', waves: (p) => `It lives off the lanes: ${p} of its gold comes from lane creeps`, wavesWhy: 'Take every free wave before you go into the jungle.', kills: (p) => `Join the fights: ${p} of its gold comes from killing heroes`, killsWhy: 'Farming alone is not enough. Move with your team when its skills are ready.',
    stack: (n) => `Stack camps: ${n} a game is normal`, stackWhy: 'Right before a new minute starts, pull the neutrals out of their spot: another group appears and later there is twice as much.',
    item: (i, at) => `Have ${i} around minute ${at}`, itemWhy: (p, n) => `It is bought in ${p} of ${n} games. Until then, farming is worth more than fighting for nothing.`,
  },
  draft: {
    ask: 'Which position will you play?', askWhy: 'Without one, heroes of every position show up.', any: 'All', chosen: (p) => `Only heroes played as ${p} show up. Tap "All" to see every one.`, role: (p) => `Use my role: ${p}`,
    how: 'How it is worked out', howIs: (f) => [
      'Points are how far its win rate goes above 50%. +3 means about 53 out of 100.', 'We add what it wins in general and what it wins above, or below, that against each enemy and with each ally you put in. A pairing with few games counts less.',
      `Small sample: fewer than ${f} games for each hero you chose. They go in a list of their own, below.`],
    out: (n, of, min, pos) => `Why heroes are missing: of ${of}, ${n} have data here. The rest ${pos ? "are not played in that position or don't have" : "don't have"} ${min} 7k+ games in some pairing with the ones you chose.`,
    lane: 'The lane goes apart: it is not part of the points. Tap "See games per hero" for what there is.', laneIs: (r, g, n) => `In its lane against ${r}: ${g} gold at minute 10 (${n} games)`, laneNone: (min) => `In its lane: none of these enemies has ${min} games.`,
  },
  panel: {
    seat: (p, h) => `You didn't say your position: we use ${p}, the most played one with ${h}.`, seatNot: (p, w, h) => `You chose ${w}, but there aren't enough games of ${h} there. This is from ${p}.`, seatMine: (p) => `Position: ${p}, the one you chose.`, tapSeat: 'Playing another one? Tap it:',
    early: (at) => `It is ${at} and the ultimate comes at level 6. Sure? Tap again.`, hide: 'Hide the clock', hidden: 'Clock hidden. It keeps counting in the Panel.',
  },
};
export const teach = { es, en };
