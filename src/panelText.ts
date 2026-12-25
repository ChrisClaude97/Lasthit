/** Texts of the live panel. */
export const es = {
  title: 'Panel en vivo', card: 'Para tu segundo monitor o tu teléfono mientras juegas. En la computadora detecta los héroes y el reloj de tu partida; tú solo marcas lo que pasa, con un toque o con tu tecla.', go: 'Abrir el panel',
  tabs: { game: 'Partida', draft: 'Selección', lane: 'Línea', farm: 'Farmeo', alerts: 'Avisos' } as Record<'game' | 'draft' | 'lane' | 'farm' | 'alerts', string>,
  adjust: 'Ajustar el reloj', first: 'Primero arranca el reloj de la partida.',
  // Enemies
  foesNote: 'Toca el botón cuando veas que lo usan. Verde: no lo tienen. Amarillo: puede volver. Naranja: acaba de volver.', noFoes: 'Toca los héroes rivales en Selección y aquí salen sus botones.', toDraft: 'Elegir rivales',
  bkb: 'BKB', back: 'Recompra', big: 'Ulti', noBig: 'Sin ulti larga', level: (n: number) => (n ? `Ulti ${n}` : 'Ulti ?'), levelA11y: (h: string, n: number) => `Nivel de la ulti de ${h}: ${n || 'sin marcar'}. Toca para cambiarlo.`,
  may: 'puede volver', returned: '¡Volvió!', ready: 'Lista', away: 'no la tiene', undo: (x: string) => `Deshacer: ${x}`, of: (x: string, h: string) => `${x} de ${h}`,
  a11y: (x: string, h: string, state: string) => `${x} de ${h}. ${state}`, idle: 'Toca cuando la use.',
  sayBack: (x: string, h: string) => `${x} de ${h}, lista`, sayMay: (x: string, h: string) => `${x} de ${h} puede volver`,
  how: (n: string) => `La cuenta sale de los tiempos de recarga de Valve del parche de la guía. Sin nivel de ulti marcado avisamos en lo más pronto que puede volver. El Núcleo Octarino, el Orbe Revigorizante y algunos talentos la traen antes. La recompra vuelve a los 8 minutos: el 24 dic 2026 miramos ${n} segundas recompras de partidas profesionales y ninguna salió antes.`,
  talent: (h: string, x: string, s: number) => `${h}: con su talento, ${x} vuelve ${s} s antes.`,
  roshan: 'Murió Roshan', tormentor: 'Cayó el Torturador', alive: 'Está vivo', from: (x: string) => `Sale al ${x}`, backAt: (x: string) => `Desde el ${x}`, mayBe: 'Puede estar', quit: { a11y: 'Terminar partida', ask: '¿Terminar esta partida? El reloj se para, se vacían los héroes y LastHit deja de mirar tu pantalla.', yes: 'Terminar', no: 'Seguir', done: 'Partida terminada.' }, fresh: 'Partida nueva', freshNote: 'Borra el reloj, lo marcado y los héroes elegidos.',
  // Draft
  sides: { foes: 'Rivales', mates: 'Aliados', me: 'Mi héroe' } as Record<'foes' | 'mates' | 'me', string>, tapNow: { foes: 'Toca a los rivales', mates: 'Toca a tus aliados', me: 'Toca tu héroe' } as Record<'foes' | 'mates' | 'me', string>,
  bestNote: 'Las mismas que en Selección, en el mismo orden. Toca una para ver sus números.', bestWait: 'Toca un rival o un aliado y salen las mejores opciones con sus partidas.', choose: (h: string) => `Voy con ${h}`, wins: (p: string, n: string) => `Contra ellos: ${p} en ${n}`, mine: (p: string, n: string, k: number, of: number) => `Contra estos rivales gana el ${p}, uno contra uno (${n} partidas, datos de ${k} de ${of})`,
  full: 'Ya están los diez.', toLane: 'Ver mi línea',
  // Lane
  needMe: 'Elige tu héroe en Selección para ver tu línea y tu farmeo.', toMe: 'Elegir mi héroe', rival: '¿A quién tienes enfrente?', rivalNote: 'Toca uno o dos.', noRival: 'Pon los rivales en Selección para elegir a los de tu línea.', against: (h: string) => `Contra ${h}`, laneFew: (h: string, min: number) => `${h}: menos de ${min} partidas en esta línea. No alcanza para decir quién gana.`,
  laneWon: (p: string) => `Línea ganada el ${p}`, goldAt10: 'oro al 10', normal: 'Lo normal en tu línea', items: 'Objeto situacional', itemsLane: 'Contra tu línea', itemsRest: 'Contra los otros rivales', itemsNone: (n: number) => `Con lo que hay hasta hoy, ningún objeto cambia claramente contra estos rivales. Hacen falta ${n} partidas contra cada uno.`,
  vs: (h: string, p: string, u: string, n: string) => `Contra ${h}: ${p} lo compra, y lo normal es ${u}. ${n} partidas`, minute: 'min', useful: 'Por las habilidades rivales', usefulNote: 'Lo que hacen sus habilidades según Valve, y lo que este héroe compra de verdad para responder.', share: (p: string, n: string) => `${p} de las partidas (${n})`, key: 'Tu objeto clave', keyAt: (a: string, b: string) => `La mitad lo tiene entre ${a} y ${b}`, order: 'Habilidades contra tu línea',
  // Farm
  route: 'Ruta de farmeo', routeNote: (h: string, p: string) => `Lo normal de ${h} como ${p}, cada 5 minutos.`, leg: (a: number, b: number) => `${a} a ${b}`, here: 'Vas por aquí', goal: (n: string) => `${n} últimos golpes`, plus: (n: string) => `+${n} en este tramo`, gold: (n: string) => `${n} de oro`, mapGives: { power: 'Poder', bounty: 'Recompensa', wisdom: 'Sabiduría', tormentor: 'Torturador' } as Record<string, string>,
  source: 'De dónde sale el oro', camps: (n: string, st: string) => `${n} neutrales y ${st} campamentos apilados por partida.`, itemsAll: 'Los minutos de los objetos son de este mismo rol.',
  noPath: 'OpenDota guarda cuánto se farmea por minuto y de qué, pero no qué campamento toca cada quien. Las dos rutas de Mapa, en Farmeo, son un consejo nuestro.', farmNone: 'No hay datos suficientes de farmeo en esta posición.',
  // Alerts
  foesOn: 'Ultis, Vara del Rey Negro (BKB) y recompras rivales', foesOnNote: 'Suena cuando vuelven.', still: 'Lo que marcas se queda en este dispositivo.',
};
export const en: typeof es = {
  title: 'Live panel', card: 'For your second screen or your phone while you play. On a computer it detects the heroes and the clock of your match; you only mark what happens, with a tap or your own key.', go: 'Open the panel',
  tabs: { game: 'Match', draft: 'Draft', lane: 'Lane', farm: 'Farm', alerts: 'Alerts' },
  adjust: 'Adjust the clock', first: 'Start the match clock first.',
  foesNote: 'Tap the button when you see it used. Green: they don\'t have it. Yellow: it may be back. Orange: it just came back.', noFoes: 'Tap the enemy heroes in Draft and their buttons show here.', toDraft: 'Pick the enemies',
  bkb: 'BKB', back: 'Buyback', big: 'Ultimate', noBig: 'No long ultimate', level: (n) => (n ? `Ult ${n}` : 'Ult ?'), levelA11y: (h, n) => `Level of ${h}'s ultimate: ${n || 'not marked'}. Tap to change it.`,
  may: 'may be back', returned: 'Back!', ready: 'Ready', away: 'not ready', undo: (x) => `Undo: ${x}`, of: (x, h) => `${h}'s ${x}`,
  a11y: (x, h, state) => `${h}'s ${x}. ${state}`, idle: 'Tap when it is used.',
  sayBack: (x, h) => `${h}'s ${x} is ready`, sayMay: (x, h) => `${h}'s ${x} may be back`,
  how: (n) => `The countdown uses Valve's recharge times for the patch of the guide. Until you mark the level of the ultimate, we warn at the soonest it can be back. Octarine Core, Refresher Orb and some talents bring it sooner. Buyback returns after 8 minutes: on Dec 24, 2026 we looked at ${n} second buybacks in pro matches and none came earlier.`,
  talent: (h, x, s) => `${h}: with the talent, ${x} is back ${s} s sooner.`,
  roshan: 'Roshan died', tormentor: 'Tormentor fell', alive: 'Alive', from: (x) => `Comes at ${x}`, backAt: (x) => `From ${x}`, mayBe: 'May be there', quit: { a11y: 'End match', ask: 'End this match? The clock stops, the heroes are cleared and LastHit stops looking at your screen.', yes: 'End it', no: 'Carry on', done: 'Match ended.' }, fresh: 'New match', freshNote: 'Clears the clock, your marks and the heroes.',
  sides: { foes: 'Enemies', mates: 'Allies', me: 'My hero' }, tapNow: { foes: 'Tap the enemies', mates: 'Tap your allies', me: 'Tap your hero' },
  bestNote: 'The same ones as in Draft, in the same order. Tap one to see its numbers.', bestWait: 'Tap an enemy or an ally and the best options show with their games.', choose: (h) => `I play ${h}`, wins: (p, n) => `Against them: ${p} in ${n}`, mine: (p, n, k, of) => `Against these enemies it wins ${p}, one to one (${n} games, data for ${k} of ${of})`,
  full: 'All ten are in.', toLane: 'See my lane',
  needMe: 'Pick your hero in Draft to see your lane and your farm.', toMe: 'Pick my hero', rival: 'Who do you face?', rivalNote: 'Tap one or two.', noRival: 'Put the enemies in Draft to choose the ones in your lane.', against: (h) => `Against ${h}`, laneFew: (h, min) => `${h}: fewer than ${min} games in this lane. Not enough to say who wins.`,
  laneWon: (p) => `Lane won ${p} of the time`, goldAt10: 'gold at 10', normal: 'What is normal in your lane', items: 'Situational item', itemsLane: 'Against your lane', itemsRest: 'Against the other enemies', itemsNone: (n) => `With today's games, no item clearly changes against these enemies. ${n} games against each one are needed.`,
  vs: (h, p, u, n) => `Against ${h}: ${p} buy it, and ${u} is normal. ${n} games`, minute: 'min', useful: 'For what their skills do', usefulNote: 'What their skills do by Valve\'s own data, and what this hero really buys against it.', share: (p, n) => `${p} of the games (${n})`, key: 'Your key item', keyAt: (a, b) => `Half of them have it between ${a} and ${b}`, order: 'Skills against your lane',
  route: 'Farm route', routeNote: (h, p) => `What is normal for ${h} as ${p}, every 5 minutes.`, leg: (a, b) => `${a} to ${b}`, here: 'You are here', goal: (n) => `${n} last hits`, plus: (n) => `+${n} in this stretch`, gold: (n) => `${n} gold`, mapGives: { power: 'Power', bounty: 'Bounty', wisdom: 'Wisdom', tormentor: 'Tormentor' },
  source: 'Where the gold comes from', camps: (n, st) => `${n} neutral creeps and ${st} stacked camps a game.`, itemsAll: 'Item minutes are of this same role.',
  noPath: 'OpenDota keeps how much is farmed each minute and from what, but not which camp each player goes to. The two routes in Map, under Farm, are our own advice.', farmNone: 'There is not enough farm data in this position.',
  foesOn: 'Enemy ultimates, Black King Bar (BKB) and buybacks', foesOnNote: 'It sounds when they are back.', still: 'What you mark stays on this device.',
};
